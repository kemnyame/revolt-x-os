import {deskInputs,deskStyle} from './service-inputs.js';
export {offlinePage,offlineWorker} from './service-offline.js';
export {deskStyle as serviceStyles};
export const staffServices=String.raw`
${deskInputs}
async function openServices(view,preselect){
 const {esc,opt,day,dateTime,money,row,note,button,label,select,input,name,studentPicker,feeForm,tripCards}=serviceTools();
 const cash='/api/canteen/receipts',bus='/api/transport',fees=view==='canteenfees';
 const identity={operatorId:ctx.core.id,schoolId:ctx.core.organisation_id,operator:[ctx.core.first_name,ctx.core.last_name].filter(Boolean).join(' ')||ctx.core.id,currency:ctx.profile.currency};
 const collect=can('canteen.fees.collect'),manage=can('transport.manage'),mark=can('transport.register');
 const post=(path,data)=>raw(path,{method:'POST',body:JSON.stringify(data),silent:true});
 const root=document.createElement('section');root.className='svc';E('content').replaceChildren(root);
 const $=s=>root.querySelector('#'+s);
 const tabs=fees?[...(collect?[['entry','Collect fees']]:[]),['report','Collection report'],['daily','Daily coverage']]:
  [['register','Daily trips'],['riders','Students & stops'],['routes','Routes'],['buses','Buses & drivers']];
 root.innerHTML='<div class="sv-head"><div><h1>'+(fees?'Canteen Fees':'Bus Management')+'</h1><p>'+
   (fees?'Record money received and check paid meal dates.':'Manage routes, student pickup locations and daily journeys.')+'</p></div>'+
   ((fees?collect:mark)?'<a class="sv-link" href="/field/#'+(fees?'canteen':'bus')+'">Open offline mode</a>':'')+'</div>'+
   '<div class="sv-tabs">'+tabs.map(t=>'<button type="button" data-svtab="'+t[0]+'">'+t[1]+'</button>').join('')+'</div>'+
   '<div id="svNotice" role="status"></div><div id="svBody"></div>';
 let version=0,fleet=null,routeChoice='',leg='pickup';
 async function show(key,flash){
   const v=++version;
   root.querySelectorAll('[data-svtab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.svtab===key)));
   note($('svNotice'),flash||'');$('svBody').innerHTML='<p>Loading…</p>';
   try{
     if(fees&&key==='entry'){
       const students=await raw(cash+'/students');
       if(v===version)feeForm($('svBody'),{...identity,students},async b=>{
         const result=await post(cash,b);
         return 'Payment recorded · '+result.reference;
       });
     }else if(fees)await report(key==='daily',v);
     else{
       const data=await raw(bus);if(v!==version)return;
       fleet={...data,...identity};
       if(key==='register')await register(v);
       else if(key==='riders')riders(preselect);
       else if(key==='routes')routes();
       else buses();
       preselect=null;
     }
   }catch(e){if(v===version){note($('svNotice'),e.message,true);$('svBody').innerHTML=button('svReload','Retry');$('svReload').onclick=()=>show(key)}}
 }
 root.querySelectorAll('[data-svtab]').forEach(b=>b.onclick=()=>show(b.dataset.svtab));
 const grid=(cols,rows)=>rows.length?'<div class="sv-grid table"><table><thead><tr>'+cols.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+
   rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':'<p>No matching records.</p>';
 function csv(filename,rows){
   const value=x=>{let v=String(x??'');if(/^\s*[=+@-]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};
   const blob=new Blob(['\ufeff',rows.map(r=>r.map(value).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8;'});
   const link=document.createElement('a');link.download=filename+'.csv';link.href=URL.createObjectURL(blob);link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000);
 }
 async function report(daily,v){
   $('svBody').innerHTML='<div class="sv-box"><div class="sv-head"><div><h2>'+(daily?'Paid meals by service date':'Money received by collector')+'</h2><p>'+
    (daily?'Each service day shows its share of a payment.':'Each receipt counts once on the date paid. Reversed receipts are excluded from totals.')+'</p><small id="svScope"></small></div>'+button('svExport','Export CSV')+'</div>'+
    '<div class="sv-form">'+input('svFrom',daily?'Service date':'Collected from','date',day())+(daily?'':input('svTo','Collected through','date',day()))+
    select('svStaff','Collector',opt('','All collectors'))+input('svFilter','Search','search','','placeholder="Student, ID, class or receipt"')+button('svLoad','Refresh',true)+'</div>'+
    '<div id="svRows"></div></div>';
   let list=[],seq=0;
   async function refresh(){
     const current=++seq,from=$('svFrom')?.value,to=daily?from:$('svTo')?.value;
     $('svStaff').onchange=null;$('svFilter').oninput=null;
     $('svExport').disabled=true;$('svRows').innerHTML='<p>Updating…</p>';
     if(!from||!to||to<from)return note($('svRows'),'Choose a valid date range.',true);
     try{
       const r=await raw(cash+'?by='+(daily?'covered':'collected')+'&from='+from+'&to='+to);
       if(v!==version||current!==seq)return;
       list=r.rows;
       $('svScope').textContent=(r.all?'All collectors':'Your receipts only')+' · Times in GMT';
       const staff=[...new Map(list.map(x=>[x.collector_id,x.collector_name]))],prior=$('svStaff').value;
       $('svStaff').innerHTML=opt('','All available collectors')+staff.map(([id,n])=>opt(id,n+' · '+id.slice(0,6),prior===id)).join('');
       $('svStaff').disabled=!r.all;$('svStaff').onchange=draw;$('svFilter').oninput=draw;draw();
     }catch(e){if(v===version&&current===seq)note($('svRows'),e.message,true)}
   }
   function draw(){
     if(v!==version)return;
     const q=$('svFilter').value.toLowerCase().trim(),id=$('svStaff').value;
     const rows=list.filter(x=>(!id||x.collector_id===id)&&[x.student_name,x.admission_no,x.reference,x.classroom,x.meal,x.collector_name,x.method].join(' ').toLowerCase().includes(q));
     const amount=x=>daily?x.daily_minor:x.amount_minor,active=rows.filter(x=>!x.reversed_at),totals=new Map(),staff=new Map();
     active.forEach(x=>{
       totals.set(x.currency,(totals.get(x.currency)||0)+amount(x));
       const k=x.collector_id+x.currency,t=staff.get(k)||{collector:x.collector_name,id:x.collector_id,n:0,total:0,currency:x.currency};
       t.total+=amount(x);t.n++;staff.set(k,t);
     });
     const breakdown=[...staff.values()].sort((a,b)=>b.total-a.total);
     const heading=daily?'Daily share':'Total received';
     $('svRows').className='';
     $('svRows').innerHTML='<div class="sv-row">'+row(daily?'Paid meals':'Valid receipts',active.length)+row('Collectors',new Set(active.map(x=>x.collector_id)).size)+
       row(heading,[...totals].map(([c,n])=>money(n,c)).join(' · ')||money(0,identity.currency))+'</div>'+
       (breakdown.length?grid(['Collector','Receipts',heading],breakdown.map(s=>[esc(s.collector)+' · '+s.id.slice(0,6),s.n,money(s.total,s.currency)])):'')+
       '<h3>'+(daily?'Daily register':'Receipt details')+'</h3>'+grid(['Collected GMT','Student','Meal & dates','Collected by',daily?'Daily share':'Received','Receipt'],rows.map(x=>[
       dateTime(x.collected_at)+'<small>Saved '+dateTime(x.recorded_at)+'</small>',esc(x.student_name)+'<small>'+esc([x.admission_no,x.classroom].filter(Boolean).join(' · '))+'</small>',
       esc(x.meal)+' · '+esc(x.period)+'<details><summary>'+x.days.length+' day(s)</summary>'+esc(x.days.join(', '))+'</details>',
       esc(x.collector_name)+'<small>'+x.collector_id.slice(0,6)+'</small>',money(amount(x),x.currency)+'<small>'+esc(x.method.replace('_',' '))+'</small>',
       esc(x.reference)+(x.reversed_at?'<small class="sv-warn">Reversed · '+esc(x.reversal_reason)+'</small>':!daily&&can('canteen.fees.reverse')?'<button data-reverse="'+x.id+'">Reverse</button>':'')
     ]));
     root.querySelectorAll('[data-reverse]').forEach(b=>b.onclick=async()=>{
       const x=rows.find(r=>r.id===b.dataset.reverse);
       const reason=prompt('Reverse '+x.reference+' for '+x.student_name+' ('+x.currency+' '+(x.amount_minor/100).toFixed(2)+')? Enter the reason.');
       if(!reason)return;
       if(reason.trim().length<4)return toast('Enter a reason of at least four characters.',true);
       b.disabled=true;
       try{await post(cash+'/'+x.id+'/reverse',{reason});toast('Receipt reversed');if(version===v)await refresh()}catch(e){b.disabled=false;toast(e.message,true)}
     });
     $('svExport').disabled=!rows.length;
     $('svExport').onclick=()=>csv('canteen-'+(daily?'coverage-':'receipts-')+$('svFrom').value,[
       ['Collector','Collector ID','Receipt','Student','Admission number','Class','Collected GMT','Saved GMT','Method','Meal','Period','Service dates','Currency',heading,'Status','Reversal reason','Net'],
       ...rows.map(x=>[x.collector_name,x.collector_id,x.reference,x.student_name,x.admission_no,x.classroom,dateTime(x.collected_at),dateTime(x.recorded_at),x.method,x.meal,x.period,daily?$('svFrom').value:x.days.join(' '),x.currency,(amount(x)/100).toFixed(2),x.reversed_at?'Reversed':'Posted',x.reversal_reason,x.reversed_at?'0.00':(amount(x)/100).toFixed(2)]),
       [],['Collector','Collector ID','Receipts','Currency',heading],...breakdown.map(s=>[s.collector,s.id,s.n,s.currency,(s.total/100).toFixed(2)])]);
   }
   $('svLoad').onclick=refresh;$('svFrom').onchange=refresh;if(!daily)$('svTo').onchange=refresh;await refresh();
 }
 function assignForm(path,data,tab,message){
   $('svEditor').onsubmit=async e=>{
     e.preventDefault();const btn=e.target.querySelector('[type="submit"]');btn.disabled=true;
     try{await post(path,data());if(e.target.isConnected)await show(tab,message)}
     catch(err){btn.disabled=false;note(e.target.querySelector('[role=status]'),err.message,true)}
   };
 }
 const editButton=(id)=>'<button data-edit-sv="'+id+'">Edit</button>';
 const editor=(heading,html,action)=>'<form class="sv-box" id="svEditor"><h2>'+heading+'</h2><div class="sv-form">'+html+'</div><div class="sv-row"><button type="submit" class="sv-main">'+action+'</button>'+button('svCancel','Clear')+'</div><div role="status"></div></form>';
 const vehicle=id=>fleet.buses.find(b=>b.id===id);
 const routeOptions=(chosen,active=false)=>opt('','Select route')+fleet.routes.filter(r=>!active||r.active&&vehicle(r.bus_id)?.status==='active').map(r=>opt(r.id,r.name+' · '+vehicle(r.bus_id)?.plate,r.id===chosen)).join('');
 function buses(x={}){
   $('svBody').innerHTML=(manage?editor(x.id?'Edit bus':'Register a bus',
     input('svPlate','Number plate','text',x.plate,'required maxlength="24"')+input('svSeats','Passenger seats','number',x.capacity,'required min="1" max="200"')+
     input('svDriver','Driver','text',x.driver,'required maxlength="100"')+input('svPhone','Driver phone','tel',x.phone,'required minlength="6" maxlength="25"')+
     select('svBusState','Availability',['active','maintenance','retired'].map(k=>opt(k,k,x.status===k)).join('')),x.id?'Save bus':'Add bus'):'')+
     '<div class="sv-box"><h2>Fleet</h2>'+grid(['Bus','Seats','Driver','Phone','Status',...(manage?['Manage']:[])],fleet.buses.map(b=>[esc(b.plate),b.capacity,esc(b.driver),esc(b.phone),esc(b.status),...(manage?[editButton(b.id)]:[])]))+'</div>';
   if(!manage)return;
   assignForm(bus+'/buses',()=>({id:x.id,plate:$('svPlate').value,capacity:Number($('svSeats').value),driver:$('svDriver').value,phone:$('svPhone').value,status:$('svBusState').value}),'buses','Bus saved.');
   $('svCancel').onclick=()=>buses();root.querySelectorAll('[data-edit-sv]').forEach(b=>b.onclick=()=>{buses(vehicle(b.dataset.editSv));$('svPlate').focus()});
 }
 function routes(x={}){
   $('svBody').innerHTML=(manage?(fleet.buses.length?editor(x.id?'Edit route':'Create a route',
     input('svRouteName','Route name','text',x.name,'required maxlength="100"')+
     select('svBus','Bus',opt('','Select bus')+fleet.buses.map(b=>opt(b.id,b.plate+' · '+b.status,b.id===x.bus_id)).join(''))+
     input('svMorning','First pickup','time',x.morning||'06:30','required')+input('svAfternoon','Return departure','time',x.afternoon||'15:30','required')+
     select('svRouteState','Service',opt('active','Active')+opt('paused','Paused',x.active===false))+
     label('Stops in order, one per line','<textarea id="svStops" required rows="4" placeholder="First stop&#10;Next stop">'+esc(x.stops?.join('\n'))+'</textarea>'),x.id?'Save route':'Add route'):'<p>Register a bus under Buses & drivers first.</p>'):'')+
     '<div class="sv-box"><h2>Routes</h2>'+grid(['Route','Bus','Pickup / return','Ordered stops','Riders / seats',...(manage?['Manage']:[])],fleet.routes.map(r=>{
       const a=fleet.assignments.filter(x=>x.route_id===r.id),b=vehicle(r.bus_id);
       return [esc(r.name)+'<small>'+(r.active?'Active':'Paused')+'</small>',esc(b?.plate),r.morning+' / '+r.afternoon,esc(r.stops.join(' → ')),
        ['pickup','return'].map(d=>d+' · '+a.filter(x=>x.directions===d||x.directions==='both').length+' / '+b?.capacity).join('<br>'),...(manage?[editButton(r.id)]:[])];
     }))+'</div>';
   if(!manage||!fleet.buses.length)return;
   assignForm(bus+'/routes',()=>({id:x.id,busId:$('svBus').value,name:$('svRouteName').value,stops:$('svStops').value.split('\n').map(s=>s.trim()).filter(Boolean),morning:$('svMorning').value,afternoon:$('svAfternoon').value,active:$('svRouteState').value==='active'}),'routes','Route saved.');
   $('svCancel').onclick=()=>routes();root.querySelectorAll('[data-edit-sv]').forEach(b=>b.onclick=()=>{routes(fleet.routes.find(r=>r.id===b.dataset.editSv));$('svRouteName').focus()});
 }
 function riders(selected){
   $('svBody').innerHTML=(manage&&fleet.routes.length?editor('Student transport','<div id="svPick" style="grid-column:1/-1"></div>'+
     select('svRoute','Bus route',routeOptions('',true))+select('svStop','Pickup location','')+select('svDirections','Journeys',opt('both','Both ways')+opt('pickup','To school')+opt('return','From school')),'Save assignment'):'')+
     '<div class="sv-box"><div class="sv-head"><h2>Current assignments</h2>'+button('svExport','Export passenger list')+'</div>'+
     '<div class="sv-form">'+input('svFilter','Search student or location','search')+select('svFilterRoute','Route',opt('','All routes')+fleet.routes.map(r=>opt(r.id,r.name)).join(''))+'</div><div id="svRows"></div></div>';
   const current=id=>fleet.assignments.find(a=>a.student_id===id);
   if($('svPick')){
     function stops(stop){
       const route=fleet.routes.find(r=>r.id===$('svRoute').value);
       $('svStop').innerHTML=opt('','Select stop')+(route?.stops||[]).map(s=>opt(s,s,s===stop)).join('');
     }
     $('svRoute').onchange=()=>stops();
     const student=studentPicker($('svPick'),fleet.students,id=>{
       const a=current(id);$('svRoute').value=a?.route_id||'';$('svDirections').value=a?.directions||'both';stops(a?.stop);
       const info=$('svEditor').querySelector('[role=status]');note(info,a?'Currently assigned to '+a.route_name+' · '+a.stop+'. Saving replaces this assignment.':'');
     },selected);
     assignForm(bus+'/assignments',()=>({studentId:student.value,previous:current(student.value)?.id??null,routeId:$('svRoute').value,stop:$('svStop').value,directions:$('svDirections').value}),'riders','Student transport updated.');
     $('svCancel').onclick=()=>riders();
   }
   function draw(){
     const term=$('svFilter').value.trim().toLowerCase(),r=$('svFilterRoute').value;
     const rows=fleet.assignments.filter(a=>(!r||r===a.route_id)&&[name(a),a.stop,a.route_name,a.plate].join(' ').toLowerCase().includes(term));
     const headers=['Student','Admission no.','Stop','Route','Bus','Directions','Student status'];
     const info=a=>[a.name,a.admission_no,a.stop,a.route_name,a.plate,a.directions,a.student_status];
     $('svRows').innerHTML=grid([...headers,...(manage?['Manage']:[])],rows.map(a=>[...info(a).map(esc),...(manage?[editButton(a.student_id)+' <button data-end-sv="'+a.id+'">Remove</button>']:[])]));
     $('svExport').onclick=()=>csv('passengers-'+day(),[headers,...rows.map(info)]);$('svExport').disabled=!rows.length;
     root.querySelectorAll('[data-edit-sv]').forEach(btn=>btn.onclick=()=>{riders(btn.dataset.editSv);$('svStudent').focus()});
     root.querySelectorAll('[data-end-sv]').forEach(btn=>btn.onclick=async()=>{
       const a=rows.find(x=>x.id===btn.dataset.endSv);
       if(!confirm('Remove '+a.name+' from '+a.route_name+'?'))return;
       try{await post(bus+'/assignments/'+a.id+'/end',{});await show('riders','Student removed from route.')}catch(e){toast(e.message,true)}
     });
   }
   $('svFilter').oninput=draw;$('svFilterRoute').onchange=draw;draw();
 }
 async function register(v){
   if(!fleet.routes.length){
     $('svBody').innerHTML='<div class="sv-box"><h2>Set up your first trip</h2><p>Register a bus and driver, add the route and stops, then assign students.</p>'+
       (manage?button('svStartFleet',fleet.buses.length?'Create a route':'Register a bus',true):'')+'</div>';
     if(manage)$('svStartFleet').onclick=()=>show(fleet.buses.length?'routes':'buses');return;
   }
   if(!fleet.routes.some(r=>r.id===routeChoice))routeChoice=(fleet.routes.find(r=>r.active)||fleet.routes[0]).id;
   $('svBody').innerHTML='<div class="sv-box"><div class="sv-form">'+select('svTripRoute','Route & bus',routeOptions(routeChoice))+
     select('svTripDir','Trip',opt('pickup','To school',leg==='pickup')+opt('return','From school',leg==='return'))+
     input('svTripDate','Date (GMT)','date',day(),'max="'+day()+'"')+button('svLoad','Refresh')+button('svExport','Export trip CSV')+'</div>'+
     '<div id="svManifest"></div></div>';
   let seq=0;
   async function draw(){
     if(version!==v)return;
     const n=++seq,dt=$('svTripDate').value,box=$('svManifest');
     routeChoice=$('svTripRoute').value;leg=$('svTripDir').value;
     $('svExport').disabled=true;box.innerHTML='<p>Loading trip…</p>';
     const r=fleet.routes.find(x=>x.id===routeChoice);
     if(!dt||!r){box.innerHTML='<p>Select a trip date and route.</p>';return}
     try{
       const events=await raw(bus+'/register?day='+dt);
       if(version!==v||n!==seq)return;
       const history=events.filter(e=>e.route_id===r.id&&e.direction===leg);
       const cols=['Time GMT','Student','ID','Location','Route','Bus','Event','Recorded by','Saved GMT'];
       const log=history.map(e=>[dateTime(e.observed_at),e.name,e.admission_no,e.stop,e.route_name,e.plate,e.status,e.actor_name,dateTime(e.recorded_at)]);
       const today=day()===dt,b=vehicle(r.bus_id);
       box.innerHTML=(today?'<p>'+esc([b?.driver,b?.phone,leg==='pickup'?r.morning:r.afternoon].filter(Boolean).join(' · '))+'</p><div id="svCards"></div>':'')+
         '<h3 style="margin-top:18px">Trip history · '+esc(dt)+'</h3>'+grid(cols,log.map(row=>row.map(esc)));
       if(today)tripCards($('svCards'),fleet,events,r.id,leg,mark?async payload=>{
         await post(bus+'/register',payload);await draw();
       }:null);
       $('svExport').disabled=!log.length;$('svExport').onclick=()=>csv('trip-'+dt+'-'+leg,[cols,...log]);
     }catch(e){if(n===seq)note(box,e.message,true)}
   }
   $('svLoad').onclick=draw;$('svTripRoute').onchange=draw;$('svTripDir').onchange=draw;$('svTripDate').onchange=draw;await draw();
 }
 await show(preselect&&!fees?'riders':tabs[0][0]);
}
async function studentBus(studentId,box){
 if(!box||!moduleEnabled('school.transport')||!canAny('transport.view|transport.manage|transport.register'))return;
 try{
   const a=(await raw('/api/transport/student/'+studentId)).assignment;
   box.innerHTML='<div class="panel"><div class="section"><h3>Bus transport</h3>'+
     (can('transport.manage')?'<button class="ghost" type="button">Manage transport</button>':'')+'</div>'+
     (a?'<b>'+esc(a.route_name)+' · '+esc(a.plate)+'</b><p>Pickup location · '+esc(a.stop)+'</p><p class="muted">'+
       esc([a.directions!=='return'?'Pickup '+a.morning:'',a.directions!=='pickup'?'Return '+a.afternoon:'',a.active?a.bus_status:'paused'].filter(Boolean).join(' · '))+'</p>':'<p>No route assigned.</p>')+'</div>';
   const btn=box.querySelector('button');if(btn)btn.onclick=()=>{transportStudent=studentId;page('transport')};
 }catch(e){box.textContent='Transport information unavailable.'}
}
var transportStudent=null;
`;
