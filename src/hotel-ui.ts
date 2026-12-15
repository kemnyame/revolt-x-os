export const hotelAdminScript = String.raw`
async function showHotels(){
 var root='https://revolt-x-hotel.onrender.com/h/';
 var managing=(data.context.permissions||[]).indexOf('commercial.manage')>=0&&!data.context.preview;
 E('content').innerHTML='<div class="panel">Connecting to Revolt-X Hotel…</div>';
 var response=await raw('/v1/hotels');
 if(currentPage!=='hotels')return;
 function link(slug){return root+encodeURIComponent(slug)+'/'}
 function activation(res){
   var copy=[link(res.slug),res.email,res.code].join('\n');
   showModal('<h2>Hotel administrator access</h2><p class="notice">Send these details privately to the hotel administrator. This eight-character temporary password expires in 48 hours. A change is required at first sign-in.</p><textarea id="hotelCredentials" rows="5" readonly>'+esc(copy)+'</textarea><div class="row"><button class="primary" id="copyHotel">Copy access details</button><button class="ghost" id="hotelDone">Done</button></div>');
   E('copyHotel').onclick=async function(){try{await navigator.clipboard.writeText(copy);toast('Copied')}catch(e){E('hotelCredentials').select()}};
   E('hotelDone').onclick=function(){E('hotelCredentials').value='';closeModal()};
 }
 async function save(command,button){
  try{
   button.disabled=true;
   var res=await raw('/v1/hotels',{method:'POST',body:JSON.stringify(command)});
   response={modules:res.modules,hotels:res.hotels};render();
   if(res.code)activation(res);else {closeModal();toast(command.action==='adminStatus'?'Administrator updated':'Hotel licence updated')}
  }catch(e){button.disabled=false;toast(e.message,true)}
 }
 function administrators(row){
   var admins=row.administrators||[];
   showModal('<h2>'+esc(row.name)+' · Administrators</h2><p class="muted">'+row.seats+' of '+row.license.seats+' staff seats in use</p><div id="osAdmins">'+admins.map(function(m,i){
     return '<div class="panel"><b>'+esc(m.name)+'</b><p>'+esc(m.email)+' · '+esc(m.status)+'</p><div class="row">'+(m.status==='Active'?'<button class="ghost" data-resetpwd="'+i+'">Reset password</button>':'')+(m.id!=='owner'?'<button class="ghost" data-switch="'+i+'">'+(m.status==='Active'?'Disable':'Enable')+'</button>':'')+'</div></div>'
   }).join('')+'</div><h3>Add administrator</h3><form id="addAdmin"><label>Name<input required name="name" maxlength="80"></label><label>Email<input required name="email" type="email"></label><p class="muted">A private temporary password will be shown once.</p><button class="primary" id="saveAdmin">Create administrator</button></form>');
   E('osAdmins').onclick=function(e){
    var b=e.target.closest('button');if(!b)return;
    var reset=b.hasAttribute('data-resetpwd'),m=admins[Number(reset?b.dataset.resetpwd:b.dataset.switch)];
    if(!m||!confirm((reset?'Invalidate password and reset access for ':b.textContent+' access for ')+m.email+'?'))return;
    save({action:reset?'reset':'adminStatus',member:m.id,id:row.id,active:m.status!=='Active'},b)
   };
   E('addAdmin').onsubmit=function(e){e.preventDefault();var v=new FormData(e.target);save({action:'admin',adminName:v.get('name'),email:v.get('email'),id:row.id},E('saveAdmin'))}
 }
 function manage(row){
  var today=new Date().toISOString().slice(0,10), all=Object.keys(response.modules);
  var license=row?row.license:{plan:'Business',status:'Active',start:today,end:new Date(Date.now()+365*86400000).toISOString().slice(0,10),seats:25,rooms:60,modules:all};
  var spec=row?[]:[{key:'name',label:'Hotel name'},{key:'slug',label:'Unique hotel code',placeholder:'e.g. ocean-view'},{key:'adminName',label:'Administrator name'},{key:'email',label:'Administrator email',type:'email'}];
  spec=spec.concat([{key:'plan',label:'Licence plan',type:'select',options:['Starter','Business','Enterprise']},
    {key:'status',label:'Status',type:'select',options:['Active','Suspended','Revoked']},
    {key:'start',label:'Starts on',type:'date'},{key:'end',label:'Valid through',type:'date'},
    {key:'seats',label:'Staff accounts',type:'number'},{key:'rooms',label:'Room limit',type:'number'}]);
  showModal('<h2>'+esc(row?'Manage licence · '+row.name:'Create hotel tenant')+'</h2><p class="muted">'+(row?'Extend the expiry to renew. Suspension ends active sessions.':'Creates an empty, separate hotel workspace. Select a plan and adjust the limits below.')+'</p><form id="hotelForm"><div class="two">'+spec.map(function(f){return '<div>'+field(f,license[f.key])+'</div>'}).join('')+'</div><h3>Licensed modules</h3><div class="two" style="gap:6px">'+all.map(function(k){return '<label><input type="checkbox" data-module="'+esc(k)+'" style="width:auto;margin-right:7px" '+(license.modules.indexOf(k)>=0?'checked ':'')+(k==='settings'?'disabled':'')+'>'+esc(response.modules[k])+'</label>'}).join('')+'</div><p class="muted">Plans suggest room and staff limits. Module access and limits follow your selections. No automatic billing.</p><button class="primary" id="saveHotel">'+(row?'Save licence':'Create hotel')+'</button></form>');
  var f=E('hotelForm');f.querySelectorAll('[data-f]').forEach(function(el){el.required=true;if(el.type==='number'){el.min=1;el.max=50000}});
  f.querySelector('[data-f=plan]').onchange=function(e){
    var preset={Starter:[10,25],Business:[25,60],Enterprise:[50,100]}[e.target.value];
    f.querySelector('[data-f=seats]').value=Math.max(row?row.seats:0,preset[0]);
    f.querySelector('[data-f=rooms]').value=Math.max(row?row.rooms:0,preset[1]);
  };
  f.onsubmit=async function(e){
   e.preventDefault();var v=row?{action:'license',id:row.id,version:row.version}:{action:'create'};
   f.querySelectorAll('[data-f]').forEach(function(el){v[el.dataset.f]=el.type==='number'?Number(el.value):el.value.trim()});
   v.modules=Array.from(f.querySelectorAll('[data-module]:checked')).map(function(el){return el.dataset.module});
   if(v.status!=='Active'&&!confirm('This will block hotel access. Continue?'))return;
   await save(v,E('saveHotel'));
  };
 }
 function render(){
   var rows=response.hotels;
   E('content').innerHTML='<div class="section-title"><div><h1>Hotel tenants & licences</h1><div class="muted">Revolt-X Hotel · tenant setup, module access and licence renewals</div></div>'+(managing?'<button class="primary" id="addHotel">Create hotel</button>':'')+'</div><div class="grid">'+[
     ['Hotels',rows.length],['Active licences',rows.filter(function(r){return r.access==='Active'}).length],['Rooms',rows.reduce(function(n,r){return n+r.rooms},0)],['Staff accounts',rows.reduce(function(n,r){return n+r.seats},0)]
   ].map(function(x){return '<div class="panel stat"><span class="muted">'+x[0]+'</span><b>'+x[1]+'</b></div>'}).join('')+'</div><div class="toolbar"><input type="search" id="findHotel" placeholder="Find hotel, code or administrator"></div><div id="hotelTable"></div>';
   if(managing)E('addHotel').onclick=function(){manage(null)};
   function filter(){
    var term=E('findHotel').value.toLowerCase();
    var filtered=rows.filter(function(r){return [r.name,r.slug,r.owner].join(' ').toLowerCase().includes(term)});
    E('hotelTable').innerHTML=table(filtered,[
     {label:'Hotel',render:function(r){return '<b>'+esc(r.name)+'</b><br>'+esc(r.slug)+(r.training?' · Training':'')}},
     {label:'Administrator',render:function(r){return esc(r.owner)}},
     {label:'Licence',render:function(r){return badge(r.access)+'<br>'+esc(r.license.plan)}},
     {label:'Expires',render:function(r){return esc(r.license.end)}},
     {label:'Rooms',render:function(r){return r.rooms+' / '+r.license.rooms}},
     {label:'Staff',render:function(r){return r.seats+' / '+r.license.seats}},
     {label:'Modules',render:function(r){return r.license.modules.length}}
    ],function(r){return '<div class="row"><a class="ghost" target="_blank" rel="noopener" href="'+esc(link(r.slug))+'">Staff</a><a class="ghost" target="_blank" rel="noopener" href="'+esc(link(r.slug))+'?guest=1">Guest</a>'+(managing?'<button class="primary" data-manage="'+esc(r.id)+'">Licence</button><button class="ghost" data-reset="'+esc(r.id)+'">Administrators</button>':'')+'</div>'});
   }
   E('hotelTable').onclick=function(e){
    var b=e.target.closest('button');if(!b)return;
    var row=rows.find(function(r){return r.id===(b.dataset.manage||b.dataset.reset)});
    if(!row||!managing)return;
    if(b.dataset.manage)manage(row);
    else administrators(row);
   };
   E('findHotel').oninput=filter;filter();
 }
 render();
}
`;
