import { blankSummary, emptyReport, cents, sum } from './model.js';
import type { DailyReport, DailySummary, ClassLine, AmountLine } from './model.js';
import { DayFees, feeCategory, generalFees } from './fee-activity.js';

export type ActivityAccess = { applications:boolean; activities:boolean };
const utcDay=(column:string)=>`(${column} AT TIME ZONE 'UTC')::date`;

// One row per bill or actual payment allocation. Credits already received and voids do not constitute collections.
const feeEntries=`
  SELECT 'payment' kind,p.id,p.student_id,p.paid_at at,${utcDay('p.paid_at')} d,p.amount,p.payment_method,
    COALESCE(pm.label,p.payment_method) method_label,COALESCE(r.receipt_no,p.reference) receipt,
    COALESCE(fi.name,ia.name,'Unspecified fee') item,COALESCE(ia.code,'4000') code,ia.name account_name
  FROM payments p
  LEFT JOIN finance_student_receipts r ON r.id=p.finance_receipt_id AND r.organisation_id=p.organisation_id
  LEFT JOIN finance_payment_methods pm ON pm.id=r.payment_method_id AND pm.organisation_id=p.organisation_id
  LEFT JOIN student_fees sf ON sf.id=p.student_fee_id AND sf.organisation_id=p.organisation_id
  LEFT JOIN fee_items fi ON fi.id=sf.fee_item_id AND fi.organisation_id=p.organisation_id
  LEFT JOIN finance_accounts ia ON ia.id=COALESCE(p.income_account_id,fi.income_account_id) AND ia.organisation_id=p.organisation_id
  WHERE p.organisation_id=$1 AND p.voided_at IS NULL AND p.source<>'credit_applied'
    AND (p.finance_receipt_id IS NULL OR r.status='posted')
  UNION ALL
  SELECT 'bill',sf.id,sf.student_id,sf.created_at,${utcDay('sf.created_at')},
    CASE WHEN sf.status='waived' THEN 0 ELSE sf.amount_due-sf.discount END,
    NULL,NULL,NULL,fi.name,COALESCE(ia.code,'4000'),ia.name
  FROM student_fees sf JOIN fee_items fi ON fi.id=sf.fee_item_id AND fi.organisation_id=sf.organisation_id
  LEFT JOIN finance_accounts ia ON ia.id=fi.income_account_id AND ia.organisation_id=sf.organisation_id
  WHERE sf.organisation_id=$1`;

// Always take the submission from the application itself, including applications predating status history.
const applicationEvents=`
  SELECT ${utcDay('a.submitted_at')} d,a.application_no,a.first_name,a.middle_name,a.last_name,'submitted' status,a.submitted_at at
  FROM admission_applications a WHERE a.organisation_id=$1
  UNION ALL
  SELECT ${utcDay('h.created_at')},a.application_no,a.first_name,a.middle_name,a.last_name,h.new_status,h.created_at
  FROM admission_status_history h JOIN admission_applications a ON a.id=h.application_id AND a.organisation_id=h.organisation_id
  WHERE h.organisation_id=$1 AND h.new_status<>'submitted'`;
const schoolActivity=`SELECT ${utcDay('created_at')} d,action FROM school_audit_logs
  WHERE organisation_id=$1 AND action<>'reports.daily.exported'`;

