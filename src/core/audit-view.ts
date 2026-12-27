import type {Db} from '../db/index.js';

// The same tenant-scoped lookups are used when signing a new event and when reading older events.
// IDs can be composite (e.g. plan:module). Cast only UUID-shaped values.
const id=`(CASE WHEN e.resource_id ~* '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$' THEN e.resource_id::uuid END)`;
const person=(alias:string)=>`nullif(trim(concat_ws(' ',${alias}.first_name,${alias}.last_name)),'')`;
const organisation='e.organisation_id';
const memberName=`coalesce(${person('u')},u.email)`;
const owned=(table:string,col='r.name')=>`(SELECT ${col} FROM ${table} r WHERE r.id=${id} AND r.organisation_id=${organisation})`;
const managed=(table:string,extra='')=>`(SELECT concat_ws(' · ',o.name${extra}) FROM ${table} r
  JOIN organisations o ON o.id=r.customer_organisation_id WHERE r.id=${id} AND r.provider_organisation_id=e.organisation_id)`;
const targets:Record<string,string>={
  user:`(SELECT ${memberName} FROM users u WHERE u.id=${id} AND (u.id=e.actor_user_id OR EXISTS(
    SELECT 1 FROM organisation_memberships m WHERE m.user_id=u.id AND (m.organisation_id=e.organisation_id OR EXISTS(
      SELECT 1 FROM saas_customers c WHERE c.provider_organisation_id=e.organisation_id
      AND c.customer_organisation_id=m.organisation_id AND c.customer_organisation_id::text=e.metadata->>'customerOrganisationId')))))`,
  membership:`coalesce((SELECT concat_ws(' · ',coalesce(${person('sa')},${memberName}),coalesce(m.employee_number,m.login_staff_id))
    FROM organisation_memberships m JOIN users u ON u.id=m.user_id LEFT JOIN school_accounts sa ON sa.user_id=m.user_id AND sa.organisation_id=m.organisation_id
    WHERE m.id=${id} AND m.organisation_id=e.organisation_id),
    (SELECT concat_ws(' · ',${memberName},e.after_state->>'employee_number') FROM users u
      WHERE e.after_state->>'organisation_id'=e.organisation_id::text AND e.after_state->>'id'=e.resource_id AND u.id::text=e.after_state->>'user_id'))`,
  hotel:"e.metadata->>'slug'",
  session:`coalesce((SELECT ${memberName} FROM sessions s JOIN users u ON u.id=s.user_id
    WHERE s.id=${id} AND s.organisation_id=e.organisation_id),CASE WHEN e.action IN ('auth.login','auth.logout') THEN ${person('actor')} END)`,
  organisation:`(SELECT o.name FROM organisations o WHERE o.id=${id} AND (o.id=e.organisation_id OR EXISTS(
    SELECT 1 FROM saas_customers c WHERE c.customer_organisation_id=o.id AND c.provider_organisation_id=e.organisation_id)))`,
  saas_subscription:managed('saas_subscriptions'),saas_invoice:managed('saas_invoices',',r.invoice_no'),
  saas_report_request:managed('saas_report_requests',',r.report_name'),saas_backup_job:managed('saas_backup_jobs',',r.backup_type'),
  saas_school_order:`(SELECT concat_ws(' · ',r.school_details->>'name',r.invoice_no) FROM saas_school_orders r WHERE r.id=${id} AND r.provider_organisation_id=e.organisation_id)`,
  saas_plan:`(SELECT name FROM saas_pricing_plans WHERE id=${id})`,
  saas_product_module:`(SELECT name FROM saas_product_modules WHERE id=${id})`,
  role:`(SELECT name FROM roles WHERE id=${id} AND (organisation_id IS NULL OR organisation_id=e.organisation_id))`,
  branch:owned('branches'),department:owned('departments'),team:owned('teams'),asset:owned('assets'),
  document:owned('documents'),operation:owned('operation_items','r.title'),notification:owned('notifications','r.title'),
  automation:owned('automations'),integration:owned('integrations'),module_client:owned('module_clients'),
  workflow_definition:owned('workflow_definitions'),
  workflow_instance:`(SELECT d.name FROM workflow_instances i JOIN workflow_definitions d ON d.id=i.workflow_definition_id
    WHERE i.id=${id} AND d.organisation_id=e.organisation_id AND i.organisation_id=e.organisation_id)`,
  workflow_step_run:`(SELECT s.name FROM workflow_step_runs r JOIN workflow_instances i ON i.id=r.workflow_instance_id
    JOIN workflow_steps s ON s.id=r.workflow_step_id AND s.workflow_definition_id=i.workflow_definition_id
    WHERE r.id=${id} AND i.organisation_id=e.organisation_id)`,
  database_table:"'Database tables'"
};
function target(kind?:string){
  const lookup=kind!==undefined?(Object.hasOwn(targets,kind)?targets[kind]:'NULL::text'):
    `CASE e.resource_type ${Object.entries(targets).map(([key,value])=>`WHEN '${key}' THEN ${value}`).join('\n')} END`;
  return `coalesce(nullif(e.metadata#>>'{_audit,target}',''),nullif(${lookup},''),
      nullif(concat_ws(' · ',e.after_state->>'planKey',e.after_state->>'moduleKey'),''),
      e.after_state->>'name',e.before_state->>'name',e.after_state->>'title',e.before_state->>'title',
      e.after_state->>'invoice_no',e.after_state->>'email',e.metadata->>'name',e.resource_id,replace(e.resource_type,'_',' '))`;
}
const actorName=`coalesce(nullif(e.metadata#>>'{_audit,actor}',''),${person('school_actor')},${person('actor')},actor.email)`;
const joinActor=`LEFT JOIN users actor ON actor.id=e.actor_user_id
  LEFT JOIN school_accounts school_actor ON school_actor.user_id=actor.id AND school_actor.organisation_id=e.organisation_id`;
