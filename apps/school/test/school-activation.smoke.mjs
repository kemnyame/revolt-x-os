import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import Fastify from 'fastify';
import {parseHTML} from 'linkedom';
import {createHash} from 'node:crypto';
import {registerSchoolMobile} from '../dist/mobile-app.js';
import {mobileSchoolResolver} from '../dist/mobile-binding.js';
import {schoolConnectionForm,connectionScript} from '../dist/school-connection.js';

const alpha={tenant_slug:'alpha',school_name:'Alpha School'};
const missing=()=>Object.assign(Error('School code was not found'),{statusCode:404});

test('a fresh or stale invitation offers a usable connection form and keeps the chosen role',async t=>{
 const app=Fastify();t.after(()=>app.close());
 const resolveSchool=mobileSchoolResolver({requestSessionToken:()=>'',resolveTenantSchool:async code=>{if(code==='alpha')return alpha;throw missing()}});
 await registerSchoolMobile(app,{resolveSchool});
 const fresh=await app.inject('/mobile/setup');
 assert.equal(fresh.statusCode,200);assert.match(fresh.body,/data-connect-target="setup"/);
 assert.match(fresh.body,/src="\/school-mobile\.js/);assert.doesNotMatch(fresh.body,/data-school-recovery="1"/);
 const unknown=await app.inject('/mobile/teacher?school=old-code');
 assert.equal(unknown.statusCode,404);assert.match(unknown.headers['content-type'],/text\/html/);assert.match(unknown.body,/data-connect-target="teacher"/);
 const recovered=await app.inject({url:'/mobile/parent',headers:{cookie:'rx_mobile_school=old-code; rx_school_login='+encodeURIComponent('/s/alpha/login')}});
 assert.equal(recovered.statusCode,302);assert.equal(recovered.headers.location,'/mobile/parent?school=alpha');
 const onlyStale=await app.inject({url:'/mobile',headers:{cookie:'rx_mobile_school=old-code'}});
 assert.equal(onlyStale.statusCode,200);assert.match(onlyStale.body,/data-school-recovery="1"/);
 const bound=await app.inject('/mobile?school=alpha');
 assert.match(bound.body,/href="\/mobile\/parent\?school=alpha"/);
 assert.doesNotMatch(bound.body,/href="[^"]*\?school=alpha\?school=/);
 const setup=await app.inject('/mobile/setup?school=alpha');
 assert.match(setup.body,/href="\/downloads\/revolt-school-android.apk"/);
 assert.match(setup.body,/browser_fallback_url=.*mobile%2Fsetup%3Fschool%3Dalpha/);
});

test('pasted invitations carry only public school context into the requested destination',async()=>{
 const origin='https://revolt-x-school.onrender.com';
 async function submit(value,destination,found=true){
  const {document,Event}=parseHTML('<html><body>'+schoolConnectionForm(destination)+'</body></html>');
  const form=document.querySelector('form'),input=form.querySelector('input'),calls=[],navigations=[];
  input.value=value;
  vm.runInNewContext(connectionScript,{document,URL,URLSearchParams,AbortController,setTimeout,clearTimeout,
   location:{origin,search:'?next=%2Freports',assign:path=>navigations.push(path)},
   fetch:async url=>{calls.push(url);return {ok:found,status:found?200:404,json:async()=>({id:'alpha',name:'Alpha School'})}}});
  form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
  await new Promise(r=>setImmediate(r));
  return {calls,navigations,message:form.querySelector('.connect-feedback').textContent,disabled:form.querySelector('button').disabled};
 }
 for(const [role,path] of [['staff','/s/alpha/login?next=%2Freports'],['admin','/s/alpha/admin-login?next=%2Freports'],['parent','/mobile/parent?school=alpha'],['teacher','/mobile/teacher?school=alpha']]){
  const d=await submit(origin+'/s/Alpha/login?extra=ignored',role);
  assert.deepEqual(d.calls,['/api/auth/school-context?school=alpha']);assert.deepEqual(d.navigations,[path]);
 }
 const gone=await submit('old-code','mobile',false);
 assert.equal(gone.disabled,false);assert.match(gone.message,/couldn’t find/);assert.equal(gone.navigations.length,0);
 const bad=await submit('https://another-school.example/login?school=alpha','mobile');
 assert.equal(bad.calls.length,0);assert.equal(bad.navigations.length,0);
});

test('the public Android download returns the published package and the app links certificate',async t=>{
 const apk=Buffer.from('test installer'),hash=createHash('sha256').update(apk).digest('hex');
 const app=Fastify();t.after(()=>app.close());
 await registerSchoolMobile(app,{resolveSchool:async()=>null,latestAndroidRelease:async()=>({version_name:'3.5.0',apk,sha256_hex:hash})});
 const url='/downloads/revolt-school-android.apk',r=await app.inject(url);
 assert.equal(r.statusCode,200);assert.deepEqual(r.rawPayload,apk);assert.match(r.headers['content-disposition'],/Revolt-School-3.5.0.apk/);
 assert.equal((await app.inject({url,headers:{'if-none-match':r.headers.etag}})).statusCode,304);
 const links=await app.inject('/.well-known/assetlinks.json');
 assert.equal(links.json()[0].target.package_name,'com.revoltx.school');
 assert.match(links.json()[0].target.sha256_cert_fingerprints[0],/^([A-F0-9]{2}:){31}[A-F0-9]{2}$/);
});
