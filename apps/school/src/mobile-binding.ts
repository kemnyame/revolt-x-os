import {createHash} from 'node:crypto';
import {appearanceOf,schoolPalettes} from './appearance.js';
import {schoolCookieValue,schoolWorkspaceUrl} from './tenant-ui.js';
import {rememberedSchoolContext} from './tenant-pages.js';

/** Only public navigation context is recovered here. Authentication still verifies
 * the target school's membership and session on every protected request. */
export function mobileSchoolResolver(d:any){
 return async(request:any)=>{
  const explicit=request.query?.school;
  if(explicit!==undefined){
   if(typeof explicit!=='string'||!explicit.trim()||explicit.length>120)throw Object.assign(Error('Invalid school link.'),{statusCode:404});
   return d.resolveTenantSchool(explicit.trim());
  }
  const tried=new Set<string>();
  async function remembered(value:unknown){
   if(typeof value!=='string'||!value||tried.has(value))return null;
   tried.add(value);
   try{return await d.resolveTenantSchool(value)}catch(error:any){
    if(error.statusCode!==404)throw error;
    return null;
   }
  }
  const mobile=await remembered(schoolCookieValue(request.headers.cookie,'rx_mobile_school'));
  if(mobile)return mobile;
  const login=await remembered(rememberedSchoolContext(request)?.organisation_slug);
  if(login)return login;
  const token=d.requestSessionToken(request);
  if(token?.startsWith('rxs_')){
   const session=(await d.db.query('SELECT core_context FROM school_sessions WHERE token_hash=$1',[createHash('sha256').update(token).digest('hex')])).rows[0];
   const school=await remembered(session?.core_context?.organisation_slug||session?.core_context?.organisation_id);
   if(school)return school;
  }
  if(tried.size)request.mobileSchoolHintExpired=true;
  return null;
 };
}
export function mobileManifest(base:any,school:any){
 if(!school)return base;
 return{...base,theme_color:schoolPalettes[appearanceOf(school.settings?.appearance).accent].accent,
  id:schoolWorkspaceUrl(school.tenant_slug,'/mobile'),name:school.school_name+' · Revolt School',short_name:school.short_name||school.school_name,
  start_url:schoolWorkspaceUrl(school.tenant_slug,'/mobile'),shortcuts:base.shortcuts.map((s:any)=>({...s,url:schoolWorkspaceUrl(school.tenant_slug,s.url)}))};
}
export function mobileSchoolCookie(request:any,school:any){
 return 'rx_mobile_school='+encodeURIComponent(school.tenant_slug)+'; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000'+(request.protocol==='https'?'; Secure':'');
}
export function androidMobileIntent(slug:string){
 const path=schoolWorkspaceUrl(slug,'/mobile');
 return 'intent://revolt-x-school.onrender.com'+path+'#Intent;scheme=https;package=com.revoltx.school;S.browser_fallback_url='+encodeURIComponent('https://revolt-x-school.onrender.com'+schoolWorkspaceUrl(slug,'/mobile/setup'))+';end';
}

/** Verification outages are service failures. They do not imply that the
 * school's paid plan is missing the mobile feature or extend licence grace. */
export function mobileLicenceRestriction(licence:any,outageMessage?:string){
 if(licence.status==='legacy')return null;
 if(licence.status==='verification_required')return{status:503,message:outageMessage||'School mobile access cannot be verified because the central service is unavailable. Contact your school administrator so the system provider can restore it.'};
 if(!licence.licensed)return{status:403,message:'This School licence is '+String(licence.status||'inactive').replace(/_/g,' ')+'. Contact your school administrator to restore access.'};
 if(!licence.modules?.includes('school.mobile'))return{status:403,message:'The mobile app is included from the Growth plan. Use your school web portal or ask your administrator to review the plan.'};
 return null;
}