export async function ledgerIndex(db:any,org:string,access:ActivityAccess,periods?:[string,string,string,string]):Promise<DailySummary[]> {
  const filter=periods?'WHERE d BETWEEN $2::date AND $3::date OR d BETWEEN $4::date AND $5::date':'';
  const params=periods?[org,...periods]:[org];
  const stats=`
    SELECT d::text date,sum(marked) marked,sum(present) present,sum(admissions) admissions,
      sum(applications) applications,sum(activities) activities
    FROM (
      SELECT attendance_date d,count(*) marked,count(*) FILTER(WHERE status IN ('present','late')) present,
        NULL::bigint admissions,NULL::bigint applications,NULL::bigint activities
      FROM attendance_records WHERE organisation_id=$1 GROUP BY 1
      UNION ALL SELECT admission_date,NULL,NULL,count(*),NULL,NULL FROM students WHERE organisation_id=$1 GROUP BY 1
      ${access.applications?`UNION ALL SELECT d,NULL,NULL,NULL,count(*) FILTER(WHERE status='submitted'),NULL FROM (${applicationEvents}) e GROUP BY 1`:''}
      ${access.activities?`UNION ALL SELECT d,NULL,NULL,NULL,NULL,count(*) FROM (${schoolActivity}) logs GROUP BY 1`:''}
    ) Activity ${filter} GROUP BY d`;
  const [facts,money]=await Promise.all([
    db.query(stats,params),db.query(`SELECT d::text date,item,code,account_name,
      sum(amount) FILTER (WHERE kind='bill') billed, count(*) FILTER (WHERE kind='bill') bills,
      sum(amount) FILTER (WHERE kind='payment') collected, count(*) FILTER (WHERE kind='payment') payments,
      sum(amount) FILTER (WHERE payment_method='cash') cash
      FROM (${feeEntries}) f ${filter} GROUP BY d,item,code,account_name ORDER BY d,item`,params)
  ]);
  const days=new Map<string,{summary:DailySummary;fees:DayFees}>();
  function day(date:string) {
    if(!days.has(date))days.set(date,{summary:blankSummary(date),fees:new DayFees()});
    return days.get(date)!;
  }
  for(const r of facts.rows){
    const summary=day(r.date).summary;
    const n=(v:unknown)=>v==null?null:Number(v);
    Object.assign(summary,{present:n(r.present),attendanceBase:n(r.marked),attendancePresent:n(r.present),
      admissions:n(r.admissions),applications:n(r.applications),activities:n(r.activities)});
  }
  for(const r of money.rows)day(r.date).fees.record(feeCategory(r.item,r.code,r.account_name),Number(r.billed),Number(r.collected),
    Number(r.cash),Number(r.bills),Number(r.payments));
  return [...days.values()].map(({summary,fees})=>{fees.summarize(summary);
    summary.admissions??=0;
    if(access.applications)summary.applications??=0;
    if(access.activities)summary.activities??=0;
    return summary;}).sort((a,b)=>b.date.localeCompare(a.date));
}

function classAt(dateSql:string,admission=false){return `LEFT JOIN LATERAL (
  SELECT c.name FROM enrolments e JOIN classrooms c ON c.id=e.classroom_id AND c.organisation_id=e.organisation_id
  JOIN academic_years y ON y.id=e.academic_year_id AND y.organisation_id=e.organisation_id
  WHERE e.organisation_id=s.organisation_id AND e.student_id=s.id
    ${admission?'':`AND ${dateSql} BETWEEN y.start_date AND y.end_date`}
  ORDER BY ${admission?`(${dateSql} BETWEEN y.start_date AND y.end_date) DESC,y.start_date ASC,`:''}
    (e.status='active') DESC,e.enrolled_at DESC,e.id LIMIT 1) cls ON true`;}
