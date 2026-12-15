import { afterEach, describe, expect, it, vi } from 'vitest';
import Fastify from 'fastify';
import { randomUUID, verify } from 'node:crypto';
import { hotelRoutes } from './hotels.js';
import { loadConfig } from '../config.js';
import type { Db } from '../db/index.js';

async function instance(permissions:string[],preview=false){
 const app=Fastify();
 const auth={organisationId:randomUUID(),userId:randomUUID(),sessionId:randomUUID(),permissions,preview};
 app.addHook('onRequest',async req=>{req.auth=auth});
 const config=loadConfig({JWT_SECRET:randomUUID(),DATABASE_URL:'postgres://localhost/test'});
 const query=vi.fn().mockResolvedValue({rows:[]});
 await app.register(hotelRoutes,{db:{query} as unknown as Db,config});
 return {app,auth,query};
}
afterEach(()=>vi.unstubAllGlobals());
describe('Hotel licensing',()=>{
 it('rejects edits by readers and preview accounts before any network request',async()=>{
   const send=vi.fn();vi.stubGlobal('fetch',send);
   for(const preview of [true,false]){
     const {app}=await instance(preview?['commercial.manage']:['commercial.read'],preview);
     const response=await app.inject({method:'POST',url:'/v1/hotels',payload:{action:'reset',id:randomUUID()}});
     expect(response.statusCode).toBe(403);
     await app.close();
   }
   expect(send).not.toHaveBeenCalled();
 });
 it('binds a signed instruction to the OS actor and prevents code disclosure in audit and outbox',async()=>{
   const {app,auth,query}=await instance(['commercial.manage']);
   const publicKey=(await app.inject({url:'/v1/hotels/key'})).body;
   const id=randomUUID(),code=randomUUID();
   const send=vi.fn(async(_url:string,o:RequestInit)=>{
     const raw=String(o.body),headers=o.headers as Record<string,string>;
     expect(verify(null,Buffer.from(raw),publicKey,Buffer.from(headers['x-hotel-signature']!,'base64url'))).toBe(true);
     expect(headers.authorization).toBeUndefined();
     expect(JSON.parse(raw)).toMatchObject({org:auth.organisationId,actor:auth.userId,permission:'commercial.manage',command:{action:'reset',id}});
     return Response.json({id,slug:'example',code,hotels:[]});
   });
   vi.stubGlobal('fetch',send);
   const response=await app.inject({method:'POST',url:'/v1/hotels',payload:{action:'reset',id}});
   expect(response.statusCode).toBe(200);
   expect(response.json().code).toBe(code);
   expect(JSON.stringify(query.mock.calls)).not.toContain(code);
   expect(response.headers['cache-control']).toContain('no-store');
   await app.close();
 });
});
