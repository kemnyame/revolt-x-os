import { blankSummary, emptyReport, cents, sum } from './model.js';
import type { DailyReport, DailySummary, ClassLine, AmountLine } from './model.js';
const paymentDate="(p.paid_at AT TIME ZONE 'UTC')::date";
const validPayment="p.voided_at IS NULL AND p.source<>'credit_applied' AND (p.finance_receipt_id IS NULL OR r.status='posted')";
const receiptJoin="LEFT JOIN finance_student_receipts r ON r.id=p.finance_receipt_id AND r.organisation_id=p.organisation_id";
const cashTest="lower(p.payment_method)='cash'";

export async function ledgerIndex(db:any,org:string):Promise<DailySummary[]> {
  const sql=`
    WITH f AS (SELECT ${paymentDate} d,sum(p.amount) fees,count(*)::int payments,
      sum(p.amount) FILTER(WHERE ${cashTest}) cash
      FROM payments p ${receiptJoin} WHERE p.organisation_id=$1 AND ${validPayment} GROUP BY 1),
    a AS (SELECT attendance_date d,count(*)::int marked,(count(*) FILTER(WHERE status IN ('present','late')))::int present
      FROM attendance_records WHERE organisation_id=$1 GROUP BY 1),
    s AS (SELECT admission_date d,count(*)::int admissions FROM students WHERE organisation_id=$1 AND admission_date IS NOT NULL GROUP BY 1),
    days AS (SELECT d FROM f UNION SELECT d FROM a UNION SELECT d FROM s)
    SELECT days.d::text date,f.fees,f.payments,CASE WHEN f.payments IS NOT NULL THEN COALESCE(f.cash,0) END cash,
      a.marked,a.present,s.admissions FROM days LEFT JOIN f USING(d) LEFT JOIN a USING(d) LEFT JOIN s USING(d) ORDER BY days.d DESC`;
  const {rows}=await db.query(sql,[org]);
  return rows.map((r:any)=>{const n=(k:string)=>r[k]==null?null:Number(r[k]);return {...blankSummary(r.date),fees:n('fees'),
    dailyCash:n('cash'),payments:n('payments'),present:n('present'),attendancePresent:n('present'),attendanceBase:n('marked'),admissions:n('admissions')};});
}
function classAt(dateSql:string){return `LEFT JOIN LATERAL (
  SELECT c.name FROM enrolments e JOIN classrooms c ON c.id=e.classroom_id AND c.organisation_id=e.organisation_id
  JOIN academic_years y ON y.id=e.academic_year_id AND y.organisation_id=e.organisation_id
  WHERE e.organisation_id=s.organisation_id AND e.student_id=s.id AND ${dateSql} BETWEEN y.start_date AND y.end_date
  ORDER BY (e.status='active') DESC,e.enrolled_at DESC,e.id LIMIT 1) cls ON true`;}
function groupAmounts(items:{key:string;amount:number}[]):AmountLine[] {
  const totals=new Map<string,number>();for(const {key,amount} of items)totals.set(key,cents((totals.get(key)||0)+amount));
  return [...totals].map(([label,amount])=>({label,amount})).sort((a,b)=>b.amount-a.amount||a.label.localeCompare(b.label));
}
export async function ledgerDays(db:any,org:string,school:string,from:string,to:string):Promise<DailyReport[]> {
  const params=[org,from,to];
  const [payments,marks,admissions]=await Promise.all([
    db.query(`SELECT ${paymentDate}::text date,concat_ws(' ',s.first_name,s.middle_name,s.last_name) name,cls.name AS class,
      p.amount,s.admission_no,p.payment_method,pm.label method_label,fi.name fee_name,ia.name income_name,COALESCE(r.receipt_no,p.reference) receipt_no
      FROM payments p JOIN students s ON s.id=p.student_id AND s.organisation_id=p.organisation_id ${receiptJoin}
      LEFT JOIN finance_payment_methods pm ON pm.id=r.payment_method_id AND pm.organisation_id=p.organisation_id
      LEFT JOIN student_fees sf ON sf.id=p.student_fee_id AND sf.organisation_id=p.organisation_id
      LEFT JOIN fee_items fi ON fi.id=sf.fee_item_id AND fi.organisation_id=p.organisation_id
      LEFT JOIN finance_accounts ia ON ia.id=p.income_account_id AND ia.organisation_id=p.organisation_id
      ${classAt(paymentDate)} WHERE p.organisation_id=$1 AND ${validPayment} AND ${paymentDate} BETWEEN $2::date AND $3::date
      ORDER BY p.paid_at,p.id`,params),
    db.query(`SELECT a.attendance_date::text date,c.name,count(*)::int marked,(count(*) FILTER(WHERE a.status IN ('present','late')))::int present
      FROM attendance_records a JOIN classrooms c ON c.id=a.classroom_id AND c.organisation_id=a.organisation_id
      WHERE a.organisation_id=$1 AND a.attendance_date BETWEEN $2::date AND $3::date GROUP BY a.attendance_date,c.id,c.name ORDER BY 1,c.name,c.id`,params),
    db.query(`SELECT s.admission_date::text date,s.admission_no,concat_ws(' ',s.first_name,s.middle_name,s.last_name) name,cls.name AS class
      FROM students s ${classAt('s.admission_date')} WHERE s.organisation_id=$1 AND s.admission_date BETWEEN $2::date AND $3::date ORDER BY 1,s.admission_no,s.id`,params)
  ]);
  const dates=new Map<string,DailyReport>();
  function day(d:string){if(!dates.has(d))dates.set(d,emptyReport(school,d,'school'));return dates.get(d)!;}
  function classRow(d:DailyReport,n:string):ClassLine {
    const found=d.classes.find(c=>c.name===n);if(found)return found;
    const row={name:n,enrolled:null,present:null,dailyCash:null,totalCash:null,other:[],otherTotal:null};d.classes.push(row);return row;
  }
  for(const m of marks.rows)Object.assign(classRow(day(m.date),m.name),{enrolled:m.marked,present:m.present});
  for(const p of payments.rows){
    const d=day(p.date),amount=Number(p.amount),cls=classRow(d,p.class||'Class unrecorded');
    cls.dailyCash=cents((cls.dailyCash??0)+(p.payment_method.toLowerCase()==='cash'?amount:0));cls.totalCash=cents((cls.totalCash??0)+amount);
    d.payments.push({serial:p.admission_no,name:p.name,className:p.class||'',amount,method:p.method_label||p.payment_method,
      item:p.fee_name||p.income_name||'Unspecified fee',receipt:p.receipt_no||''});
  }
  for(const a of admissions.rows)day(a.date).admissions.push({serial:a.admission_no,name:a.name,className:a.class||''});
  for(const d of dates.values()){
    d.methods=groupAmounts(d.payments.map(p=>({key:p.method!,amount:p.amount!})));
    d.items=groupAmounts(d.payments.map(p=>({key:p.item!,amount:p.amount!})));
    const present=sum(d.classes.map(c=>c.present));Object.assign(d.summary,{fees:sum(d.payments.map(p=>p.amount)),
      dailyCash:sum(d.classes.map(c=>c.dailyCash)),payments:d.payments.length||null,present,attendancePresent:present,
      attendanceBase:sum(d.classes.map(c=>c.enrolled)),admissions:d.admissions.length||null});
  }
  return [...dates.values()].sort((a,b)=>a.date.localeCompare(b.date));
}
