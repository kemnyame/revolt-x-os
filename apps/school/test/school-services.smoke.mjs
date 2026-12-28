import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Script} from 'node:vm';
import {createHash} from 'node:crypto';
import Fastify from 'fastify';
import {operationsFixture,id} from './helpers/operations-fixture.mjs';
import {registerSchoolServices,collection} from '../dist/school-services.js';
import {offlinePage,offlineWorker} from '../dist/service-offline.js';
import {coveredMeal} from '../dist/canteen-operations.js';
import {assertAccess} from '../dist/module-access.js';

const schoolId=id(1),operatorId=id(10),studentId=id(11),observedAt=new Date().toISOString(),day=observedAt.slice(0,10);
const envelope={schoolId,operatorId,studentId,observedAt,operationId:id(12)};
const payment={...envelope,amountMinor:1001,currency:'GHS',method:'cash',meal:'lunch',period:'week',days:['2026-11-02','2026-11-03','2026-11-04']};

test('cash collection, transport and the offline shell are separate',()=>{
  const licence={modules:['school.core','school.students','school.canteen'],status:'active',licensed:true};
  assertAccess(licence,'/api/canteen/receipts','POST');
  assert.throws(()=>assertAccess(licence,'/api/transport/register','POST'),{statusCode:403});
  assert.throws(()=>assertAccess({...licence,licensed:false},'/api/canteen/receipts','POST'),{statusCode:403});
  new Script(offlinePage.split('<script>')[1].split('</script>')[0]);
  new Script(offlineWorker);
  assert.ok(!offlineWorker.includes('/api/'));
  assert.match(offlinePage,/AES-GCM/);
  assert.match(offlinePage,/online/);
  assert.ok(collection.safeParse(payment).success);
  for(const extra of [{days:[day,day]},{amountMinor:1},{period:'day'},{days:['2026-01-01','2026-01-08']},
    {period:'month',days:['2026-02-28','2026-03-01']},{collectorName:'Someone else'}]){
    assert.equal(collection.safeParse({...payment,...extra}).success,false);
  }
});

test('counter receipts, meal cover, reversal, capacity and replay checks use the signed-in school',async t=>{
  const {db,pg,one}=await operationsFixture(),app=Fastify();
  t.after(async()=>{await app.close();await pg.close()});
  const token='rxs_fixture_test';
  const core={id:operatorId,organisation_id:schoolId,first_name:'Test',last_name:'Collector',permissions:[]};
  await db.query(`INSERT INTO school_sessions(token_hash,organisation_id,os_user_id,core_context,expires_at) VALUES($1,$2,$3,$4,now()+interval '1 hour')`,
    [createHash('sha256').update(token).digest('hex'),schoolId,operatorId,JSON.stringify(core)]);
  await db.query("INSERT INTO school_memberships(organisation_id,os_user_id,role) VALUES($1,$2,'school_admin')",[schoolId,operatorId]);
  await db.query(`INSERT INTO students(id,organisation_id,admission_no,first_name,last_name) VALUES
    ($1,$3,'A1','Test','Student'),($2,$3,'A2','Second','Passenger'),($4,$5,'A1','Other','Student')`,[studentId,id(13),schoolId,id(14),id(2)]);
  await db.query("INSERT INTO finance_accounts(organisation_id,code,name,account_type) VALUES($1,'1000','Cash','asset') ON CONFLICT DO NOTHING",[schoolId]);
  const journal=(c,code)=>one(c,"INSERT INTO finance_journal_entries(organisation_id,entry_no,description) VALUES($1,$2,'Test') RETURNING id",[schoolId,code]);
  const actions=[];
  app.decorate('lookupSchoolLicence',async()=>({licensed:true,modules:['school.core','school.students','school.canteen','school.transport']}));
  registerSchoolServices(app,{db,config:{},postFinanceJournal:(c,x)=>journal(c,x.reference),
    reverseFinanceJournal:c=>journal(c,'REVERSE'),audit:async(...args)=>actions.push(args.slice(0,4))});
  const send=async(url,payload,status=200)=>{
    const response=await app.inject({url,method:payload?'POST':'GET',payload,headers:{authorization:'Bearer '+token}});
    assert.equal(response.statusCode,status,response.body);return response.json();
  };
  const path='/api/canteen/receipts';
  await send(path,{...payment,operatorId:id(55)},403);
  await send(path,{...payment,studentId:id(14)},404);
  const result=await send(path,payment);
  assert.equal((await send(path,payment)).reference,result.reference);
  assert.equal(await coveredMeal(db,schoolId,studentId,'lunch',payment.days[0]),true);
  assert.equal(await coveredMeal(db,schoolId,studentId,'snack',payment.days[0]),false);
  await send(path,{...payment,operationId:id(18)},409);
  const {rows}=await send(path+'?from='+day+'&to='+day);
  assert.equal(rows.length,1);
  assert.equal(rows[0].collector_name,'Test Collector');
  const slices=await db.query('SELECT amount_minor FROM canteen_receipt_days WHERE receipt_id=$1 ORDER BY service_day',[result.id]);
  assert.deepEqual(slices.rows.map(x=>x.amount_minor),[334,334,333]);
  await send(path+'/'+result.id+'/reverse',{reason:'Entry correction'});
  assert.equal(await coveredMeal(db,schoolId,studentId,'lunch',payment.days[0]),false);
  assert.deepEqual(actions[1],[schoolId,operatorId,'canteen.fee.reversed','canteen_receipt']);
  const bus=await send('/api/transport/buses',{plate:'BUS 1',driver:'Driver',phone:'00000000',capacity:1,status:'active'});
  const route=await send('/api/transport/routes',{busId:bus.id,name:'North',stops:['Square','Gate'],morning:'06:30',afternoon:'15:00',active:true});
  const rider={studentId,previous:null,routeId:route.id,stop:'Gate',directions:'both'};
  const assignment=await send('/api/transport/assignments',rider);
  await send('/api/transport/assignments',{...rider,studentId:id(13)},409);
  const event={...envelope,operationId:id(43),assignmentId:assignment.id,busId:bus.id,routeId:route.id,direction:'pickup',status:'boarded'};
  await send('/api/transport/register',event);
  assert.equal((await send('/api/transport/register',event)).replayed,true);
  await send('/api/transport/register',{...event,operationId:id(44),status:'absent'},409);
  assert.equal((await send('/api/transport/register?day='+day)).length,1);
});
