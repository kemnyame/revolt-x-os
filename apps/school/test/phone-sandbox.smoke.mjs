import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {initializePaystack} from '../dist/providers.js';

// Run with VERIFY_PAYSTACK_SANDBOX=1 and a test key. No guardian, wallet, database,
// charge or receipt. A checkout URL is requested but never visited or logged.
const key=process.env.PAYSTACK_SECRET_KEY;
if(process.env.VERIFY_PAYSTACK_SANDBOX==='1'){
  assert.ok(key?.startsWith('sk_test_'),'Sandbox checks require a Paystack test key');
  test('Paystack sandbox accepts phone-only GHS mobile money initialization',async()=>{
    const reference='QA-'+randomUUID();
    const result=await initializePaystack({PAYSTACK_SECRET_KEY:key},{
      email:null,amount:1,currency:'GHS',reference,channels:['mobile_money'],
      callbackUrl:'https://revolt-x-school.onrender.com/parent',metadata:{purpose:'checkout-validation'}
    });
    assert.ok(result.reference===reference&&result.authorizationUrl&&result.accessCode);
  });
}
