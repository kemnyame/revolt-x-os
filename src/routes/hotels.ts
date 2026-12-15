import type { FastifyInstance } from 'fastify';
import { createHmac, createPrivateKey, createPublicKey, randomUUID, sign } from 'node:crypto';
import { z } from 'zod';
import { AppError, forbidden } from '../core/errors.js';
import { requirePermission } from '../core/http.js';
import { audit, emitEvent } from '../core/audit.js';
import type { Db } from '../db/index.js';
import type { Config } from '../config.js';

const endpoint = 'https://revolt-x-hotel.onrender.com/api/v1/os';
const commandSchema = z.object({
  action: z.enum(['create', 'license', 'reset','admin','adminStatus']),
  member:z.union([z.literal('owner'),z.string().uuid()]).optional(),
  active:z.boolean().optional(),
  id: z.string().uuid().optional(),
  version: z.number().int().positive().optional(),
  slug: z.string().max(48).optional(),
  name: z.string().max(90).optional(),
  email: z.string().email().optional(),
  adminName: z.string().max(80).optional(),
  plan: z.enum(['Starter', 'Business', 'Enterprise']).optional(),
  status: z.enum(['Active', 'Suspended', 'Revoked']).optional(),
  start: z.string().date().optional(),
  end: z.string().date().optional(),
  rooms: z.number().int().positive().optional(),
  seats: z.number().int().positive().optional(),
  modules: z.array(z.string().max(32)).max(40).optional()
}).strict();

export async function hotelRoutes(app: FastifyInstance, {db, config}: {db: Db; config: Config}) {
  // Domain-separated signing key. OS bearer tokens never leave Core.
  const seed = createHmac('sha256', config.JWT_SECRET).update('revolt-x-os/hotels/access-grant/v1').digest();
  const privateKey = createPrivateKey({format:'der', type:'pkcs8', key:Buffer.concat([
    Buffer.from('302e020100300506032b657004220420','hex'),seed
  ])});
  const publicKey = createPublicKey(privateKey).export({type:'spki', format:'pem'});
  app.get('/v1/hotels/key',async (_request, reply)=>reply.header('Cache-Control','no-store').type('text/plain').send(publicKey));
  app.route({
    method:['GET','POST'],url:'/v1/hotels',
    handler: async (request,reply) => {
      reply.header('Cache-Control','private,no-store');
      const read=request.method==='GET';
      const permission=read?'commercial.read':'commercial.manage';
      const user=requirePermission(request,permission);
      if(user.preview||user.passwordChangeRequired) throw forbidden('Sign in with a commercial account.');
      const command=read?{action:'list'}:commandSchema.parse(request.body);
      const payload=JSON.stringify({aud:'revolt-x-hotel',actor:user.userId,org:user.organisationId,nonce:randomUUID(),time:Date.now(),permission,command});
      const signature=sign(null,Buffer.from(payload),privateKey).toString('base64url');
      const response=await fetch(endpoint,{method:'POST',redirect:'error',signal:AbortSignal.timeout(95000),
        headers:{'content-type':'application/json','x-hotel-signature':signature},body:payload
      }).catch(()=>{throw new AppError(503,'HOTEL_UNAVAILABLE','Hotel service warming up. Refresh the list before retrying.');});
      const data=await response.json().catch(()=>null) as {id?:string; slug?:string; error?:string; hotels?:unknown[]} | null;
      if(!response.ok||!data||!Array.isArray(data.hotels)) throw new AppError(response.ok?502:response.status,'HOTEL_SERVICE',data?.error||'Hotel service unavailable. Refresh and try again.');
      if(!read&&data.id){
        const topic='hotel.'+command.action;
        // The audit event does not contain any one-time code or hotel customer records.
        try{
          await audit(db,{organisationId:user.organisationId,actorUserId:user.userId,sessionId:user.sessionId,action:topic,resourceType:'hotel',resourceId:data.id,metadata:{slug:data.slug}});
          await emitEvent(db,user.organisationId,topic,'hotel',data.id,{slug:data.slug,actor:user.userId});
        }catch{
          request.log.warn('Hotel command applied. Check the hotel audit log and reconcile the OS activity log.');
        }
      }
      return data;
    }
  });
}
