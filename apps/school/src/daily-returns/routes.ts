import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { DOMParser } from 'linkedom';
import { z } from 'zod';
import type { FastifyInstance } from 'fastify';
import { bounds, periodKey, schoolKey } from './model.js';
import type { DailySummary, DailyReport } from './model.js';
import { ledgerDays, ledgerIndex } from './ledger.js';
import { exportWorkbook } from './excel.js';
import { maxWorkbookBytes, parseDailyWorkbook } from './workbook.js';

const base = '/api/finance/daily-returns';
const dayParam = z.object({ date: z.string().date() });
const dayQuery = z.object({ source: z.enum(['workbook','school']) });
const upload = z.object({ filename:z.string().trim().min(1).max(200).regex(/\.xlsx$/i),
  content:z.string().min(4).max(4*Math.ceil(maxWorkbookBytes/3)).regex(/^[A-Za-z0-9+/]+={0,2}$/) });
function workbookSummary(summary:DailySummary, school?:DailySummary):DailySummary {
  if(!school)return summary;
  return {...summary,schoolAdmissions:school.admissions,billed:school.billed,applications:school.applications,
    activities:school.activities,feeActivity:school.feeActivity??[]};
}
function workbookWithSchool(report:DailyReport, school?:DailyReport):DailyReport {
  const summary=workbookSummary({...report.summary,allocations:report.allocations},school?.summary);
  if(!school)return {...report,summary};
  return {...report,summary,schoolAdmissions:school.admissions,bills:school.bills??[],
    ...(school.admissionEvents?{admissionEvents:school.admissionEvents}:{}),
    ...(school.activities?{activities:school.activities}:{})};
}
export async function registerDailyReturns(app: FastifyInstance, d:any) {
  const {db,config,authorize,fail} = d;
  const allowed = async (r:any) => {
    await authorize(r,db,config,'screen.reporting.view');
    const a=await authorize(r,db,config,'finance.reports.view');
    if(d.schoolRoleProfile && (await d.schoolRoleProfile(db,a.core.organisation_id,a.role))?.portal_mode==='teacher')throw fail(403,'Use the class reports assigned to your teaching role.');
    return a;
  };
  const activityAccess = async (a:any) => {
    const org=a.core.organisation_id;
    const [caps,licence]=await Promise.all([d.effectiveCapabilities(db,org,a.role),d.schoolLicence(org)]);
    const permitted=(cap:string,mod:string)=>(a.role==='school_admin'||caps.includes(cap))&&
      (licence.status==='legacy'||licence.modules.includes(mod));
    return {applications:permitted('admissions.view','school.admissions'),activities:permitted('screen.system.view','school.controls')};
  };
  const profile = async (org:string) => (await db.query('SELECT school_name,short_name,currency FROM school_profiles WHERE organisation_id=$1',[org])).rows[0];
  // Only browser presentation modules are served. Reports always require the school session.
  for (const filename of ['client.js','model.js','styles.js','spreadsheet-tools.js']) {
    app.get('/daily-return-assets/'+filename, async (_r,reply) => reply.type('text/javascript; charset=utf-8')
      .header('cache-control','no-cache').send(await readFile(new URL('./'+filename,import.meta.url),'utf8')));
  }
  app.get(base,async (request,reply) => {
    const a = await allowed(request), org = a.core.organisation_id;
    const access=await activityAccess(a);
    const [school, workbook, ledger] = await Promise.all([profile(org),
      db.query("SELECT summary,report->'allocations' allocations FROM school_daily_returns WHERE organisation_id=$1 ORDER BY report_date DESC",[org]),
      ledgerIndex(db,org,access)]);
    const byDate=new Map(ledger.map(d=>[d.date,d]));
    return reply.header('cache-control','private, no-store').send({ school:school.school_name, currency:school.currency || 'GHS',
      workbook:workbook.rows.map((r:any)=>workbookSummary({...r.summary,allocations:r.allocations},byDate.get(r.summary.date))), schoolRecords:ledger });
  });
  app.get(base+'/:date',async (request,reply) => {
    const a = await allowed(request), org = a.core.organisation_id;
    const {date} = dayParam.parse(request.params), {source} = dayQuery.parse(request.query);
    reply.header('cache-control','private, no-store');
    const access=await activityAccess(a);
    if (source === 'workbook') {
      const row = (await db.query('SELECT report FROM school_daily_returns WHERE organisation_id=$1 AND report_date=$2::date',[org,date])).rows[0];
      if (!row) throw fail(404,'No workbook is recorded for this date.');
      const [schoolDay]=await ledgerDays(db,org,row.report.school,date,date,access);
      return workbookWithSchool(row.report,schoolDay);
    }
    const school=await profile(org), days=await ledgerDays(db,org,school.school_name,date,date,access);
    if(!days.length)throw fail(404,'No school records were found for this date.');
    return days[0];
  });
  app.get(base+'/export.xlsx',async (request,reply)=>{
    const a=await allowed(request),org=a.core.organisation_id;
    await authorize(request,db,config,'reports.daily.export');
    const selection=z.object({source:z.enum(['school','workbook']),period:z.enum(['day','month','year']),anchor:z.string().date(),prior:z.string().date()}).parse(request.query);
    const school=await profile(org),[from,to]=bounds(selection.anchor,selection.period);
    const access=await activityAccess(a);
    const live=await ledgerDays(db,org,school.school_name,from,to,access);
    const liveByDate=new Map(live.map(day=>[day.date,day]));
    const days=selection.source==='school'?live:
      (await db.query('SELECT report FROM school_daily_returns WHERE organisation_id=$1 AND report_date BETWEEN $2::date AND $3::date ORDER BY report_date',[org,from,to]))
        .rows.map(({report}:any)=>workbookWithSchool(report,liveByDate.get(report.date)));
    if(!days.length)throw fail(404,'No records are available for this period.');
    const [pFrom,pTo]=bounds(selection.prior,selection.period);
    const liveHistory=await ledgerIndex(db,org,access,[from,to,pFrom,pTo]);
    const liveSummaries=new Map(liveHistory.map(d=>[d.date,d]));
    const history=selection.source==='school'?liveHistory:
      (await db.query("SELECT summary,report->'allocations' allocations FROM school_daily_returns WHERE organisation_id=$1 AND (report_date BETWEEN $2::date AND $3::date OR report_date BETWEEN $4::date AND $5::date) ORDER BY report_date",[org,from,to,pFrom,pTo]))
        .rows.map((r:any)=>workbookSummary({...r.summary,allocations:r.allocations},liveSummaries.get(r.summary.date)));
    const bytes=await exportWorkbook(school.school_name,school.currency||'GHS',selection,days,history);
    await d.audit(org,a.core.id,'reports.daily.exported','school_daily_return',null,{...selection,days:days.length});
    return reply.header('cache-control','private, no-store').header('content-disposition','attachment; filename="School_Report_'+periodKey(selection.anchor,selection.period)+'.xlsx"')
      .type('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet').send(Buffer.from(bytes));
  });
  app.post(base+'/import',{bodyLimit:3*1024*1024},async (request,reply) => {
    const a = await allowed(request);
    await authorize(request,db,config,'finance.post');
    await authorize(request,db,config,'reports.daily.import');
    const body = upload.parse(request.body), bytes = Buffer.from(body.content,'base64');
    let report;
    try { report = parseDailyWorkbook(bytes,body.filename,source=>new DOMParser().parseFromString(source,'text/xml') as unknown as Document); }
    catch (e) { throw fail(400,e instanceof Error ? e.message : 'The Excel file could not be read.'); }
    const org = a.core.organisation_id, school = await profile(org);
    if (![school.school_name,school.short_name].filter(Boolean).some((name:string)=>schoolKey(name)===schoolKey(report.school))) {
      throw fail(400,'The school named in this workbook does not match the signed-in workspace.');
    }
    const digest = createHash('sha256').update(bytes).digest('hex');
    const inserted = await db.query(`INSERT INTO school_daily_returns(organisation_id,report_date,file_digest,summary,report,imported_by)
      VALUES($1,$2,$3,$4::jsonb,$5::jsonb,$6) ON CONFLICT(organisation_id,report_date) DO NOTHING RETURNING report_date`,
      [org,report.date,digest,JSON.stringify(report.summary),JSON.stringify(report),a.core.id]);
    if (!inserted.rows.length) {
      const existing = (await db.query('SELECT file_digest FROM school_daily_returns WHERE organisation_id=$1 AND report_date=$2',[org,report.date])).rows[0];
      if (existing?.file_digest !== digest) throw fail(409,'A different workbook is already saved for this school and date.');
    }
    if(inserted.rows.length)await d.audit(org,a.core.id,'reports.daily.imported','school_daily_return',null,{date:report.date});
    return reply.code(inserted.rows.length ? 201 : 200).send({date:report.date,alreadySaved:!inserted.rows.length});
  });
}
