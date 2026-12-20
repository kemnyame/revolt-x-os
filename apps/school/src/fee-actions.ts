import type {SchoolDb} from './db.js';

export function requestLink(base:string|undefined,school:string,id:string){
  const url=new URL('/parent',base||'https://revolt-x-school.onrender.com');
  url.searchParams.set('school',school);
  url.searchParams.set('payRequest',id);
  return url.href;
}

// Each sandbox result is an independent preview against the current balance.
// A replay or repeated simulation must never be summed as a second receipt.
export function previewPayment(amount:number,owed:number,feeBalance?:number){
  const cents=(n:number)=>Math.max(0,Math.round(Number(n)*100));
  const payment=cents(amount),due=cents(owed);
  const applied=Math.min(payment,due,feeBalance==null?due:cents(feeBalance));
  return {applied:applied/100,remaining:(due-applied)/100,credit:(payment-applied)/100};
}

export async function guardianRequests(db:SchoolDb,g:{organisation_id:string,guardian_id:string},testMode:boolean,
    filter:{studentId?:string,ids?:string[]}={}){
  if(filter.ids&&!filter.ids.length)return [];
  const rows=(await db.query(`
    SELECT r.id,r.student_id,r.student_fee_id,r.amount,progress.received,r.note,r.created_at,r.paid_at,r.expires_at,
      s.first_name,s.last_name,s.admission_no,f.name AS fee_name,b.total,b.selected,trial.reference AS test_reference,
      CASE WHEN r.status<>'open' THEN r.status
           WHEN r.expires_at<=now() THEN 'expired'
           WHEN progress.received>=r.amount THEN 'paid'
           WHEN r.student_fee_id IS NOT NULL AND COALESCE(b.selected,0)<=0 THEN 'balance_changed'
           ELSE 'open' END AS status
    FROM fee_payment_requests r
    JOIN students s ON s.id=r.student_id AND s.organisation_id=r.organisation_id
    JOIN student_guardians sg ON sg.student_id=s.id AND sg.guardian_id=r.guardian_id
    LEFT JOIN student_fees sf ON sf.id=r.student_fee_id AND sf.student_id=s.id AND sf.organisation_id=s.organisation_id
    LEFT JOIN fee_items f ON f.id=sf.fee_item_id
    LEFT JOIN LATERAL (
      SELECT COALESCE(sum(v.balance),0) total,max(v.balance) FILTER(WHERE v.id=r.student_fee_id) selected
      FROM (
        SELECT d.id,greatest(0,d.amount_due-d.discount-COALESCE((SELECT sum(p.amount)
          FROM payments p WHERE p.student_fee_id=d.id AND p.voided_at IS NULL),0)) balance
        FROM student_fees d WHERE d.organisation_id=s.organisation_id AND d.student_id=s.id
      ) v
    ) b ON true
    LEFT JOIN LATERAL (
      SELECT COALESCE(sum(i.amount),0) received FROM payment_intents i
      WHERE i.payment_request_id=r.id AND i.organisation_id=r.organisation_id
        AND i.student_id=r.student_id AND i.guardian_id=r.guardian_id AND i.status='success'
    ) progress ON true
    LEFT JOIN LATERAL (
      SELECT pi.reference FROM payment_intents pi
      WHERE $5::boolean AND pi.organisation_id=r.organisation_id AND pi.student_id=r.student_id
        AND pi.guardian_id=r.guardian_id AND pi.payment_request_id=r.id
        AND pi.status='cancelled' AND pi.provider_payload->>'schoolSimulation'='true'
      ORDER BY pi.updated_at DESC LIMIT 1
    ) trial ON true
    WHERE r.organisation_id=$1 AND r.guardian_id=$2
      AND ($3::uuid IS NULL OR r.student_id=$3::uuid)
      AND ($4::text[] IS NULL OR r.id::text=ANY($4::text[]))
    ORDER BY (r.status='open') DESC,r.created_at DESC LIMIT 100
  `,[g.organisation_id,g.guardian_id,filter.studentId??null,filter.ids??null,testMode])).rows;
  return rows.map(({total,selected,...r}:any)=>{
    const remaining=Math.max(0,Math.round(Number(r.amount)*100)-Math.round(Number(r.received)*100))/100;
    const payable=r.status==='open'?Math.min(remaining,r.student_fee_id?Number(selected):remaining):0;
    return {...r,payable,testMode,preview:previewPayment(payable,total,r.student_fee_id?Number(selected):undefined)};
  });
}
