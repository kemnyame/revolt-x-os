import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import Fastify from 'fastify';
import ExcelJS from 'exceljs';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import {portraitSchema,storePortrait,tagRoster,tagThumbnails,readStudentTags} from '../dist/student-id.js';
import { schoolRecordId } from '../dist/record-id.js';
import { operationReportCatalogue } from '../dist/operations-reports.js';
import {reportsModuleUi} from '../dist/report-module-ui.js';
import {schoolLocationScript} from '../dist/tenant-ui.js';
import { zipSync, strToU8 } from 'fflate';
import { operationsFixture, id, fail } from './helpers/operations-fixture.mjs';
import { registerDailyReturns } from '../dist/daily-returns/routes.js';
import { blankSummary, periodStats, shiftPeriod } from '../dist/daily-returns/model.js';

function fixtureBook(school='Fixture School', summaryDate='03/12/2026', paymentDate=summaryDate, amount=45) {
  function worksheet(parts) {
    const rows = parts.map(([addr,value,formula])=>'<c r="'+addr+'"'+(typeof value==='string'?' t="inlineStr"><is><t>'+value+'</t></is>':
      '>'+(formula?'<f>'+formula+'</f>':'')+'<v>'+value+'</v>')+'</c>').join('');
    return '<worksheet><sheetData><row>'+rows+'</row></sheetData></worksheet>';
  }
  const daily=worksheet([['A1',school],['D2','DATE '+summaryDate],['A3','CLASS'],['I3','Transport'],['I4','Fare'],['J3','Activity fee'],['A5','PRIMARY ONE'],['B5',10],['C5',9],
    ['E5',amount],['G5',amount],['I5',5],['O5',5],['A6','TOTAL'],['B6',10],['C6',9],['G6',amount],['I6',5],['O6',5],
    ['A8','DAILY CASH RECIEVED'],['A10','Salaries & Wages'],['E10',-25],['A11','Breakfast'],['F11',20],['A12','Salaries & Wages'],['G12',25],
    ['E13','SUB-TOTAL'],['F13',45],['J10','New Pupil'],['I10',1],['O10','B1'],['A15','TOTAL CASH TO BANK'],['F15',amount+5]]);
  const payments=worksheet([['A1',school],['A3','DATE '+paymentDate],['B4','NAME OF STUDENT'],['A5',1],['B5','Pupil A'],['C5','B1'],['D5',10],
    ['F5',39],['G5','Pupil B'],['H5','B1'],['I5',15],['K5',77],['L5','Pupil C'],['M5','B1'],['N5',amount-25],
    ['B10','Sub-Total 1'],['D10',10],['G10','Sub-Total 2'],['I10',15],['L6','Sub-Total 3'],['N6',amount-25],
    ['L7','OVERALL SUMMARY'],['L8','Sub-Total 1'],['N8',10],['L9','Sub-Total 2'],['N9',15],['L10','Sub-Total 3'],['N10',amount-25],['L11','TOTAL FEES'],['N11',amount],
    ['G13','Cash to Republic Bank'],['I13',30],['G14','Cash to PENCO'],['I14',amount-25],['L15','TOTAL CASH TO BANK'],['N15',amount+5]]);
  return Buffer.from(zipSync(Object.fromEntries(Object.entries({
    'xl/workbook.xml':'<workbook xmlns:r="rel"><sheets><sheet name="Daily Summary" r:id="1"/><sheet name="School Fees Payment" r:id="2"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels':'<Relationships><Relationship Id="1" Target="worksheets/s1.xml"/><Relationship Id="2" Target="worksheets/s2.xml"/></Relationships>',
    'xl/worksheets/s1.xml':daily,'xl/worksheets/s2.xml':payments
  }).map(([k,v])=>[k,strToU8(v)])))).toString('base64');
}
let f, app;
const base='/api/finance/daily-returns', day=base+'/2026-12-03?source=';
const post=(content,role='finance')=>app.inject({method:'POST',url:base+'/import',headers:{'x-test-role':role},payload:{filename:'daily.xlsx',content}});
before(async()=>{
  f=await operationsFixture(); app=Fastify();
  app.setErrorHandler((e,_r,p)=>p.code(e.statusCode || 500).send({message:e.message}));
  await registerDailyReturns(app,{...f,authorize:async(r,_db,_config,cap)=>{
    const role=r.headers['x-test-role'] || 'finance';
    if(role==='teacher'||(role==='viewer' && cap==='finance.post')||(role==='no-export'&&cap==='reports.daily.export')||(role==='no-import'&&cap==='reports.daily.import')||(role==='no-screen'&&cap==='screen.reporting.view'))throw fail(403,'Finance permission required');
    return {role,core:{organisation_id:role==='other'?id(2):id(1),id:id(10)}};
  },effectiveCapabilities:async(_db,_org,role)=>role==='finance'?['admissions.view','screen.system.view']:[],
  schoolLicence:async()=>({status:'legacy',modules:[]}),schoolRoleProfile:async(_db,_org,role)=>({portal_mode:role==='custom-teaching'?'teacher':'staff'})});
});
after(async()=>{await app?.close();await f?.pg.close()});
test('workbooks reconcile all payment blocks, allocations, bank destinations and admissions without posting receipts',async()=>{
  const file=fixtureBook(), first=await post(file);assert.equal(first.statusCode,201,first.body);
  const result=await app.inject(day+'workbook');assert.equal(result.statusCode,200,result.body);const v=result.json();
  assert.equal(v.sheets.length,2);assert.equal(v.payments.length,3);assert.deepEqual(v.blocks.map(x=>x.amount),[10,15,20]);
  assert.deepEqual(v.allocations.map(x=>x.amount),[20,25]);assert.equal(v.salaryWorking,-25);
  assert.deepEqual(v.otherCash.slice(0,2).map(x=>x.label),['Transport Fare','Activity fee']);
  assert.equal(v.summary.fees,45);assert.equal(v.summary.toBank,50);assert.equal(v.summary.banked,50);assert.equal(v.summary.admissions,1);
  assert.deepEqual(v.notes,[]);assert.equal((await post(file)).json().alreadySaved,true);
  assert.equal((await post(fixtureBook('Fixture School','03/12/2026','03/12/2026',55))).statusCode,409);
  assert.equal((await app.inject(base)).json().workbook.length,1);assert.equal((await f.db.query('SELECT count(*)::int n FROM payments')).rows[0].n,0);
});
test('access, school names, report dates and source separation are enforced',async()=>{
  assert.equal((await post(fixtureBook(),'viewer')).statusCode,403);
  assert.equal((await post(fixtureBook('Unrelated school'))).statusCode,400);
  assert.equal((await post(fixtureBook('Fixture School','02/12/2026','03/12/2026'))).statusCode,400);
  assert.equal((await app.inject({url:base,headers:{'x-test-role':'teacher'}})).statusCode,403);
  assert.equal((await app.inject({url:day+'workbook',headers:{'x-test-role':'other'}})).statusCode,404);
  assert.equal((await app.inject(day+'school')).statusCode,404);
  await f.db.query("INSERT INTO students(id,organisation_id,first_name,last_name,admission_no,admission_date) VALUES($1,$2,'Test','Pupil','XX','2026-11-08')",[id(93),id(1)]);
  const index=await app.inject(base);assert.equal(index.statusCode,200,index.body);assert.equal(index.json().schoolRecords[0].admissions,1);assert.equal(index.json().schoolRecords[0].fees,null);
  const detail=await app.inject(base+'/2026-11-08?source=school');assert.equal(detail.statusCode,200,detail.body);assert.equal(detail.json().admissions[0].name,'Test Pupil');
  assert.equal((await app.inject({url:base,headers:{'x-test-role':'other'}})).json().schoolRecords.length,0);
});
test('periods use real calendar boundaries, weighted attendance and distinguish zero from missing',()=>{
  const days=[
    {...blankSummary('2026-12-02'),fees:0,attendancePresent:8,attendanceBase:10},
    {...blankSummary('2026-12-03'),fees:50,attendancePresent:10,attendanceBase:40},
    {...blankSummary('2026-11-30'),fees:25},
    {...blankSummary('2025-12-31'),fees:5}
  ];
  assert.equal(periodStats(days,'2026-12-03','month').attendance,36);
  assert.equal(periodStats(days,'2026-12-03','month').averageFees,25);
  assert.equal(periodStats(days,'2026-12-03','year').total.fees,75);
  assert.equal(periodStats(days,'2026-12-01','day').total.fees,null);
  assert.equal(periodStats(days,'2026-12-02','day').total.fees,0);
  assert.equal(shiftPeriod('2024-03-01','day',-1),'2024-02-29');
  assert.equal(shiftPeriod('2026-01-31','month',-1),'2025-12-01');
  assert.equal(shiftPeriod('2024-02-29','year',-1),'2023-01-01');
});

