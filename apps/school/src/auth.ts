import {rememberActor} from './audit-trail.js';
import { verifyRequest, type LicenceLookup } from './module-access.js';
import { setSessionDeadline } from './session-ui.js';
import type { FastifyRequest } from 'fastify';
import { createHash } from 'node:crypto';
import type { SchoolConfig } from './config.js';
import type { SchoolDb } from './db.js';
import { maybeOne } from './db.js';

declare module 'fastify' {
  interface FastifyInstance {
    lookupSchoolLicence: LicenceLookup;
  }
}

export type CoreContext={
  id:string;
  email:string;
  first_name:string;
  last_name:string;
  status:string;
  membership_id:string;
  membership_status:string;
  organisation_id:string;
  organisation_name:string;
  organisation_slug:string;
  sessionId:string;
  permissions:string[];
  preview?:boolean;
  must_change_password?:boolean;
  dedicated_admin?:boolean;
  employee_number?:string|null;
  login_staff_id?:string|null;
};

export type SchoolRole=string;

export async function effectiveCapabilities(db:SchoolDb,organisationId:string,role:SchoolRole){
  if(role==='school_admin'){
    return (await db.query<{key:string}>('SELECT key FROM school_capabilities ORDER BY sort_order,key')).rows.map(x=>x.key);
  }
  return (await db.query<{capability_key:string}>(
    'SELECT capability_key FROM school_role_capabilities WHERE organisation_id=$1 AND role=$2 AND allowed=true ORDER BY capability_key',
    [organisationId,role]
  )).rows.map(x=>x.capability_key);
}

export async function schoolRoleProfile(db:SchoolDb,organisationId:string,role:SchoolRole){
  if(role==='school_admin')return{key:'school_admin',name:'School Administrator',portal_mode:'admin',can_teach:true,is_system:true,is_active:true};
  return maybeOne<any>(db,
    'SELECT key,name,description,portal_mode,can_teach,is_system,is_active FROM school_roles WHERE organisation_id=$1 AND key=$2',
    [organisationId,role]
  );
}

const coreContextCache=new Map<string,{value:CoreContext;expiresAt:number}>();
const CORE_CONTEXT_CACHE_MS=15_000;
function authCacheKey(auth:string){return createHash('sha256').update(auth).digest('hex')}

function bearerToken(auth:string){return auth.replace(/^Bearer\s+/i,'').trim()}
function cookieValue(cookieHeader:string|undefined,name:string){
  if(!cookieHeader)return'';
  for(const part of cookieHeader.split(';')){
    const p=part.trim(),eq=p.indexOf('=');
    if(eq>0&&p.slice(0,eq)===name){try{return decodeURIComponent(p.slice(eq+1))}catch{return''}}
  }
  return'';
}
function requestSchoolTokens(request:FastifyRequest){
  const tokens:string[]=[];
  const cookieToken=cookieValue(request.headers.cookie,'rx_school_session');
  if(cookieToken.startsWith('rxs_'))tokens.push(cookieToken);
  const auth=request.headers.authorization;
  if(auth){
    const token=bearerToken(auth);
    if(token.startsWith('rxs_')&&!tokens.includes(token))tokens.push(token);
  }
  return tokens;
}
function schoolSessionHash(token:string){return createHash('sha256').update(token).digest('hex')}

async function fetchSchoolSessionContext(request:FastifyRequest,db:SchoolDb):Promise<{core:CoreContext;token:string}|null>{
  const tokens=requestSchoolTokens(request);
  if(!tokens.length)return null;

  // Prefer the HttpOnly cookie but tolerate a stale cookie/header pair by checking every
  // School-local token presented. No School token is ever forwarded to Core OS.
  // A valid School session must satisfy both its absolute expiry and the organisation's
  // administrator-configured inactivity timeout.
  const expectedSchool=String(request.headers['x-revolt-school']||'').trim();
  for(const token of tokens){
    const row=await maybeOne<{core_context:CoreContext;session_expires_at:Date|string}>(
      db,
      `UPDATE school_sessions
         SET last_used_at=now()
         WHERE token_hash=$1
           AND revoked_at IS NULL
           AND ($2::text IS NULL OR EXISTS(SELECT 1 FROM school_profiles sp WHERE sp.organisation_id=school_sessions.organisation_id
             AND (lower(sp.tenant_slug)=lower($2) OR sp.organisation_id::text=$2)))
           AND expires_at>now()
           AND last_used_at > now()-make_interval(mins=>COALESCE((
             SELECT idle_timeout_minutes
             FROM school_security_settings sss
             WHERE sss.organisation_id=school_sessions.organisation_id
           ),30))
         RETURNING core_context,LEAST(expires_at,now()+make_interval(mins=>COALESCE((SELECT idle_timeout_minutes FROM school_security_settings sss WHERE sss.organisation_id=school_sessions.organisation_id),30))) session_expires_at`,
      [schoolSessionHash(token),expectedSchool||null]
    );
    if(row?.core_context){setSessionDeadline(request,row.session_expires_at);return{core:row.core_context,token}}
  }

  throw Object.assign(new Error('School session expired. Please sign in again. The session ended because of inactivity or its configured security time limit.'),{statusCode:401,code:'SCHOOL_SESSION_EXPIRED'});
}

