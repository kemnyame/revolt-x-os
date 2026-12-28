import {AsyncLocalStorage} from 'node:async_hooks';
import type {SchoolDb} from './db.js';

// Only keep display fields from the authenticated identity. Never copy session tokens or request bodies.
type Identity={id:string;organisation_id:string;first_name?:string;last_name?:string};
const context=new AsyncLocalStorage<{actor?:{id:string;org:string;name:string;role:string}}>();
export function auditScope(done:()=>void){context.run({},done)}
export function rememberActor(user:Identity,role:string){
  const scope=context.getStore();
  if(scope)scope.actor={id:user.id,org:user.organisation_id,name:[user.first_name,user.last_name].filter(Boolean).join(' ').trim(),role};
}
export function actorMetadata(org:string,id:string|null|undefined,metadata:any={}){
  const actor=context.getStore()?.actor;
  const {_actor,_subject,...safe}=metadata??{};
  return {...safe,...(actor&&actor.id===id&&actor.org===org?{_actor:{name:actor.name,role:actor.role}}:{})};
}

// Resource IDs also contain non-UUID values (role keys, dates and settings).
const uuid=(expr:string)=>`CASE WHEN (${expr}) ~* '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$' THEN (${expr})::uuid END`;
const recordId=uuid('e.resource_id');
const named=(table:string,column='r.name')=>`(SELECT jsonb_build_object('label',${column})
  FROM ${table} r WHERE r.organisation_id=e.organisation_id AND r.id=${recordId})`;
const studentRecord=(table:string,fields='',joins='')=>`(SELECT jsonb_build_object('studentId',r.student_id${fields})
  FROM ${table} r ${joins} WHERE r.organisation_id=e.organisation_id AND r.id=${recordId})`;
const feeJoin=`LEFT JOIN student_fees sf ON sf.id=r.student_fee_id AND sf.organisation_id=r.organisation_id
  LEFT JOIN fee_items f ON f.id=sf.fee_item_id AND f.organisation_id=r.organisation_id`;
const staff=(match:string)=>`(SELECT jsonb_build_object('label',concat_ws(' · ',nullif(trim(concat_ws(' ',d.first_name,d.last_name)),''),coalesce(d.employee_number,d.login_staff_id)))
  FROM school_user_directory d WHERE d.organisation_id=e.organisation_id AND (${match}) LIMIT 1)`;
