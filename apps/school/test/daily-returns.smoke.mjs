import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import Fastify from 'fastify';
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
  const daily=worksheet([['A1',school],['D2','DATE '+summaryDate],['A3','CLASS'],['A5','PRIMARY ONE'],['B5',10],['C5',9],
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
    if(role==='teacher'||(role==='viewer' && cap==='finance.post'))throw fail(403,'Finance permission required');
    return {core:{organisation_id:role==='other'?id(2):id(1),id:id(10)}};
  }});
});
after(async()=>{await app?.close();await f?.pg.close()});
test('workbooks reconcile all payment blocks, allocations, bank destinations and admissions without posting receipts',async()=>{
  const file=fixtureBook(), first=await post(file);assert.equal(first.statusCode,201,first.body);
  const result=await app.inject(day+'workbook');assert.equal(result.statusCode,200,result.body);const v=result.json();
  assert.equal(v.sheets.length,2);assert.equal(v.payments.length,3);assert.deepEqual(v.blocks.map(x=>x.amount),[10,15,20]);
  assert.deepEqual(v.allocations.map(x=>x.amount),[20,25]);assert.equal(v.salaryWorking,-25);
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
