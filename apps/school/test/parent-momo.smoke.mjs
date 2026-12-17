import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source=readFileSync(new URL('../dist/server.js',import.meta.url),'utf8');
function section(from,to){
  const start=source.indexOf(from),end=source.indexOf(to,start+1);
  assert.ok(start>=0&&end>start);
  return source.slice(start,end);
}
function setup(){
  const intent={id:'i',student_id:'B',organisation_id:'school',student_fee_id:'tuition',method:'mobile_money',amount:'25.50',currency:'GHS',status:'pending',initiated_by_type:'guardian',payment_request_id:'instruction'};
  const verified={status:'success',amount:25.50,currency:'GHS',channel:'mobile_money',reference:'ref',raw:{reference:'ref',amount:2550}};
  const log=[];
  const db={query:async(sql,args)=>{
    if(sql.includes('FOR UPDATE OF sf'))return {rows:[{id:'tuition',balance:30}]};
    if(sql.includes('UPDATE fee_payment_requests'))log.push(['request',args[0]]);
    if(sql.includes('UPDATE payment_intents'))intent.status=args[0];
    return {rows:[]};
  }};
  const context={db,config:{},maybeOne:async()=>({...intent}),verifyPaystack:async()=>verified,
    tx:async(_,fn)=>fn(db),notifyOnlinePaymentReceipt:async()=>{},updateStudentFeeStatus:async()=>{},
    postStudentPaymentLedger:async(_,id)=>log.push(['journal',id]),
    fail:(status,message)=>new Error(message),
    one:async(_,sql,args)=>{
      if(sql.includes('INSERT INTO payments')){log.push(['payment',...args.slice(1,6)]);return {id:'receipt'}}
      if(sql.includes('UPDATE payment_intents')){
        if(sql.includes("status='cancelled'")){intent.status='cancelled';intent.provider_payload=JSON.parse(args[0]);}
        else intent.status='success';
      }
      return {...intent};
    }};
  const run=runInNewContext(section('function normalizedPaystackPaymentMethod','async function notifyOnlinePaymentReceipt')+section('async function settleOnlinePayment(','async function settleOnlinePaymentEventually')+';settleOnlinePayment',context);
  return {run:()=>run('ref'),verified,log};
}
test('a repeated MoMo confirmation posts one payment, one journal and closes the instruction',async()=>{
  const {run,log}=setup();
  await run();await run();
  assert.deepEqual(log,[['payment','B','tuition',25.5,'mobile_money','ref'],['journal','receipt'],['request','instruction']]);
});
for(const status of ['failed','pending']){
  test(status+' does not post a payment',async()=>{
    const {run,verified,log}=setup();verified.status=status;
    assert.equal((await run()).status,status);assert.deepEqual(log,[]);
  });
}
for(const change of [{currency:'USD'},{channel:'card'},{raw:{reference:'other',amount:2550}},{raw:{reference:'ref',amount:2500}}]){
  test('reject mismatched '+JSON.stringify(change),async()=>{
    const {run,verified,log}=setup();Object.assign(verified,change);
    await assert.rejects(run(),/did not match/);assert.deepEqual(log,[]);
  });
}

test('repeated simulated MoMo success is displayed separately and never posts or closes the fee',async()=>{
  const {run,verified,log}=setup();
  verified.testMode=true;
  for(let i=0;i<2;i++){
    const result=await run();
    assert.equal(result.status,'test_completed');
    assert.equal(result.provider_payload.schoolSimulation,true);
  }
  assert.deepEqual(log,[]);
});