const CORE_TRANSIENT_STATUSES=new Set([429,502,503,504]);
const sleep=(ms:number)=>new Promise(resolve=>setTimeout(resolve,ms));

async function fetchCoreContext(request:FastifyRequest,config:SchoolConfig):Promise<CoreContext>{
  const auth=request.headers.authorization;
  if(!auth) throw Object.assign(new Error('Authentication required'),{statusCode:401});

  const key=authCacheKey(auth);
  const cached=coreContextCache.get(key);
  if(cached&&cached.expiresAt>Date.now())return cached.value;
  if(cached)coreContextCache.delete(key);

  const url=config.CORE_OS_URL.replace(/\/$/,'')+'/v1/auth/context';
  let lastStatus=503;
  let lastMessage='Core Revolt-X OS is starting. Please retry in a moment.';

  for(let attempt=0;attempt<6;attempt++){
    const res=await fetch(url,{
      headers:{authorization:auth},
      signal:AbortSignal.timeout(15000)
    }).catch(()=>null);

    if(res?.ok){
      const value=await res.json() as CoreContext;
      if(coreContextCache.size>=2000){
        const oldest=coreContextCache.keys().next().value;
        if(oldest)coreContextCache.delete(oldest);
      }
      coreContextCache.set(key,{value,expiresAt:Date.now()+CORE_CONTEXT_CACHE_MS});
      return value;
    }

    if(res){
      lastStatus=res.status;
      const body=await res.json().catch(()=>null) as any;
      lastMessage=body?.error?.message
        ||(CORE_TRANSIENT_STATUSES.has(res.status)
          ?'Core Revolt-X OS is starting. Please retry in a moment.'
          :'Core OS authentication failed');
      if(!CORE_TRANSIENT_STATUSES.has(res.status)){
        throw Object.assign(new Error(lastMessage),{statusCode:res.status});
      }
    }

    if(attempt<5)await sleep([1000,1800,3000,4500,6500][attempt]||6500);
  }

  throw Object.assign(new Error(lastMessage),{statusCode:lastStatus});
}

export async function authorize(request:FastifyRequest,db:SchoolDb,config:SchoolConfig,capability?:string,options?:{allowPasswordChange?:boolean}){
  // Established School sessions are fully local and must not require Core availability.
  const schoolSession=await fetchSchoolSessionContext(request,db);
  const core=schoolSession?.core??await fetchCoreContext(request,config);
  const expectedSchool=String(request.headers['x-revolt-school']||'').trim();
  if(expectedSchool){
    const tenant=await maybeOne<any>(db,'SELECT organisation_id FROM school_profiles WHERE lower(tenant_slug)=lower($1) OR organisation_id::text=$1',[expectedSchool]);
    if(!tenant||tenant.organisation_id!==core.organisation_id)throw Object.assign(new Error('This session belongs to another school. Open your school sign-in link.'),{statusCode:401,code:'SCHOOL_SESSION_MISMATCH'});
  }
  if(core.must_change_password&&!options?.allowPasswordChange){
    throw Object.assign(new Error('Password change required before opening the School workspace'),{statusCode:403,code:'PASSWORD_CHANGE_REQUIRED'});
  }
  let membership=await maybeOne<{role:SchoolRole;status:string}>(
    db,
    'SELECT role,status FROM school_memberships WHERE organisation_id=$1 AND os_user_id=$2',
    [core.organisation_id,core.id]
  );

  if(!membership && core.permissions.includes('organisation.manage')){
    membership=await maybeOne<{role:SchoolRole;status:string}>(
      db,
      `INSERT INTO school_memberships(organisation_id,os_user_id,role,status)
       VALUES($1,$2,'school_admin','active')
       ON CONFLICT(organisation_id,os_user_id) DO NOTHING
       RETURNING role,status`,
      [core.organisation_id,core.id]
    );
    if(!membership)membership=await maybeOne<{role:SchoolRole;status:string}>(db,
      'SELECT role,status FROM school_memberships WHERE organisation_id=$1 AND os_user_id=$2',
      [core.organisation_id,core.id]);
  }

  if(!membership || membership.status!=='active'){
    throw Object.assign(new Error('School module access is not active for this user'),{statusCode:403});
  }

  if(membership.role!=='school_admin'){
    const role=await schoolRoleProfile(db,core.organisation_id,membership.role);
    if(!role?.is_active)throw Object.assign(new Error('Your School role is disabled. Ask your administrator to restore it.'),{statusCode:403});
  }

  if(capability && membership.role!=='school_admin'){
    const allowed=await maybeOne<{allowed:boolean}>(
      db,
      `SELECT allowed
       FROM school_role_capabilities
       WHERE organisation_id=$1 AND role=$2 AND capability_key=$3`,
      [core.organisation_id,membership.role,capability]
    );
    if(!allowed?.allowed){
      throw Object.assign(new Error(`School permission required: ${capability}`),{statusCode:403});
    }
  }

  // The same check covers local sessions, OS bearer tokens and every role, including administrators.
  // Context and password changes must work before module lookup is available.
  // All protected routes still require the server's authenticated school lookup.
  await verifyRequest(request,core.organisation_id,org=>request.server.lookupSchoolLicence(org));
  rememberActor(core,membership.role);
  return {core,role:membership.role,schoolToken:schoolSession?.token};
}


