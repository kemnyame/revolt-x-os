import {deskStyle,deskInputs} from './service-inputs.js';

// Scope is /field/ only. Never intercept API calls, portal pages or credentials.
export const offlineWorker=String.raw`
const page=new URL('/field/',self.location.origin).href;
const cacheName='rx-field-shell-1';
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(cacheName);
  const response=await fetch(page,{credentials:'omit',cache:'no-store',redirect:'error'});
  if(!response.ok||!(await response.clone().text()).includes('id="fieldDesk"'))throw Error('Offline page unavailable');
  await cache.put(page,response);
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  if(e.request.method!=='GET'||e.request.mode!=='navigate'||url.origin!==self.location.origin||url.pathname!=='/field/'||url.search)return;
  e.respondWith((async()=>{
    const cache=await caches.open(cacheName);
    try{
      const r=await fetch(page,{credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(4500)});
      if(r.ok&&(await r.clone().text()).includes('id="fieldDesk"')){await cache.put(page,r.clone());return r}
    }catch{}
    return (await cache.match(page))||Response.error();
  })());
});
`;

export const offlinePage=String.raw`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline mode · Revolt School</title>
<style>
body{margin:0;background:#f4f7f9;color:#142c40;font:15px/1.45 system-ui,sans-serif}
main{max-width:1040px;padding:20px clamp(12px,3vw,36px);margin:auto}
#fieldGate{max-width:480px;margin:6vh auto}
#fieldBrand{font-size:12px;text-transform:uppercase;letter-spacing:1.5px;color:#135748;font-weight:750}
[hidden]{display:none!important}
${deskStyle}
</style></head><body>
<main id="fieldDesk" class="svc">
 <div class="sv-head"><div><div id="fieldBrand">Revolt School</div><h1>Offline mode</h1></div><div class="sv-row"><a href="/" class="sv-link" id="office">School workspace</a><button id="lock" hidden>Lock</button></div></div>
 <div role="status" id="network"></div><div id="fieldGate"></div><div id="fieldWork" hidden>
 <div class="sv-box"><div class="sv-head"><div id="identity"></div><div class="sv-row"><button id="sync">Sync now</button><button id="reload">Refresh lists</button></div></div>
 <div role="status" id="syncState"></div><div id="queue"></div></div>
 <div id="switches" class="sv-tabs"></div><div id="tool"></div>
 <details class="sv-box"><summary>Device storage</summary><p>On a trusted device only. Entries stay on this device until synced. Clearing browser data or losing the passphrase can permanently lose unsynced entries.</p><button id="forget">Remove offline data</button></details>
 </div>
</main>
<script>
${deskInputs}
(function(){
'use strict';
const {esc,day,dateTime,note,select,opt,button,feeForm,tripCards}=serviceTools();
const $=id=>document.getElementById(id),cash='/api/canteen/receipts',bus='/api/transport';
const encoder=new TextEncoder(),decoder=new TextDecoder();
let db,key,salt,state,tab=location.hash==='#bus'?'bus':'canteen',busy=false,locked=false,lastActivity=Date.now(),route='',direction='pickup',writes=Promise.resolve();
function random(size){return crypto.getRandomValues(new Uint8Array(size))}
function database(){
  return new Promise((resolve,reject)=>{
    const open=indexedDB.open('revolt-school-field',1);
    open.onupgradeneeded=()=>open.result.createObjectStore('vault');
    open.onerror=()=>reject(open.error);open.onsuccess=()=>resolve(open.result);
  });
}
function store(op,val){
  return new Promise((resolve,reject)=>{
    const t=db.transaction('vault',op==='get'?'readonly':'readwrite'),s=t.objectStore('vault');
    const r=op==='put'?s.put(val,'desk'):s[op]('desk');
    t.oncomplete=()=>resolve(r.result);t.onabort=()=>reject(t.error||Error('Device storage unavailable.'));
  });
}
async function unlock(password){
  const base=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
// Commit encrypted state before confirming any entry. Serialize edits and sync acknowledgements.
function edit(change){
  const run=writes.then(async()=>{
    if(locked)throw Error('Unlock this device first.');
    const next=structuredClone(state),iv=random(12);
    change(next);
    const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,encoder.encode(JSON.stringify(next)));
    await store('put',{salt,iv,bytes});state=next;
  });
  writes=run.catch(()=>{});return run;
}
async function api(path,body){
  const token=sessionStorage.getItem('rx_school_token'),headers={};
  if(state?.user?.schoolId)headers['x-revolt-school']=state.user.schoolId;
  if(token?.startsWith('rxs_'))headers.authorization='Bearer '+token;
  if(body)headers['content-type']='application/json';
  const r=await fetch(path,{headers,method:body?'POST':'GET',body:body?JSON.stringify(body):undefined,cache:'no-store',signal:AbortSignal.timeout(18000)});
  const data=await r.json().catch(()=>null);
  if(!r.ok||!data)throw Object.assign(Error(data?.error?.message||'School could not be reached.'),{status:r.status});
  return data;
}
function requireSame(ctx){
  if(state?.user&&(ctx.core.id!==state.user.operatorId||ctx.core.organisation_id!==state.user.schoolId))
    throw Object.assign(Error('This is a different staff account or school.'),{status:401});
}
async function download(){
  const ctx=await api('/api/context');requireSame(ctx);
  const licensed=ctx.license?.licensed,may=(mod,key)=>licensed&&ctx.license.modules.includes('school.'+mod)&&ctx.capabilities.includes(key);
  const fees=may('canteen','canteen.fees.collect'),trips=may('transport','transport.register');
  if(!fees&&!trips)throw Error('An active licence and permission to collect fees or record bus trips are required.');
  const user={operatorId:ctx.core.id,schoolId:ctx.core.organisation_id,operator:[ctx.core.first_name,ctx.core.last_name].filter(Boolean).join(' ')||ctx.core.id,
    school:ctx.profile.school_name,currency:ctx.profile.currency};
  const students=fees?await api(cash+'/students'):null;
  let fleet=null;
  if(trips){
    const data=await api(bus),events=await api(bus+'/register?day='+day());
    fleet={routes:data.routes.map(({id,bus_id,name,active})=>({id,bus_id,name,active})),
      buses:data.buses.map(({id,plate,status})=>({id,plate,status})),
      assignments:data.assignments.filter(a=>a.student_status==='active').map(({id,student_id,student_status,route_id,route_name,bus_id,bus_status,stop,name,admission_no,directions})=>
        ({id,student_id,student_status,route_id,route_name,bus_id,bus_status,stop,name,admission_no,directions})),
      events:events.map(({assignment_id,student_id,direction,status,actor_name,observed_at})=>({assignment_id,student_id,direction,status,actor_name,observed_at}))};
  }
  const after=await api('/api/context');
  if(after.core.id!==user.operatorId||after.core.organisation_id!==user.schoolId)throw Error('Account changed. Reopen offline mode.');
  const validUntil=Math.min(Date.now()+7*86400000,Date.parse(({active:ctx.license.periodEnd,trial:ctx.license.trialEndsAt,grace:ctx.license.graceEndsAt})[ctx.license.status]||ctx.license.outageGraceEndsAt)||Infinity);
  return {user,students,fleet,validUntil,updated:new Date().toISOString()};
}
function signal(){
  note($('network'),navigator.onLine?'Network available · Keep this page unlocked to sync.':'Offline · Entries stay on this device until the page reconnects.',!navigator.onLine);
}
function gate(existing){
  $('fieldGate').innerHTML='<form class="sv-box" id="unlock"><h2>'+(existing?'Unlock saved lists':'Prepare this device')+'</h2>'+
    '<p>'+(existing?'Use your offline passphrase. To sync, sign in to School with the account that prepared this device.':
    'Sign in to School and set up while connected. Use a trusted device. A separate passphrase protects the student list and pending entries. Keep it safe. It cannot be recovered.')+'</p>'+
    '<label>Offline passphrase<input type="password" id="secret" autocomplete="off" required minlength="10" placeholder="At least 10 characters"></label>'+
    (existing?'':'<label style="margin-top:12px">Repeat passphrase<input required type="password" id="confirmSecret" autocomplete="off"></label>')+
    '<div class="sv-row" style="margin-top:16px"><button class="sv-main" id="open">'+(existing?'Unlock':'Prepare offline mode')+'</button><a href="/login" class="sv-link">School sign-in</a></div><div role="status" id="gateMsg"></div></form>';
  $('unlock').onsubmit=async e=>{
    e.preventDefault();const btn=$('open');if(btn.disabled)return;btn.disabled=true;
    try{
      if(!existing&&$('secret').value!==$('confirmSecret').value)throw Error('Passphrases do not match.');
      note($('gateMsg'),existing?'Unlocking…':'Preparing lists and offline page…');
      salt=existing?.salt||random(16);key=await unlock($('secret').value);
      if(existing){
        const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:existing.iv},key,existing.bytes).catch(()=>{throw Error('Cannot unlock. Check your passphrase.')});
        state=JSON.parse(decoder.decode(bytes));
      }else{
        const snapshot=await download();
        await navigator.serviceWorker.register('/field/worker.js',{scope:'/field/'});
        await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('Could not save the offline page. Check the connection and retry.')),25000))]);
        if(!await caches.match('/field/',{cacheName:'rx-field-shell-1'}))throw Error('Offline page not saved. Try again.');
        state={...snapshot,pending:[],sent:[]};await edit(()=>{});
        navigator.storage?.persist?.().catch(()=>{});
      }
      $('fieldGate').replaceChildren();$('fieldWork').hidden=false;$('lock').hidden=false;lastActivity=Date.now();
      render();sync();
    }catch(err){key=null;state=null;note($('gateMsg'),err.status===401?'Sign in to School on this device and reopen offline mode.':err.message,true)}
    finally{btn.disabled=false}
  };
}
function render(){
  $('identity').innerHTML='<b>'+esc(state.user.school)+' · '+esc(state.user.operator)+'</b><small>Lists saved '+dateTime(state.updated)+' GMT · Refresh within 7 days</small><small>Bookmark this page to reopen offline.</small>';
  const tabs=[...(state.students?[['canteen','Canteen fees']]:[]),...(state.fleet?[['bus','Bus trips']]:[])];
  if(!tabs.some(x=>x[0]===tab))tab=tabs[0][0];
  $('switches').innerHTML=tabs.map(x=>'<button data-tool="'+x[0]+'" aria-selected="'+(tab===x[0])+'">'+x[1]+'</button>').join('');
  $('switches').querySelectorAll('button').forEach(b=>b.onclick=()=>{tab=b.dataset.tool;render()});
  queue();
  if(Date.now()>state.validUntil)return note($('tool'),'Lists expired. Reconnect and refresh before adding entries.',true);
  $('tool').className='';
  if(tab==='canteen')feeForm($('tool'),{...state.user,students:state.students},(body,label)=>enqueue('canteen',body,label));
  else{
    const f=state.fleet;
    const routes=f.routes.filter(r=>r.active);if(!routes.length)return note($('tool'),'No active routes in saved lists.',true);
    if(!routes.some(r=>r.id===route))route=routes[0].id;
    $('tool').innerHTML='<div class="sv-box"><h2>Today’s trip · '+day()+'</h2><div class="sv-form">'+select('route','Route',routes.map(r=>opt(r.id,r.name+' · '+f.buses.find(b=>b.id===r.bus_id)?.plate,r.id===route)).join(''))+
      select('direction','Journey',opt('pickup','To school',direction==='pickup')+opt('return','From school',direction==='return'))+'</div><div id="cards"></div></div>';
    $('route').onchange=()=>{route=$('route').value;cards()};$('direction').onchange=()=>{direction=$('direction').value;cards()};cards();
  }
}
function tripRow(body,pending){
  return {assignment_id:body.assignmentId,student_id:body.studentId,direction:body.direction,status:body.status,actor_name:state.user.operator,observed_at:body.observedAt,pending};
}
function cards(){
  if(!$('cards')||!state?.fleet)return;
  const events=state.fleet.events.concat(state.pending.filter(x=>x.kind==='bus'&&!x.error).map(x=>tripRow(x.body,true))).filter(e=>e.observed_at.slice(0,10)===day());
  tripCards($('cards'),{...state.user,...state.fleet},events,route,direction,async(body,label)=>{await enqueue('bus',body,label);cards()});
}
async function enqueue(kind,body,label){
  if(Date.now()>state.validUntil)throw Error('Reconnect and refresh expired lists first.');
  await edit(s=>{
    if(kind==='canteen'&&s.pending.some(x=>x.kind===kind&&x.body.studentId===body.studentId&&x.body.meal===body.meal&&x.body.days.some(d=>body.days.includes(d))))
      throw Error('An unsynced entry already covers this meal. Check the pending list.');
    s.pending.push({kind,body,label});
  });
  queue();sync();
  return 'Saved on device · Check sync status';
}
function queue(){
  const pending=state.pending;
  $('queue').innerHTML='<div class="sv-note '+(pending.length?'sv-warn':'sv-ok')+'" id="count">'+pending.length+' pending · '+pending.filter(x=>x.error).length+' need review</div>'+
    pending.map(x=>'<div class="sv-card"><b>'+esc(x.label)+'</b><small>'+dateTime(x.body.observedAt)+' GMT · '+esc(x.kind==='canteen'?x.body.meal+' · '+x.body.method+' · '+x.body.days.join(', '):'Trip entry')+'</small>'+
      (x.error?'<div class="sv-note sv-warn">'+esc(x.error)+'</div><button data-retry="'+x.body.operationId+'">Retry</button> <button data-dismiss="'+x.body.operationId+'">Mark reconciled</button>':'')+'</div>').join('')+
    (state.sent.length?'<details><summary>Last sync · '+esc(state.sent[0].result)+'</summary>'+state.sent.map(x=>'<p>'+esc(x.label)+' · '+esc(x.result)+'<small>'+dateTime(x.time)+' GMT</small></p>').join('')+'</details>':'');
  $('queue').querySelectorAll('button').forEach(btn=>btn.onclick=async()=>{
    if(busy)return;
    const id=btn.dataset.retry||btn.dataset.dismiss;
    if(btn.dataset.dismiss&&!confirm('Only remove this rejected entry if you have reconciled it with the school. No receipt or trip event will be created. Continue?'))return;
    try{await edit(s=>{if(btn.dataset.retry)delete s.pending.find(x=>x.body.operationId===id).error;
      else s.pending=s.pending.filter(x=>x.body.operationId!==id)});queue();cards();sync()}
    catch(e){note($('syncState'),e.message,true)}
  });
}
async function sync(force=false){
  if(!key||!state||busy||locked||!force&&!state.pending.some(x=>!x.error))return;
  if(!navigator.onLine){if(force)note($('syncState'),'Offline. Sync will start when this page reconnects.',true);return}
  busy=true;$('sync').disabled=true;let failed=false;
  try{
    note($('syncState'),'Checking your School session…');requireSame(await api('/api/context'));
    for(;;){
      const item=state.pending.find(x=>!x.error);if(!item||locked)break;
      const {body,kind,label}=item;
      // A rejected boarding must never be silently followed by a drop-off.
      const blocked=kind==='bus'&&body.status==='arrived'&&state.pending.some(x=>x.error&&x.kind==='bus'&&x.body.studentId===body.studentId&&
        x.body.direction===body.direction&&x.body.observedAt.slice(0,10)===body.observedAt.slice(0,10));
      try{
        if(blocked)throw Object.assign(Error('Resolve the earlier trip conflict first.'),{status:409});
        const result=await api(kind==='bus'?bus+'/register':cash,body);
        if(!result.id)throw Error('Missing confirmation. Retry sync.');
        await edit(s=>{
          if(kind==='bus'&&s.fleet)s.fleet.events.push(tripRow(body,false));
          s.sent.unshift({label,time:body.observedAt,result:result.reference||'Trip recorded'});s.sent=s.sent.slice(0,25);
          s.pending=s.pending.filter(x=>x.body.operationId!==body.operationId);
        });
      }catch(err){
        if(![400,404,409,422].includes(err.status))throw err;
        await edit(s=>{s.pending.find(x=>x.body.operationId===body.operationId).error=err.message});
      }
      queue();if(kind==='bus')cards();
    }
    note($('syncState'),state.pending.length?'Review rejected entries before collecting again.':'Up to date.',!!state.pending.length);
  }catch(e){
    failed=true;
    note($('syncState'),[401,403].includes(e.status)?'Sync paused. Sign in to School as the original collector or trip attendant, check access and reopen offline mode.':'Sync paused. Your entries are still saved. Retrying when connected.',true);
  }finally{
    busy=false;$('sync').disabled=false;
    if(!failed&&state.pending.some(x=>!x.error))setTimeout(()=>sync(),200);
  }
}
$('sync').onclick=()=>sync(true);
$('reload').onclick=async()=>{
  if(busy)return;
  busy=true;
  try{
    const snapshot=await download();await edit(s=>Object.assign(s,snapshot));render();note($('syncState'),'Lists refreshed.');
  }catch(e){note($('syncState'),'Refresh failed. Check your School sign-in and network. Saved entries are unchanged.',true)}
  finally{busy=false;sync()}
};
$('forget').onclick=async()=>{
  await writes;
  if(busy||state.pending.length)return note($('syncState'),'Resolve all pending items first.',true);
  if(confirm('Remove saved lists and local confirmations from this device?')){
    locked=true;await store('delete');location.reload();
  }
};
function lock(){
  if(!key||!state||locked)return;
  locked=true;$('fieldWork').hidden=true;writes.finally(()=>location.reload());
}
$('lock').onclick=lock;
window.addEventListener('pageshow',e=>{if(e.persisted)lock()});
for(const type of ['pointerdown','keydown'])window.addEventListener(type,()=>{if(Date.now()-lastActivity>10*60000)lock();lastActivity=Date.now()});
window.addEventListener('online',()=>{signal();sync()});window.addEventListener('offline',signal);
setInterval(()=>{if(Date.now()-lastActivity>10*60000)lock();else sync()},30000);
async function init(){
  signal();
  if(!navigator.locks||!navigator.serviceWorker||!window.indexedDB||!crypto.subtle)throw Error('Offline mode requires a browser with secure storage on HTTPS.');
  await navigator.locks.request('revolt-school-field',{ifAvailable:true},async lock=>{
    if(!lock)throw Error('Offline mode is already open in another tab. Close that tab and reload.');
    db=await database();gate(await store('get'));
    await new Promise(resolve=>window.addEventListener('pagehide',resolve,{once:true}));
  });
}
init().catch(e=>note($('fieldGate'),e.message,true));
})();
</script></body></html>`;
