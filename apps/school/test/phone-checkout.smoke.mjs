import test from 'node:test';
import assert from 'node:assert/strict';
import {initializePaystack,verifyPaystack} from '../dist/providers.js';

const checkout = {
  amount: 12.05, currency: 'GHS', channels: ['mobile_money'],
  reference: 'MO-STUDENT-0042-9215b534a6a163bc489f',
  metadata: { schoolPaymentIntentId: 'fee-intent' },
  callbackUrl: 'https://school.example.org/payment/callback'
};
function intercept(t,host='checkout.paystack.com',mismatch=false) {
  const sent=[];
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    assert.equal(url,'https://api.paystack.co/transaction/initialize');
    const body=JSON.parse(options.body);
    sent.push(body);
    return Response.json({status:true,data:{
      reference:mismatch?'different':body.reference,
      authorization_url:'https://'+host+'/one', access_code:'one'
    }});
  });
  return sent;
}
const start=patch=>initializePaystack({PAYSTACK_SECRET_KEY:'mock-only'},{...checkout,...patch});

test('a guardian can start MoMo checkout with no email and the receipt stays tied to the intent',async t=>{
  const sent=intercept(t);
  const result=await start({email:null});
  assert.equal(result.reference,checkout.reference);
  assert.equal(result.authorizationUrl,'https://checkout.paystack.com/one');
  assert.deepEqual(sent[0],{
    email:sent[0].email,amount:'1205',currency:'GHS',reference:checkout.reference,
    channels:checkout.channels,metadata:checkout.metadata,callback_url:checkout.callbackUrl
  });
  assert.match(sent[0].email,/^checkout-[a-f0-9]{32}@revolt-x-school\.onrender\.com$/);
});

test('blank and invalid contact data use an opaque checkout address scoped to the reference',async t=>{
  const sent=intercept(t);
  for(const email of [undefined,null,'  ','no address','233550000000'])await start({email});
  assert.equal(new Set(sent.map(x=>x.email)).size,1);
  assert.doesNotMatch(sent[0].email,/STUDENT|233550000000/);
  await start({reference:'MO-SECOND-cc68913d5d5b345bfa4f'});
  assert.notEqual(sent.at(-1).email,sent[0].email);
});

test('a saved guardian address still goes to Paystack and card checkout is supported',async t=>{
  const sent=intercept(t,'checkout.paystack.co');
  await start({email:' guardian+fees@example.org ',channels:['card']});
  assert.equal(sent[0].email,'guardian+fees@example.org');
  assert.deepEqual(sent[0].channels,['card']);
});

test('checkout cannot redirect to another host',async t=>{
  intercept(t,'checkout.paystack.com.example.org');
  await assert.rejects(start({}),/valid checkout/);
});

test('checkout cannot continue with another payment reference',async t=>{
  intercept(t,'checkout.paystack.co',true);
  await assert.rejects(start({}),/valid checkout/);
});

test('a sandbox checkout does not use the guardian inbox',async t=>{
  const sent=intercept(t);
  await initializePaystack({PAYSTACK_SECRET_KEY:'sk_test_mock'},{...checkout,email:'guardian@example.org'});
  assert.match(sent[0].email,/^checkout-/);
});

test('both the Paystack environment and the verification response isolate test money',async t=>{
  let domain='test';
  t.mock.method(globalThis,'fetch',async()=>Response.json({status:true,data:{domain,status:'success',reference:checkout.reference}}));
  const check=key=>verifyPaystack({PAYSTACK_SECRET_KEY:key},checkout.reference);
  assert.equal((await check('mock')).testMode,true);
  domain='live';
  assert.equal((await check('sk_test_mock')).testMode,true);
  assert.equal((await check('mock')).testMode,false);
});
