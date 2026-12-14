import type {FastifyInstance} from 'fastify';
import type {SchoolDb} from './db.js';
import type {SchoolConfig} from './config.js';
import {maybeOne,one,tx} from './db.js';
import {authorize} from './auth.js';
import {initializePaystack,verifyPaystack} from './providers.js';
import {createHash,createHmac,randomBytes,timingSafeEqual} from 'node:crypto';
import {z} from 'zod';
import {schoolRecordId} from './record-id.js';
import {registerCanteenOperations,coveredMeal,recordVendorCost} from './canteen-operations.js';

type Dependencies={staffAuthorize?:typeof authorize;db:SchoolDb;config:SchoolConfig;guardianAuth:(r:any)=>Promise<any>;ensureGuardianStudent:(g:string,s:string)=>Promise<any>;audit:(...args:any[])=>Promise<any>;postFinanceJournal:(...args:any[])=>Promise<any>};
const fail=(statusCode:number,message:string)=>Object.assign(new Error(message),{statusCode});
const id=schoolRecordId;
const day=z.iso.date();
const today=()=>new Date().toISOString().slice(0,10);
const hash=(s:string)=>createHash('sha256').update(s).digest('hex');
const collectionCode=(secret:string,reference:string)=>createHmac('sha256',secret).update('canteen:'+reference).digest('hex').slice(0,12).toUpperCase();
const menuInput=z.object({name:z.string().trim().min(1).max(120),description:z.string().max(1000).default(''),allergens:z.string().max(500).default(''),mealType:z.enum(['breakfast','lunch','snack']),serveDate:day,priceMinor:z.number().int().min(1).max(1000000),portionCapacity:z.number().int().min(1).max(10000).default(100),vendorId:id.optional(),vendorCostMinor:z.number().int().min(0).default(0)});
const referenceSchema=z.string().regex(/^canteen-[a-f0-9]{32}$/);
export async function registerCanteen(app:FastifyInstance,d:Dependencies){
 const {db,config,guardianAuth,ensureGuardianStudent,audit,postFinanceJournal}=d;
 // First release: school-operated optional purchases. Existing permission management is reused.
 async function staff(r:any,cap:string){return (d.staffAuthorize||authorize)(r,db,config,cap)}
 async function manager(r:any){const a=await staff(r,'canteen.menu.manage');return a}
 function secret(){if(!config.PAYSTACK_SECRET_KEY)throw fail(503,'Canteen checkout is not configured');return config.PAYSTACK_SECRET_KEY}
 async function notify(client:SchoolDb,o:any,event:string,subject:string,body:string,actor?:string){
  const g=await maybeOne<any>(client,'SELECT id,first_name,last_name,email,phone FROM guardians WHERE organisation_id=$1 AND id=$2',[o.organisation_id,o.guardian_id]);
  if(!g)return;
  await client.query('INSERT INTO guardian_notifications(organisation_id,guardian_id,event_key,subject,body,related_type,related_id) VALUES($1,$2,$3,$4,$5,$6,$7) ON CONFLICT DO NOTHING',[o.organisation_id,g.id,event,subject,body,'canteen_order',o.id]);
  const rules=(await client.query('SELECT channel,enabled FROM notification_rules WHERE organisation_id=$1 AND event_key=$2',[o.organisation_id,event])).rows;
  for(const channel of ['email','sms']){
   const address=channel==='email'?g.email:g.phone;
   if(!address||rules.some((r:any)=>r.channel===channel&&!r.enabled))continue;
   await client.query("INSERT INTO communication_outbox(organisation_id,channel,recipient_name,recipient_address,subject,body,template_key,related_type,related_id,status,created_by_os_user_id,next_attempt_at) VALUES($1,$2,$3,$4,$5,$6,$7,'canteen_order',$8,'queued',$9,now())",[o.organisation_id,channel,g.first_name+' '+g.last_name,address,subject,body,event,o.id,actor??null]);
  }
 }
 async function settle(reference:string){
  const order=await maybeOne<any>(db,'SELECT * FROM canteen_orders WHERE reference=$1',[reference]);
  if(!order)throw fail(404,'Canteen order not found');
  if(['paid','collected','refund_pending','refunded'].includes(order.status))return order;
  const v=await verifyPaystack(config,reference);
  if(v.status!=='success')return order;
  if(v.reference!==reference||Math.round(v.amount*100)!==order.price_minor||v.currency!==order.currency)throw fail(409,'Payment verification mismatch; contact school finance');
  return tx(db,async c=>{
   const o=await one<any>(c,'SELECT * FROM canteen_orders WHERE id=$1 FOR UPDATE',[order.id]);
   if(['paid','collected','refund_pending','refunded'].includes(o.status))return o;
   // Use an independently identifiable canteen income account and existing clearing accounts.
   await c.query("INSERT INTO finance_accounts(organisation_id,code,name,account_type,subtype,is_cash_account,is_system) VALUES($1,'4205','Canteen Sales Income','income','other_income',false,true) ON CONFLICT(organisation_id,code) DO NOTHING",[o.organisation_id]);
   const debitCode=v.channel==='mobile_money'?'1020':v.channel==='card'?'1030':'1010';
   const debit=await one<any>(c,"SELECT id FROM finance_accounts WHERE organisation_id=$1 AND code=$2 AND account_type='asset' AND is_active=true",[o.organisation_id,debitCode]);
   const credit=await one<any>(c,"SELECT id FROM finance_accounts WHERE organisation_id=$1 AND code='4205' AND name='Canteen Sales Income' AND account_type='income' AND is_active=true",[o.organisation_id]);
   await postFinanceJournal(c,{organisationId:o.organisation_id,description:'Canteen purchase: '+o.meal_name,sourceType:'canteen_order',sourceId:o.id,reference,lines:[{accountId:debit.id,debit:o.price_minor/100},{accountId:credit.id,credit:o.price_minor/100}]});
   const updated=await one<any>(c,"UPDATE canteen_orders SET status='paid',paid_at=now(),provider_transaction_id=$2,provider_channel=$3 WHERE id=$1 RETURNING *",[o.id,String(v.raw?.id||''),v.channel]);
   await notify(c,o,'canteen.payment_confirmed','Canteen payment received','Payment received for '+o.meal_name+' on '+String(o.serve_date instanceof Date?o.serve_date.toISOString().slice(0,10):o.serve_date)+'. Open the parent portal for the collection code.');
   return updated;
  });
 }
 function publicOrder(o:any){return {id:o.id,meal_name:o.meal_name,serve_date:o.serve_date,price_minor:o.price_minor,currency:o.currency,reference:o.reference,status:o.status,paid_at:o.paid_at,collected_at:o.collected_at,refunded_at:o.refunded_at,refund_reason:o.refund_reason,authorization_url:o.status==='pending'?o.authorization_url:null,collection_code:o.status==='paid'?collectionCode(secret(),o.reference):null}}
 app.get('/api/canteen/menu',async r=>{
  const a=await staff(r,'canteen.menu.manage');return (await db.query('SELECT * FROM canteen_menu_items WHERE organisation_id=$1 ORDER BY serve_date DESC,meal_type,name LIMIT 500',[a.core.organisation_id])).rows;
 });
 app.post('/api/canteen/menu',async(r,reply)=>{
  const a=await manager(r),b=menuInput.parse(r.body);
  if(b.serveDate<today())throw fail(400,'Select today or a future date');
  if(b.vendorCostMinor>b.priceMinor||(!b.vendorId&&b.vendorCostMinor))throw fail(400,'Vendor cost requires a vendor and cannot exceed the selling price');
  if(b.vendorId&&!await maybeOne(db,'SELECT id FROM canteen_vendors WHERE organisation_id=$1 AND id=$2 AND active=true',[a.core.organisation_id,b.vendorId]))throw fail(404,'Vendor not found');
  const o=await one<any>(db,'INSERT INTO canteen_menu_items(organisation_id,name,description,allergens,meal_type,serve_date,price_minor,created_by,portion_capacity,vendor_id,vendor_cost_minor) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *',[a.core.organisation_id,b.name,b.description,b.allergens,b.mealType,b.serveDate,b.priceMinor,a.core.id,b.portionCapacity,b.vendorId??null,b.vendorCostMinor]);
  await audit(a.core.organisation_id,a.core.id,'canteen.menu.created','canteen_menu',o.id);return reply.code(201).send(o);
 });
 app.post('/api/canteen/menu/:id/publish',async r=>{
  const a=await manager(r),p=z.object({id}).parse(r.params);
  return tx(db,async c=>{
   const o=await maybeOne<any>(c,'SELECT * FROM canteen_menu_items WHERE id=$1 AND organisation_id=$2 FOR UPDATE',[p.id,a.core.organisation_id]);
   if(!o)throw fail(404,'Menu item not found');
   if(o.published)return o;
   const updated=await one<any>(c,'UPDATE canteen_menu_items SET published=true WHERE id=$1 RETURNING *',[p.id]);
   await c.query("INSERT INTO guardian_notifications(organisation_id,guardian_id,event_key,subject,body,related_type,related_id) SELECT DISTINCT g.organisation_id,g.id,'canteen.menu_published','New canteen menu','A new optional meal is available in your parent portal.','canteen_menu',$2 FROM guardians g JOIN student_guardians sg ON sg.guardian_id=g.id JOIN students s ON s.id=sg.student_id AND s.organisation_id=g.organisation_id WHERE g.organisation_id=$1 ON CONFLICT DO NOTHING",[a.core.organisation_id,p.id]);
   await audit(a.core.organisation_id,a.core.id,'canteen.menu.published','canteen_menu',p.id,{},c);return updated;
  });
 });
 app.get('/api/parent/students/:id/canteen',async r=>{
  const g=await guardianAuth(r),p=z.object({id}).parse(r.params);
  const s=await ensureGuardianStudent(g.guardian_id,p.id);if(s.organisation_id!==g.organisation_id)throw fail(403,'Student school mismatch');
  const menu=(await db.query('SELECT m.id,m.name,m.description,m.allergens,m.meal_type,m.serve_date,m.price_minor, GREATEST(0,m.portion_capacity-(SELECT count(*) FROM canteen_orders o WHERE o.menu_id=m.id AND o.organisation_id=m.organisation_id AND o.status IN (\'pending\',\'paid\',\'collected\',\'refund_pending\'))) AS available FROM canteen_menu_items m WHERE m.organisation_id=$1 AND m.published=true AND m.serve_date>=current_date ORDER BY m.serve_date,m.meal_type,m.name LIMIT 250',[g.organisation_id])).rows;
  const orders=(await db.query('SELECT * FROM canteen_orders WHERE organisation_id=$1 AND student_id=$2 AND guardian_id=$3 ORDER BY created_at DESC LIMIT 100',[g.organisation_id,p.id,g.guardian_id])).rows.map(publicOrder);
  for(const m of menu)m.covered=await coveredMeal(db,g.organisation_id,p.id,m.meal_type,m.serve_date);
  const subscriptions=(await db.query('SELECT * FROM canteen_subscriptions WHERE organisation_id=$1 AND student_id=$2 AND guardian_id=$3 ORDER BY created_at DESC LIMIT 50',[g.organisation_id,p.id,g.guardian_id])).rows;
  return {menu,orders,subscriptions,currency:config.PAYSTACK_CURRENCY};
 });
 app.post('/api/parent/students/:id/canteen/orders',async(r,reply)=>{
  const g=await guardianAuth(r),p=z.object({id}).parse(r.params),b=z.object({menuId:id,mobile:z.boolean().default(false)}).parse(r.body);
  const student=await ensureGuardianStudent(g.guardian_id,p.id);if(student.organisation_id!==g.organisation_id)throw fail(403,'Student school mismatch');
  if(!g.email)throw fail(409,'A guardian email address is required for online payment');secret();
  const reference='canteen-'+randomBytes(16).toString('hex');
  const o=await tx(db,async c=>{
   const m=await maybeOne<any>(c,'SELECT * FROM canteen_menu_items WHERE organisation_id=$1 AND id=$2 AND published=true AND serve_date>=current_date FOR UPDATE',[g.organisation_id,b.menuId]);
   if(!m)throw fail(404,'Meal not available');
   if(await coveredMeal(c,g.organisation_id,p.id,m.meal_type,m.serve_date))throw fail(409,'This meal is covered by an existing school feeding charge. Contact the school before making another payment.');
   const old=await maybeOne<any>(c,"SELECT * FROM canteen_orders WHERE organisation_id=$1 AND student_id=$2 AND menu_id=$3 AND status IN ('pending','paid','collected','refund_pending')",[g.organisation_id,p.id,m.id]);
   if(old){if(old.guardian_id!==g.guardian_id)throw fail(409,'This meal already has an order for the student');return old}
   const n=await one<any>(c,"SELECT count(*)::int n FROM canteen_orders WHERE organisation_id=$1 AND menu_id=$2 AND status IN ('pending','paid','collected','refund_pending')",[g.organisation_id,m.id]);
   if(n.n>=m.portion_capacity)throw fail(409,'This meal is sold out');
   return one<any>(c,'INSERT INTO canteen_orders(organisation_id,menu_id,student_id,guardian_id,meal_name,serve_date,price_minor,currency,reference,collection_hash,vendor_id,vendor_cost_minor) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *',[g.organisation_id,m.id,p.id,g.guardian_id,m.name,m.serve_date,m.price_minor,config.PAYSTACK_CURRENCY,reference,hash(collectionCode(secret(),reference)),m.vendor_id,m.vendor_cost_minor]);
  });
  if(o.reference!==reference&&(o.status!=='pending'||o.authorization_url))return reply.code(200).send(publicOrder(o));
  const checkoutReference=o.reference;
  const base=(config.PUBLIC_BASE_URL||'https://revolt-x-school.onrender.com').replace(/\/$/,'');
  try{
   const checkout=await initializePaystack(config,{email:g.email,amount:o.price_minor/100,currency:o.currency,reference:checkoutReference,channels:['mobile_money','card'],callbackUrl:base+'/canteen/payment/callback'+(b.mobile?'?mobile=1':''),metadata:{canteenOrderId:o.id}});
   if(!checkout.authorizationUrl||checkout.reference!==checkoutReference)throw fail(502,'Checkout could not be confirmed');
   const updated=await one<any>(db,'UPDATE canteen_orders SET authorization_url=$1 WHERE id=$2 RETURNING *',[checkout.authorizationUrl,o.id]);
   return reply.code(201).send(publicOrder(updated));
  }catch(error){/* Retry with the same transaction reference only; never create another charge. */throw error}
 });
 app.get('/api/parent/canteen/orders/:reference/status',async r=>{
  const g=await guardianAuth(r),p=z.object({reference:referenceSchema}).parse(r.params);
  const o=await maybeOne<any>(db,'SELECT * FROM canteen_orders WHERE reference=$1 AND organisation_id=$2 AND guardian_id=$3',[p.reference,g.organisation_id,g.guardian_id]);
  if(!o)throw fail(404,'Order not found');await ensureGuardianStudent(g.guardian_id,o.student_id);
  return publicOrder(await settle(p.reference));
 });
 app.get('/canteen/payment/callback',async(r,reply)=>{
  const q=z.object({reference:referenceSchema}).parse(r.query);
  try{await settle(q.reference)}catch(error){r.log.warn({reference:q.reference},'Canteen payment awaiting verification')}
  const school=await maybeOne<any>(db,'SELECT sp.tenant_slug FROM school_profiles sp JOIN canteen_orders o ON o.organisation_id=sp.organisation_id WHERE o.reference=$1',[q.reference]);
  const mobile=(r.query as any)?.mobile==='1';
  return reply.redirect((mobile?'/mobile/parent':'/parent')+'?canteen=1'+(school?.tenant_slug?'&school='+encodeURIComponent(school.tenant_slug):''));
 });
 app.get('/api/canteen/orders',async r=>{
  const a=await staff(r,'canteen.orders.view'),q=z.object({date:day.default(today())}).parse(r.query);
  return (await db.query('SELECT o.id,o.meal_name,o.serve_date,o.price_minor,o.currency,o.reference,o.status,o.paid_at,o.collected_at,s.first_name,s.last_name,s.admission_no FROM canteen_orders o JOIN students s ON s.id=o.student_id AND s.organisation_id=o.organisation_id WHERE o.organisation_id=$1 AND o.serve_date=$2 ORDER BY o.created_at DESC',[a.core.organisation_id,q.date])).rows;
 });
 app.post('/api/canteen/orders/:id/collect',async r=>{
  const a=await staff(r,'canteen.orders.collect'),p=z.object({id}).parse(r.params),b=z.object({code:z.string().trim().regex(/^[A-Fa-f0-9]{12}$/)}).parse(r.body);
  return tx(db,async c=>{
   const o=await maybeOne<any>(c,'SELECT o.*,s.first_name,s.last_name FROM canteen_orders o JOIN students s ON s.id=o.student_id AND s.organisation_id=o.organisation_id WHERE o.id=$1 AND o.organisation_id=$2 FOR UPDATE OF o',[p.id,a.core.organisation_id]);
   if(!o)throw fail(404,'Order not found');if(o.status!=='paid')throw fail(409,'Only a paid, uncollected meal can be served');
   if(String(o.serve_date instanceof Date?o.serve_date.toISOString().slice(0,10):o.serve_date)!==today())throw fail(409,'Meal must be collected on its serving date');
   if(!timingSafeEqual(Buffer.from(o.collection_hash,'hex'),Buffer.from(hash(b.code.toUpperCase()),'hex')))throw fail(403,'Incorrect collection code');
   const updated=await one<any>(c,"UPDATE canteen_orders SET status='collected',collected_at=now(),collected_by=$1 WHERE id=$2 RETURNING id,status,collected_at",[a.core.id,o.id]);
   await recordVendorCost(c,o,postFinanceJournal);
   await notify(c,o,'canteen.meal_collected','Meal collected',o.first_name+' '+o.last_name+' collected '+o.meal_name+' at '+new Date(updated.collected_at).toISOString().slice(0,16).replace('T',' ')+' GMT.',a.core.id);
   await audit(a.core.organisation_id,a.core.id,'canteen.meal.collected','canteen_order',o.id,{},c);
   return updated;
  });
 });
 await registerCanteenOperations(app,{...d,notify});
 return {settle};
}