function groupAmounts(items:{key:string;amount:number}[]):AmountLine[] {
  const totals=new Map<string,number>();for(const {key,amount} of items)totals.set(key,cents((totals.get(key)||0)+amount));
  return [...totals].map(([label,amount])=>({label,amount})).sort((a,b)=>b.amount-a.amount||a.label.localeCompare(b.label));
}
export async function ledgerDays(db:any,org:string,school:string,from:string,to:string,access:ActivityAccess):Promise<DailyReport[]> {
  const params=[org,from,to];
  const [entries,marks,admissions,applications,activities]=await Promise.all([
    db.query(`SELECT f.*,f.d::text date,s.admission_no,concat_ws(' ',s.first_name,s.middle_name,s.last_name) name,cls.name AS class
      FROM (${feeEntries}) f JOIN students s ON s.id=f.student_id AND s.organisation_id=$1
      ${classAt('f.d')} WHERE f.d BETWEEN $2::date AND $3::date ORDER BY f.at,f.id`,params),
    db.query(`SELECT a.attendance_date::text date,c.name,count(*)::int marked,(count(*) FILTER(WHERE a.status IN ('present','late')))::int present
      FROM attendance_records a JOIN classrooms c ON c.id=a.classroom_id AND c.organisation_id=a.organisation_id
      WHERE a.organisation_id=$1 AND a.attendance_date BETWEEN $2::date AND $3::date GROUP BY a.attendance_date,c.id,c.name ORDER BY 1,c.name,c.id`,params),
    db.query(`SELECT s.admission_date::text date,s.admission_no,concat_ws(' ',s.first_name,s.middle_name,s.last_name) name,cls.name AS class
      FROM students s ${classAt('s.admission_date',true)} WHERE s.organisation_id=$1 AND s.admission_date BETWEEN $2::date AND $3::date ORDER BY 1,s.admission_no,s.id`,params),
    access.applications?db.query(`SELECT d::text date,application_no,concat_ws(' ',first_name,middle_name,last_name) name,status
      FROM (${applicationEvents}) a WHERE d BETWEEN $2::date AND $3::date ORDER BY at,application_no`,params):{rows:[]},
    access.activities?db.query(`SELECT d::text date,action,count(*)::int n FROM (${schoolActivity}) logs
      WHERE d BETWEEN $2::date AND $3::date GROUP BY d,action ORDER BY d,action`,params):{rows:[]}
  ]);
  const dates=new Map<string,{report:DailyReport;fees:DayFees}>();
  function day(date:string){
    if(!dates.has(date)){
      const report=emptyReport(school,date,'school');
      report.bills=[];
      if(access.applications)report.admissionEvents=[];
      if(access.activities)report.activities=[];
      dates.set(date,{report,fees:new DayFees()});
    }
    return dates.get(date)!;
  }
  function classRow(d:DailyReport,n:string):ClassLine {
    const found=d.classes.find(c=>c.name===n);if(found)return found;
    const row={name:n,enrolled:null,present:null,dailyCash:null,totalCash:null,other:[],otherTotal:null};d.classes.push(row);return row;
  }
  for(const m of marks.rows)Object.assign(classRow(day(m.date).report,m.name),{enrolled:m.marked,present:m.present});
  for(const e of entries.rows){
    const {report:d,fees}=day(e.date),amount=Number(e.amount),category=feeCategory(e.item,e.code,e.account_name);
    const person={serial:e.admission_no,name:e.name,className:e.class||'',amount,item:e.item};
    if(e.kind==='bill'){
      fees.record(category,amount,0,0,1,0);
      d.bills!.push({...person,category});
    }else{
      const cash=e.payment_method==='cash'?amount:0;
      fees.record(category,0,amount,cash,0,1);
      const cls=classRow(d,e.class||'Class unrecorded');
      cls.dailyCash=cents((cls.dailyCash??0)+cash);
      cls.totalCash=cents((cls.totalCash??0)+amount);
      d.payments.push({...person,category,cash,method:e.method_label,receipt:e.receipt||''});
    }
  }
  for(const a of admissions.rows)day(a.date).report.admissions.push({serial:a.admission_no,name:a.name,className:a.class||''});
  for(const e of applications.rows)day(e.date).report.admissionEvents!.push({serial:e.application_no,name:e.name,status:e.status.replace(/_/g,' ')});
  for(const a of activities.rows)day(a.date).report.activities!.push({label:a.action.replace(/_/g,' ').replace(/\./g,' · '),count:Number(a.n)});
  return [...dates.values()].map(({report:d,fees})=>{
    d.methods=groupAmounts(d.payments.map(p=>({key:p.method!,amount:p.amount!})));
    d.items=groupAmounts(d.payments.map(p=>({key:p.item!,amount:p.amount!})));
    const present=sum(d.classes.map(c=>c.present));
    Object.assign(d.summary,{present,attendancePresent:present,attendanceBase:sum(d.classes.map(c=>c.enrolled)),
      admissions:d.admissions.length,applications:access.applications?d.admissionEvents!.filter(e=>e.status==='submitted').length:null,
      activities:access.activities?d.activities!.reduce((n,a)=>n+a.count,0):null});
    fees.summarize(d.summary);
    d.otherCash=d.summary.feeActivity!.filter(row=>row.label!==generalFees).map(row=>({label:row.label,amount:row.cash}));
    const classCash=new Map<string,Map<string,number>>();
    for(const p of d.payments){
      const name=p.className||'Class unrecorded',byCategory=classCash.get(name)??new Map<string,number>();
      byCategory.set(p.category!,cents((byCategory.get(p.category!)??0)+p.cash!));
      classCash.set(name,byCategory);
    }
    for(const cls of d.classes){
      const receipts=classCash.get(cls.name);
      cls.other=d.otherCash.map(row=>receipts?(receipts.get(row.label)??0):null);
      cls.otherTotal=sum(cls.other);
    }
    d.allocations=d.summary.allocations!;
    d.allocationSubtotal=sum(d.allocations.map(x=>x.amount));
    return d;
  }).sort((a,b)=>a.date.localeCompare(b.date));
}
