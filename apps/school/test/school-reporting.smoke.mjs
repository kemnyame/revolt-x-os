import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import Fastify from 'fastify';
import {operationsFixture,id} from './helpers/operations-fixture.mjs';
import {z} from 'zod';
import {registerSchoolReportingRoutes} from '../dist/school-reporting.js';

const school=id(1),other=id(2),app=Fastify();
let fixture;
const db={query:(sql,params)=>fixture.db.query(sql,params)};
app.setErrorHandler((error,_req,reply)=>reply.code(error instanceof z.ZodError?400:error.statusCode||500).send({error:{message:error.message}}));
registerSchoolReportingRoutes(app,{db,requireCoreServiceRequest:request=>{if(request.headers['x-revolt-service-key']!=='test-key')throw Object.assign(new Error('Service credential required'),{statusCode:401})}});
before(async()=>{
  // Use the same migrated schema as School, including the directory and linked records.
  fixture=await operationsFixture();
  await fixture.pg.exec("SET TIME ZONE 'Pacific/Auckland'");
  await db.query(`INSERT INTO school_audit_logs(organisation_id,actor_os_user_id,resource_type,action,created_at)
    SELECT org::uuid,$3::uuid,'school_profile',action,stamp::timestamptz FROM (VALUES
    ($1,'before','2026-09-30T23:59:59Z'),($1,'start','2026-10-01T00:00:00Z'),($1,'end','2026-10-11T23:59:59Z'),($1,'after','2026-10-12T00:00:00Z'),($2,'other-school','2026-10-05T12:00:00Z')) AS events(org,action,stamp)`,[school,other,id(3)]);
});
after(async()=>{await app.close();await fixture?.pg.close()});
const logs=query=>app.inject({url:'/api/internal/admin-activity?organisationId='+school+query,headers:{'x-revolt-service-key':'test-key'}});
test('administrator log access requires a trusted service, explicit school and valid dates',async()=>{
  assert.equal((await app.inject({url:'/api/internal/admin-activity?organisationId='+school})).statusCode,401);
  assert.equal((await logs('&from=2026-02-30')).statusCode,400);assert.equal((await logs('&from=2026-10-11&to=2026-10-01')).statusCode,400);
});
test('period is inclusive in UTC and never includes another school',async()=>{
  const r=await logs('&from=2026-10-01&to=2026-10-11');assert.equal(r.statusCode,200,r.body);assert.deepEqual(r.json().rows.map(x=>x.action),['end','start']);assert.equal(r.json().total,2);
  assert.deepEqual(r.json().rows.map(x=>x.performed_on),['Fixture School','Fixture School']);
  assert.ok(r.json().rows.every(x=>x.actor_os_user_id===id(3)&&!x.metadata));
});
test('limited previews report the full count so spool exports cannot silently omit rows',async()=>{
  const r=await logs('&from=2026-10-01&to=2026-10-11&limit=1');assert.equal(r.statusCode,200,r.body);assert.equal(r.json().rows.length,1);assert.equal(r.json().total,2);
  assert.equal((await logs('&limit=10000')).statusCode,200);assert.equal((await logs('&limit=10001')).statusCode,400);
});