const lookup:Record<string,string>={
  grading_band:named('grading_bands'),report_signature:named('report_signatures','r.display_name'),
  academic_years:named('academic_years'),terms:named('terms'),school_security_settings:`jsonb_build_object('label',sp.school_name)`,
  report_reviewer_assignment:staff(`d.os_user_id=${uuid("e.metadata->>'reviewerOsUserId'")}`),
  timetable_teacher_unavailability:staff(`d.os_user_id=coalesce((SELECT teacher_os_user_id FROM timetable_teacher_unavailability t WHERE t.id=${recordId} AND t.organisation_id=e.organisation_id),${uuid("e.metadata->>'teacherOsUserId'")})`),
  school_role:`(SELECT jsonb_build_object('label',r.name) FROM school_roles r WHERE r.organisation_id=e.organisation_id AND r.key=e.resource_id)`,
  timetable_entry:`(SELECT jsonb_build_object('label',concat_ws(' · ',c.name,s.name,t.start_time)) FROM timetable_entries t
    JOIN classrooms c ON c.id=t.classroom_id AND c.organisation_id=t.organisation_id LEFT JOIN subjects s ON s.id=t.subject_id AND s.organisation_id=t.organisation_id
    WHERE t.id=${recordId} AND t.organisation_id=e.organisation_id)`,
  class_subject:`coalesce((SELECT jsonb_build_object('label',concat_ws(' · ',c.name,s.name)) FROM class_subjects x
    JOIN classrooms c ON c.id=x.classroom_id AND c.organisation_id=x.organisation_id
    JOIN subjects s ON s.id=x.subject_id AND s.organisation_id=x.organisation_id WHERE x.id=${recordId} AND x.organisation_id=e.organisation_id),
    (SELECT jsonb_build_object('label',concat_ws(' · ',c.name,s.name)) FROM classrooms c
    JOIN subjects s ON s.organisation_id=c.organisation_id AND s.id=${uuid("e.metadata->>'subjectId'")}
    WHERE c.id=${uuid("e.metadata->>'classroomId'")} AND c.organisation_id=e.organisation_id))`,
  finance_eod_run:named('finance_eod_runs','r.business_date'),finance_tax_payment:named('finance_tax_payments',"concat_ws(' · ',r.authority_reference,r.receipt_reference,r.payment_date)"),
  finance_tax_obligation:named('finance_tax_obligations',"concat_ws(' · ',r.filing_reference,r.due_date)"),
  finance_budget:named('finance_budgets',"concat_ws(' – ',r.period_start,r.period_end)"),
  communication_outbox:named('communication_outbox','r.recipient_name'),
  system_error:named('system_errors',"concat_ws(' · ',r.error_code,r.request_id)"),
  school_user:staff(`d.os_user_id=${recordId}`),
  student:`jsonb_build_object('studentId',e.resource_id)`,
  payment:studentRecord('payments',`,'reference',r.reference,'amount',r.amount,'fee',f.name,'method',r.payment_method,
    'reason',CASE WHEN e.action='payment.voided' THEN r.void_reason END`,feeJoin),
  finance_student_receipt:studentRecord('finance_student_receipts',`,'reference',r.reference,'receipt',r.receipt_no,'amount',r.amount,
    'reason',CASE WHEN e.action='finance.student_receipt.reversed' THEN r.reversal_reason END,
    'fee',(SELECT string_agg(DISTINCT f.name,', ' ORDER BY f.name) FROM payments p
      JOIN student_fees sf ON sf.id=p.student_fee_id AND sf.organisation_id=p.organisation_id
      JOIN fee_items f ON f.id=sf.fee_item_id AND f.organisation_id=p.organisation_id
      WHERE p.finance_receipt_id=r.id AND p.organisation_id=r.organisation_id AND p.student_id=r.student_id)`),
  payment_intent:studentRecord('payment_intents',`,'reference',r.reference,'amount',r.amount,'currency',r.currency,'fee',f.name`,feeJoin),
  fee_payment_request:studentRecord('fee_payment_requests',`,'amount',r.amount,'fee',f.name`,feeJoin),
  canteen_receipt:studentRecord('canteen_receipts',`,'label',initcap(r.meal)||' · '||r.period,'amount',r.amount_minor/100.0,'currency',r.currency,
    'reference',r.reference,'receipt',r.reference,'method',r.method,'studentName',r.student_name,'admissionNo',r.admission_no`),
  transport_bus:named('transport_buses','r.plate'),transport_route:named('transport_routes'),
  transport_assignment:studentRecord('transport_assignments',`,'label',route.name`,'JOIN transport_routes route ON route.organisation_id=r.organisation_id AND route.id=r.route_id'),
  transport_event:studentRecord('transport_events',`,'label',concat_ws(' · ',r.route_name,r.plate,r.service_day,r.direction,r.status)`),
  canteen_order:studentRecord('canteen_orders',`,'label',r.meal_name,'amount',r.price_minor/100.0,'reference',r.reference,'currency',r.currency`),
  academic_statement_request:studentRecord('academic_statement_requests',`,'reference',r.statement_reference`),
  report_comment:studentRecord('report_comments'),student_promotion:studentRecord('student_promotions'),
  enrolment:studentRecord('enrolments',`,'label',cls.name`,'LEFT JOIN classrooms cls ON cls.id=r.classroom_id AND cls.organisation_id=r.organisation_id'),
  school_membership:staff(`d.core_membership_id=${recordId} OR d.os_user_id=coalesce((SELECT os_user_id FROM school_memberships m WHERE m.organisation_id=e.organisation_id AND m.id=${recordId}),${uuid("e.metadata->>'osUserId'")})`),
  core_membership:staff(`d.core_membership_id=${recordId}`),
  user:staff(`d.os_user_id=${recordId}`),
  staff_payroll_profile:staff(`d.os_user_id=coalesce((SELECT os_user_id FROM staff_payroll_profiles p WHERE p.organisation_id=e.organisation_id AND p.id=${recordId}),${recordId})`),
  staff_leave_request:staff(`d.os_user_id=(SELECT applicant_os_user_id FROM staff_leave_requests r WHERE r.organisation_id=e.organisation_id AND r.id=${recordId})`),
  teacher_assignment:staff(`d.os_user_id=coalesce((SELECT teacher_os_user_id FROM teacher_assignments r WHERE r.organisation_id=e.organisation_id AND r.id=${recordId}),${uuid("e.metadata->>'teacherOsUserId'")})`),
  school:`jsonb_build_object('label',sp.school_name)`,
  promotion_batch:`(SELECT jsonb_build_object('label',concat_ws(' → ',y.name,n.name)) FROM promotion_batches b
    JOIN academic_years y ON y.id=b.from_academic_year_id AND y.organisation_id=b.organisation_id
    JOIN academic_years n ON n.id=b.to_academic_year_id AND n.organisation_id=b.organisation_id
    WHERE b.id=${recordId} AND b.organisation_id=e.organisation_id)`,
  school_profile:`jsonb_build_object('label',sp.school_name)`,school_session:`jsonb_build_object('label',sp.school_name)`,
  guardian:named('guardians',"concat_ws(' ',r.first_name,r.last_name)"),
  admission_application:named('admission_applications',"concat_ws(' ',r.first_name,r.middle_name,r.last_name,'·',r.application_no)"),
  finance_expense:`(SELECT jsonb_build_object('label',concat_ws(' · ',r.expense_no,v.name),'reference',r.reference,'amount',r.amount+coalesce(r.tax_amount,0))
    FROM finance_expenses r LEFT JOIN finance_vendors v ON v.id=r.vendor_id AND v.organisation_id=r.organisation_id
    WHERE r.organisation_id=e.organisation_id AND r.id=${recordId})`,
  finance_journal_entry:named('finance_journal_entries',"concat_ws(' · ',r.entry_no,r.reference)"),
  payroll_run:named('payroll_runs',"concat_ws('-',r.period_year,lpad(r.period_month::text,2,'0'))"),
  finance_account:named('finance_accounts',"concat_ws(' · ',r.code,r.name)"),finance_vendor:named('finance_vendors'),
  finance_payment_method:named('finance_payment_methods','r.label'),finance_tax_type:named('finance_tax_types'),
  academic_year:named('academic_years'),term:named('terms'),subject:named('subjects'),classroom:named('classrooms'),
  assessment:`coalesce(${named('assessments')},(SELECT jsonb_build_object('label',prior.metadata->>'name')
    FROM school_audit_logs prior WHERE prior.organisation_id=e.organisation_id AND prior.resource_type='assessment'
    AND prior.resource_id=e.resource_id AND prior.action='assessment.deleted' AND prior.metadata->>'name' IS NOT NULL
    ORDER BY prior.created_at DESC LIMIT 1))`,
  assessment_category:named('assessment_categories'),grade_level:named('grade_levels'),
  lesson_note:named('lesson_notes','r.title'),homework:named('homework_assignments','r.title'),fee_item:named('fee_items'),
  canteen_menu:named('canteen_menu_items'),canteen_inventory:named('canteen_inventory'),announcement:named('school_announcements','r.title'),
  payroll_grade:named('payroll_grades'),payroll_component:named('payroll_components'),timetable_break:named('timetable_breaks','r.label')
};