const exportUrl=(source='workbook',period='month',anchor='2026-12-03',prior='2026-11-01')=>base+'/export.xlsx?'+new URLSearchParams({source,period,anchor,prior});
async function workbookOf(response){
  assert.equal(response.statusCode,200,response.statusCode===200?'':response.body);
  assert.match(response.headers['content-type'],/spreadsheetml/);
  const book=new ExcelJS.Workbook();await book.xlsx.load(response.rawPayload);return book;
}
test('Excel exports preserve three payment blocks, real comparison days, original cells and permission scopes',async()=>{
  await post(fixtureBook('Fixture School','02/12/2026','02/12/2026',55));
  const w=await workbookOf(await app.inject(exportUrl()));
  assert.deepEqual(w.worksheets.map(x=>x.name),['Dashboard','Daily Summary','School Fees Payment','Period History','Source cells']);
  const dashboard=w.worksheets[0],fees=w.getWorksheet('School Fees Payment'),hist=w.getWorksheet('Period History');
  assert.equal(dashboard.getCell('C8').result,100);
  assert.ok(!dashboard.getCell('D8').result);assert.ok(!dashboard.getCell('E8').result);
  assert.equal(hist.rowCount,5);assert.equal(w.getWorksheet('Source cells').rowCount>120,true);
  assert.deepEqual(['B5','G5','L5'].map(a=>fees.getCell(a).value),['Pupil A','Pupil B','Pupil C']);
  assert.deepEqual(['D6','I6','N6'].map(a=>fees.getCell(a).result),[10,15,30]);
  assert.equal(fees.getCell('D8').result,55);assert.equal(fees.pageSetup.orientation,'landscape');
  const dayBook=await workbookOf(await app.inject(exportUrl('workbook','day','2026-12-03','2026-12-02')));
  assert.deepEqual(['C8','D8','E8'].map(a=>dayBook.worksheets[0].getCell(a).result),[45,55,-10]);
  for(const role of ['no-screen','no-export','custom-teaching'])assert.equal((await app.inject({url:exportUrl(),headers:{'x-test-role':role}})).statusCode,403);
  assert.equal((await app.inject({url:exportUrl(),headers:{'x-test-role':'other'}})).statusCode,404);
  assert.equal((await post(fixtureBook(),'no-import')).statusCode,403);
});
test('school payment method, receipt and fee analytics exclude voided payments and previously received credits',async()=>{
  const org=id(1),student=id(94);
  await f.db.query("INSERT INTO students(id,organisation_id,first_name,last_name,admission_no,admission_date) VALUES($1,$2,'School','Learner','N94','2026-10-01')",[student,org]);
  for(const [method,amount,source,voided,ref] of [['cash',35,'school_manual',null,'C-01'],['mobile_money',15,'school_manual',null,'M-01'],['cash',20,'school_manual','2026-10-04','C-02'],['other',9,'credit_applied',null,'CR-03']]){
    await f.db.query("INSERT INTO payments(organisation_id,student_id,received_by_os_user_id,payment_method,amount,source,voided_at,reference,paid_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,'2026-10-03T15:10:00Z')",[org,student,id(10),method,amount,source,voided,ref]);
  }
  const d=(await app.inject(base+'/2026-10-03?source=school')).json();
  assert.equal(d.summary.fees,50);assert.equal(d.summary.dailyCash,35);assert.equal(d.summary.payments,2);assert.equal(d.allocationSubtotal,35);
  assert.deepEqual(d.methods.map(x=>x.amount),[35,15]);assert.equal(d.items[0].amount,50);
  const i=(await app.inject(base)).json().schoolRecords.find(x=>x.date===d.date);
  assert.deepEqual(i,d.summary);
  const w=await workbookOf(await app.inject(exportUrl('school','year','2026-10-03','2025-01-01')));
  assert.equal(w.worksheets[0].getCell('C8').result,50);assert.equal(w.getWorksheet('Payment details').rowCount,5);
  assert.deepEqual([4,5].map(r=>w.getWorksheet('Payment details').getCell('E'+r).value).sort(),['C-01','M-01']);
});
test('Reports menu and return after sign-in respect each portal and the enabled modules',async()=>{
  const context={URL,URLSearchParams,location:new URL('https://school.test/s/example/login?next=%2Freports')};
  vm.runInNewContext(schoolLocationScript,context);
  assert.equal(context.reportsAfterSignIn('/','example'),'/reports?school=example');
  assert.equal(context.reportsAfterSignIn('/teacher','example'),'/teacher?page=reporting&school=example');
  assert.equal(context.reportsAfterSignIn('/parent','example'),'/parent?school=example');
  let visible,root={innerHTML:'',querySelectorAll(){return[]}};
  const ctx={profile:{school_name:'Fixture School'},roleProfile:{portal_mode:'staff'}};
  const shell={ctx,E:()=>root,esc:String,can:k=>visible.includes(k),moduleEnabled:()=>true};
  vm.runInNewContext(reportsModuleUi,shell);
  visible=['screen.reporting.view','reports.operations'];await shell.renderSchoolReportsHub();
  assert.match(root.innerHTML,/data-report-page="operations"/);assert.doesNotMatch(root.innerHTML,/data-report-page="dailyreturns"/);
  visible.push('finance.reports.view','fees.view');await shell.renderSchoolReportsHub();assert.match(root.innerHTML,/data-report-page="dailyreturns"/);assert.match(root.innerHTML,/data-report-page="debtors"/);
  ctx.roleProfile.portal_mode='teacher';await shell.renderSchoolReportsHub();assert.doesNotMatch(root.innerHTML,/data-report-page="dailyreturns"/);
  visible=[];await assert.rejects(shell.renderSchoolReportsHub(),/cannot open Reports/);
});

