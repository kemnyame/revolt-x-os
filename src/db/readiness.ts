import type { Db } from './index.js';

// Baseline from a fresh migration. Add required tables and columns when a release needs them.
// Optional feature flags never remove storage or hide missing tables from the operator.
const required: Record<string,string> = {
  assets: 'id,organisation_id,code,name,asset_type,status,location,owner_membership_id,metadata,created_at,updated_at',
  audit_logs: 'id,organisation_id,actor_user_id,session_id,action,resource_type,resource_id,outcome,ip_address,user_agent,before_state,after_state,metadata,created_at,severity,source,previous_event_hash,event_hash,integrity_version',
  auth_configuration_state: 'key,value_hash,updated_at',
  automations: 'id,organisation_id,name,trigger_event,action_type,action_config,is_active,run_count,last_run_at,created_by,created_at,updated_at',
  branches: 'id,organisation_id,code,name,timezone,address,is_active,created_at,updated_at',
  departments: 'id,organisation_id,branch_id,parent_id,code,name,is_active,created_at,updated_at',
  documents: 'id,organisation_id,name,category,mime_type,content,status,version,created_by,created_at,updated_at',
  integrations: 'id,organisation_id,name,integration_type,endpoint_url,status,config,created_by,created_at,updated_at',
  membership_roles: 'membership_id,role_id,scope_type,scope_id,granted_by,created_at',
  module_clients: 'id,organisation_id,name,client_id,client_secret_hash,permissions,is_active,created_by,created_at,last_used_at',
  notifications: 'id,organisation_id,user_id,title,body,is_read,created_at',
  operation_items: 'id,organisation_id,title,description,status,priority,owner_membership_id,branch_id,department_id,team_id,due_at,source_module,external_ref,metadata,version,created_by,created_at,updated_at',
  organisation_memberships: 'id,organisation_id,user_id,job_title,employee_number,status,joined_at,login_staff_id',
  organisations: 'id,slug,name,status,settings,created_at,updated_at',
  outbox_events: 'id,organisation_id,topic,aggregate_type,aggregate_id,payload,created_at,published_at,attempts,last_error',
  password_reset_tokens: 'id,user_id,token_hash,expires_at,used_at,requested_ip,created_at,organisation_id,purpose',
  permissions: 'id,key,description,created_at',
  role_permissions: 'role_id,permission_id',
  roles: 'id,organisation_id,key,name,description,is_system,created_at,updated_at',
  saas_backup_jobs: 'id,provider_organisation_id,customer_organisation_id,backup_type,status,progress,phase,table_count,row_count,size_bytes,checksum_sha256,snapshot,error,requested_by,requested_at,started_at,completed_at,retention_until,metadata,updated_at',
  saas_customer_domains: 'id,provider_organisation_id,customer_organisation_id,domain,domain_type,status,created_at,updated_at,verified_at',
  saas_customers: 'provider_organisation_id,customer_organisation_id,customer_type,school_type,primary_contact_name,primary_contact_email,primary_contact_phone,address,notes,status,created_by,created_at,updated_at',
  saas_invoice_lines: 'id,invoice_id,description,quantity,unit_price,amount,metadata',
  saas_invoices: 'id,provider_organisation_id,customer_organisation_id,subscription_id,invoice_no,status,currency,subtotal,discount,tax,total,amount_paid,issued_at,due_at,paid_at,notes,created_by,created_at,updated_at',
  saas_plan_modules: 'plan_id,module_id,included',
  saas_pricing_plans: 'id,product_id,plan_key,name,description,monthly_price,termly_price,annual_price,currency,student_limit,staff_limit,campus_limit,storage_gb,is_custom,is_active,sort_order,created_at,updated_at',
  saas_product_modules: 'id,product_id,module_key,name,description,base_monthly_price,dependency_keys,is_core,is_active,sort_order,created_at,updated_at',
  saas_products: 'id,product_key,name,description,status,created_at,updated_at',
  saas_provisioning_jobs: 'id,provider_organisation_id,customer_organisation_id,product_id,action,status,details,error,created_by,created_at,completed_at,updated_at',
  saas_report_requests: 'id,provider_organisation_id,customer_organisation_id,report_key,report_name,category,format,status,progress,parameters,result,error,requested_by,requested_at,started_at,completed_at,expires_at,updated_at',
  saas_school_order_payments: 'id,provider_organisation_id,order_id,amount,currency,payment_method,provider_reference,idempotency_key,recorded_by,paid_at,created_at',
  saas_school_orders: 'id,provider_organisation_id,invoice_no,school_details,status,currency,total,amount_paid,due_at,paid_at,claimed_school_id,claimed_at,created_by,created_at,updated_at',
  saas_subscription_modules: 'subscription_id,module_id,enabled,price_override,limits,updated_at',
  saas_subscription_payments: 'id,provider_organisation_id,customer_organisation_id,invoice_id,subscription_id,amount,currency,payment_method,provider,provider_reference,paid_at,recorded_by,created_at,idempotency_key',
  saas_subscriptions: 'id,provider_organisation_id,customer_organisation_id,product_id,plan_id,billing_frequency,status,currency,recurring_amount,starts_at,trial_ends_at,current_period_start,current_period_end,grace_ends_at,cancelled_at,limits,metadata,created_by,created_at,updated_at,license_code,provisioned_at,last_synced_at',
  saas_usage_snapshots: 'id,provider_organisation_id,customer_organisation_id,product_id,metric_key,metric_value,measured_at',
  schema_migrations: 'version,applied_at',
  school_accounts: 'organisation_id,user_id,email,first_name,last_name,status,updated_at',
  school_credentials: 'organisation_id,user_id,password_hash,must_change_password,initialized_at,updated_at',
  sessions: 'id,user_id,organisation_id,refresh_token_hash,ip_address,user_agent,expires_at,revoked_at,created_at,last_used_at,password_change_required',
  team_members: 'team_id,membership_id,role,created_at',
  teams: 'id,organisation_id,department_id,name,description,is_active,created_at,updated_at',
  users: 'id,email,password_hash,first_name,last_name,status,email_verified_at,last_login_at,created_at,updated_at,must_change_password,school_password_bootstrapped_at',
  workflow_definitions: 'id,organisation_id,key,name,description,version,status,trigger_type,trigger_config,created_by,created_at,updated_at',
  workflow_instances: 'id,organisation_id,workflow_definition_id,status,context,idempotency_key,started_by,started_at,completed_at,error',
  workflow_step_runs: 'id,workflow_instance_id,workflow_step_id,status,attempt,input,output,error,assigned_membership_id,due_at,started_at,completed_at',
  workflow_steps: 'id,workflow_definition_id,step_key,name,step_type,position,config,retry_policy',
};