// Only server-defined SQL fragments are used. New rows preserve the names at the time of the action.
// For historical events the same resolution runs in one scoped query, without rewriting old evidence.
function subjects(input:string,kind?:string){
  const resolve=kind!==undefined ? (Object.hasOwn(lookup,kind)?lookup[kind]:'NULL::jsonb')
    :`CASE e.resource_type ${Object.entries(lookup).map(([k,v])=>`WHEN '${k}' THEN ${v}`).join('\n')} END`;
  return `WITH records AS MATERIALIZED (
    SELECT e.*,sp.currency school_currency,coalesce(e.metadata->'_subject',${resolve},'{}'::jsonb) details
    FROM (${input}) e LEFT JOIN school_profiles sp ON sp.organisation_id=e.organisation_id
  )
  SELECT r.*,jsonb_strip_nulls(r.details||jsonb_build_object(
    'studentId',coalesce(r.details->>'studentId',r.metadata->>'studentId'),
    'studentName',coalesce(r.details->>'studentName',r.metadata->>'studentName',
      nullif(trim(concat_ws(' ',s.first_name,s.middle_name,s.last_name)),''),CASE WHEN r.resource_type='student' THEN r.metadata->>'name' END),
    'admissionNo',coalesce(r.details->>'admissionNo',r.metadata->>'admissionNo',s.admission_no),
    'currency',coalesce(r.details->>'currency',r.metadata->>'currency',r.school_currency)
  )) subject,
    coalesce(nullif(r.metadata#>>'{_actor,name}',''),nullif(trim(concat_ws(' ',u.first_name,u.last_name)),'')) actor_name,
    coalesce(r.metadata#>>'{_actor,staff}',u.employee_number,u.login_staff_id) actor_staff_id
  FROM records r LEFT JOIN students s ON s.organisation_id=r.organisation_id
    AND s.id=${uuid("coalesce(r.details->>'studentId',r.metadata->>'studentId')")}
  LEFT JOIN school_user_directory u ON u.organisation_id=r.organisation_id AND u.os_user_id=r.actor_os_user_id`;
}

