import type { FastifyInstance, FastifyRequest } from 'fastify';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { authorize, effectiveCapabilities } from './auth.js';
import { maybeOne, one, tx, type SchoolDb } from './db.js';
import type { SchoolConfig } from './config.js';
import { schoolRecordId as id } from './record-id.js';
import { assignedFeedingCharge } from './canteen-operations.js';
import { offlinePage, offlineWorker } from './service-ui.js';

type Dependencies = {
  db: SchoolDb;
  config: SchoolConfig;
  audit: (...args:any[])=>Promise<any>;
  postFinanceJournal: (...args:any[])=>Promise<any>;
  reverseFinanceJournal: (...args:any[])=>Promise<any>;
};
const fail = (statusCode:number,message:string)=>Object.assign(new Error(message),{statusCode});
const date = z.iso.date();
const title = z.string().trim().min(1).max(100);
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const operation = z.object({
  operationId:id, schoolId:id, operatorId:id, studentId:id, observedAt:z.iso.datetime()
});
export const collection = operation.extend({
  meal:z.enum(['breakfast','lunch','snack']),period:z.enum(['day','week','month']),
  days:z.array(date).min(1).max(31),amountMinor:z.number().int().positive().max(100000000),
  currency:z.string().length(3),method:z.enum(['cash','mobile_money','bank'])
}).strict().refine(b=>{
  const days=[...new Set(b.days)].sort();
  if(days.length!==b.days.length || b.amountMinor<days.length) return false;
  const start=days[0]!, end=days.at(-1)!;
  if(b.period==='day')return days.length===1;
  if(b.period==='month')return start.slice(0,7)===end.slice(0,7);
  return Date.parse(end)-Date.parse(start)<7*86400000;
},'Check the meal dates, period and total amount.');
const trip = operation.extend({
  assignmentId:id,busId:id,routeId:id,direction:z.enum(['pickup','return']),
  status:z.enum(['boarded','absent','arrived'])
}).strict();
const busForm = z.object({
  id:id.optional(),plate:z.string().trim().min(2).max(24).transform(v=>v.toUpperCase().replace(/\s+/g,' ')),
  capacity:z.number().int().min(1).max(200),driver:title,phone:z.string().trim().regex(/^[+\d() -]{6,25}$/),
  status:z.enum(['active','maintenance','retired'])
});
const routeForm = z.object({
  id:id.optional(),busId:id,name:title,stops:z.array(title).min(1).max(100),morning:time,afternoon:time,active:z.boolean()
}).refine(b=>b.morning<b.afternoon && new Set(b.stops.map(s=>s.toLowerCase())).size===b.stops.length,
  'Use different stops and set the return after pickup.');
const assignmentForm=z.object({studentId:id,previous:id.nullable(),routeId:id,stop:title,directions:z.enum(['pickup','return','both'])});
const studentColumns=`s.id,concat_ws(' ',s.first_name,nullif(s.middle_name,''),s.last_name) AS name,s.admission_no,
  (SELECT cl.name FROM enrolments e JOIN classrooms cl ON cl.id=e.classroom_id AND cl.organisation_id=e.organisation_id
   WHERE e.organisation_id=s.organisation_id AND e.student_id=s.id AND e.status='active' ORDER BY e.enrolled_at DESC LIMIT 1) AS classroom`;
const roster=async(db:SchoolDb,org:string)=>(await db.query(`SELECT ${studentColumns} FROM students s
  WHERE s.organisation_id=$1 AND s.status='active' ORDER BY name,s.admission_no`,[org])).rows;
const person=(a:any)=>[a.core.first_name,a.core.last_name].filter(Boolean).join(' ').trim()||a.core.employee_number||a.core.id;
function checkOperator(a:any,b:z.infer<typeof operation>){
  if(b.schoolId!==a.core.organisation_id || b.operatorId!==a.core.id)
    throw fail(403,'Sign in with the school and staff account that created this entry.');
  const age=Date.now()-Date.parse(b.observedAt);
  if(age < -300000 || age>31*86400000)throw fail(409,'Check device date and time. Entries over 31 days old require manual reconciliation.');
}
const cashPath='/api/canteen/receipts';
const busPath='/api/transport';

