import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {initializePaystack} from '../dist/providers.js';

// Release check on the test integration only. No guardian, wallet, database,
// charge or receipt. A checkout URL is requested but never visited or logged.
const key=process.env.PAYSTACK_SECRET_KEY;
if(process.env.RENDER==='true'&&key?.startsWith('sk_test_')){
  test('Paystack sandbox accepts phone-only GHS mobile money initialization',async()=>{
    const reference='QA-'+randomUUID();
    const result=await initializePaystack({PAYSTACK_SECRET_KEY:key},{
      email:null,amount:1,currency:'GHS',reference,channels:['mobile_money'],
      callbackUrl:'https://revolt-x-school.onrender.com/parent',metadata:{purpose:'checkout-validation'}
    });
    assert.ok(result.reference===reference&&result.authorizationUrl&&result.accessCode);
  });
}
