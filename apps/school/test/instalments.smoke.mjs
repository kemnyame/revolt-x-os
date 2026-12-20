import {PGlite} from '@electric-sql/pglite';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {guardianRequests} from '../dist/fee-actions.js';

const src=readFileSync(new URL('../dist/server.js',import.meta.url),'utf8');
const migration=readFileSync(new URL('../migrations/20261220_personal_avatars.sql',import.meta.url),'utf8');
const org='00000000-0000-4000-8000-000000000001',guardian='00000000-0000-4000-8000-000000000002';
const student='00000000-0000-4000-8000-000000000003',fee='00000000-0000-4000-8000-000000000004';
const id='00000000-0000-4000-8000-000000000005';

// Run the exact request-closing query and guardian read model against an isolated
// PostgreSQL engine. A successful intent is marked only after its ledger entry.
test('two verified instalments close one instruction, ignoring failed and simulated attempts',async()=>{
 const db=new PGlite();
 try{
  await db.exec(`
   CREATE TABLE students(id uuid PRIMARY KEY,organisation_id uuid,first_name text,last_name text,admission_no text);
   CREATE TABLE guardians(id uuid PRIMARY KEY);
   CREATE TABLE student_guardians(student_id uuid,guardian_id uuid);
   CREATE TABLE student_fees(id uuid PRIMARY KEY,organisation_id uuid,student_id uuid,amount_due numeric,discount numeric,fee_item_id uuid);
   CREATE TABLE fee_items(id uuid PRIMARY KEY,name text);
   CREATE TABLE payments(student_fee_id uuid,amount numeric,voided_at timestamptz);
   CREATE TABLE fee_payment_requests(id uuid PRIMARY KEY,organisation_id uuid,guardian_id uuid,student_id uuid,student_fee_id uuid,amount numeric,
    status text,note text,created_at timestamptz,paid_at timestamptz,updated_at timestamptz,expires_at timestamptz);
   CREATE TABLE payment_intents(id uuid PRIMARY KEY,organisation_id uuid,student_id uuid,guardian_id uuid,payment_request_id uuid,
     amount numeric,status text,created_at timestamptz,updated_at timestamptz,provider_payload jsonb,reference text);
   INSERT INTO students VALUES ('${student}','${org}','Demo','Student','D01');
   INSERT INTO guardians VALUES ('${guardian}');
   INSERT INTO student_guardians VALUES ('${student}','${guardian}');
   INSERT INTO student_fees VALUES ('${fee}','${org}','${student}',320,0,NULL);
   INSERT INTO fee_payment_requests VALUES ('${id}','${org}','${guardian}','${student}','${fee}',300,'open',NULL,now(),NULL,now(),NULL);
   INSERT INTO payment_intents SELECT gen_random_uuid(),'${org}','${student}','${guardian}','${id}',300,status,now(),now(),'{"schoolSimulation":true}',status
     FROM (VALUES('failed'),('cancelled')) AS v(status);
  `);
  await db.exec(migration);
  const start=src.indexOf("UPDATE fee_payment_requests r SET status='paid'");
  assert.ok(start>0);
  const sql=src.slice(start,src.indexOf(String.fromCharCode(96),start));
  const snapshot=async()=> (await guardianRequests(db,{organisation_id:org,guardian_id:guardian},true))[0];
  assert.equal((await snapshot()).payable,300);
  async function settle(amount){
    const key=(await db.query("INSERT INTO payment_intents VALUES(gen_random_uuid(),$1,$2,$3,$4,$5,'pending',now(),now(),NULL,NULL) RETURNING id",[org,student,guardian,id,amount])).rows[0].id;
    await db.query('INSERT INTO payments VALUES ($1,$2,NULL)',[fee,amount]);
    await db.query(sql,[id,org,student,guardian,amount,key]);
    await db.query("UPDATE payment_intents SET status='success' WHERE id=$1",[key]);
    return snapshot();
  }
  const part=await settle(125.55);
  assert.equal(part.status,'open');assert.equal(part.payable,174.45);assert.equal(part.paid_at,null);
  const full=await settle(174.45);
  assert.equal(full.status,'paid');assert.equal(full.payable,0);assert.ok(full.paid_at);
  assert.equal(Number(full.received),300);
 }finally{await db.close()}
});