export async function databaseReadiness(db: Db) {
  const missingTables:string[] = [], missingColumns:string[] = [], inaccessible:string[] = [];
  const {rows} = await db.query(`
    SELECT c.relname AS name, array_agg(a.attname::text) AS cols,
      has_table_privilege(c.oid,'SELECT') AND pg_table_is_visible(c.oid) AS usable
    FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace
    JOIN pg_catalog.pg_attribute a ON a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped
    WHERE n.nspname='revolt_x_os' AND c.relkind IN ('r','p')
    GROUP BY c.oid,c.relname`);
  const tables = new Map(rows.map(r => [r.name, r]));
  for (const [name, columns] of Object.entries(required)) {
    const table = tables.get(name);
    if (!table) { missingTables.push(name); continue; }
    if (!table.usable) inaccessible.push(name);
    for (const col of columns.split(',')) if (!table.cols.includes(col)) missingColumns.push(name+'.'+col);
  }
  const expected = Object.keys(required).length;
  return {status: missingTables.length || missingColumns.length || inaccessible.length ? 'degraded' : 'ready',
    expected, present:expected-missingTables.length, missingTables, missingColumns, inaccessible};
}

export function databaseUnavailable(error: unknown) {
  const code=String((error as any)?.code || '');
  return /^(08...|42P01|42703|3F000|57P0[123]|53...|ECONNREFUSED|EHOSTUNREACH|ECONNRESET|ETIMEDOUT|EPIPE|ENOTFOUND|EAI_AGAIN)$/.test(code)
    || /timeout exceeded when trying to connect|connection terminated unexpectedly|connection terminated due to connection timeout/i.test(String((error as any)?.message || ''));
}

// Retry only the idempotent schema bootstrap. Do not replay payments or business requests.
export async function prepareDatabase(bootstrap:()=>Promise<void>,pause=(ms:number)=>new Promise<void>(resolve=>setTimeout(resolve,ms))) {
  for (let attempt=0; ; attempt++) {
    try { await bootstrap(); return; }
    catch (error) {
      if(attempt>=3 || !databaseUnavailable(error) ||
        ['42P01','42703','3F000'].includes(String((error as any)?.code))) throw error;
      const delay=1000 * 2**attempt;
      console.warn('Database connection unavailable at startup. Retrying in %d ms.', delay);
      await pause(delay);
    }
  }
}