export async function recordAudit(client:SchoolDb,org:string,id:string,action:string,type:string,record:string|null|undefined,metadata:any){
  const input=`SELECT $1::uuid organisation_id,$2::uuid actor_os_user_id,$3::text action,$4::text resource_type,$5::text resource_id,$6::jsonb metadata`;
  await client.query(`INSERT INTO school_audit_logs(organisation_id,actor_os_user_id,action,resource_type,resource_id,metadata)
    SELECT organisation_id,actor_os_user_id,action,resource_type,resource_id,
      metadata||jsonb_build_object('_subject',subject,'_actor',jsonb_strip_nulls(jsonb_build_object(
        'name',actor_name,'role',metadata#>>'{_actor,role}','staff',actor_staff_id)))
    FROM (${subjects(input,type)}) resolved`,[org,id,action,type,record??null,JSON.stringify(actorMetadata(org,id,metadata))]);
}

const financial="resource_type IN ('payment','finance_student_receipt','finance_expense','fee_payment_request','payment_intent','fee_item','canteen_order','canteen_receipt')";
function projection(input:string,changes=false,paged=false){
  const publicFields=['name','title','code','status','schoolRole','role','roleName','jobTitle','firstName','lastName','staffId',
    'employeeNumber','emailConfigured','amount','balance','className','termName','academicYear','first_name','last_name','middle_name',
    'classroom_id','teacher_os_user_id','subject_id','day_of_week','start_time','end_time','room','is_locked','is_active','stream','capacity',
    'class_teacher_os_user_id','classTeacherOsUserId','grade_level_id','requested_grade_code','application_no'];
  const visible=(col:string)=>`(SELECT jsonb_object_agg(key,value) FROM jsonb_each(CASE WHEN jsonb_typeof(${col})='object' THEN ${col} ELSE '{}'::jsonb END)
    WHERE key IN (${publicFields.map(x=>"'"+x+"'").join(',')}) AND jsonb_typeof(value) IN ('number','boolean','string','null')) ${col}`;
  const extra=changes?','+visible('old_value')+','+visible('new_value'):'';
  return `SELECT ${paged?"unfiltered_total,":""}id,organisation_id,created_at,created_at performed_at,action,resource_type,resource_id,actor_os_user_id,
    actor_name,actor_staff_id,metadata#>>'{_actor,role}' actor_role,
    coalesce(actor_name,'Name unavailable · '||actor_os_user_id::text,'Actor not recorded') performed_by,
    coalesce(nullif(concat_ws(' · ',nullif(subject->>'studentName',''),nullif(subject->>'admissionNo',''),
      coalesce(nullif(subject->>'label',''),${changes?"nullif(performed_on,''),":''}metadata->>'performedOn',
        CASE WHEN resource_type<>'student' THEN metadata->>'name' END)),''),metadata->>'staffId',
        metadata->>'school',metadata->>'code',metadata->>'fileName',resource_id,replace(resource_type,'_',' ')) performed_on,
    subject->>'studentId' student_id,subject->>'studentName' student_name,subject->>'admissionNo' admission_no,
    coalesce(subject->>'reference',metadata->>'originalReference',metadata->>'reference') reference,
    coalesce(subject->>'receipt',metadata->>'receiptNo') receipt_no,subject->>'fee' fee_name,
    CASE WHEN ${financial} THEN coalesce(subject->>'amount',metadata->>'amount') END amount,
    CASE WHEN ${financial} THEN subject->>'currency' END currency,
    CASE WHEN ${financial} OR resource_type='student' THEN coalesce(metadata->>'reason',subject->>'reason') END reason,
    coalesce(metadata->>'fromStatus',metadata->>'oldStatus') previous_status,
    coalesce(metadata->>'status',metadata->>'newStatus',CASE WHEN action IN ('finance.student_receipt.reversed','payment.voided','finance.expense_voided') THEN 'voided' END) new_status,
    metadata->>'voidedPayments' voided_payments,metadata->>'reversalEntryId' reversal_entry_id,
    coalesce(metadata->>'changedFields',
      CASE WHEN metadata ? 'count' THEN concat_ws(' · ',metadata->>'date',concat(metadata->>'count',' records')) END,
      CASE WHEN metadata ? 'role' OR metadata ? 'schoolRole' THEN 'Role · '||coalesce(metadata->>'schoolRole',metadata->>'role') END
    ) changed_fields,coalesce(subject->>'method',metadata->>'method') payment_method,
    metadata ? '_subject' captured,created_at occurred_at,NULL::uuid academic_year_id,NULL::uuid term_id,NULL::uuid classroom_id${extra}
  FROM (${subjects(input)}) logs`;
}
export const activityReportSql=projection('SELECT * FROM school_audit_logs WHERE organisation_id=$1');
type Filters={q?:string|undefined;limit:number;offset?:number|undefined;action?:string|undefined;resourceType?:string|undefined;from?:string|undefined;to?:string|undefined};
export async function schoolAuditRows(db:SchoolDb,org:string,q:Filters,changes=false){
  const args:any[]=[org,q.action??null,q.resourceType??null,q.from??null,q.to??null,q.limit,q.offset??0];
  const page='ORDER BY created_at DESC,id DESC LIMIT $6 OFFSET $7';
  const source=`SELECT *,count(*) OVER() unfiltered_total FROM ${changes?'school_change_logs':'school_audit_logs'} WHERE organisation_id=$1
    AND ($2::text IS NULL OR action=$2) AND ($3::text IS NULL OR resource_type=$3)
    AND ($4::date IS NULL OR created_at>=($4::date::timestamp AT TIME ZONE 'UTC'))
    AND ($5::date IS NULL OR created_at<(($5::date+interval '1 day') AT TIME ZONE 'UTC'))`;
  const search=q.q?.trim();
  if(search)args.push(search);
  const sql=projection(source+(search?'':' '+page),changes,true);
  const filter=search?` WHERE strpos(lower(concat_ws(' ',performed_by,actor_os_user_id,actor_staff_id,actor_role,action,
    translate(action,'._','  '),performed_on,resource_type,resource_id,student_id,reference,receipt_no,fee_name,amount,reason,
    new_status,previous_status,changed_fields${changes?',old_value,new_value':''})),lower($8::text))>0`:'';
  return (await db.query(`SELECT events.*,${search?'count(*) OVER()':'unfiltered_total'} total_count FROM (${sql}) events${filter} ${search?page:'ORDER BY created_at DESC,id DESC'}`,args)).rows;
}

