import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {z} from 'zod';
import {initializePaystack} from '../dist/providers.js';
const src=readFileSync(new URL('../dist/server.js',import.meta.url),'utf8');
function section(a,b) {
  const start=src.indexOf(a),end=src.indexOf(b,start+1);
  assert.ok(start>=0&&end>start);
  return src.slice(start,end);
}
function setup(t,opts={}){
  const routes={},out=[],db={query:async()=>({rows:[]})};
  const student={admission_no:'S42',id:'student',organisation_id:'school'};
  const parent={id:'parent',guardian_id:'parent',phone:'0550000000',organisation_id:'school',email:null};
  const cfg={PAYSTACK_SECRET_KEY:'stub',PAYSTACK_CURRENCY:'GHS'};
  const req={studentId:'student',studentFeeId:'fee',amount:28.75,method:'mobile_money'};
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    const p=JSON.parse(options.body);out.push(p);
    return Response.json({status:true,data:{authorization_url:'https://checkout.paystack.com/example',access_code:'example',reference:p.reference}});
  });
  const select=async(_,sql,args)=>{
    if(sql.includes('FROM students s JOIN student_guardians'))return args[0]===student.id&&args[1]===parent.id?student:null;
    if(sql.includes('FROM guardians g JOIN student_guardians'))return args[0]===parent.id&&args[1]===student.id?parent:null;
    if(sql.includes('FROM students WHERE'))return student;
    if(sql.includes('FROM student_fees sf'))return {balance:28.75};
    if(sql.includes('FROM fee_payment_requests'))return opts.closed?null:{id:'request',student_fee_id:'fee',amount:28.75};
    if(sql.includes('received FROM payment_intents'))return {received:opts.received??0};
    if(sql.includes('FROM payment_intents WHERE payment_request_id'))return opts.existing||null;
    if(sql.includes('INSERT INTO payment_intents'))return {id:'intent',reference:args[8]};
    if(sql.includes('UPDATE payment_intents'))return {authorization_url:args[0]};
    throw Error('Unexpected query '+sql);
  };
  const context={app:{post:(path,fn)=>{routes[path]=fn}},db,z,schoolRecordId:z.string(),
    tx:(_,fn)=>fn(db),maybeOne:select,one:select,config:cfg,fail:(status,message)=>Object.assign(new Error(message),{status}),
    authorize:async()=>({core:{organisation_id:'school',id:'staff'}}),audit:async()=>{},
    guardianAuth:async()=>parent,providerStatus:()=>({payments:{configured:true}}),
    initializePaystack,nextSystemPaymentReference:async()=> 'MO-S42-0001-b551dda41cf9b23ec118'};
  runInNewContext([
    section('function paystackChannelsForMethod(','function normalizedPaystackPaymentMethod('),
    section('async function ensureGuardianStudent(','async function studentAuth('),
    section('async function checkCheckoutBalance(',"app.get('/api/parent/students/:id/payment-requests'"),
    section("app.post('/api/parent/payment-intents'","app.get('/api/parent/payment-intents/:reference/status'")
  ].join('\n'),context);
  function start(kind,changes={}){
    const path=kind==='accountant'?'/api/payment-intents':'/api/parent/payment-intents';
    return routes[path]({body:{...req,...changes}},{code(n){assert.equal(n,opts.existing?200:201);return this},send(r){return r}});
  }
  return {start,out};
}
for(const kind of ['parent','accountant','instruction']){
  test(kind+' opens checkout for a guardian with only a phone',async t=>{
    const {start,out}=setup(t);
    const body=kind==='accountant'?{guardianId:'parent'}:kind==='instruction'?{paymentRequestId:'request'}:{};
    const result=await start(kind,body);
    assert.equal(result.authorization_url,'https://checkout.paystack.com/example');
    assert.equal(out.length,1);assert.deepEqual(out[0].channels,['mobile_money']);
    assert.equal(out[0].amount,'2875');assert.match(out[0].email,/^checkout-/);
    assert.equal(out[0].metadata.studentId,'student');
  });
}
test('phone-only checkout enforces guardian access, fee balance, request fee and remaining amount',async t=>{
  const {start,out}=setup(t);
  await assert.rejects(start('parent',{studentId:'unlinked'}),/not linked/);
  await assert.rejects(start('accountant',{guardianId:'unlinked'}),/Link a guardian/);
  await assert.rejects(start('parent',{amount:29}),/balance has changed/);
  await assert.rejects(start('accountant',{guardianId:'parent',amount:30}),/balance has changed/);
  await assert.rejects(start('parent',{paymentRequestId:'request',amount:28.76}),/exceeds the remaining request/);
  await assert.rejects(start('parent',{paymentRequestId:'request',studentFeeId:'other'}),/Fee does not match/);
  assert.equal(out.length,0);
});
test('expired, cancelled, unrelated and paid instructions cannot open a new checkout',async t=>{
  const {start,out}=setup(t,{closed:true});
  await assert.rejects(start('instruction',{paymentRequestId:'closed'}),/no longer open/);
  assert.equal(out.length,0);
});
test('a second tap reuses the pending request checkout',async t=>{
  const {start,out}=setup(t,{existing:{reference:'existing',amount:28.75,method:'mobile_money',authorization_url:'https://checkout.paystack.com/resume'}});
  const result=await start('instruction',{paymentRequestId:'request'});
  assert.equal(result.reference,'existing');assert.equal(out.length,0);
});
test('concurrent requests are held while a checkout URL is being created',async t=>{
  const {start,out}=setup(t,{existing:{reference:'existing',amount:28.75,status:'initialized'}});
  await assert.rejects(start('instruction',{paymentRequestId:'request'}),/opening/);
  assert.equal(out.length,0);
});

test('guardian may pay part of the request and no more than the unpaid remainder',async t=>{
  const {start,out}=setup(t,{received:'10.50'});
  await assert.rejects(start('parent',{paymentRequestId:'request',amount:18.26}),/remaining request/);
  await assert.rejects(start('parent',{paymentRequestId:'request',amount:0.001}));
  await assert.rejects(start('parent',{paymentRequestId:'request',amount:-1}));
  assert.equal(out.length,0);
  await start('parent',{paymentRequestId:'request',amount:9.25});
  assert.equal(out[0].amount,'925');
  await start('parent',{paymentRequestId:'request',amount:18.25});
  assert.equal(out[1].amount,'1825');
});
test('changing the amount cannot reuse a URL issued for a different amount',async t=>{
  const {start,out}=setup(t,{existing:{amount:13.50,method:'mobile_money',authorization_url:'https://checkout.paystack.com/previous'}});
  await assert.rejects(start('parent',{paymentRequestId:'request',amount:8}),/checkout is open/);
  assert.equal(out.length,0);
});