export function registerSchoolServices(app:FastifyInstance,d:Dependencies){
  const {db,config,audit}=d;
  app.get('/field/',async(_req,reply)=>reply.type('text/html; charset=utf-8').send(offlinePage));
  app.get('/field/worker.js',async(_req,reply)=>reply.type('application/javascript').header('Cache-Control','no-cache').send(offlineWorker));
  async function access(r:FastifyRequest,keys:string[]){
    const a=await authorize(r,db,config);
    const caps=await effectiveCapabilities(db,a.core.organisation_id,a.role);
    if(!keys.some(k=>caps.includes(k)))throw fail(403,'Ask your administrator for permission to use this feature.');
    return {org:a.core.organisation_id,uid:a.core.id,caps};
  }
  const trips=['transport.manage','transport.register','transport.view'];
  app.get(cashPath+'/students',async r=>{
    const a=await authorize(r,db,config,'canteen.fees.collect');
    return roster(db,a.core.organisation_id);
  });
  app.post(cashPath,async r=>{
    const a=await authorize(r,db,config,'canteen.fees.collect'),b=collection.parse(r.body);
    const org=a.core.organisation_id,uid=a.core.id;
    checkOperator(a,b);
    const days=b.days.sort();
    return tx(db,async c=>{
      // Serialize online checkouts, counter payments and retries for the same child.
      const student=await maybeOne<any>(c,`SELECT ${studentColumns},s.status,p.currency FROM students s
        JOIN school_profiles p ON p.organisation_id=s.organisation_id WHERE s.organisation_id=$1 AND s.id=$2 FOR UPDATE OF s`,[org,b.studentId]);
      if(!student)throw fail(404,'Student missing from this school.');
      const prior=await maybeOne<any>(c,`SELECT id,reference,reversed_at,collector_id,student_id,meal,amount_minor,period,method,currency,
        collected_at,ARRAY(SELECT service_day::text FROM canteen_receipt_days WHERE receipt_id=r.id ORDER BY service_day) AS days
        FROM canteen_receipts r WHERE organisation_id=$1 AND operation_id=$2`,[org,b.operationId]);
      if(prior){
        if(prior.reversed_at||prior.collector_id!==uid||prior.student_id!==b.studentId||prior.meal!==b.meal||
          prior.amount_minor!==b.amountMinor||prior.period!==b.period||prior.method!==b.method||prior.currency!==b.currency||
          new Date(prior.collected_at).getTime()!==Date.parse(b.observedAt)||String(prior.days)!==String(days))
          throw fail(409,'This operation has already been used or reversed. Review the register.');
        return {id:prior.id,reference:prior.reference,replayed:true};
      }
      if(student.status!=='active'||student.currency!==b.currency)throw fail(409,'Student status or currency changed. Refresh your list.');
      const clash=await maybeOne<any>(c,`SELECT service_day::text AS day FROM canteen_receipt_days WHERE organisation_id=$1 AND student_id=$2
        AND meal=$3 AND service_day=ANY($4::date[]) AND NOT released
        UNION ALL SELECT o.serve_date::text FROM canteen_orders o JOIN canteen_menu_items m ON m.id=o.menu_id AND m.organisation_id=o.organisation_id
        WHERE o.organisation_id=$1 AND o.student_id=$2 AND m.meal_type=$3 AND o.serve_date=ANY($4::date[])
        AND o.status IN ('pending','paid','collected','refund_pending') LIMIT 1`,[org,b.studentId,b.meal,days]);
      if(clash)throw fail(409,'A receipt or meal order already covers '+clash.day+'. Check the register before taking payment.');
      if(await assignedFeedingCharge(c,org,b.studentId,b.meal,days))throw fail(409,'A feeding charge already covers these dates. Check the student statement.');
      const ref='CF-'+randomBytes(7).toString('hex').toUpperCase();
      const receipt=await one(c,`INSERT INTO canteen_receipts(organisation_id,operation_id,reference,student_id,student_name,admission_no,classroom,
        collector_id,collector_name,meal,period,amount_minor,currency,method,collected_at)
        VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) RETURNING id`,
        [org,b.operationId,ref,b.studentId,student.name,student.admission_no,student.classroom,uid,person(a),b.meal,b.period,b.amountMinor,student.currency,b.method,b.observedAt]);
      // Allocate the remainder a pesewa at a time, in date order.
      await c.query(`INSERT INTO canteen_receipt_days(organisation_id,receipt_id,student_id,meal,service_day,amount_minor)
        SELECT $1,$2,$3,$4,dt,$6::int+CASE WHEN pos<=$7::int THEN 1 ELSE 0 END FROM unnest($5::date[]) WITH ORDINALITY AS d(dt,pos)`,
        [org,receipt.id,b.studentId,b.meal,days,Math.floor(b.amountMinor/days.length),b.amountMinor%days.length]);
      await c.query(`INSERT INTO finance_accounts(organisation_id,code,name,account_type,subtype,is_cash_account,is_system)
        VALUES($1,'4205','Canteen Sales Income','income','other_income',false,true) ON CONFLICT(organisation_id,code) DO NOTHING`,[org]);
      const accounts=await maybeOne<any>(c,`SELECT a.id AS debit,i.id AS credit FROM finance_accounts a
        JOIN finance_accounts i ON i.organisation_id=a.organisation_id AND i.is_active AND i.account_type='income' AND i.code='4205' AND i.name='Canteen Sales Income'
        WHERE a.organisation_id=$1 AND a.is_active AND a.account_type='asset' AND a.code=$2`,[org,{cash:'1000',mobile_money:'1020',bank:'1010'}[b.method]]);
      if(!accounts)throw fail(409,'Check the payment account and Canteen Sales Income account with school finance.');
      const journal=await d.postFinanceJournal(c,{organisationId:org,sourceType:'canteen_receipt',sourceId:receipt.id,actorOsUserId:uid,
        description:'Canteen fees · '+student.admission_no,entryDate:b.observedAt.slice(0,10),reference:ref,
        lines:[{accountId:accounts.debit,debit:b.amountMinor/100},{accountId:accounts.credit,credit:b.amountMinor/100}]});
      await c.query('UPDATE canteen_receipts SET journal_id=$2 WHERE id=$1',[receipt.id,journal.id]);
      await audit(org,uid,'canteen.fee.collected','canteen_receipt',receipt.id,{studentId:b.studentId,reference:ref,amount:b.amountMinor/100,method:b.method,days},c);
      return {id:receipt.id,reference:ref};
    });
  });
  app.post(cashPath+'/:id/reverse',async r=>{
    const a=await authorize(r,db,config,'canteen.fees.reverse'),org=a.core.organisation_id,uid=a.core.id;
    const ref=z.object({id}).parse(r.params).id,{reason}=z.object({reason:z.string().trim().min(4).max(240)}).parse(r.body);
    return tx(db,async c=>{
      const row=await maybeOne<any>(c,'SELECT * FROM canteen_receipts WHERE organisation_id=$1 AND id=$2 FOR UPDATE',[org,ref]);
      if(!row)throw fail(404,'Receipt not found.');
      if(row.reversed_at)throw fail(409,'Receipt already reversed.');
      const reverse=await d.reverseFinanceJournal(c,org,row.journal_id,uid,reason,'canteen_receipt_reversal',ref);
      await c.query(`UPDATE canteen_receipts SET reversed_at=now(),reversed_by=$3,reversal_reason=$4,reversal_id=$5 WHERE organisation_id=$1 AND id=$2`,[org,ref,uid,reason,reverse.id]);
      await c.query('UPDATE canteen_receipt_days SET released=true WHERE organisation_id=$1 AND receipt_id=$2',[org,ref]);
      await audit(org,uid,'canteen.fee.reversed','canteen_receipt',ref,{reason,studentId:row.student_id,reference:row.reference,reversalEntryId:reverse.id,status:'reversed'},c);
      return {reversed:true};
    });
  });
  app.get(cashPath,async r=>{
    const {org,uid,caps}=await access(r,['canteen.fees.report','canteen.fees.reverse','canteen.fees.collect']);
    const all=caps.includes('canteen.fees.report')||caps.includes('canteen.fees.reverse');
    const q=z.object({from:date,to:date,by:z.enum(['collected','covered']).default('collected')}).parse(r.query);
    if(q.from>q.to||Date.parse(q.to)-Date.parse(q.from)>92*86400000||(q.by==='covered'&&q.from!==q.to))
      throw fail(400,'Choose one service day or up to 93 collection dates.');
    const rows=await db.query(`SELECT r.id,r.reference,r.student_name,r.admission_no,r.classroom,r.collector_id,r.collector_name,
       r.meal,r.period,r.amount_minor,r.currency,r.method,r.collected_at,r.recorded_at,r.reversed_at,r.reversal_reason,
       ARRAY(SELECT service_day::text FROM canteen_receipt_days WHERE receipt_id=r.id ORDER BY service_day) AS days,
       d.amount_minor AS daily_minor
       FROM canteen_receipts r LEFT JOIN canteen_receipt_days d ON d.receipt_id=r.id AND d.service_day=$2::date
       WHERE r.organisation_id=$1 AND ($4::uuid IS NULL OR r.collector_id=$4) AND ${q.by==='collected'?
         "r.collected_at>=($2::date::timestamp AT TIME ZONE 'UTC') AND r.collected_at<(($3::date+1)::timestamp AT TIME ZONE 'UTC')":
         'd.receipt_id IS NOT NULL AND NOT d.released AND r.reversed_at IS NULL AND $2::date=$3::date'}
       ORDER BY r.collected_at DESC,r.id LIMIT 20001`,[org,q.from,q.to,all?null:uid]);
    if(rows.rows.length>20000)throw fail(400,'Over 20,000 receipts. Shorten the reporting period.');
    return {all,rows:rows.rows};
  });

  // Serialize changes to a school's fleet, including assignment moves between buses.
  // Trip events take the same lock so a manifest cannot change under a check-in.
  async function fleet<T>(org:string,fn:(c:SchoolDb)=>Promise<T>){
    try{
      return await tx(db,async c=>{
        await c.query("SELECT pg_advisory_xact_lock(hashtext('transport:'||$1::text))",[org]);
        return fn(c);
      });
    }catch(e:any){
      if(e.code==='23505')throw fail(409,'That number plate, route name, bus departure or register entry is already in use.');
      throw e;
    }
  }
  const assigned=`SELECT a.id,a.student_id,a.route_id,a.stop,a.directions,r.name AS route_name,b.plate,b.status AS bus_status,
    r.active,r.bus_id,to_char(r.morning,'HH24:MI') morning,to_char(r.afternoon,'HH24:MI') afternoon,
    concat_ws(' ',s.first_name,nullif(s.middle_name,''),s.last_name) AS name,s.admission_no,s.status AS student_status
    FROM transport_assignments a JOIN transport_routes r ON r.organisation_id=a.organisation_id AND r.id=a.route_id
    JOIN transport_buses b ON b.organisation_id=r.organisation_id AND b.id=r.bus_id
    JOIN students s ON s.organisation_id=a.organisation_id AND s.id=a.student_id
    WHERE a.organisation_id=$1 AND a.ended_at IS NULL`;
  app.get(busPath+'/student/:id',async r=>{
    const {org}=await access(r,trips);
    return {assignment:await maybeOne(db,assigned+' AND a.student_id=$2',[org,z.object({id}).parse(r.params).id])||null};
  });
  app.get(busPath,async r=>{
    const {org,caps}=await access(r,trips);
    const [buses,routes,assignments,students]=await Promise.all([
      db.query('SELECT id,plate,driver,phone,capacity,status FROM transport_buses WHERE organisation_id=$1 ORDER BY plate',[org]),
      db.query(`SELECT id,name,bus_id,stops,to_char(morning,'HH24:MI') morning,to_char(afternoon,'HH24:MI') afternoon,active
        FROM transport_routes WHERE organisation_id=$1 ORDER BY morning,name`,[org]),
      db.query(assigned+' ORDER BY r.name,array_position(r.stops,a.stop),name',[org]),
      caps.includes('transport.manage')?roster(db,org):[]
    ]);
    return {buses:buses.rows,routes:routes.rows,assignments:assignments.rows,students};
  });
  app.post(busPath+'/buses',async r=>{
    const a=await authorize(r,db,config,'transport.manage'),org=a.core.organisation_id,b=busForm.parse(r.body);
    return fleet(org,async c=>{
      if(b.id){
        await validateCapacity(c,org,b.capacity,'r.bus_id=$2',b.id);
        if(b.status==='retired' && await maybeOne(c,'SELECT id FROM transport_routes WHERE organisation_id=$1 AND bus_id=$2 AND active LIMIT 1',[org,b.id]))
          throw fail(409,'Reassign active routes before retiring this bus.');
      }
      const row=await maybeOne(c,b.id?
        `UPDATE transport_buses SET plate=$2,driver=$3,phone=$4,capacity=$5,status=$6,updated_at=now() WHERE organisation_id=$1 AND id=$7 RETURNING id`:
        `INSERT INTO transport_buses(organisation_id,plate,driver,phone,capacity,status) VALUES($1,$2,$3,$4,$5,$6) RETURNING id`,
        [org,b.plate,b.driver,b.phone,b.capacity,b.status,...(b.id?[b.id]:[])]);
      if(!row)throw fail(404,'Bus not found.');
      await audit(org,a.core.id,b.id?'transport.bus.updated':'transport.bus.created','transport_bus',row.id,{status:b.status,capacity:b.capacity},c);
      return row;
    });
  });
  app.post(busPath+'/routes',async r=>{
    const a=await authorize(r,db,config,'transport.manage'),org=a.core.organisation_id,b=routeForm.parse(r.body);
    return fleet(org,async c=>{
      const bus=await maybeOne(c,'SELECT capacity,status FROM transport_buses WHERE organisation_id=$1 AND id=$2',[org,b.busId]);
      if(!bus||(b.active&&bus.status!=='active'))throw fail(409,'Select an active bus.');
      if(b.id){
        await validateCapacity(c,org,bus.capacity,'r.id=$2',b.id);
        if(await maybeOne(c,`SELECT id FROM transport_assignments WHERE organisation_id=$1 AND route_id=$2 AND ended_at IS NULL
          AND NOT (stop=ANY($3::text[])) LIMIT 1`,[org,b.id,b.stops]))throw fail(409,'Move students before removing their stop.');
      }
      const row=await maybeOne(c,b.id?
        `UPDATE transport_routes SET bus_id=$2,name=$3,stops=$4,morning=$5,afternoon=$6,active=$7,updated_at=now() WHERE organisation_id=$1 AND id=$8 RETURNING id`:
        `INSERT INTO transport_routes(organisation_id,bus_id,name,stops,morning,afternoon,active) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
        [org,b.busId,b.name,b.stops,b.morning,b.afternoon,b.active,...(b.id?[b.id]:[])]);
      if(!row)throw fail(404,'Route not found.');
      await audit(org,a.core.id,b.id?'transport.route.updated':'transport.route.created','transport_route',row.id,{busId:b.busId,status:b.active?'active':'paused'},c);
      return row;
    });
  });
  app.post(busPath+'/assignments',async r=>{
    const a=await authorize(r,db,config,'transport.manage'),org=a.core.organisation_id,b=assignmentForm.parse(r.body);
    return fleet(org,async c=>{
      if(!await maybeOne(c,"SELECT id FROM students WHERE organisation_id=$1 AND id=$2 AND status='active' FOR UPDATE",[org,b.studentId]))throw fail(404,'Choose an active student.');
      const route=await maybeOne(c,`SELECT b.capacity FROM transport_routes r JOIN transport_buses b ON b.organisation_id=r.organisation_id AND b.id=r.bus_id
        WHERE r.organisation_id=$1 AND r.id=$2 AND r.active AND b.status='active' AND $3=ANY(r.stops)`,[org,b.routeId,b.stop]);
      if(!route)throw fail(409,'Choose a current route, active bus and listed stop.');
      const old=await maybeOne(c,assigned+' AND a.student_id=$2',[org,b.studentId]);
      if((old?.id??null)!==b.previous)throw fail(409,'This assignment has changed. Refresh and check the student.');
      if(old)await endAssignment(c,org,a.core.id,old.id);
      const row=await one(c,`INSERT INTO transport_assignments(organisation_id,route_id,student_id,stop,directions) VALUES($1,$2,$3,$4,$5) RETURNING id`,
        [org,b.routeId,b.studentId,b.stop,b.directions]);
      await validateCapacity(c,org,route.capacity,'r.id=$2',b.routeId);
      await audit(org,a.core.id,'transport.student.assigned','transport_assignment',row.id,{studentId:b.studentId,routeId:b.routeId},c);
      return row;
    });
  });
  async function endAssignment(c:SchoolDb,org:string,uid:string,key:string){
    const row=await maybeOne(c,`UPDATE transport_assignments SET ended_at=now() WHERE organisation_id=$1 AND id=$2 AND ended_at IS NULL RETURNING student_id`,[org,key]);
    if(!row)throw fail(409,'This assignment is no longer current.');
    await audit(org,uid,'transport.student.removed','transport_assignment',key,{studentId:row.student_id},c);
    return {removed:true};
  }
  app.post(busPath+'/assignments/:id/end',async r=>{
    const a=await authorize(r,db,config,'transport.manage'),org=a.core.organisation_id;
    return fleet(org,c=>endAssignment(c,org,a.core.id,z.object({id}).parse(r.params).id));
  });
  app.get(busPath+'/register',async r=>{
    const {org}=await access(r,trips);
    const day=z.object({day:date}).parse(r.query).day;
    return (await db.query(`SELECT e.id,e.assignment_id,e.student_id,e.route_id,e.route_name,e.bus_id,e.plate,e.stop,e.direction,
      e.status,e.actor_name,e.observed_at,e.recorded_at,concat_ws(' ',s.first_name,nullif(s.middle_name,''),s.last_name) name,s.admission_no
      FROM transport_events e JOIN students s ON s.id=e.student_id AND s.organisation_id=e.organisation_id
      WHERE e.organisation_id=$1 AND e.service_day=$2 ORDER BY e.recorded_at,e.observed_at`,[org,day])).rows;
  });
  app.post(busPath+'/register',async r=>{
    const a=await authorize(r,db,config,'transport.register'),org=a.core.organisation_id,b=trip.parse(r.body);
    checkOperator(a,b);
    const day=b.observedAt.slice(0,10);
    return fleet(org,async c=>{
      const prior=await maybeOne(c,'SELECT * FROM transport_events WHERE organisation_id=$1 AND operation_id=$2',[org,b.operationId]);
      if(prior){
        if(prior.actor_id!==a.core.id||prior.student_id!==b.studentId||prior.assignment_id!==b.assignmentId||prior.route_id!==b.routeId||
          prior.bus_id!==b.busId||prior.direction!==b.direction||prior.status!==b.status||new Date(prior.observed_at).getTime()!==Date.parse(b.observedAt))
          throw fail(409,'This operation has already been used.');
        return {id:prior.id,replayed:true};
      }
      const row=await maybeOne(c,assigned+' AND a.id=$2 AND a.student_id=$3',[org,b.assignmentId,b.studentId]);
      if(!row||!row.active||row.bus_status!=='active'||row.student_status!=='active'||row.route_id!==b.routeId||
        row.bus_id!==b.busId||![b.direction,'both'].includes(row.directions))
        throw fail(409,'Bus or student assignment changed. Check the trip register.');
      const history=(await c.query(`SELECT status,assignment_id,bus_id,observed_at FROM transport_events
        WHERE organisation_id=$1 AND service_day=$2 AND direction=$3 AND student_id=$4`,[org,day,b.direction,b.studentId])).rows;
      const first=history[0];
      if(b.status==='arrived' ?
        (history.length!==1||first?.status!=='boarded'||first.assignment_id!==b.assignmentId||first.bus_id!==b.busId||new Date(first.observed_at).getTime()>Date.parse(b.observedAt)):
        history.length>0)throw fail(409,'This trip already has a different entry or the student has not boarded. Review the register.');
      const event=await one(c,`INSERT INTO transport_events(organisation_id,operation_id,assignment_id,student_id,route_id,bus_id,
        route_name,plate,stop,service_day,direction,status,actor_id,actor_name,observed_at)
        VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) RETURNING id`,
        [org,b.operationId,b.assignmentId,b.studentId,b.routeId,b.busId,row.route_name,row.plate,row.stop,day,b.direction,b.status,a.core.id,person(a),b.observedAt]);
      await audit(org,a.core.id,'transport.trip.'+b.status,'transport_event',event.id,{studentId:b.studentId,status:b.status},c);
      return event;
    });
  });
}

async function validateCapacity(c:SchoolDb,org:string,max:number,where:'r.id=$2'|'r.bus_id=$2',key:string){
  const full=await maybeOne(c,`SELECT r.id FROM transport_routes r JOIN transport_assignments a
    ON a.organisation_id=r.organisation_id AND a.route_id=r.id AND a.ended_at IS NULL
    WHERE r.organisation_id=$1 AND ${where} GROUP BY r.id
    HAVING greatest(count(*) FILTER(WHERE a.directions<>'return'),count(*) FILTER(WHERE a.directions<>'pickup'))>$3 LIMIT 1`,[org,key,max]);
  if(full)throw fail(409,'The route exceeds bus capacity. Move a student or choose a larger bus.');
}