// A standalone payment can predate the journal module. Include it alongside linked journal reversals,
// while retaining journal-only history for records made before the School audit trail existed.
export async function reversalHistory(db:SchoolDb,org:string,limit:number){
  const events=projection(`SELECT * FROM school_audit_logs WHERE organisation_id=$1 AND
    action IN ('finance.student_receipt.reversed','payment.voided','finance.expense_voided')
    ORDER BY created_at DESC,id DESC LIMIT $2`);
  return (await db.query(`WITH events AS (${events}), journals AS (
      SELECT je.id,je.entry_no,je.entry_date,je.description,je.reference,je.source_type,je.reversed_at,je.reversal_entry_id,
        rev.entry_no reversal_entry_no,rev.source_id,
        coalesce(nullif(trim(concat_ws(' ',d.first_name,d.last_name)),''),je.reversed_by_os_user_id::text) actor
      FROM finance_journal_entries je
      LEFT JOIN finance_journal_entries rev ON rev.id=je.reversal_entry_id AND rev.organisation_id=je.organisation_id
      LEFT JOIN school_user_directory d ON d.organisation_id=je.organisation_id AND d.os_user_id=je.reversed_by_os_user_id
      WHERE je.organisation_id=$1 AND je.reversed_at IS NOT NULL ORDER BY je.reversed_at DESC LIMIT $2
    )
    SELECT coalesce(j.id,e.id) id,j.entry_no,j.entry_date,j.description,j.reversal_entry_no,
      coalesce(j.reversed_at,e.created_at) reversed_at,coalesce(e.reference,j.reference) reference,
      coalesce(j.source_type,e.resource_type) source_type,coalesce(e.actor_name,j.actor,e.performed_by,'Actor not recorded') performed_by,
      coalesce(e.performed_on,j.description,j.entry_no) performed_on,e.amount,e.currency,e.receipt_no,e.reason
    FROM journals j FULL JOIN events e ON j.source_id::text=e.resource_id
    ORDER BY reversed_at DESC,id DESC LIMIT $2`,[org,limit])).rows;
}
