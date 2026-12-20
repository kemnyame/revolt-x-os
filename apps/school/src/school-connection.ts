import {foundation} from './foundation.js';
import {createHash} from 'node:crypto';

type Destination='admissions'|'staff'|'admin'|'mobile'|'teacher'|'parent'|'setup';

export function schoolConnectionForm(destination:Destination){
  return `<form class="school-connect" data-connect-target="${destination}">
    <label for="schoolAddress">School link or code</label>
    <p id="schoolAddressHint">Use the link from your school or enter its school code.</p>
    <input id="schoolAddress" type="text" required maxlength="2048" autocomplete="off" autocapitalize="none" spellcheck="false" aria-describedby="schoolAddressHint">
    <button type="submit">Open my school</button>
    <p class="connect-feedback" role="status" aria-live="polite"></p>
  </form>`;
}

export const connectionScript=String.raw`
(function(){
  var destinations={admissions:'/admissions',staff:'login',admin:'admin-login',mobile:'/mobile',teacher:'/mobile/teacher',parent:'/mobile/parent',setup:'/mobile/setup'};
  function schoolCode(text){
    var value=text.trim(),format=/^[a-z0-9][a-z0-9-]{0,119}$/i;
    if(format.test(value))return value.toLowerCase();
    if(!value||value.length>2048)return '';
    try{
      if(value.indexOf('revolt-x-school.onrender.com/')===0)value='https://'+value;
      var url=new URL(value,location.origin);
      if(url.origin!==location.origin||url.username||url.password)return '';
      var path=url.pathname.replace(/\/$/,''),named=path.match(/^\/s\/([a-z0-9][a-z0-9-]{0,119})\/(?:login|admin-login)$/i);
      var ids=url.searchParams.getAll('school');
      if(ids.length>1)return '';
      if(!named&&!/^\/(?:login|admin-login|admissions|parent|student|mobile(?:\/setup|\/teacher|\/parent)?)$/.test(path))return '';
      if(named&&ids.length&&named[1].toLowerCase()!==ids[0].toLowerCase())return '';
      var id=named?named[1]:ids[0]||'';
      return format.test(id)?id.toLowerCase():'';
    }catch(e){return ''}
  }
  document.addEventListener('submit',async function(event){
    var form=event.target;
    if(!form.matches||!form.matches('form[data-connect-target]'))return;
    event.preventDefault();
    var button=form.querySelector('button'),field=form.querySelector('input'),status=form.querySelector('.connect-feedback');
    if(button.disabled)return;
    var code=schoolCode(field.value),target=destinations[form.dataset.connectTarget];
    if(!code||!target){status.textContent='Enter the code or a Revolt School sign-in link from your school.';field.setAttribute('aria-invalid','true');field.focus();return}
    button.disabled=true;field.removeAttribute('aria-invalid');status.textContent='Finding your school…';
    var controller=new AbortController(),timer=setTimeout(function(){controller.abort()},90000);
    try{
      var response=await fetch('/api/auth/school-context?'+new URLSearchParams({school:code}),{credentials:'same-origin',cache:'no-store',signal:controller.signal});
      if(response.status===404){field.setAttribute('aria-invalid','true');throw Error('We couldn’t find that school. Check the link or code and try again.')}
      if(!response.ok)throw Error('The school service is taking a moment. Try again.');
      var school=await response.json();
      if(!school||!/^[a-z0-9][a-z0-9-]{0,119}$/i.test(school.id||''))throw Error('Please ask your school for its current sign-in link.');
      var url=new URL(target.startsWith('/')?target:'/s/'+encodeURIComponent(school.id)+'/'+target,location.origin);
      if(target.startsWith('/'))url.searchParams.set('school',school.id);
      else if(new URLSearchParams(location.search).get('next')==='/reports')url.searchParams.set('next','/reports');
      // A new address is saved by the destination after it resolves and checks access.
      location.assign(url.pathname+url.search);
    }catch(error){
      status.textContent=error.name==='AbortError'||error instanceof TypeError?'The school service could not be reached. Check your connection and retry.':error.message;
      button.disabled=false;
    }finally{clearTimeout(timer)}
  });
})();
`;

