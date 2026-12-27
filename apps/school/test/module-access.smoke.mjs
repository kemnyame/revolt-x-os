import {test} from 'node:test';
import assert from 'node:assert/strict';
import {assertAccess, checkDates, verifyRequest} from '../dist/module-access.js';
import {mobileLicenceRestriction} from '../dist/mobile-binding.js';
import {prepareDatabase} from '../dist/readiness.js';

const account=(...keys)=>({licensed:true,status:'active',modules:['school.core',...keys.map(k=>'school.'+k)]});
const denied=(licence,path,method='GET')=>assert.throws(()=>assertAccess(licence,path,method),{statusCode:403});
test('manual fee collection is independent from Paystack, accounting and payroll',()=>{
  const a=account('students','fees');
  assertAccess(a,'/api/payments','POST');
  assertAccess(a,'/api/fee-items?termId=1','GET');
  for(const url of ['/api/finance/accounts','/api/fees/payment-requests','/api/payment-intents','/api/payments/provider-status','/api/payroll/runs','/api/accounting/end-of-day'])denied(a,url);
  denied(account('staff'),'/api/hr/payroll');
  denied(account(),'/api/attendance','HEAD');
});
test('parent and student sessions honour each optional feature',()=>{
  const parent=account('students','parent_portal');
  assertAccess(parent,'/api/parent/me','GET');
  denied(parent,'/api/parent/students/:id/canteen/orders','POST');
  denied(parent,'/api/parent/students/:id/fees');
  denied(parent,'/api/parent/payment-intents','POST');
  denied(parent,'/api/student/me');
  denied(account('students','student_portal'),'/api/student/latest-report');
  denied(account('students'),'/api/teacher/report-pool');
  assertAccess(account('students','parent_portal','canteen'),'/api/parent/students/:id/canteen','GET');
});
test('core setup remains available while enrolment, approvals and reports are off',()=>{
  const a=account();
  assertAccess(a,'/api/academic-years','POST');
  assertAccess(a,'/api/school/profile','GET');
  for(const url of ['/api/enrolments','/api/approvals/summary','/api/operations-reports','/api/staff/users','/api/public/admissions/status'])denied(a,url);
  denied(account('students'),'/api/students/:id/portal-reset','POST');
  denied(account('admissions'),'/api/admissions/:id/enrol','POST');
  assertAccess(account('controls'),'/api/staff/users','GET');
  const academic=account('students','academics');
  assertAccess(academic,'/api/staff/module-memberships','GET');
  denied(academic,'/api/staff/module-memberships','POST');
});
test('paid, grace and trial deadlines stop writes at the exact boundary',()=>{
  const time=Date.parse('2026-12-01T12:30:10.456Z');
  for(const [status,key] of [['active','periodEnd'],['trial','trialEndsAt'],['grace','graceEndsAt']]){
    const a={...account('students'),status,[key]:new Date(time)};
    assert.equal(checkDates(a,time-1).licensed,true);
    const expired=checkDates(a,time);
    assert.equal(expired.status,'expired');
    assertAccess(expired,'/api/students','GET');
    denied(expired,'/api/students','POST');
    assertAccess(expired,'/api/student/logout','POST');
  }
  assert.equal(checkDates({...account(),periodEnd:'invalid'}).licensed,false);
});
test('same-request lookup never transfers one school’s rights to another',async()=>{
  const seen=[];
  const lookup=async org=>{seen.push(org);return org==='first'?account('students','fees'):account()};
  const req={url:'/api/context',routeOptions:{url:'/api/fee-items'},method:'GET'};
  await Promise.all([verifyRequest(req,'first',lookup),verifyRequest(req,'first',lookup)]);
  await assert.rejects(verifyRequest(req,'second',lookup),{statusCode:403});
  assert.deepEqual(seen,['first','second']);
});
test('only an active mobile entitlement opens the app',()=>{
  assert.equal(mobileLicenceRestriction(account('mobile')),null);
  assert.equal(mobileLicenceRestriction(account()).status,403);
  assert.equal(mobileLicenceRestriction({licensed:false,status:'verification_required'}).status,503);
});
test('service startup retries transient DB loss a bounded number of times',async()=>{
  const delays=[];
  await assert.rejects(prepareDatabase(async()=>{throw Object.assign(Error('disconnected'),{code:'08006'})},
    async ms=>{delays.push(ms)}),{code:'08006'});
  assert.deepEqual(delays,[1000,2000,4000]);
});
test('sign-in maintenance skips licence lookup, but protected requests always require it',async()=>{
  const offline=async()=>{throw Object.assign(Error('unavailable'),{statusCode:503})};
  for(const url of ['/api/context','/api/auth/change-password','/api/license']){
    const request={url,method:url.includes('change-password')?'POST':'GET'};
    await verifyRequest(request,'school',offline);
  }
  await assert.rejects(verifyRequest({url:'/api/students',method:'GET'},'school',offline),{statusCode:503});
});
