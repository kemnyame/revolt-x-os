import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { DOMParser } from 'linkedom';
import { z } from 'zod';
import type { FastifyInstance } from 'fastify';
import { blankSummary, emptyReport, schoolKey } from './model.js';
import type { DailySummary, ClassLine } from './model.js';
import { maxWorkbookBytes, parseDailyWorkbook } from './workbook.js';

const base = '/api/finance/daily-returns';
const dayParam = z.object({ date: z.string().date() });
const dayQuery = z.object({ source: z.enum(['workbook','school']) });
const upload = z.object({ filename:z.string().trim().min(1).max(200).regex(/\.xlsx$/i),
  content:z.string().min(4).max(4*Math.ceil(maxWorkbookBytes/3)).regex(/^[A-Za-z0-9+/]+={0,2}$/) });
const dayOfPayment = "(p.paid_at AT TIME ZONE 'Africa/Accra')::date";

const indexSql = `
  WITH fees AS (
    SELECT ${dayOfPayment} AS d, sum(p.amount) AS fees, count(*)::int AS payments
    FROM payments p WHERE p.organisation_id=$1 AND p.voided_at IS NULL GROUP BY 1
  ), attendance AS (
    SELECT attendance_date AS d, count(*)::int AS marked,
      (count(*) FILTER (WHERE status IN ('present','late')))::int AS present
    FROM attendance_records WHERE organisation_id=$1 GROUP BY 1
  ), admissions AS (
    SELECT admission_date AS d,count(*)::int AS admissions FROM students
    WHERE organisation_id=$1 AND admission_date IS NOT NULL GROUP BY 1
  ), days AS (SELECT d FROM fees UNION SELECT d FROM attendance UNION SELECT d FROM admissions)
  SELECT days.d::text AS date, f.fees, f.payments, a.marked, a.present, s.admissions
  FROM days LEFT JOIN fees f ON f.d=days.d LEFT JOIN attendance a ON a.d=days.d LEFT JOIN admissions s ON s.d=days.d
  ORDER BY days.d DESC`;

// Resolve a pupil's class in the academic year covering the recorded date.
const classAtDate = `LEFT JOIN LATERAL (
  SELECT c.name FROM enrolments e JOIN classrooms c ON c.id=e.classroom_id AND c.organisation_id=e.organisation_id
  JOIN academic_years y ON y.id=e.academic_year_id AND y.organisation_id=e.organisation_id
  WHERE e.organisation_id=s.organisation_id AND e.student_id=s.id AND $2::date BETWEEN y.start_date AND y.end_date
  ORDER BY (e.status='active') DESC, e.enrolled_at DESC, e.id LIMIT 1
) cls ON true`;
function fromLedger(row:any): DailySummary {
  const num = (name:string) => row[name] == null ? null : Number(row[name]);
  return {...blankSummary(row.date),fees:num('fees'),payments:num('payments'),present:num('present'),
    attendanceBase:num('marked'),attendancePresent:num('present'),admissions:num('admissions')};
}
export async function registerDailyReturns(app: FastifyInstance, d:any) {
  const {db,config,authorize,fail} = d;
  const allowed = (r:any) => authorize(r,db,config,'finance.reports.view');
  const profile = async (org:string) => (await db.query('SELECT school_name,short_name,currency FROM school_profiles WHERE organisation_id=$1',[org])).rows[0];
  // Only browser presentation modules are served. Reports always require the school session.
  for (const filename of ['client.js','model.js','styles.js']) {
    app.get('/daily-return-assets/'+filename, async (_r,reply) => reply.type('text/javascript; charset=utf-8')
      .header('cache-control','no-cache').send(await readFile(new URL('./'+filename,import.meta.url),'utf8')));
  }
  app.get(base,async (request,reply) => {
    const a = await allowed(request), org = a.core.organisation_id;
    const [school, workbook, ledger] = await Promise.all([profile(org),
      db.query('SELECT summary FROM school_daily_returns WHERE organisation_id=$1 ORDER BY report_date DESC',[org]),
      db.query(indexSql,[org])]);
    return reply.header('cache-control','private, no-store').send({ school:school.school_name, currency:school.currency || 'GHS',
      workbook:workbook.rows.map((r:any)=>r.summary), schoolRecords:ledger.rows.map(fromLedger) });
  });
  app.get(base+'/:date',async (request,reply) => {
    const a = await allowed(request), org = a.core.organisation_id;
    const {date} = dayParam.parse(request.params), {source} = dayQuery.parse(request.query);
    reply.header('cache-control','private, no-store');
    if (source === 'workbook') {
      const row = (await db.query('SELECT report FROM school_daily_returns WHERE organisation_id=$1 AND report_date=$2::date',[org,date])).rows[0];
      if (!row) throw fail(404,'No workbook is recorded for this date.');
      return row.report;
    }
    const [school, payments, marks, admissions] = await Promise.all([profile(org),
      db.query(`SELECT concat_ws(' ',s.first_name,s.middle_name,s.last_name) AS name, cls.name AS class, p.amount, s.admission_no
        FROM payments p JOIN students s ON s.id=p.student_id AND s.organisation_id=p.organisation_id ${classAtDate}
        WHERE p.organisation_id=$1 AND p.voided_at IS NULL AND ${dayOfPayment}=$2::date ORDER BY p.paid_at,p.id`,[org,date]),
      db.query(`SELECT c.name,count(*)::int AS marked,(count(*) FILTER (WHERE a.status IN ('present','late')))::int AS present
        FROM attendance_records a JOIN classrooms c ON c.id=a.classroom_id AND c.organisation_id=a.organisation_id
        WHERE a.organisation_id=$1 AND a.attendance_date=$2::date GROUP BY c.id,c.name ORDER BY c.name,c.id`,[org,date]),
      db.query(`SELECT s.admission_no,concat_ws(' ',s.first_name,s.middle_name,s.last_name) AS name,cls.name AS class
        FROM students s ${classAtDate} WHERE s.organisation_id=$1 AND s.admission_date=$2::date ORDER BY s.admission_no,s.id`,[org,date])]);
    if (!payments.rows.length && !marks.rows.length && !admissions.rows.length) throw fail(404,'No school records were found for this date.');
    const out = emptyReport(school.school_name,date,'school');
    out.payments = payments.rows.map((p:any)=>({serial:p.admission_no,name:p.name,className:p.class || '',amount:Number(p.amount)}));
    out.admissions = admissions.rows.map((s:any)=>({serial:s.admission_no,name:s.name,className:s.class || ''}));
    out.classes = marks.rows.map((c:any):ClassLine=>({name:c.name,enrolled:c.marked,present:c.present,dailyCash:null,totalCash:null,other:[],otherTotal:null}));
    out.summary = fromLedger({date, fees:out.payments.length ? out.payments.reduce((t,p)=>t+(p.amount ?? 0),0) : null,
      payments:out.payments.length || null, marked:out.classes.length ? out.classes.reduce((t,c)=>t+(c.enrolled ?? 0),0) : null,
      present:out.classes.length ? out.classes.reduce((t,c)=>t+(c.present ?? 0),0) : null, admissions:out.admissions.length || null});
    return out;
  });
  app.post(base+'/import',{bodyLimit:3*1024*1024},async (request,reply) => {
    const a = await allowed(request);
    await authorize(request,db,config,'finance.post');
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
    return reply.code(inserted.rows.length ? 201 : 200).send({date:report.date,alreadySaved:!inserted.rows.length});
  });
}
