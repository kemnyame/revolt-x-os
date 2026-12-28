import type { SchoolDb } from './db.js';

// Baseline from a fresh migration. Add required tables and columns when a release needs them.
// Optional feature flags never remove storage or hide missing tables from the operator.
const required: Record<string,string> = {
  academic_statement_requests: 'id,organisation_id,student_id,guardian_id,requested_by_type,purpose,note,status,statement_reference,requested_at,reviewed_by_os_user_id,reviewed_at,issued_at,school_note',
  academic_years: 'id,organisation_id,name,start_date,end_date,status,created_at,is_locked,locked_at,locked_by_os_user_id',
  admission_applications: 'id,organisation_id,application_no,first_name,middle_name,last_name,sex,date_of_birth,requested_grade_code,previous_school,guardian_first_name,guardian_last_name,guardian_phone,guardian_email,guardian_relationship,address,notes,status,reviewed_by_os_user_id,reviewed_at,review_note,student_id,submitted_at,updated_at,source,guardian_alt_phone,emergency_contact_name,emergency_contact_phone,assigned_reviewer_os_user_id',
  admission_contacts: 'id,organisation_id,application_id,method,recipient,note,status,actor_os_user_id,created_at',
  admission_status_history: 'id,organisation_id,application_id,old_status,new_status,note,actor_os_user_id,created_at',
  assessment_categories: 'id,organisation_id,academic_year_id,term_id,code,name,default_max_score,weight_percent,sort_order,is_active,created_at,updated_at',
  assessment_scores: 'assessment_id,student_id,score,comment,updated_at',
  assessments: 'id,organisation_id,academic_year_id,term_id,classroom_id,subject_id,name,assessment_type,max_score,weight,assessment_date,created_by_os_user_id,created_at,category_id,teacher_os_user_id',
  attendance_records: 'id,organisation_id,student_id,classroom_id,attendance_date,status,note,marked_by_os_user_id,created_at,updated_at',
  canteen_receipts: 'id,organisation_id,operation_id,reference,student_id,student_name,admission_no,classroom,collector_id,collector_name,meal,period,amount_minor,currency,method,collected_at,recorded_at,journal_id,reversed_at,reversed_by,reversal_reason,reversal_id',
  canteen_receipt_days: 'organisation_id,receipt_id,student_id,meal,service_day,amount_minor,released',
  transport_buses: 'id,organisation_id,plate,capacity,driver,phone,status,updated_at',
  transport_routes: 'id,organisation_id,bus_id,name,stops,morning,afternoon,active,updated_at',
  transport_assignments: 'id,organisation_id,route_id,student_id,stop,directions,assigned_at,ended_at',
  transport_events: 'id,organisation_id,operation_id,assignment_id,student_id,route_id,bus_id,route_name,plate,stop,service_day,direction,status,actor_id,actor_name,observed_at,recorded_at',
  canteen_fee_coverage: 'organisation_id,fee_item_id,meal_type',
  canteen_inventory: 'id,organisation_id,name,unit,reorder_level,quantity',
  canteen_menu_items: 'id,organisation_id,name,description,allergens,meal_type,serve_date,price_minor,published,created_by,created_at,portion_capacity,vendor_id,vendor_cost_minor',
  canteen_orders: 'id,organisation_id,menu_id,student_id,guardian_id,meal_name,serve_date,price_minor,currency,reference,collection_hash,status,authorization_url,paid_at,collected_at,collected_by,created_at,vendor_id,vendor_cost_minor,settlement_id,provider_transaction_id,provider_channel,refund_reference,refund_reason,refund_provider_id,refund_requested_at,refunded_at,checkout_group_id,provider_payment_reference',
  canteen_plan_checkouts: 'id,organisation_id,subscription_id,student_id,guardian_id,reference,currency,total_minor,authorization_url,status,created_at,paid_at',
  canteen_stock_movements: 'id,organisation_id,inventory_id,delta,reason,actor_id,created_at',
  canteen_subscriptions: 'id,organisation_id,student_id,guardian_id,meal_type,starts_on,ends_on,active,created_at',
  canteen_vendor_settlements: 'id,organisation_id,vendor_id,amount_minor,currency,payment_reference,paid_on,actor_id,created_at',
  canteen_vendors: 'id,organisation_id,name,active,created_at',
  class_subjects: 'id,organisation_id,academic_year_id,classroom_id,subject_id,is_active,created_at,updated_at,weekly_periods,credit_hours',
  classrooms: 'id,organisation_id,academic_year_id,grade_level_id,name,stream,class_teacher_os_user_id,capacity,is_active,created_at',
  communication_outbox: 'id,organisation_id,channel,recipient_name,recipient_address,subject,body,template_key,related_type,related_id,status,provider,provider_message_id,attempt_count,last_error,created_by_os_user_id,created_at,sent_at,next_attempt_at,last_attempt_at,max_attempts,html_body,provider_status',
  enrolments: 'id,organisation_id,student_id,academic_year_id,classroom_id,status,enrolled_at',
  fee_items: 'id,organisation_id,academic_year_id,term_id,grade_level_id,name,amount,mandatory,created_at,income_account_id',
  fee_payment_requests: 'id,organisation_id,student_id,student_fee_id,guardian_id,amount,note,status,requested_by_os_user_id,expires_at,paid_at,created_at,updated_at',
  finance_accounts: 'id,organisation_id,code,name,account_type,subtype,currency,is_cash_account,is_system,is_active,opening_balance,created_at,updated_at',
  finance_budgets: 'id,organisation_id,academic_year_id,account_id,period_start,period_end,amount,notes,created_by_os_user_id,created_at,updated_at',
  finance_eod_reports: 'id,eod_run_id,organisation_id,business_date,report_key,report_name,payload,created_at',
  finance_eod_runs: 'id,organisation_id,business_date,status,started_at,completed_at,run_by_os_user_id,total_debit,total_credit,issue_count,summary,error_message',
  finance_expenses: 'id,organisation_id,expense_no,expense_date,vendor_id,expense_account_id,payment_account_id,amount,tax_amount,description,reference,status,journal_entry_id,created_by_os_user_id,created_at,updated_at',
  finance_journal_entries: 'id,organisation_id,entry_no,entry_date,description,source_type,source_id,status,reference,created_by_os_user_id,posted_at,voided_at,voided_by_os_user_id,void_reason,created_at,reversed_at,reversed_by_os_user_id,reversal_entry_id',
  finance_journal_lines: 'id,journal_entry_id,account_id,description,debit,credit',
  finance_payment_methods: 'id,organisation_id,method_key,label,settlement_account_id,provider,enabled,allow_manual_receipt,created_at,updated_at',
  finance_reference_counters: 'organisation_id,reference_key,next_number,updated_at',
  finance_student_receipt_allocations: 'id,receipt_id,student_fee_id,payment_id,income_account_id,amount,created_at',
  finance_student_receipts: 'id,organisation_id,receipt_no,student_id,payment_method_id,settlement_account_id,amount,reference,note,paid_at,status,journal_entry_id,received_by_os_user_id,created_at,reversed_at,reversed_by_os_user_id,reversal_reason,reversal_entry_id',
  finance_tax_obligations: 'id,organisation_id,tax_type_id,period_start,period_end,due_date,amount_due,amount_paid,filing_reference,notes,status,created_by_os_user_id,created_at,updated_at',
  finance_tax_payments: 'id,organisation_id,obligation_id,payment_date,amount,payment_account_id,authority_reference,receipt_reference,journal_entry_id,created_by_os_user_id,created_at',
  finance_tax_types: 'id,organisation_id,code,name,authority,rate,payable_account_id,is_active,created_at,filing_frequency',
  finance_vendors: 'id,organisation_id,name,tax_id,phone,email,address,contact_person,is_active,created_at,updated_at',
  grade_levels: 'id,organisation_id,code,name,stage,level_order,is_active',
  grading_bands: 'id,organisation_id,name,min_percentage,max_percentage,remark,sort_order,is_active',
  guardian_alert_reads: 'guardian_id,communication_id,read_at',
  guardian_notifications: 'id,organisation_id,guardian_id,event_key,subject,body,related_type,related_id,source_communication_id,created_at,read_at',
  guardian_portal_access: 'guardian_id,pin_hash,is_active,last_login_at,created_at,updated_at',
  guardian_portal_sessions: 'id,guardian_id,token_hash,expires_at,revoked_at,created_at',
  guardians: 'id,organisation_id,first_name,last_name,phone,email,address,os_user_id,created_at,updated_at',
  homework_assignments: 'id,organisation_id,academic_year_id,term_id,classroom_id,subject_id,title,instructions,due_at,max_score,status,created_by_os_user_id,created_at,updated_at,teacher_os_user_id',
  homework_submissions: 'id,homework_id,student_id,status,submitted_at,score,teacher_comment,updated_at',
  lesson_note_attachments: 'id,organisation_id,lesson_note_id,file_name,mime_type,file_size,file_data,uploaded_by_os_user_id,created_at',
  lesson_notes: 'id,organisation_id,academic_year_id,term_id,classroom_id,subject_id,teacher_os_user_id,week_no,lesson_date,title,strand,sub_strand,learning_objectives,teaching_learning_resources,introduction_activity,main_activity,plenary_activity,differentiation,assessment_method,homework,teacher_reflection,teaching_log,status,submitted_at,reviewed_by_os_user_id,reviewed_at,review_note,taught_at,created_at,updated_at',
  notification_rules: 'organisation_id,event_key,channel,enabled,updated_by_os_user_id,updated_at',
  payment_intents: 'id,organisation_id,student_id,student_fee_id,payment_request_id,guardian_id,amount,currency,method,provider,reference,status,authorization_url,provider_access_code,provider_payload,initiated_by_type,initiated_by_os_user_id,initiated_by_guardian_id,settled_payment_id,failure_reason,created_at,updated_at,paid_at,provider_channel,receipt_notified_at',
  payments: 'id,organisation_id,student_id,student_fee_id,amount,payment_method,reference,paid_at,received_by_os_user_id,note,voided_at,voided_by_os_user_id,void_reason,source,payment_intent_id,finance_receipt_id,income_account_id',
  payroll_account_settings: 'organisation_id,expense_account_id,payable_account_id,payment_account_id,updated_by_os_user_id,updated_at',
  payroll_components: 'id,organisation_id,code,name,component_type,calculation_type,default_value,rate_percent,taxable,statutory,is_active,created_by_os_user_id,created_at,updated_at,posting_account_id',
  payroll_grade_components: 'id,organisation_id,grade_id,component_id,value_override,rate_override,is_active,created_by_os_user_id,created_at,updated_at',
  payroll_grades: 'id,organisation_id,code,name,base_salary,currency,is_active,created_by_os_user_id,created_at,updated_at',
  payroll_run_item_components: 'id,payroll_run_item_id,component_id,code,name,component_type,amount,taxable,statutory,created_at,posting_account_id',
  payroll_run_items: 'id,payroll_run_id,organisation_id,os_user_id,staff_name,staff_id,base_salary,gross_earnings,total_deductions,net_pay,bank_name,bank_account_name,bank_account_number,mobile_money_number,mobile_money_network,created_at,salary_grade_code,salary_grade_name',
  payroll_runs: 'id,organisation_id,period_year,period_month,status,currency,gross_total,deductions_total,net_total,created_by_os_user_id,submitted_by_os_user_id,submitted_at,approved_by_os_user_id,approved_at,paid_by_os_user_id,paid_at,finance_journal_entry_id,payment_journal_entry_id,created_at,updated_at,published_at,published_by_os_user_id,payment_reference,payment_date,payable_account_id',
  portal_avatars: 'organisation_id,guardian_id,student_id,image_data,updated_at',
  portal_login_throttle: 'portal,throttle_key,failures,window_started_at,blocked_until,last_failure_at,updated_at',
  promotion_batches: 'id,organisation_id,from_academic_year_id,to_academic_year_id,from_classroom_id,processed_by_os_user_id,total_students,promoted_count,repeated_count,completed_count,created_at',
  report_comments: 'id,organisation_id,student_id,term_id,class_teacher_comment,headteacher_comment,conduct,interest,next_term_begins,updated_by_os_user_id,updated_at,workflow_status,submitted_by_os_user_id,submitted_at,reviewed_by_os_user_id,reviewed_at,return_note,class_teacher_os_user_id,promotion_decision,promotion_basis,promotion_threshold_percent,released_at,released_by_os_user_id,promotion_override_reason,promotion_overridden_by_os_user_id',
  report_reviewer_assignments: 'id,organisation_id,classroom_id,reviewer_os_user_id,is_active,created_at',
  report_signatures: 'id,organisation_id,os_user_id,signer_role,display_name,signature_image_data,is_active,created_at,updated_at',
  schema_migrations: 'version,applied_at',
  school_android_releases: 'version_code,version_name,apk,sha256_hex,published_at',
  school_announcements: 'id,organisation_id,audience,classroom_id,title,body,status,published_at,created_by_os_user_id,created_at,updated_at',
  school_audit_logs: 'id,organisation_id,actor_os_user_id,action,resource_type,resource_id,metadata,created_at',
  school_capabilities: 'key,module,action,label,description,sort_order',
  school_change_logs: 'id,organisation_id,actor_os_user_id,action,resource_type,resource_id,performed_on,old_value,new_value,metadata,created_at',
  school_daily_returns: 'organisation_id,report_date,file_digest,summary,report,imported_by,imported_at',
  school_license_state: 'organisation_id,license_code,product_key,plan_key,plan_name,status,billing_frequency,recurring_amount,currency,period_end,trial_ends_at,grace_ends_at,limits,modules,synced_at,source,organisation_admin_email',
  school_memberships: 'id,organisation_id,os_user_id,role,status,created_at,updated_at,profile_photo_data',
  school_profiles: 'organisation_id,school_name,short_name,motto,phone,email,address,currency,settings,created_at,updated_at,logo_url,logo_image_data,promotion_threshold_percent,tenant_slug,email_accent_color,email_header_text,email_footer_text',
  school_provisioning_events: 'id,organisation_id,event_type,status,details,created_at',
  school_role_capabilities: 'organisation_id,role,capability_key,allowed,updated_at',
  school_roles: 'organisation_id,key,name,description,portal_mode,can_teach,is_system,is_active,created_at,updated_at',
  school_security_settings: 'organisation_id,idle_timeout_minutes,absolute_timeout_minutes,updated_by_os_user_id,updated_at,block_report_delivery_when_fees_owed',
  school_sessions: 'id,token_hash,organisation_id,os_user_id,core_context,source,expires_at,revoked_at,created_at,last_used_at',
  school_user_directory: 'organisation_id,os_user_id,core_membership_id,first_name,last_name,email,job_title,employee_number,user_status,membership_status,roles,synced_at,login_staff_id',
  staff_leave_relief_schedule: 'id,leave_request_id,coverage_date,timetable_entry_id,classroom_id,subject_id,original_teacher_os_user_id,reliever_os_user_id,start_time,end_time,status,created_at',
  staff_leave_relievers: 'id,leave_request_id,reliever_os_user_id,priority,created_at',
  staff_leave_requests: 'id,organisation_id,applicant_os_user_id,leave_type,start_date,end_date,reason,status,submitted_on_behalf_by_os_user_id,reviewed_by_os_user_id,reviewed_at,review_note,created_at,updated_at',
  staff_notifications: 'id,organisation_id,recipient_os_user_id,event_key,subject,body,related_type,related_id,created_by_os_user_id,created_at,read_at',
  staff_payroll_component_assignments: 'id,organisation_id,os_user_id,component_id,value_override,rate_override,is_active,created_by_os_user_id,created_at,updated_at',
  staff_payroll_profiles: 'id,organisation_id,os_user_id,base_salary,currency,pay_frequency,bank_name,bank_account_name,bank_account_number,mobile_money_number,mobile_money_network,is_active,updated_by_os_user_id,created_at,updated_at,grade_id',
  student_account_credits: 'id,organisation_id,student_id,source_receipt_id,original_amount,balance,status,created_by_os_user_id,created_at,updated_at',
  student_credit_applications: 'id,organisation_id,credit_id,student_fee_id,payment_id,amount,journal_entry_id,created_by_os_user_id,created_at',
  student_fees: 'id,organisation_id,student_id,fee_item_id,amount_due,discount,status,created_at',
  student_guardians: 'student_id,guardian_id,relationship,is_primary',
  student_id_portraits: 'student_id,organisation_id,image_data,thumbnail,updated_at',
  student_portal_access: 'student_id,pin_hash,is_active,last_login_at,created_at,updated_at',
  student_portal_sessions: 'id,student_id,token_hash,expires_at,revoked_at,created_at',
  student_promotions: 'id,organisation_id,student_id,from_academic_year_id,to_academic_year_id,from_classroom_id,to_classroom_id,outcome,processed_by_os_user_id,created_at,academic_average,terms_count,promotion_basis',
  student_status_history: 'id,organisation_id,student_id,old_status,new_status,reason,enrolment_id,classroom_id,changed_by_os_user_id,changed_at',
  students: 'id,organisation_id,admission_no,first_name,middle_name,last_name,sex,date_of_birth,admission_date,status,photo_url,notes,created_at,updated_at',
  subjects: 'id,organisation_id,code,name,stage,is_active',
  system_errors: 'id,organisation_id,actor_os_user_id,request_id,method,path,status_code,error_code,message,details,resolved_at,resolved_by_os_user_id,resolution_note,created_at',
  system_request_logs: 'id,organisation_id,actor_os_user_id,request_id,method,path,status_code,duration_ms,outcome,created_at',
  teacher_assignments: 'id,organisation_id,academic_year_id,term_id,classroom_id,subject_id,teacher_os_user_id,is_active,created_at',
  terms: 'id,organisation_id,academic_year_id,term_no,name,start_date,end_date,status,next_term_begins,is_locked,locked_at,locked_by_os_user_id',
  timetable_agent_runs: 'id,organisation_id,academic_year_id,term_id,actor_os_user_id,status,summary,created_at',
  timetable_breaks: 'id,organisation_id,academic_year_id,term_id,day_of_week,label,start_time,end_time,break_type',
  timetable_entries: 'id,organisation_id,academic_year_id,term_id,classroom_id,subject_id,teacher_os_user_id,day_of_week,start_time,end_time,room,schedule_source,is_locked',
  timetable_settings: 'organisation_id,academic_year_id,term_id,school_day_start,school_day_end,default_period_minutes,minimum_break_minutes,max_teacher_periods_per_day,updated_by_os_user_id,updated_at',
  timetable_teacher_unavailability: 'id,organisation_id,academic_year_id,term_id,teacher_os_user_id,day_of_week,start_time,end_time,reason,created_by_os_user_id,created_at',
};

export async function databaseReadiness(db: SchoolDb) {
  const missingTables:string[] = [], missingColumns:string[] = [], inaccessible:string[] = [];
  const {rows} = await db.query(`
    SELECT c.relname AS name, array_agg(a.attname::text) AS cols,
      has_table_privilege(c.oid,'SELECT') AND pg_table_is_visible(c.oid) AS usable
    FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace
    JOIN pg_catalog.pg_attribute a ON a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped
    WHERE n.nspname='revolt_x_school' AND c.relkind IN ('r','p')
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