test('student admission, billing and daily school reporting',async t=>{
 await t.test('creating a student posts mandatory fees and receivables atomically, with or without a class',async()=>{
  const org=id(1),year=id(201),grade=id(202),cls=id(203);
  const api=Fastify();
  try{
    api.setErrorHandler((e,_r,p)=>p.code(e.statusCode||500).send({message:e.message}));
    const server=await readFile(new URL('../dist/server.js',import.meta.url),'utf8');
    const ctx=vm.createContext({...f,app:api,z,schoolRecordId,randomBytes,Date,
      portraitSchema,storePortrait,tagRoster,tagThumbnails,readStudentTags,guardianAuth:async req=>({organisation_id:org,guardian_id:req.headers['test-guardian']}),
      authorize:async()=>({core:{organisation_id:org,id:id(10)}}),notifyContact:async()=>[]});
    for(const [start,end] of [
      ['function dateOnlyValue(','function emailHtmlEscape('],
      ['async function updateStudentFeeStatus(','async function nextSystemPaymentReference('],
      ["app.post('/api/students',","app.get('/api/students/:id',"],
      ["app.post('/api/enrolments',","app.get('/api/attendance',"],
      ["app.post('/api/student-onboarding/admission-candidates/:id/enrol',","app.get('/api/students/directory',"],
      ["app.post('/api/admissions/:id/enrol',","app.get('/api/approvals/summary',"]
    ]){
      const a=server.indexOf(start),b=server.indexOf(end,a);assert.ok(a!==-1&&b>a);
      vm.runInContext(server.slice(a,b),ctx);
    }
    const q=(sql,params)=>f.db.query(sql,params);
    await q("INSERT INTO school_license_state(organisation_id,status,modules) VALUES($1,'active',$2)",[org,JSON.stringify(['school.core','school.students','school.fees'])]);
    await q("INSERT INTO academic_years(id,organisation_id,name,start_date,end_date,status) VALUES($1,$2,'Billing test','2026-01-01','2026-12-31','active')",[year,org]);
    await q("INSERT INTO grade_levels(id,organisation_id,code,name,stage,level_order) VALUES($1,$2,'TEST81','Billing grade','primary',81),($3,$2,'TEST82','Other grade','primary',82)",[grade,org,id(204)]);
    await q("INSERT INTO classrooms(id,organisation_id,academic_year_id,grade_level_id,name) VALUES($1,$2,$3,$4,'Billing class')",[cls,org,year,grade]);
    for(const [n,name,amount,gradeId,mandatory] of [[211,'Tuition',3530,null,true],[212,'Admission fee',100,null,true],[213,'Activities fee',40,grade,true],[214,'Breakfast',5,null,false],[215,'Other class charge',110,id(204),true]]){
      await q("INSERT INTO fee_items(id,organisation_id,academic_year_id,grade_level_id,name,amount,mandatory) VALUES($1,$2,$3,$4,$5,$6,$7)",[id(n),org,year,gradeId,name,amount,mandatory]);
    }
    const newStudent=(admissionNo,classroomId,admissionDate='2026-08-14')=>api.inject({method:'POST',url:'/api/students',payload:{
      admissionNo,firstName:'Synthetic',lastName:'Learner',guardianFirstName:'Test',guardianLastName:'Parent',guardianPhone:'5550001',
      guardianRelationship:'Parent',admissionDate,...(classroomId?{classroomId}:{})}});
    const direct=await newStudent('BILL-DIRECT',cls);assert.equal(direct.statusCode,201,direct.body);
    const {student,enrolment,feesAssigned}=direct.json();
    assert.equal(enrolment.classroom_id,cls);assert.equal(feesAssigned,3);
    const cardPath='/api/parent/students/'+student.id+'/id-card';
    const family=direct.json().guardian.id;
    const card=await api.inject({url:cardPath,headers:{'test-guardian':family}});
    assert.equal(card.statusCode,200,card.body);
    assert.equal(card.json().rows[0].admission_no,'BILL-DIRECT');
    assert.equal((await api.inject({url:cardPath,headers:{'test-guardian':id(999)}})).statusCode,404);
    const balances=await q('SELECT sum(amount_due)::int total,count(*)::int bills FROM student_fees WHERE student_id=$1',[student.id]);
    assert.deepEqual(balances.rows[0],{total:3670,bills:3});
    const journals=await q("SELECT sum(l.debit)::int debit,sum(l.credit)::int credit,count(DISTINCT j.id)::int bills FROM finance_journal_entries j JOIN finance_journal_lines l ON l.journal_entry_id=j.id JOIN student_fees sf ON sf.id=j.source_id WHERE j.source_type='student_fee' AND sf.student_id=$1",[student.id]);
    assert.deepEqual(journals.rows[0],{debit:3670,credit:3670,bills:3});
    const enroll=studentId=>api.inject({method:'POST',url:'/api/enrolments',payload:{studentId,academicYearId:year,classroomId:cls}});
    assert.equal((await enroll(student.id)).json().feesAssigned,0);
    const legacy=await newStudent('BILL-LEGACY');assert.equal(legacy.statusCode,201,legacy.body);
    assert.equal(legacy.json().feesAssigned,2);assert.equal((await enroll(legacy.json().student.id)).json().feesAssigned,1);
    const invalid=await newStudent('BAD-CLASS',id(999));assert.equal(invalid.statusCode,400,invalid.body);
    for(const [n,path] of [[221,'/api/admissions/'],[222,'/api/student-onboarding/admission-candidates/']]){
      await q(`INSERT INTO admission_applications(id,organisation_id,application_no,first_name,last_name,requested_grade_code,guardian_first_name,guardian_last_name,guardian_phone,guardian_relationship,status,submitted_at)
        VALUES($1,$2,$3,'Application','Learner','TEST81','Test','Parent','5550001','Parent','approved','2026-08-14')`,[id(n),org,'ADM-'+n]);
      const response=await api.inject({method:'POST',url:path+id(n)+'/enrol',payload:{classroomId:cls,admissionNo:'ENROL-'+n}});
      assert.equal(response.statusCode,201,response.body);assert.equal(response.json().feesAssigned,3);
      assert.equal((await api.inject({method:'POST',url:path+id(n)+'/enrol',payload:{classroomId:cls}})).statusCode,409);
    }
    await q("UPDATE finance_accounts SET is_active=false WHERE organisation_id=$1 AND code='1100'",[org]);
    let failed;
    try{failed=await newStudent('BILL-ROLLBACK',cls);}finally{await q("UPDATE finance_accounts SET is_active=true WHERE organisation_id=$1 AND code='1100'",[org]);}
    assert.ok(failed.statusCode>=400);
    assert.equal((await q("SELECT count(*)::int n FROM students WHERE admission_no IN ('BAD-CLASS','BILL-ROLLBACK')")).rows[0].n,0);
    const notices=await q("SELECT count(*)::int n FROM guardian_notifications WHERE guardian_id=$1 AND event_key='student.id_card_ready'",[family]);
    assert.equal(notices.rows[0].n,4,'one enrolment alert per child across all onboarding paths, no duplicate or rollback alerts');
    const report=await q(operationReportCatalogue.admissions.sql,[org]);
    assert.equal(report.rows.filter(s=>s.admission_no==='BILL-DIRECT'&&s.source==='direct entry').length,1);
    assert.equal(report.rows.filter(s=>s.admission_no==='ENROL-221'&&s.application_no==='ADM-221').length,1);
    // Disable the module with mandatory fee items still in place. Previously issued bills must survive.
    const saved=(await q('SELECT modules FROM school_license_state WHERE organisation_id=$1',[org])).rows[0].modules;
    try{
      await q("UPDATE school_license_state SET modules=modules-'school.fees' WHERE organisation_id=$1",[org]);
      const limited=await newStudent('NO-FEES',cls,'2026-09-14');
      assert.equal(limited.statusCode,201,limited.body);
      assert.equal(limited.json().feesAssigned,0);
      assert.equal((await q('SELECT count(*)::int n FROM student_fees WHERE student_id=$1',[limited.json().student.id])).rows[0].n,0);
      assert.equal((await q('SELECT count(*)::int n FROM student_fees WHERE student_id=$1',[student.id])).rows[0].n,3);
    }finally{
      await q('UPDATE school_license_state SET modules=$2 WHERE organisation_id=$1',[org,JSON.stringify(saved)]);
    }
  }finally{await api.close();}
});

 await t.test('reports reconcile the workbook cash split, admission and activity fees, school operations and unpaid bills',async()=>{
  const date='2026-08-14',org=id(1),q=(sql,params)=>f.db.query(sql,params);
  const student=(await q("SELECT id FROM students WHERE organisation_id=$1 AND admission_no='BILL-DIRECT'",[org])).rows[0].id;
  // Set fixture bill issue dates independently from the actual decision to collect cash.
  await q('UPDATE student_fees SET created_at=$2::date WHERE student_id=$1',[student,date]);
  for(const [fee,method,amount] of [[211,'cash',3530],[212,'cash',70],[213,'mobile_money',25]]){
    await q(`INSERT INTO payments(organisation_id,student_id,student_fee_id,received_by_os_user_id,payment_method,amount,paid_at,source)
      SELECT $1,$2,sf.id,$3,$4,$5,$6::date,'school_manual' FROM student_fees sf WHERE sf.student_id=$2 AND sf.fee_item_id=$7`,[org,student,id(10),method,amount,date,id(fee)]);
  }
  for(const [code,amount] of [['4020',12],['4070',4]]){
    await q(`INSERT INTO payments(organisation_id,student_id,received_by_os_user_id,payment_method,amount,paid_at,source,income_account_id)
      SELECT $1,$2,$3,'cash',$4,$5::date,'school_manual',id FROM finance_accounts WHERE organisation_id=$1 AND code=$6`,[org,student,id(10),amount,date,code]);
  }
  await q("INSERT INTO school_audit_logs(organisation_id,actor_os_user_id,action,resource_type,created_at) VALUES($1,$2,'attendance.marked','attendance',$3::date),($4,$2,'other.school','other',$3::date)",[org,id(10),date,id(2)]);
  const result=await app.inject(base+'/'+date+'?source=school');assert.equal(result.statusCode,200,result.body);const d=result.json();
  assert.equal(d.summary.billed,3670);assert.equal(d.summary.fees,3641);assert.equal(d.summary.dailyCash,3616);
  const category=k=>d.summary.feeActivity.find(r=>r.label===k);
  assert.deepEqual(category('Admission fees'),{label:'Admission fees',billed:100,collected:70,cash:70});
  assert.deepEqual(category('Activities and events'),{label:'Activities and events',billed:40,collected:29,cash:4});
  assert.equal(category('Transportation').cash,12);
  const cls=d.classes.find(c=>c.name==='Billing class');
  assert.equal(cls.other[d.otherCash.findIndex(x=>x.label==='Admission fees')],70);
  assert.equal(cls.otherTotal,86);
  assert.equal(d.summary.other,86);assert.equal(d.allocationSubtotal,3530);
  assert.deepEqual(d.allocations.map(x=>x.amount),[294.17,588.33,294.17,353,588.33,588.33,823.67]);
  assert.equal(d.summary.applications,2);assert.equal(d.summary.admissions,2);assert.equal(d.summary.activities,1);
  assert.deepEqual(d.activities,[{label:'attendance · marked',count:1}]);
  assert.deepEqual((await app.inject(base)).json().schoolRecords.find(x=>x.date===date),d.summary);
  const limited=(await app.inject({url:base+'/'+date+'?source=school',headers:{'x-test-role':'finance-only'}})).json();
  assert.equal(limited.activities,undefined);assert.equal(limited.admissionEvents,undefined);
  assert.equal(limited.summary.activities,null);assert.equal(limited.summary.applications,null);
  const w=await workbookOf(await app.inject(exportUrl('school','day',date,'2026-08-13')));
  const dash=w.getWorksheet('Dashboard'),lookup=(sheet,label,column)=>sheet.getColumn(column).values.findIndex(v=>v===label);
  const allocationStart=lookup(dash,'Workbook cash allocation · general fees received in cash',2);
  assert.ok(allocationStart>0);assert.equal(dash.getCell(allocationStart+2,3).value,294.17);
  const activityRow=lookup(dash,'Activities and events',2);
  assert.deepEqual([3,4,5].map(c=>dash.getCell(activityRow,c).value),[40,29,4]);
  assert.equal(w.getWorksheet('Bills issued').rowCount,6);
  assert.ok(lookup(w.getWorksheet('Daily Summary'),'Recorded school activities',1)>0);
  const saved=await post(fixtureBook('Fixture School','14/08/2026','14/08/2026',45));assert.equal(saved.statusCode,201,saved.body);
  const imported=(await app.inject(base+'/'+date+'?source=workbook')).json();
  assert.equal(imported.summary.fees,45);assert.equal(imported.summary.admissions,1);assert.equal(imported.summary.schoolAdmissions,2);
  assert.deepEqual(imported.allocations.map(x=>x.amount),[20,25]);
  const overlay=await workbookOf(await app.inject(exportUrl('workbook','day',date,'2026-08-13')));
  const bookdash=overlay.getWorksheet('Dashboard');
  assert.equal(bookdash.getCell(lookup(bookdash,'New admissions in school records',2),3).result,2);
  assert.equal(bookdash.getCell(lookup(bookdash,'New admissions in workbook',2),3).result,1);
  assert.equal(bookdash.getCell('C8').result,45);
});
});