export const connectionStyles=String.raw`
.school-connect{margin:16px 0 0;display:grid;gap:8px;text-align:left}
.school-connect label{font-weight:650;font-size:14px;margin:0}
.school-connect #schoolAddressHint,.school-connect .connect-feedback{margin:0;font:400 13px/1.5 var(--font,system-ui);color:var(--muted,#535d72)}
.school-connect input,.school-connect button{display:block;width:100%;box-sizing:border-box;min-height:46px;border-radius:9px;font:inherit}
.school-connect input{padding:10px 12px;border:1px solid #a1afa7;background:#fff;color:#19392b}
.school-connect input[aria-invalid=true]{border-color:#a33d28}
.school-connect button{margin:4px 0 0;background:var(--accent,#5645d6);color:white;border:0;padding:10px 18px;font-weight:650;cursor:pointer}
.school-connect .connect-feedback:empty{display:none}
.school-connect button:disabled{opacity:.65;cursor:wait}
.school-connection summary{font-size:13px;font-weight:650;color:#205944;cursor:pointer}
.school-connection{margin:16px 0}
.school-recovery{width:min(100% - 36px,460px);margin:8vh auto;font:16px/1.5 system-ui;color:#173629}
.school-recovery h1{font-size:30px;line-height:1.2}
.school-recovery .recovery-brand{display:flex;gap:10px;align-items:center;font-weight:650}
.school-recovery .recovery-brand img{width:38px;height:38px;border-radius:9px}
.school-recovery a{color:#205944}
.school-recovery .setup-action{display:inline-flex;align-items:center;min-height:44px;padding:2px 18px;background:var(--accent,#5645d6);color:white;border-radius:8px;text-decoration:none}
body[data-school-id] .unbound-connect{display:none}
.m-role-choice .m-connect-card,.m-view .m-connect-card{padding:22px;margin-bottom:24px}
.m-role-choice .m-connect-card h1,.m-view .m-connect-card h1{font-size:28px;margin:0}
.m-role-choice .role-heading{font-size:22px;margin:18px 0 14px}
`;
export const recoveryTheme='<style>'+foundation+`
 body:has(>.school-recovery){background:var(--bg);margin:0}
 .school-recovery{box-sizing:border-box;border-radius:var(--radius);padding:clamp(22px,5vw,36px);margin:6vh auto;font:15px/1.55 var(--font);color:var(--text);background:white;border:1px solid var(--line);box-shadow:0 20px 50px #111c420d}
 .school-recovery .recovery-brand{font-size:21px;letter-spacing:-.035em}
 .school-recovery .recovery-brand img{display:none}
 .school-recovery .recovery-brand:before{content:'';width:39px;height:39px;background:var(--book) center/contain no-repeat}
 .school-recovery a{color:var(--accent)}
 .school-recovery .setup-action,.school-recovery .school-connect button{background:var(--accent);min-height:46px;border-radius:var(--control)}
</style>`;
const version=createHash('sha256').update(connectionStyles+connectionScript).digest('hex').slice(0,12);
export const connectionHead=`<link rel="stylesheet" href="/school-connection.css?v=${version}"><script src="/school-connection.js?v=${version}" defer></script>`;

export function mobileConnectionPage(destination:Destination,message='',retry=false,rememberedSchoolScript=''){
  const safe=message.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#181c38"><title>Connect your school · Revolt School</title>${connectionHead}${recoveryTheme}${rememberedSchoolScript}</head><body${rememberedSchoolScript?'':' data-school-recovery="1"'}><main class="school-recovery"><div class="recovery-brand"><img src="/school-icon-192.png" alt="">Revolt School</div><h1>${message?'School connection':'Connect your school'}</h1>${safe?'<p role="status">'+safe+'</p>':''}${retry?'<a href="">Try this link again</a>':''}${schoolConnectionForm(destination)}${destination==='setup'?'<p><a href="/downloads/revolt-school-android.apk" download>Download the Android app</a></p>':''}</main></body></html>`;
}
