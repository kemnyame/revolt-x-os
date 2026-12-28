import type {FastifyInstance} from 'fastify';
import type {SchoolDb} from './db.js';
import type {SchoolConfig} from './config.js';
import {maybeOne,one,tx} from './db.js';
import {authorize,effectiveCapabilities} from './auth.js';
import {schoolRecordId as id} from './record-id.js';
import {z} from 'zod';
import ExcelJS from 'exceljs';

const fail=(statusCode:number,message:string)=>Object.assign(new Error(message),{statusCode});
const meal=z.enum(['breakfast','lunch','snack']);
const date=z.iso.date();
const day=(v:any)=>v instanceof Date?v.toISOString().slice(0,10):String(v).slice(0,10);
type D={staffAuthorize?:typeof authorize;db:SchoolDb;config:SchoolConfig;guardianAuth:(r:any)=>Promise<any>;ensureGuardianStudent:(g:string,s:string)=>Promise<any>;audit:(...args:any[])=>Promise<any>;postFinanceJournal:(...args:any[])=>Promise<any>;notify:(c:SchoolDb,o:any,event:string,subject:string,body:string,actor?:string)=>Promise<any>};
export async function coveredMeal(db:SchoolDb,org:string,student:string,type:string,serveDate:any){
 if(await maybeOne(db,`SELECT 1 FROM canteen_receipt_days WHERE organisation_id=$1 AND student_id=$2
   AND meal=$3 AND service_day=$4 AND NOT released`,[org,student,type,day(serveDate)]))return true;
 return assignedFeedingCharge(db,org,student,type,[day(serveDate)]);
}
export async function assignedFeedingCharge(db:SchoolDb,org:string,student:string,type:string,dates:string[]){
 // An assigned charge is coverage even if unpaid; don't sell it twice.
 // A school can explicitly map nonstandard charge descriptions.
 const row=await maybeOne<any>(db,`SELECT sf.id FROM student_fees sf JOIN fee_items f ON f.id=sf.fee_item_id AND f.organisation_id=sf.organisation_id
 JOIN academic_years y ON y.id=f.academic_year_id AND y.organisation_id=sf.organisation_id
 LEFT JOIN terms t ON t.id=f.term_id AND t.organisation_id=sf.organisation_id
 WHERE sf.organisation_id=$1 AND sf.student_id=$2 AND EXISTS(SELECT 1 FROM unnest($4::date[]) AS d(dt) WHERE dt BETWEEN COALESCE(t.start_date,y.start_date) AND COALESCE(t.end_date,y.end_date))
 AND (EXISTS(SELECT 1 FROM canteen_fee_coverage c WHERE c.organisation_id=$1 AND c.fee_item_id=f.id AND c.meal_type=$3)
 OR (NOT EXISTS(SELECT 1 FROM canteen_fee_coverage c WHERE c.organisation_id=$1 AND c.fee_item_id=f.id)
 AND ((lower(f.name) ~ '(feeding|meal|food|canteen)' AND lower(f.name) !~ '(breakfast|morning meal|lunch|midday meal|snack)') OR ($3='breakfast' AND lower(f.name) ~ '(breakfast|morning meal)') OR ($3='lunch' AND lower(f.name) ~ '(lunch|midday meal)') OR ($3='snack' AND lower(f.name) ~ 'snack'))))
 LIMIT 1`,[org,student,type,dates]);
 return Boolean(row);
}
async function account(c:SchoolDb,org:string,code:string,type:string){
 return one<any>(c,'SELECT id FROM finance_accounts WHERE organisation_id=$1 AND code=$2 AND account_type=$3 AND is_active=true',[org,code,type]);
}
export async function recordVendorCost(c:SchoolDb,o:any,post:D['postFinanceJournal']){
 if(!o.vendor_id||!Number(o.vendor_cost_minor))return;
 const cost=await account(c,o.organisation_id,'5900','expense'),payable=await account(c,o.organisation_id,'2000','liability');
 await post(c,{organisationId:o.organisation_id,description:'Canteen vendor cost: '+o.meal_name,sourceType:'canteen_vendor_cost',sourceId:o.id,lines:[{accountId:cost.id,debit:o.vendor_cost_minor/100},{accountId:payable.id,credit:o.vendor_cost_minor/100}]});
}
export async function registerCanteenOperations(app:FastifyInstance,d:D){
 const {db,config,guardianAuth,ensureGuardianStudent,audit,postFinanceJournal,notify}=d;
 const staff=(r:any,cap:string)=>(d.staffAuthorize||authorize)(r,db,config,cap);
 async function gateway(path:string,body?:any){
  if(!config.PAYSTACK_SECRET_KEY)throw fail(503,'Paystack is not configured');
  const res=await fetch('https://api.paystack.co'+path,{method:body?'POST':'GET',headers:{authorization:'Bearer '+config.PAYSTACK_SECRET_KEY,'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(15000)});
  const value:any=await res.json().catch(()=>null);
  if(!res.ok||!value?.status||!value.data)throw fail(502,'Refund provider confirmation unavailable; check the existing refund reference before retrying');
  return value.data;
 }
 app.get('/api/canteen/fee-coverage',async r=>{
  const a=await staff(r,'canteen.menu.manage');
  return (await db.query(`SELECT f.id,f.name,y.name academic_year,t.name term_name,COALESCE((SELECT array_agg(c.meal_type) FROM canteen_fee_coverage c WHERE c.organisation_id=f.organisation_id AND c.fee_item_id=f.id),'{}') meal_types FROM fee_items f JOIN academic_years y ON y.id=f.academic_year_id LEFT JOIN terms t ON t.id=f.term_id WHERE f.organisation_id=$1 ORDER BY f.name`,[a.core.organisation_id])).rows;
 });
 app.put('/api/canteen/fee-coverage/:id',async r=>{
  const a=await staff(r,'canteen.menu.manage'),p=z.object({id}).parse(r.params),b=z.object({mealTypes:z.array(meal).min(1).max(3)}).parse(r.body);
  return tx(db,async c=>{
   if(!await maybeOne(c,'SELECT id FROM fee_items WHERE organisation_id=$1 AND id=$2 FOR UPDATE',[a.core.organisation_id,p.id]))throw fail(404,'Fee not found');
   await c.query('DELETE FROM canteen_fee_coverage WHERE organisation_id=$1 AND fee_item_id=$2',[a.core.organisation_id,p.id]);
   for(const t of new Set(b.mealTypes))await c.query('INSERT INTO canteen_fee_coverage VALUES($1,$2,$3)',[a.core.organisation_id,p.id,t]);
   await audit(a.core.organisation_id,a.core.id,'canteen.coverage.updated','fee_item',p.id,b,c);return {ok:true};
  });
 });
 app.get('/api/canteen/inventory',async r=>{
  const a=await staff(r,'canteen.inventory.manage');return (await db.query('SELECT *,quantity<=reorder_level low_stock FROM canteen_inventory WHERE organisation_id=$1 ORDER BY name',[a.core.organisation_id])).rows;
 });
 app.post('/api/canteen/inventory',async r=>{
  const a=await staff(r,'canteen.inventory.manage'),b=z.object({name:z.string().trim().min(1).max(120),unit:z.string().trim().min(1).max(30),reorderLevel:z.number().min(0).max(1000000)}).parse(r.body);
  const o=await one<any>(db,'INSERT INTO canteen_inventory(organisation_id,name,unit,reorder_level) VALUES($1,$2,$3,$4) RETURNING *',[a.core.organisation_id,b.name,b.unit,b.reorderLevel]);await audit(a.core.organisation_id,a.core.id,'canteen.inventory.created','canteen_inventory',o.id);return o;
 });
 app.post('/api/canteen/inventory/:id/movement',async r=>{
  const a=await staff(r,'canteen.inventory.manage'),p=z.object({id}).parse(r.params),b=z.object({delta:z.number().min(-1000000).max(1000000).refine(x=>Math.abs(x)>=.001&&Math.abs(x*1000-Math.round(x*1000))<.000001),reason:z.string().trim().min(3).max(300)}).parse(r.body);
  return tx(db,async c=>{
   const o=await maybeOne<any>(c,'UPDATE canteen_inventory SET quantity=quantity+$1 WHERE organisation_id=$2 AND id=$3 AND quantity+$1>=0 RETURNING *',[b.delta,a.core.organisation_id,p.id]);
   if(!o)throw fail(409,'Stock item not found or insufficient stock');
   await c.query('INSERT INTO canteen_stock_movements(organisation_id,inventory_id,delta,reason,actor_id) VALUES($1,$2,$3,$4,$5)',[a.core.organisation_id,p.id,b.delta,b.reason,a.core.id]);return o;
  });
 });
 app.post('/api/parent/students/:id/canteen/subscriptions',async r=>{
  const g=await guardianAuth(r),p=z.object({id}).parse(r.params),b=z.object({mealType:meal,startsOn:date,endsOn:date}).parse(r.body);
  const s=await ensureGuardianStudent(g.guardian_id,p.id);if(s.organisation_id!==g.organisation_id)throw fail(403,'Student school mismatch');
  if(b.startsOn<day(new Date())||b.endsOn<b.startsOn||(Date.parse(b.endsOn)-Date.parse(b.startsOn))/86400000>90)throw fail(400,'Choose a future plan of at most 91 days');
  return tx(db,async c=>{
   await c.query('SELECT id FROM students WHERE organisation_id=$1 AND id=$2 FOR UPDATE',[g.organisation_id,p.id]);
   if(await maybeOne(c,'SELECT id FROM canteen_subscriptions WHERE organisation_id=$1 AND student_id=$2 AND meal_type=$3 AND active=true AND starts_on<=$5 AND ends_on>=$4 LIMIT 1',[g.organisation_id,p.id,b.mealType,b.startsOn,b.endsOn]))throw fail(409,'A meal plan already overlaps those dates');
   return one<any>(c,'INSERT INTO canteen_subscriptions(organisation_id,student_id,guardian_id,meal_type,starts_on,ends_on) VALUES($1,$2,$3,$4,$5,$6) RETURNING *',[g.organisation_id,p.id,g.guardian_id,b.mealType,b.startsOn,b.endsOn]);
  });
 });
 app.post('/api/parent/canteen/subscriptions/:id/cancel',async r=>{
  const g=await guardianAuth(r),p=z.object({id}).parse(r.params);
  const o=await maybeOne<any>(db,'UPDATE canteen_subscriptions SET active=false WHERE organisation_id=$1 AND guardian_id=$2 AND id=$3 RETURNING id',[g.organisation_id,g.guardian_id,p.id]);
  if(!o)throw fail(404,'Meal plan not found');return o;
 });
 app.get('/api/canteen/vendors',async r=>{
  const a=await (d.staffAuthorize||authorize)(r,db,config);if(a.role!=='school_admin'){const caps=await effectiveCapabilities(db,a.core.organisation_id,a.role);if(!caps.some(k=>k==='canteen.menu.manage'||k==='canteen.finance.manage'))throw fail(403,'Canteen vendor access required')};return (await db.query(`SELECT v.*,COALESCE((SELECT sum(o.vendor_cost_minor) FROM canteen_orders o WHERE o.organisation_id=v.organisation_id AND o.vendor_id=v.id AND o.status='collected' AND o.settlement_id IS NULL),0) due_minor FROM canteen_vendors v WHERE v.organisation_id=$1 ORDER BY v.name`,[a.core.organisation_id])).rows;
 });
 app.post('/api/canteen/vendors',async r=>{
  const a=await staff(r,'canteen.finance.manage'),b=z.object({name:z.string().trim().min(1).max(120)}).parse(r.body);
  return one<any>(db,'INSERT INTO canteen_vendors(organisation_id,name) VALUES($1,$2) RETURNING *',[a.core.organisation_id,b.name]);
 });
 app.post('/api/canteen/vendors/:id/settle',async r=>{
  const a=await staff(r,'canteen.finance.manage'),p=z.object({id}).parse(r.params),b=z.object({through:date,paidOn:date,paymentReference:z.string().trim().min(4).max(150)}).parse(r.body);
  if(b.paidOn>day(new Date())||b.through>b.paidOn)throw fail(400,'Enter a valid completed payment date');
  // Records an independently completed bank transfer; never initiates a transfer.
  return tx(db,async c=>{
   if(!await maybeOne(c,'SELECT id FROM canteen_vendors WHERE organisation_id=$1 AND id=$2 FOR UPDATE',[a.core.organisation_id,p.id]))throw fail(404,'Vendor not found');
   const orders=(await c.query("SELECT id,vendor_cost_minor,currency FROM canteen_orders WHERE organisation_id=$1 AND vendor_id=$2 AND status='collected' AND settlement_id IS NULL AND serve_date<=$3 AND vendor_cost_minor>0 FOR UPDATE",[a.core.organisation_id,p.id,b.through])).rows;
   const total=orders.reduce((s:number,o:any)=>s+Number(o.vendor_cost_minor),0);
   if(!total||new Set(orders.map((o:any)=>o.currency)).size!==1)throw fail(409,'No eligible same-currency vendor balance');
   const o=await one<any>(c,'INSERT INTO canteen_vendor_settlements(organisation_id,vendor_id,amount_minor,currency,payment_reference,paid_on,actor_id) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING *',[a.core.organisation_id,p.id,total,orders[0].currency,b.paymentReference,b.paidOn,a.core.id]);
   const payable=await account(c,a.core.organisation_id,'2000','liability'),bank=await account(c,a.core.organisation_id,'1010','asset');
   await postFinanceJournal(c,{organisationId:a.core.organisation_id,entryDate:b.paidOn,description:'Canteen vendor settlement',sourceType:'canteen_vendor_settlement',sourceId:o.id,reference:b.paymentReference,actorOsUserId:a.core.id,lines:[{accountId:payable.id,debit:total/100},{accountId:bank.id,credit:total/100}]});
   for(const row of orders)await c.query('UPDATE canteen_orders SET settlement_id=$1 WHERE id=$2',[o.id,row.id]);
   await audit(a.core.organisation_id,a.core.id,'canteen.vendor.settled','canteen_vendor_settlement',o.id,b,c);return o;
  });
 });
 async function reconcileRefund(o:any){
  if(!o.refund_provider_id)throw fail(409,'Refund is awaiting provider ID; finance must reconcile with the provider before any retry');
  const v=await gateway('/refund/'+encodeURIComponent(o.refund_provider_id));
  if(String(v.id)!==String(o.refund_provider_id)||Number(v.amount)!==Number(o.price_minor)||v.currency!==o.currency||String(v.transaction?.id??v.transaction)!==String(o.provider_transaction_id))throw fail(409,'Refund confirmation mismatch; contact finance');
  if(v.status!=='processed')return {status:'refund_pending',providerStatus:v.status,reference:o.refund_reference};
  return tx(db,async c=>{
   const locked=await one<any>(c,'SELECT * FROM canteen_orders WHERE id=$1 FOR UPDATE',[o.id]);
   if(locked.status==='refunded')return {status:'refunded'};
   if(locked.status!=='refund_pending')throw fail(409,'Order is not awaiting refund');
   const income=await account(c,o.organisation_id,'4205','income'),clearing=await account(c,o.organisation_id,o.provider_channel==='mobile_money'?'1020':o.provider_channel==='card'?'1030':'1010','asset');
   await postFinanceJournal(c,{organisationId:o.organisation_id,description:'Canteen refund: '+o.meal_name,sourceType:'canteen_refund',sourceId:o.id,reference:o.refund_reference,lines:[{accountId:income.id,debit:o.price_minor/100},{accountId:clearing.id,credit:o.price_minor/100}]});
   await c.query("UPDATE canteen_orders SET status='refunded',refunded_at=now() WHERE id=$1",[o.id]);
   await notify(c,o,'canteen.refunded','Canteen refund processed','The refund for '+o.meal_name+' has been confirmed by the payment provider.');
   return {status:'refunded'};
  });
 }
 app.post('/api/canteen/orders/:id/refund',async r=>{
  const a=await staff(r,'canteen.finance.manage'),p=z.object({id}).parse(r.params),b=z.object({reason:z.string().trim().min(5).max(200)}).parse(r.body);
  if(config.CANTEEN_PAYMENTS_ENABLED!==true)throw fail(503,'Canteen online refunds are awaiting activation');
  const o=await tx(db,async c=>{
   const current=await maybeOne<any>(c,'SELECT * FROM canteen_orders WHERE organisation_id=$1 AND id=$2 FOR UPDATE',[a.core.organisation_id,p.id]);
   if(!current)throw fail(404,'Order not found');
   if(current.status==='refunded')return current;
   if(!['paid','refund_pending'].includes(current.status)||!current.provider_transaction_id)throw fail(409,'Only verified, uncollected meals can be refunded');
   if(current.status==='refund_pending'){if(!current.refund_provider_id)throw fail(409,'Refund submission is uncertain or in progress. Reconcile with the provider before any retry.');return current;}
   const row=await one<any>(c,"UPDATE canteen_orders SET status='refund_pending',refund_reference=$1,refund_reason=$2,refund_requested_at=now() WHERE id=$3 RETURNING *",['rx-canteen-refund-'+p.id,b.reason,p.id]);
   await audit(a.core.organisation_id,a.core.id,'canteen.refund.requested','canteen_order',p.id,b,c);return row;
  });
  if(o.status==='refunded')return {status:'refunded'};
  if(!o.refund_provider_id){
   const v=await gateway('/refund',{transaction:o.provider_payment_reference||o.reference,amount:o.price_minor,currency:o.currency,reference:o.refund_reference,merchant_note:o.refund_reason});
   if(!v.id)throw fail(502,'Refund ID not returned; reconcile with provider before retry');
   o.refund_provider_id=String(v.id);
   await db.query('UPDATE canteen_orders SET refund_provider_id=$1 WHERE id=$2',[o.refund_provider_id,o.id]);
  }
  return reconcileRefund(o);
 });
 app.post('/api/canteen/orders/:id/refund/status',async r=>{
  const a=await staff(r,'canteen.finance.manage'),p=z.object({id}).parse(r.params);
  const o=await maybeOne<any>(db,"SELECT * FROM canteen_orders WHERE organisation_id=$1 AND id=$2 AND status IN ('refund_pending','refunded')",[a.core.organisation_id,p.id]);
  if(!o)throw fail(404,'Refund not found');if(o.status==='refunded')return {status:'refunded'};return reconcileRefund(o);
 });
 async function report(org:string,from:string,to:string){
  if(to<from||(Date.parse(to)-Date.parse(from))/86400000>366)throw fail(400,'Choose a period up to 367 days');
  const params=[org,from,to];
  const rows=(await db.query(`SELECT o.id,o.serve_date,o.meal_name,o.status,o.currency,o.price_minor,o.vendor_cost_minor,o.paid_at,o.collected_at,o.refunded_at,o.reference,s.admission_no,s.first_name,s.last_name,v.name vendor FROM canteen_orders o JOIN students s ON s.id=o.student_id AND s.organisation_id=o.organisation_id LEFT JOIN canteen_vendors v ON v.id=o.vendor_id AND v.organisation_id=o.organisation_id WHERE o.organisation_id=$1 AND o.serve_date BETWEEN $2 AND $3 ORDER BY o.serve_date,o.meal_name,s.last_name`,params)).rows;
  const daily=(await db.query(`SELECT serve_date,currency,count(*)::int orders,count(*) FILTER(WHERE status='collected')::int collected,count(*) FILTER(WHERE status='paid')::int awaiting_collection,COALESCE(sum(price_minor) FILTER(WHERE paid_at IS NOT NULL),0) gross_minor,COALESCE(sum(price_minor) FILTER(WHERE status='refunded'),0) refund_minor,COALESCE(sum(price_minor) FILTER(WHERE status='refund_pending'),0) pending_refund_minor,COALESCE(sum(vendor_cost_minor) FILTER(WHERE status='collected'),0) vendor_cost_minor FROM canteen_orders WHERE organisation_id=$1 AND serve_date BETWEEN $2 AND $3 GROUP BY serve_date,currency ORDER BY serve_date`,params)).rows;
  return {rows,daily};
 }
 const reportQuery=z.object({from:date,to:date});
 app.get('/api/canteen/reports',async r=>{const a=await staff(r,'canteen.orders.view'),q=reportQuery.parse(r.query);return report(a.core.organisation_id,q.from,q.to)});
 app.get('/api/canteen/reports.xlsx',async(r,reply)=>{
  const a=await staff(r,'canteen.orders.view'),q=reportQuery.parse(r.query),data=await report(a.core.organisation_id,q.from,q.to);
  const wb=new ExcelJS.Workbook();
  const sheet=wb.addWorksheet('Meal orders',{views:[{state:'frozen',ySplit:1}]});
  sheet.columns=[{header:'Serving date',key:'serve_date',width:16},{header:'Student ID',key:'admission_no',width:20},{header:'Student',key:'student',width:30},{header:'Meal',key:'meal_name',width:30},{header:'Status',key:'status',width:18},{header:'Currency',key:'currency',width:12},{header:'Amount',key:'amount',width:14},{header:'Vendor',key:'vendor',width:24},{header:'Reference',key:'reference',width:44}];
  for(const r of data.rows)sheet.addRow({...r,serve_date:day(r.serve_date),student:r.first_name+' '+r.last_name,amount:r.price_minor/100});
  sheet.getColumn('amount').numFmt='#,##0.00';sheet.getRow(1).font={bold:true};sheet.autoFilter='A1:I1';
  const summary=wb.addWorksheet('Daily summary',{views:[{state:'frozen',ySplit:1}]});
  summary.columns=['Date','Currency','Orders','Collected','Awaiting collection','Gross sales','Refunded','Pending refunds','Net sales','Vendor costs'].map(header=>({header,width:21}));
  for(const r of data.daily)summary.addRow([day(r.serve_date),r.currency,r.orders,r.collected,r.awaiting_collection,Number(r.gross_minor)/100,Number(r.refund_minor)/100,Number(r.pending_refund_minor)/100,(Number(r.gross_minor)-Number(r.refund_minor))/100,Number(r.vendor_cost_minor)/100]);
  summary.getRow(1).font={bold:true};for(let i=6;i<=10;i++)summary.getColumn(i).numFmt='#,##0.00';
  const bytes=await wb.xlsx.writeBuffer();
  return reply.header('content-disposition','attachment; filename="canteen-report-'+q.from+'-'+q.to+'.xlsx"').type('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet').send(Buffer.from(bytes as any));
 });
}
