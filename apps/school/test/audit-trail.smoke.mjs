import {test} from 'node:test';
import assert from 'node:assert/strict';
import {operationsFixture,id} from './helpers/operations-fixture.mjs';
import {auditScope,rememberActor,recordAudit,schoolAuditRows,reversalHistory} from '../dist/audit-trail.js';

test('fee audit preserves actor, student, fee and original reference without exposing other schools',async t=>{
  const {db,pg}=await operationsFixture();
  t.after(()=>pg.close());
  const org=id(1),other=id(2),user=id(7),student=id(9),payment=id(10);
  const q=(sql,args)=>db.query(sql,args);
  const find=(term,tenant=org)=>schoolAuditRows(db,tenant,{q:term,limit:5});
  await q(`INSERT INTO students(id,organisation_id,admission_no,first_name,last_name)
    VALUES($1,$2,'SAMPLE-001','Sample','Student')`,[student,org]);
  await q(`INSERT INTO academic_years(id,organisation_id,name,start_date,end_date)
    VALUES($1,$2,'Fixture','2026-01-01','2026-12-31')`,[id(11),org]);
  await q(`INSERT INTO fee_items(id,organisation_id,academic_year_id,name,amount)
    VALUES($1,$2,$3,'Class materials',75)`,[id(12),org,id(11)]);
  await q(`INSERT INTO student_fees(id,organisation_id,student_id,fee_item_id,amount_due)
    VALUES($1,$2,$3,$4,75)`,[id(13),org,student,id(12)]);
  await q(`INSERT INTO payments(id,organisation_id,student_id,student_fee_id,amount,payment_method,reference,received_by_os_user_id)
    VALUES($1,$2,$3,$4,75,'cash','TEST-REF-001',$5)`,[payment,org,student,id(13),id(14)]);
  await new Promise((resolve,reject)=>auditScope(()=>{
    rememberActor({organisation_id:org,id:user,first_name:'Sample',last_name:'Bursar'},'bursar');
    recordAudit(db,org,user,'payment.voided','payment',payment,{
      reason:'Double entry',fromStatus:'recorded',status:'voided',_actor:{name:'Spoofed'},_subject:{studentName:'Incorrect'}
    }).then(resolve,reject);
  }));
  await q("UPDATE students SET last_name='Renamed' WHERE id=$1",[student]);
  await q("UPDATE fee_items SET name='Other fee' WHERE id=$1",[id(12)]);
  const [row]=await find('Sample Bursar');
  assert.equal(row.actor_os_user_id,user);
  assert.equal(row.actor_role,'bursar');
  assert.equal(row.performed_on,'Sample Student · SAMPLE-001');
  assert.equal(row.fee_name,'Class materials');
  assert.equal(row.amount,'75.00');
  assert.equal(row.reason,'Double entry');
  assert.equal(row.new_status,'voided');
  assert.equal(row.reference,'TEST-REF-001');
  assert.equal(row.metadata,undefined);
  assert.equal((await find('SAMPLE-001')).length,1);
  assert.equal((await reversalHistory(db,org,5))[0].performed_by,'Sample Bursar');
  await q(`INSERT INTO school_audit_logs(organisation_id,actor_os_user_id,action,resource_type,resource_id)
    VALUES($1,$2,'payment.recorded','payment',$3),($4,$2,'payment.recorded','payment',$3),
    ($4,$2,'student.updated','student','not-a-uuid')`,[org,user,payment,other]);
  const [historical]=await find('Renamed');
  assert.equal(historical.captured,false);
  assert.equal(historical.reference,'TEST-REF-001');
  assert.equal(historical.reason,null);
  assert.deepEqual(await find('TEST-REF-001',other),[]);
  assert.deepEqual(await find('SAMPLE-001',other),[]);
  assert.equal((await find('',other)).length,2);
});
