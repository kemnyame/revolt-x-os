import {schoolAuditRows} from './audit-trail.js';
import { schoolRecordId } from './record-id.js';
import type {FastifyInstance} from 'fastify';
import {z} from 'zod';
import type {SchoolDb} from './db.js';
import {maybeOne} from './db.js';

const date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/,'Use YYYY-MM-DD for the reporting period.')
  .refine(value=>!Number.isNaN(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value,'Select a valid calendar date.');
export function registerSchoolReportingRoutes(app:FastifyInstance,options:{db:SchoolDb;requireCoreServiceRequest:(request:any)=>void}){
  app.get('/api/internal/admin-activity',async request=>{
    options.requireCoreServiceRequest(request);
    const q=z.object({organisationId:schoolRecordId,q:z.string().max(120).optional(),offset:z.coerce.number().int().min(0).max(1000000).default(0),from:date.optional(),to:date.optional(),limit:z.coerce.number().int().min(1).max(10000).default(200)})
      .refine(v=>!v.from||!v.to||v.from<=v.to,{path:['to'],message:'The end date must be on or after the start date.'}).parse(request.query);
    const school=await maybeOne(options.db,'SELECT school_name,tenant_slug FROM school_profiles WHERE organisation_id=$1',[q.organisationId]);
    if(!school)throw Object.assign(new Error('School tenant was not found'),{statusCode:404});
    const rows=await schoolAuditRows(options.db,q.organisationId,q);
    return{school,rows,total:Number(rows[0]?.total_count||0)};
  });
}
