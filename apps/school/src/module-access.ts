// Authorise against the school resolved by the signed-in session, never a school supplied by the caller.
type Licence = {status:string; licensed:boolean; modules:string[]; periodEnd?:unknown; trialEndsAt?:unknown; graceEndsAt?:unknown};
export function checkDates<T extends Licence>(licence:T, now=Date.now()):T {
  const date=licence.status==='trial'?licence.trialEndsAt:licence.status==='grace'?licence.graceEndsAt:
    licence.status==='active'?licence.periodEnd:null;
  if (date != null && !((date instanceof Date?date:new Date(String(date))).getTime()>now)) {
    return {...licence,status:'expired',licensed:false};
  }
  return licence;
}

export function requiredModules(url:string, method='GET'):string[] {
  const path=url.split('?')[0] || '';
  if (!path.startsWith('/api/') || /^\/api\/(internal\/|auth\/|context$|license$|(?:parent|student)\/logout$)/.test(path)) return [];
  const parts=path.slice(5).split('/');
  const [area,sub]=parts;
  const list=new Set<string>(['school.core']);
  const add=(key:string)=>list.add('school.'+key);
  if (area==='parent'||area==='student') {
    add(area+'_portal');
    if (parts.includes('canteen')) add('canteen');
    if (parts.includes('fees')) add('fees');
    if (parts.includes('payment-requests')||parts.includes('payment-intents')) {add('fees');add('payments')}
    if (parts.includes('timetable')) add('timetable');
    if (parts.some(p=>/^(academic-statement|latest-report|report-card)/.test(p))) add('academics');
    if (parts.includes('id-card')) add('students');
  } else if (area==='teacher') {
    if (sub==='timetable') add('timetable');
    if (sub==='students'||sub==='classes'||sub==='class-overview') add('students');
    if (sub?.startsWith('report-')) add('academics');
  } else if (area==='mobile') {
    add('mobile');
    if(sub==='parent') add('parent_portal');
  } else if (area==='admissions') {
    add('admissions');
    if(parts.includes('enrol')) add('students');
    if(parts.includes('contact')) add('communications');
  } else if (area==='students' && parts.includes('portal-reset')) {
    add('students'); add('student_portal');
  } else if (area==='student-onboarding') {
    add('students'); add('admissions');
  } else if (area==='payments'||area==='payment-intents'||area==='fees'||area==='fee-items'||area==='student-fees') {
    add('fees');
    if(area==='payment-intents'||['payment-requests','provider-status','paystack','online'].includes(sub??'')) add('payments');
  } else if (area==='staff') {
    // Staff directory lookups support setup and class assignment. Leave and payroll are separate.
    if(sub==='users' && (method==='GET'||method==='HEAD')) add('staff');
    else if(sub!=='core-users') add('controls');
  } else if (area==='system'||area==='security') {
    if(sub==='report-delivery-policy') add('academics');
    else if(!sub?.startsWith('core-')) add('controls');
  } else if(area==='school' && sub==='promotion-settings') add('academics');
  else if(area==='public' && sub==='admissions') add('admissions');
  else {
    const groups:Record<string,string[]> = {
      students:['students','guardians','student-status','enrolments'],
      admissions:['admissions'],attendance:['attendance'],canteen:['canteen'],transport:['transport'],
      teaching:['lesson-notes','lesson-note-attachments','homework','teaching-assignments'],
      timetable:['timetable'], staff:['leave'], payroll:['hr','payroll'],
      controls:['roles','approvals','audit'], communications:['announcements','communications'],
      finance:['finance','accounting','tax','expenses','journals','budgets','vendors','eod'],
      analytics:['reports','analytics','operations-reports'],
      academics:['academic-manager','academic-statements','academic-statement-requests','subjects','class-subjects',
        'assessments','assessment-categories','grading-bands','promotions','report-cards','report-comments',
        'report-review-queue','report-reviewers','report-signatures','teacher-assignments']
    };
    for(const [key,areas] of Object.entries(groups)) if(areas.includes(area??'')) add(key);
  }
  // Profile, terms, year and class setup are shared by admissions, fees and student records.
  return [...list];
}

export function assertAccess(licence:Licence,path:string,method:string) {
  const required=requiredModules(path,method);
  if (!required.length) return;
  if (!licence.licensed && !['GET','HEAD','OPTIONS'].includes(method)) {
    throw Object.assign(new Error('This school is read-only until Revolt-X OS verifies an active licence.'),{statusCode:403,code:'LICENCE_INACTIVE'});
  }
  // The directory is also needed by Access Management and academic assignment forms.
  const reads=method==='GET'||method==='HEAD';
  const shared=reads && ((path==='/api/staff/users' && licence.modules.includes('school.controls')) ||
    (path==='/api/staff/module-memberships' && licence.modules.includes('school.academics')));
  if (required.some(key=>!licence.modules.includes(key) && !(shared && key!=='school.core'))) {
    throw Object.assign(new Error('This feature is not included in the school licence.'),{statusCode:403,code:'MODULE_NOT_LICENSED'});
  }
}

export type LicenceLookup = (org:string)=>Promise<Licence>;
const pending=new WeakMap<object,{org:string;value:Promise<Licence>}>();
export async function verifyRequest(request:any,org:string,lookup:LicenceLookup) {
  const path=request.routeOptions?.url||request.url||'';
  if(!requiredModules(path,request.method).length) return;
  let cached=pending.get(request);
  if(!cached || cached.org!==org){
    cached={org,value:lookup(org)};
    pending.set(request,cached);
  }
  const licence=await cached.value;
  assertAccess(licence,path,request.method);
  return licence;
}