export function auditContextSql(kind:string){
  return `SELECT (SELECT event_hash FROM audit_logs WHERE organisation_id=$1 AND event_hash IS NOT NULL ORDER BY created_at DESC,id DESC LIMIT 1) event_hash,
    ${actorName} actor,${target(kind)} target FROM (SELECT $1::uuid organisation_id,$2::uuid actor_user_id,$3::text resource_id,
    $4::text action,$5::jsonb metadata,$6::jsonb before_state,$7::jsonb after_state,$8::text resource_type) e ${joinActor}`;
}

const fields=['name','title','first_name','last_name','role','roles','status','membership_status','user_status','job_title','is_active',
  'included','enabled','modules','planKey','moduleKey','currency','amount','total','amount_paid','invoice_no','billing_frequency',
  'current_period_end','trial_ends_at','metricKey','metricValue','count','newAdministrator','previousAdminUserId','newAdministratorId','plan_id','reference','payment_method','action','reason'];
function publicValues(v:any){
  if(!v||typeof v!=='object')return null;
  const safe:Record<string,unknown>={};
  for(const k of fields){
    if(!Object.hasOwn(v,k))continue;
    const value=v[k];
    if(value===null||['number','boolean','string'].includes(typeof value))safe[k]=value;
    if(Array.isArray(value)&&value.every(x=>typeof x==='string'))safe[k]=value;
  }
  return safe;
}
export function auditDisplay(row:any){
  const before=publicValues(row.before_state),after=publicValues(row.after_state),meta=publicValues(row.metadata);
  const changes:string[]=[];
  const label=(v:unknown)=>Array.isArray(v)?(v.join(', ')||'none'):String(v??'none');
  for(const [key,value] of Object.entries(after??{})){
    if(before&&Object.hasOwn(before,key)&&label(before[key])===label(value))continue;
    const was=before&&Object.hasOwn(before,key)?label(before[key])+' → ':'';
    changes.push(key.replaceAll('_',' ')+' · '+was+label(value));
  }
  if(meta?.reason)changes.push('Reason · '+meta.reason);
  return {...row,before_state:before,after_state:after,metadata:meta,changes:changes.join(' | ')};
}
type Query={limit:number;offset?:number|undefined;cursor?:string|undefined;action?:string|undefined;outcome?:string|undefined;q?:string|undefined};
export async function auditRows(db:Db,org:string,q:Query,exact=false){
  const args:any[]=[org,q.cursor??null,q.action??null,q.outcome??null,q.limit,q.offset??0];
  const search=q.q?.trim();
  const page='ORDER BY created_at DESC,id DESC LIMIT $5 OFFSET $6';
  if(search)args.push(search);
  const sql=`WITH events AS (
    SELECT *,count(*) OVER() event_count FROM audit_logs WHERE organisation_id=$1 AND ($2::timestamptz IS NULL OR created_at<$2)
      AND ($3::text IS NULL OR ${exact?'action=$3':"action ILIKE '%'||$3||'%'"}) AND ($4::text IS NULL OR outcome=$4)
    ${search?'':page}
  ), details AS MATERIALIZED (
    SELECT e.id,e.actor_user_id,e.action,e.resource_type,e.resource_id,e.outcome,e.severity,e.source,e.created_at,e.event_count,
      e.before_state,e.after_state,e.metadata,e.event_hash,e.previous_event_hash,${exact?'':'e.session_id,e.ip_address,e.user_agent,'}coalesce(school_actor.first_name,actor.first_name) first_name,coalesce(school_actor.last_name,actor.last_name) last_name,
      CASE WHEN school_actor.user_id IS NULL THEN actor.email ELSE school_actor.email END email,
      CASE WHEN (e.action='auth.login' AND e.outcome='failure') OR e.action='auth.password_reset.requested' THEN 'Unverified requester'
        WHEN e.action='user.bootstrap.created' AND e.actor_user_id IS NULL THEN 'System setup'
        ELSE coalesce(${actorName},e.actor_user_id::text,'Actor not recorded') END performed_by,
      ${target()} performed_on, e.metadata ? '_audit' captured
    FROM events e ${joinActor}
  )
  SELECT *,${search?'count(*) OVER()':'event_count'} total_count FROM details
  ${search?`WHERE strpos(lower(concat_ws(' ',performed_by,actor_user_id,email,action,translate(action,'._','  '),
    performed_on,resource_type,resource_id,outcome,source)),lower($7::text))>0 ${page}`:'ORDER BY created_at DESC,id DESC'}`;
  return (await db.query(sql,args)).rows.map(auditDisplay);
}
