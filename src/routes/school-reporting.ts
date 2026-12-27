import type {FastifyInstance} from 'fastify';
import type {Db} from '../db/index.js';
import type {Config} from '../config.js';
import {maybeOne} from '../db/index.js';
import {requirePermission} from '../core/http.js';
import {AppError,notFound} from '../core/errors.js';
import {schoolReportQuery,csvReport} from './commercial-reporting.js';

async function managedSchool(db:Db,providerId:string,schoolId:string){
  const school=await maybeOne<any>(db,`SELECT o.id,o.name,o.slug FROM saas_customers c JOIN organisations o ON o.id=c.customer_organisation_id
    WHERE c.provider_organisation_id=$1 AND c.customer_organisation_id=$2 AND c.customer_type='school'`,[providerId,schoolId]);
  if(!school)throw notFound('Managed school');return school;
}

export function registerCommercialSchoolReporting(app:FastifyInstance,{db,config}:{db:Db;config:Config}){
  app.get('/v1/commercial-control/support/admin-activity',async(request,reply)=>{
    const a=requirePermission(request,'commercial.read'),q=schoolReportQuery.parse(request.query);
    const school=await managedSchool(db,a.organisationId,q.schoolId);
    if(!config.SCHOOL_APP_URL||!config.SCHOOL_SERVICE_KEY)throw new AppError(503,'SCHOOL_NOT_CONFIGURED','The School connection is not configured.');
    const url=new URL(config.SCHOOL_APP_URL.replace(/\/$/,'')+'/api/internal/admin-activity');
    url.searchParams.set('organisationId',school.id);url.searchParams.set('limit',String(q.format==='csv'?10000:q.limit));
    const detailed=a.permissions.includes('commercial.audit');
    if(detailed&&q.q)url.searchParams.set('q',q.q);
    if(q.format!=='csv'&&q.offset)url.searchParams.set('offset',String(q.offset));
    if(q.from)url.searchParams.set('from',q.from);if(q.to)url.searchParams.set('to',q.to);
    const response=await fetch(url,{headers:{'x-revolt-service-key':config.SCHOOL_SERVICE_KEY},signal:AbortSignal.timeout(20000)}).catch(()=>null);
    if(!response?.ok)throw new AppError(503,'SCHOOL_LOGS_UNAVAILABLE','School administrator logs could not be loaded. Please try again.');
    const payload:any=await response.json().catch(()=>null);
    if(!Array.isArray(payload?.rows))throw new AppError(503,'SCHOOL_LOGS_UNAVAILABLE','The School log response could not be verified.');
    if(q.format==='csv'&&Number(payload.total)>payload.rows.length)throw new AppError(413,'REPORT_TOO_LARGE','The report has more than 10,000 entries. Select a shorter reporting period.');
    const ids=[...new Set(payload.rows.map((row:any)=>row.actor_os_user_id).filter(Boolean))];
    const users=ids.length?(await db.query(`SELECT u.id,sa.email,sa.first_name,sa.last_name FROM users u
      JOIN organisation_memberships m ON m.user_id=u.id JOIN school_accounts sa ON sa.user_id=m.user_id AND sa.organisation_id=m.organisation_id
      WHERE u.id=ANY($1::uuid[]) AND m.organisation_id=$2`,[ids,school.id])).rows:[];
    const directory=new Map(users.map(u=>[u.id,u]));
    const rows=payload.rows.map((row:any)=>{
      const user=directory.get(row.actor_os_user_id);
      const actor=row.actor_name||[user?.first_name,user?.last_name].filter(Boolean).join(' ')||(row.actor_os_user_id?'Name unavailable · '+row.actor_os_user_id:'Actor not recorded');
      const {id,actor_os_user_id,action,resource_type,resource_id,created_at}=row;
      const base={id,actor_os_user_id,action,resource_type,resource_id,created_at,school_id:school.id,school_name:school.name,
        school_slug:school.slug,actor_name:actor,actor_email:user?.email??null,total_count:payload.total};
      if(!detailed)return base;
      const {performed_on,actor_role,actor_staff_id,student_name,student_id,admission_no,fee_name,reference,receipt_no,
        currency,amount,reason,previous_status,new_status,voided_payments,reversal_entry_id,changed_fields,captured,payment_method}=row;
      return {...base,performed_on,actor_role,actor_staff_id,student_name,student_id,admission_no,fee_name,reference,receipt_no,
        currency,amount,reason,previous_status,new_status,voided_payments,reversal_entry_id,changed_fields,captured,payment_method};
    });
    reply.header('cache-control','private, no-store');
    if(q.format==='csv')return reply.header('cache-control','no-store').header('content-disposition','attachment; filename="school-admin-logs-'+school.id+'-'+(q.from||'all')+'-'+(q.to||'all')+'.csv"')
      .type('text/csv; charset=utf-8').send(csvReport(rows,[
        {key:'created_at',label:'Time (UTC)'},{key:'school_name',label:'School'},{key:'actor_name',label:'Administrator'},
        {key:'actor_email',label:'Email'},{key:'actor_os_user_id',label:'Actor ID'},{key:'action',label:'Action'},
        ...(detailed?[
          {key:'actor_role',label:'Role'},{key:'actor_staff_id',label:'Staff ID'},{key:'performed_on',label:'Affected person or record'},
          {key:'student_name',label:'Student'},{key:'admission_no',label:'Admission number'},{key:'student_id',label:'Student ID'},
          {key:'fee_name',label:'Fee'},{key:'currency',label:'Currency'},{key:'amount',label:'Amount'},{key:'payment_method',label:'Payment method'},
          {key:'reference',label:'Reference'},{key:'receipt_no',label:'Receipt'},{key:'reason',label:'Reason'},
          {key:'previous_status',label:'Previous status'},{key:'new_status',label:'New status'},{key:'changed_fields',label:'Fields edited'},
          {key:'voided_payments',label:'Payments voided'},{key:'reversal_entry_id',label:'Reversal journal ID'}
        ]:[]),
        {key:'resource_type',label:'Resource'},{key:'resource_id',label:'Record'},{key:'id',label:'Event ID'}
      ]));
    return rows;
  });

  app.get('/v1/commercial-control/support/school-billing',async request=>{
    const a=requirePermission(request,'commercial.read'),q=schoolReportQuery.parse(request.query),school=await managedSchool(db,a.organisationId,q.schoolId);
    const params=[a.organisationId,q.schoolId,q.from??null,q.to??null];
    const invoices=(await db.query(`SELECT * FROM saas_invoices WHERE provider_organisation_id=$1 AND customer_organisation_id=$2
      AND ($3::date IS NULL OR created_at>=($3::date::timestamp AT TIME ZONE 'UTC')) AND ($4::date IS NULL OR created_at<(($4::date+interval '1 day') AT TIME ZONE 'UTC')) ORDER BY created_at DESC,id`,params)).rows;
    const payments=(await db.query(`SELECT p.*,i.invoice_no FROM saas_subscription_payments p LEFT JOIN saas_invoices i ON i.id=p.invoice_id
      WHERE p.provider_organisation_id=$1 AND p.customer_organisation_id=$2
        AND ($3::date IS NULL OR p.paid_at>=($3::date::timestamp AT TIME ZONE 'UTC')) AND ($4::date IS NULL OR p.paid_at<(($4::date+interval '1 day') AT TIME ZONE 'UTC')) ORDER BY p.paid_at DESC,p.id`,params)).rows;
    return{school,invoices,payments};
  });
}
