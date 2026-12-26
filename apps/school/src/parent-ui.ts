import {cardViewer} from './id-view.js';
import {personalScript} from './personal-ui.js';
import {feeActionCss,feeActionScript} from './fee-ui.js';
import { schoolSessionScript } from './session-ui.js';
import { applySchoolDesign } from './school-design.js';

export const parentFrontend=applySchoolDesign(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Revolt-X School Parent Portal</title>
<style>
:root{--bg:#071018;--panel:#0e1e29;--line:#203844;--text:#f4f8fa;--muted:#90a8b5;--green:#45ddb2;--blue:#48a9ff;--red:#ff7482}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:14px Arial,sans-serif}.wrap{max-width:1100px;margin:auto;padding:22px}.brand{font-size:20px;font-weight:900;margin-bottom:22px}.brand span{color:var(--green)}.panel{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:16px;margin-bottom:12px}.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.stat b{font-size:25px;display:block;margin-top:6px}.muted{color:var(--muted)}input,select,textarea{width:100%;padding:11px;margin:6px 0 12px;background:#f7f9fb;border:1px solid var(--line);border-radius:8px;color:var(--text)}.primary,.ghost{padding:10px 14px;border-radius:9px;cursor:pointer}.primary{border:0;background:linear-gradient(90deg,var(--green),var(--blue));font-weight:800;color:#041018}.ghost{border:1px solid var(--line);background:transparent;color:var(--text)}.top{display:flex;justify-content:space-between;gap:12px;align-items:center}.hide{display:none}.toast{position:fixed;right:18px;bottom:18px;background:#edf4ef;border:1px solid #2c6d5c;border-radius:9px;padding:11px 14px;z-index:40;max-width:min(420px,90vw)}.badge{display:inline-block;padding:4px 7px;border-radius:10px;background:#edf4ef;color:#2a6d48;font-size:11px}.badge.warn{background:#fff5e8;color:#855c20}.badge.red{background:#fff0f2;color:#a63b4e}.badge.gray{background:#f7f9fb;color:#35658d}.badge.info{background:#f7f9fb;color:#35658d}.table{overflow:auto}.table table{width:100%;border-collapse:collapse}.table td,.table th{padding:9px;border-bottom:1px solid var(--line);text-align:left}.table th{color:var(--muted);font-size:11px;text-transform:uppercase}.tabs{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}.tabs button{padding:8px 10px}.error{color:#a63b4e}.child{cursor:pointer;transition:.18s}.child:hover{border-color:#3a6578;transform:translateY(-1px)}.child.active{border-color:var(--green);box-shadow:0 0 0 2px #45ddb222;background:#edf4ef}.children-head{display:flex;align-items:end;justify-content:space-between;gap:12px;margin:18px 0 8px}.children-head h3{margin:0}.alert-card{border-left:4px solid var(--blue);padding:14px 14px 14px 16px}.alert-card.unread{border-left-color:var(--green);background:#edf4ef}.alert-card h4{margin:0 0 5px}.alert-meta{font-size:11px;color:var(--muted);margin-top:8px}.timetable-grid{display:grid;grid-template-columns:repeat(5,minmax(180px,1fr));gap:10px;overflow:auto;padding-bottom:5px}.day-column{background:#f7f9fb;border:1px solid var(--line);border-radius:13px;padding:10px;min-height:180px}.day-column h4{margin:2px 0 10px;color:#2a6d48}.period{background:#f7f9fb;border:1px solid #284655;border-radius:10px;padding:10px;margin-bottom:8px}.period b{display:block}.period small{display:block;color:var(--muted);margin-top:3px}.homework-card{position:relative}.homework-card .homework-title-row{display:flex;justify-content:space-between;gap:10px;align-items:flex-start}.homework-card .due-strip{padding:9px 11px;background:#f7f9fb;border-radius:9px;border:1px solid #2a4552;margin:10px 0;font-size:12px}
.homework-card{border:1px solid #2c4857;border-radius:14px;padding:16px;margin:10px 0;background:linear-gradient(135deg,#0b1c27,#102a2c)}.homework-card h3{margin:0 0 5px}.homework-meta{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}.homework-instructions{white-space:pre-wrap;background:#f7f9fb;border:1px solid #203844;border-radius:10px;padding:12px;line-height:1.55}.homework-result{margin-top:10px;padding:10px;border-radius:10px;background:#f7f9fb}
${feeActionCss}
.parent-report{background:#fff;color:#172027;border-radius:18px;overflow:hidden;box-shadow:0 14px 45px #0005}.parent-report-head{background:linear-gradient(120deg,#0f705e,#2678d8);color:#a63b4e;padding:22px;display:flex;justify-content:space-between;gap:18px;align-items:center}.parent-report-head h2{margin:0;font-size:24px}.parent-report-head p{margin:4px 0 0;color:#2a6d48}.parent-report-term{text-align:right}.parent-report-term b{display:block;font-size:16px}.parent-report-body{padding:20px}.parent-report-student{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:14px}.parent-report-student div,.parent-report-metrics div{border-radius:10px;padding:10px;background:#eef7f8}.parent-report-student span,.parent-report-metrics span{display:block;font-size:10px;text-transform:uppercase;color:#61747d}.parent-report-metrics{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-bottom:18px}.parent-report-metrics b{font-size:19px}.parent-report table{color:#172027}.parent-report .table th{background:#e7f4f2;color:#315b5a}.report-comments-parent{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:16px}.report-comments-parent>div{padding:14px;border-radius:12px;background:#f1f6fb;border-left:5px solid #48a9ff}.report-comments-parent>div:first-child{border-left-color:#45ddb2}.report-comments-parent h4{margin:0 0 6px;color:#315b5a}.report-footer-parent{text-align:center;padding:12px;color:#667780;font-size:10px}
@media(max-width:760px){.grid,.parent-report-student,.parent-report-metrics,.report-comments-parent{grid-template-columns:1fr}.top{align-items:flex-start;flex-direction:column}.parent-report-head{align-items:flex-start;flex-direction:column}.parent-report-term{text-align:left}.children-head{align-items:flex-start;flex-direction:column}.timetable-grid{grid-template-columns:1fr;overflow:visible}}
@media print{body{background:#fff}.brand,#login,#children,.tabs,#logout,.pay-actions{display:none!important}.wrap{max-width:none;padding:0}.parent-report{box-shadow:none;border-radius:0}.parent-report-head{-webkit-print-color-adjust:exact;print-color-adjust:exact}.parent-report-body{padding:10mm}}
</style></head><body>
<div class="wrap">
<div class="brand"><span>RX</span> Revolt School <span class="muted">Parent Portal</span></div>
<section id="login" class="panel" style="max-width:480px;margin:70px auto">
<h2>Parent or guardian</h2><p class="muted">Sign in with your registered mobile number and a linked child’s Student ID.</p>
<p id="loginSchoolName" class="muted">Your school</p><input id="schoolSlug" type="hidden"><label>Mobile number</label><input id="phone" autocomplete="tel" placeholder="e.g. 024... or +233..."><label>Student ID</label><input id="admission" autocomplete="off" placeholder="Enter any linked child's Student ID">
<button id="signin" class="primary" style="width:100%">Sign in</button><p id="loginError" class="error"></p>
</section>
<section id="portal" class="hide"><div class="top ws-family"><div><div class="ws-who">Parent dashboard</div><h2 id="guardianName"></h2><div class="muted" id="schoolName"></div></div><div class="ws-family-tools"><button id="wsAlertLink" type="button" class="ghost" disabled>My Alerts</button><button type="button" id="familyProfile" class="ghost">My profile</button><button id="logout" class="ghost">Sign out</button></div></div><div id="paymentState" role="status"></div><div id="quickPay"></div><div class="children-head"><div><h3>My Children</h3><div id="childrenHelp" class="muted"></div></div></div><details style="margin:12px 0"><summary style="cursor:pointer">Find a child by student ID</summary><form id="feeLookup" class="panel" style="display:flex;gap:10px;align-items:end;flex-wrap:wrap;margin:12px 0"><label style="flex:1;min-width:170px">Student ID<input id="feeNumber" required maxlength="100" placeholder="Enter a linked student ID"></label><button type="submit">View fees &amp; pay</button></form></details><div id="children" class="grid"></div><div id="studentArea"></div></section>
</div><div id="toast" class="toast hide"></div>
<script>
${schoolSessionScript('parent')}
(function(){
var token=sessionStorage.getItem('rx_parent_token')||'',me=null,currentStudent=null;var schoolSlug=schoolFromLocation();
${personalScript}
${cardViewer}
bindFamilyCards(function(path){return raw(path,{silent:true})},async function(id){
 var btn=document.querySelector('[data-read-alert="'+id+'"]');
 if(!btn)return;
 await raw('/api/parent/alerts/'+encodeURIComponent(id)+'/read',{method:'POST',body:'{}',silent:true});
 btn.closest('article').classList.remove('unread');btn.remove();
 var latest=await raw('/api/parent/alerts',{silent:true});
 var label=latest.unread?'My Alerts ('+latest.unread+')':'My Alerts';
 if(E('wsAlertLink'))E('wsAlertLink').textContent=label;
 if(E('tabAlerts'))E('tabAlerts').textContent=label;
});
${feeActionScript}
var requestedPayment=null,previewRef='',lastLookup=0;
rxConnectPayments(function(body){return raw('/api/parent/payment-intents',{method:'POST',silent:true,body:JSON.stringify(body)})},
 function(studentId,ref){clearRequestLink();previewRef=ref||'';loadStudent(studentId,true)},function(){},false);
function quickRequests(alerts){
 var target=E('quickPay'),seen=new Set(),pending=[];
 alerts.forEach(function(a){
   var r=a.payment;
   if(r&&r.status==='open'&&!seen.has(r.id)){pending.push(r);seen.add(r.id)}
 });
 if(requestedPayment){
   var r=pending.find(function(x){return x.id===requestedPayment.id})||requestedPayment;
   target.innerHTML=rxRequestCard(r);return;
 }
 pending.sort(function(a,b){return Number(!!a.test_reference)-Number(!!b.test_reference)});
 target.innerHTML=pending.length?'<div class="top"><b>Payment requests</b><button class="ghost" id="openRequests">All alerts</button></div>'+rxRequestCard(pending[0]):'';
 if(E('openRequests'))E('openRequests').onclick=function(){E('tabAlerts').click()};
}
function clearRequestLink(){
 requestedPayment=null;
 var url=new URL(location.href);
 if(url.searchParams.has('payRequest')){url.searchParams.delete('payRequest');history.replaceState(history.state,'',url.pathname+url.search)}
}

function E(i){return document.getElementById(i)}function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}function statusBadge(v){var s=String(v||'not_submitted'),cls=/late/.test(s)?'warn':/not_submitted/.test(s)?'gray':/submitted/.test(s)?'info':/graded/.test(s)?'':'gray';return'<span class="badge '+cls+'">'+esc(s.replace(/_/g,' '))+'</span>'}function toast(m,b){var t=E('toast');if(!t)return;t.textContent=m;t.style.borderColor=b?'#71323a':'#2c6d5c';t.classList.remove('hide');setTimeout(function(){t.classList.add('hide')},3200)}
async function raw(path,opt){opt=opt||{};var method=String(opt.method||'GET').toUpperCase();var baseHeaders=opt.body==null?{}:{'content-type':'application/json'};opt.headers=Object.assign(baseHeaders,opt.headers||{},token?{authorization:'Bearer '+token}:{});var r=await fetch(path,opt),j=null;try{j=await r.json()}catch(e){}if(!r.ok){var msg=j&&j.error&&j.error.message?j.error.message:'Request failed ('+r.status+')';if(j&&j.error&&j.error.errorId)msg+=' • Error ref: '+j.error.errorId;toast(msg,true);throw Error(msg)}if(method!=='GET'&&method!=='HEAD'&&!opt.silent){var msgOk=path.indexOf('/login')>=0?'Signed in successfully':path.indexOf('academic-statement')>=0?'Request submitted successfully':path.indexOf('/logout')>=0?'Signed out successfully':'Action completed successfully';toast(msgOk,false)}return j}
function table(rows,cols,act){if(!rows||!rows.length)return'<p class="muted">No records yet.</p>';return'<div class="table"><table><thead><tr>'+cols.map(function(c){return'<th>'+esc(c.label||c.key)+'</th>'}).join('')+(act?'<th>Actions</th>':'')+'</tr></thead><tbody>'+rows.map(function(r){return'<tr>'+cols.map(function(c){var v=c.render?c.render(r):r[c.key];return'<td>'+String(v==null?'':v)+'</td>'}).join('')+(act?'<td>'+act(r)+'</td>':'')+'</tr>'}).join('')+'</tbody></table></div>'}
async function boot(){
 if(!token)return;
 try{me=await raw('/api/parent/me')}catch(e){sessionStorage.removeItem('rx_parent_token');token='';return}
 var q=new URLSearchParams(location.search),ref=q.get('reference'),link=q.get('payRequest');
 if(link){
   try{requestedPayment=await raw('/api/parent/payment-requests/'+encodeURIComponent(link),{silent:true})}
   catch(e){E('paymentState').textContent='This request is unavailable. Check that you signed in to the right parent account.'}
 }
 if(q.has('payment')&&ref){showPortal(true);await checkPayment(ref);return}
 showPortal(false);

}
E('feeLookup').onsubmit=function(e){
 e.preventDefault();
 var number=E('feeNumber').value.trim().toUpperCase();
 var child=me.students.find(function(c){return number&&String(c.admission_no).toUpperCase()===number});
 if(!child)return toast('Enter a student ID linked to your parent account.',true);
 clearRequestLink();previewRef='';loadStudent(child.id,true);
};
async function checkPayment(ref){
 var box=E('paymentState'),detail;
 box.textContent='Checking payment with Paystack…';
 try{detail=await raw('/api/parent/payment-intents/'+encodeURIComponent(ref)+'/status',{silent:true})}catch(e){}
 var child=detail&&me.students.find(function(c){return c.id===detail.studentId});
 if(!child||!['success','failed','test_completed'].includes(detail.status)){
   box.innerHTML='<div class="panel">Payment unconfirmed • '+esc(ref)+'. Please check before paying again. <button id="checkAgain">Check payment</button></div>';
   E('checkAgain').onclick=function(){checkPayment(ref)};
   if(!currentStudent&&me.students[0])await loadStudent(child?child.id:me.students[0].id,false);
   return;
 }
 previewRef=detail.status==='test_completed'?ref:'';
 box.innerHTML='<div class="rx-fee"><div class="rx-fee-title">'+(detail.status==='test_completed'?'Test completed':detail.status==='success'?'Payment received':'Payment unsuccessful')+' · '+rxCash(detail.amount)+'</div><small>'+esc(child.first_name+' '+child.last_name+' · '+child.admission_no)+'</small>'+
 (detail.status==='test_completed'?'<small>No money collected. See the demo statement below.</small>':detail.status==='failed'?'<small>'+esc(detail.failureReason||'Please try again.')+'</small>':'')+
 '<details><summary>Payment reference</summary>'+esc(ref)+'</details></div>';
 try{history.replaceState({},document.title,schoolWorkspacePath(location.pathname,schoolSlug))}catch(e){}
 await loadStudent(child.id,true);
}
function renderChildren(){E('childrenHelp').textContent=me.students.length>1?me.students.length+' linked children • Select a child to switch dashboard':'1 linked child';E('children').innerHTML=me.students.map(function(s,i){return'<div class="panel child'+(currentStudent===s.id?' active':'')+'" data-student="'+s.id+'"><span class="badge info">Child '+(i+1)+' of '+me.students.length+'</span><h3 style="margin:8px 0 4px">'+studentLabel(s)+'</h3><div class="muted">Student ID: '+esc(s.admission_no)+'</div><div style="margin-top:5px">'+esc(s.classroom_name||'Not currently enrolled')+'</div></div>'}).join('')}
function showPortal(waiting){E('login').classList.add('hide');E('portal').classList.remove('hide');familyProfile('parent',me.guardian,me.school);E('guardianName').textContent=me.guardian.first_name+' '+me.guardian.last_name;E('schoolName').textContent=me.school.school_name;renderChildren();E('children').onclick=function(e){var c=e.target.closest('[data-student]');if(c){clearRequestLink();previewRef='';loadStudent(c.dataset.student)}};if(!waiting&&me.students[0]){var savedChild=sessionStorage.getItem('rx_canteen_child'),selectedChild=me.students.find(function(c){return c.id===savedChild});var linked=requestedPayment&&me.students.find(function(c){return c.id===requestedPayment.student_id});
 if(linked)loadStudent(linked.id);else loadStudent(new URLSearchParams(location.search).get('canteen')==='1'&&selectedChild?selectedChild.id:me.students[0].id)}}
async function loadStudent(id,openFees){
 var ticket=++lastLookup;E('quickPay').innerHTML=''; E('studentArea').textContent='Loading student…'; currentStudent=id;renderChildren();var pair=await Promise.all([raw('/api/parent/students/'+id+'/dashboard'),raw('/api/parent/alerts').catch(function(){return{alerts:[],unread:0}})]),d=pair[0],alertState=pair[1]||{alerts:[],unread:0};if(id!==currentStudent||ticket!==lastLookup)return;
 var activeChild=me.students.find(function(c){return c.id===id})||d.student;
 E('studentArea').innerHTML='<div class="panel"><div class="top"><div><h2>'+esc(d.student.first_name+' '+d.student.last_name)+'</h2><div class="muted">'+esc(d.student.admission_no)+' • '+esc(d.student.classroom_name||'No class')+'</div></div>'+(activeChild.id_available?idCardButton(id):'')+'</div><div class="grid" style="margin-top:12px"><button type="button" class="panel stat ws-open-fees" id="wsOpenFees"><span class="muted">Outstanding fees</span><b>'+rxCash(d.fees.outstanding)+'</b><span>Fees &amp; Payments →</span></button><div class="panel stat"><span class="muted">Present days</span><b>'+esc(d.attendance.present||0)+'</b></div><div class="panel stat"><span class="muted">Absent days</span><b>'+esc(d.attendance.absent||0)+'</b></div></div></div><div class="tabs"><button class="ghost" id="tabHomework">Homework</button><button class="ghost" id="tabFees">Fees & Payments</button><button class="ghost" id="tabCanteen">Canteen</button><button class="ghost" id="tabReports">Report Card</button><button class="ghost" id="tabStatement">Academic Statement</button><button class="ghost" id="tabTimetable">Timetable</button><button class="ghost" id="tabAlerts">My Alerts'+(alertState.unread?' ('+alertState.unread+')':'')+'</button><button class="ghost" id="tabNews">Announcements</button></div><div id="detail"></div>';
 function has(key){return (d.modules||me.modules||[]).includes('school.'+key)}
 var optional={tabHomework:'teaching',wsOpenFees:'fees',tabFees:'fees',tabCanteen:'canteen',tabReports:'academics',tabStatement:'academics',tabTimetable:'timetable',tabNews:'communications'};
 Object.keys(optional).forEach(function(key){if(!has(optional[key]))E(key).style.display='none'});
 if(!has('attendance'))E('studentArea').querySelectorAll('.grid div.stat').forEach(function(el){el.style.display='none'});
 var alertLink=E('wsAlertLink');
 if(alertLink){
   alertLink.disabled=false;
   alertLink.textContent=alertState.unread?'My Alerts ('+alertState.unread+')':'My Alerts';
   alertLink.onclick=function(){var tab=E('tabAlerts');if(tab)tab.click()};
 }
 if(has('payments')&&!openFees)quickRequests(alertState.alerts||[]);
 E('studentArea').querySelector('.tabs').addEventListener('click',function(ev){
   if(!ev.target.closest('button'))return;
   E('quickPay').innerHTML='';clearRequestLink();
 });

 E('tabCanteen').onclick=async function(){
   var studentId=id,path='/api/parent/students/'+encodeURIComponent(studentId)+'/canteen',x=await raw(path);
   if(currentStudent!==studentId)return;
   E('detail').innerHTML='<div class="panel"><h2>School canteen</h2><p class="muted">'+(x.testMode?'Paystack test mode. Test orders do not issue meals or collect money.':'Choose an optional meal for this child. Only verified payments permit collection. Meals already covered by school fees should not be purchased again.')+'</p></div><div class="panel"><h3>Available meals</h3>'+
   (x.menu.length?x.menu.map(function(m){return '<div class="panel"><h3>'+esc(m.name)+'</h3><p>'+esc(m.description)+'</p><p class="muted">'+esc(m.meal_type)+' • '+esc(String(m.serve_date).slice(0,10))+' • '+esc(x.currency)+' '+(m.price_minor/100).toFixed(2)+'</p>'+(m.allergens?'<p><b>Allergens: </b>'+esc(m.allergens)+'</p>':'')+(m.covered?'<p class="notice">Covered by existing school feeding charge — no new payment.</p>':Number(m.available)<=0?'<p class="muted">Sold out</p>':!x.paymentsEnabled?'<p class="muted">Online checkout awaiting activation.</p>':'<p>'+esc(m.available)+' portions available</p><button class="primary" data-canteen-order="'+esc(m.id)+'">Choose &amp; pay</button>')+'</div>'}).join(''):'<p class="muted">No published meals yet.</p>')+'</div><div class="panel"><h3>My meal orders</h3>'+
   (x.orders.length?x.orders.map(function(o){return '<div class="panel"><b>'+esc(o.meal_name)+'</b> • '+esc(String(o.serve_date).slice(0,10))+'<p>'+esc(o.currency)+' '+(o.price_minor/100).toFixed(2)+' • '+esc(o.status)+'</p>'+(o.collection_code?'<p>Collection code: <strong>'+esc(o.collection_code)+'</strong> (share only with your child and the canteen attendant)</p>':'')+(o.collected_at?'<p>Collected '+esc(new Date(o.collected_at).toLocaleString())+'</p>':'')+(o.status==='pending'?'<button class="ghost" data-canteen-check="'+esc(o.reference)+'">Verify payment</button>':'')+'</div>'}).join(''):'<p class="muted">No orders yet.</p>')+'</div>';
   E('detail').insertAdjacentHTML('beforeend','<div class="panel"><h3>Meal plans</h3><p class="muted">Plan meals for a period and pay once for selected dates. No automatic recurring charges.</p><form id="canteenPlan"><label>Meal type</label><select name="type"><option>breakfast</option><option>lunch</option><option>snack</option></select><label>Start date</label><input type="date" name="start" required><label>End date</label><input type="date" name="end" required><button class="primary">Save meal plan</button></form>'+(x.subscriptions||[]).map(function(p){return'<p>'+esc(p.meal_type)+' · '+esc(String(p.starts_on).slice(0,10))+' to '+esc(String(p.ends_on).slice(0,10))+' · '+(p.active?'<button class="primary" '+(!x.paymentsEnabled?'disabled ':'')+'data-canteen-pay-plan="'+esc(p.id)+'">Select dates &amp; pay</button> <button class="ghost" data-canteen-cancel-plan="'+esc(p.id)+'">Cancel plan</button>':'Cancelled')+'</p>'}).join('')+'</div>');
   E('canteenPlan').onsubmit=async function(e){e.preventDefault();var f=this,b=f.querySelector('button');b.disabled=true;try{await raw(path+'/subscriptions',{method:'POST',body:JSON.stringify({mealType:f.elements.type.value,startsOn:f.elements.start.value,endsOn:f.elements.end.value})});if(currentStudent===studentId)E('tabCanteen').click()}catch(err){b.disabled=false;toast(err.message,true)}};
   E('detail').onclick=async function(e){var buyPlan=e.target.closest('[data-canteen-pay-plan]');if(buyPlan){var plan=x.subscriptions.find(function(p){return p.id===buyPlan.dataset.canteenPayPlan}),start=String(plan.starts_on).slice(0,10),end=String(plan.ends_on).slice(0,10),eligible=x.menu.filter(function(m){var d=String(m.serve_date).slice(0,10);return m.meal_type===plan.meal_type&&d>=start&&d<=end&&!m.covered&&Number(m.available)>0&&!x.orders.some(function(o){return o.menu_id===m.id&&['pending','paid','collected','refund_pending'].includes(o.status)})});var oldForm=E('canteenPlanCheckout');if(oldForm)oldForm.remove();buyPlan.closest('p').insertAdjacentHTML('afterend','<form id="canteenPlanCheckout" class="panel"><h3>Choose one meal per serving date</h3>'+eligible.map(function(m){return'<label style="display:block"><input style="width:auto" type="checkbox" value="'+esc(m.id)+'"> '+esc(m.name)+' · '+esc(String(m.serve_date).slice(0,10))+' · '+esc(x.currency)+' '+(m.price_minor/100).toFixed(2)+'</label>'}).join('')+(eligible.length?'<p id="canteenPlanTotal">Total: 0.00</p><button class="primary">Continue to payment</button>':'<p>No eligible unpublished-order meals in this plan.</p>')+'</form>');var form=E('canteenPlanCheckout');if(!eligible.length)return;function selected(){return Array.from(form.querySelectorAll('input:checked')).map(function(i){return i.value})}form.onchange=function(){var ids=selected();E('canteenPlanTotal').textContent='Total: '+x.currency+' '+(eligible.filter(function(m){return ids.includes(m.id)}).reduce(function(n,m){return n+Number(m.price_minor)},0)/100).toFixed(2)};form.onsubmit=async function(ev){ev.preventDefault();var ids=selected(),b=form.querySelector('button');if(!ids.length)return toast('Select at least one meal.',true);b.disabled=true;try{var result=await raw('/api/parent/canteen/subscriptions/'+plan.id+'/checkout',{method:'POST',body:JSON.stringify({menuIds:ids})});if(result.authorization_url){sessionStorage.setItem('rx_canteen_child',studentId);location.assign(result.authorization_url)}}catch(err){b.disabled=false;toast(err.message,true)}};return}var cancel=e.target.closest('[data-canteen-cancel-plan]');if(cancel){if(!confirm('Cancel this plan? Existing orders are unchanged.'))return;cancel.disabled=true;try{await raw('/api/parent/canteen/subscriptions/'+cancel.dataset.canteenCancelPlan+'/cancel',{method:'POST',body:'{}'});E('tabCanteen').click()}catch(err){cancel.disabled=false;toast(err.message,true)}return}var b=e.target.closest('[data-canteen-order],[data-canteen-check]');if(!b||currentStudent!==studentId)return;b.disabled=true;try{if(b.dataset.canteenOrder){var o=await raw(path+'/orders',{method:'POST',body:JSON.stringify({menuId:b.dataset.canteenOrder})});if(currentStudent!==studentId)return;if(o.authorization_url){sessionStorage.setItem('rx_canteen_child',studentId);location.assign(o.authorization_url);return}toast(o.status==='pending'?'Checkout pending. Verify the order before trying again.':'This meal has already been ordered.');}else{await raw('/api/parent/canteen/orders/'+encodeURIComponent(b.dataset.canteenCheck)+'/status');}if(currentStudent===studentId)E('tabCanteen').click()}catch(err){b.disabled=false;toast(err.message,true)}};
 };
 E('tabHomework').onclick=function(){
   var cards=d.homework.length?d.homework.map(function(h){
     var submission=h.submission_status||'not_submitted',score=h.score==null?'Not graded':String(h.score)+(h.max_score!=null?' / '+h.max_score:'');
     return '<div class="homework-card"><div class="homework-title-row"><div><span class="badge info">'+esc(h.subject_name)+'</span><h3 style="margin-top:8px">'+esc(h.title)+'</h3></div>'+statusBadge(submission)+'</div>'+
       '<div class="due-strip"><b>Due:</b> '+esc(h.due_at?new Date(h.due_at).toLocaleString():'No due date set')+(h.max_score!=null?' • <b>Maximum marks:</b> '+esc(h.max_score):'')+'</div>'+
       '<h4>What your child should do</h4><div class="homework-instructions">'+esc(h.instructions||'No instructions provided.')+'</div>'+
       '<div class="homework-result"><b>Progress:</b> '+esc(submission.replace(/_/g,' '))+'<br><b>Result:</b> '+esc(score)+(h.teacher_comment?'<br><b>Teacher feedback:</b> '+esc(h.teacher_comment):'')+'</div></div>'
   }).join(''):'<div class="panel"><p class="muted">No published homework at the moment.</p></div>';
   E('detail').innerHTML='<div class="panel"><div class="top"><div><h3>Homework</h3><p class="muted">Full instructions, due dates and submission updates from the class teacher.</p></div></div></div>'+cards
 };
 E('wsOpenFees').onclick=function(){E('tabFees').click()};
 E('tabFees').onclick=async function(){
   var detail=E('detail');detail.onclick=null;detail.textContent='Loading fees…';
   E('quickPay').innerHTML='';
   var pair=await Promise.all([raw('/api/parent/students/'+id+'/fees'),has('payments')?raw('/api/parent/students/'+id+'/payment-requests'):[]]);
   if(currentStudent!==id||E('detail')!==detail)return;
   var x=pair[0],requests=pair[1],outstanding=x.items.reduce(function(sum,item){return sum+Math.max(0,Number(item.balance))},0);
   var open=requests.filter(function(r){return r.status==='open'}),closed=requests.filter(function(r){return r.status!=='open'});
   var payments=table(x.payments,[{key:'paid_at',label:'Date',render:function(r){return esc(new Date(r.paid_at).toLocaleDateString())}},{key:'amount',label:'Received',render:function(r){return rxCash(r.amount)}},{key:'fee_name',label:'Fee',render:function(r){return esc(r.fee_name||'General')}},{key:'payment_method',label:'Method',render:function(r){return r.payment_method==='mobile_money'?'MoMo':esc(r.payment_method)}},{key:'reference',label:'Reference',render:function(r){return esc(r.reference)}}]);
   detail.innerHTML='<section class="rx-fee"><div class="rx-fee-title">Student fee statement <span>'+rxCash(outstanding)+' due</span></div><small>'+esc(d.student.first_name+' '+d.student.last_name+' · '+d.student.admission_no)+' · Credit '+rxCash(x.credit)+'</small>'+
     (!has('payments')?'':x.testMode?'<div><span class="rx-tag rx-test">Paystack test mode</span></div><small>Use test details only. Your school balance stays unchanged.</small>':'<small>Choose MoMo and approve the payment on your phone.</small>')+'</section>'+
     (x.testMode?rxDemoStatement(x.testCheckouts,previewRef):'')+
     (open.length?'<h3>Payment requests</h3>'+open.map(rxRequestCard).join(''):'')+
     (x.items.length?'<h3>Assigned fees</h3>'+x.items.map(function(item){return rxFeeCard(id,item,x.testMode,!has('payments'))}).join(''):'')+
     '<div class="panel"><h3>Payment history</h3>'+payments+'</div>'+
     (closed.length?'<details><summary>Earlier requests</summary>'+closed.map(rxRequestCard).join('')+'</details>':'');
   if(!E('paymentState').textContent||previewRef)detail.scrollIntoView({block:'start'});
 };

 E('tabReports').onclick=async function(){
   var x=await raw('/api/parent/students/'+id+'/latest-report');
   if(!x.available)return E('detail').innerHTML='<div class="panel"><h3>Report Card</h3><p class="muted">The latest report has not yet been approved for release by the school.</p></div>';
   var p=x.performance||{},a=x.attendance||{},s=x.student||{},t=x.term||{},cmt=x.comments||{},promo=x.promotion||{},position=p.classPosition?p.classPosition+' / '+p.classSize:'—';
   E('detail').innerHTML='<div class="top" style="margin-bottom:10px"><div><h3 style="margin:0">Released Report Card</h3><p class="muted">View the report here or download the official school PDF.</p></div><div><button id="downloadParentReport" class="primary">Download Official PDF</button> <button id="printParentReport" class="ghost">Print</button></div></div>'+
     '<div class="parent-report"><div class="parent-report-head"><div><h2>'+esc((x.school&&x.school.school_name)||'School Report Card')+'</h2><p>'+esc((x.school&&x.school.motto)||'Student Academic Report')+'</p></div><div class="parent-report-term"><b>STUDENT REPORT CARD</b><span>'+esc(t.academic_year||'')+'</span><br><span>'+esc(t.name||'')+'</span></div></div>'+
     '<div class="parent-report-body"><div class="parent-report-student"><div><span>Student</span><b>'+esc(s.first_name+' '+s.last_name)+'</b></div><div><span>Admission No.</span><b>'+esc(s.admission_no||'—')+'</b></div><div><span>Class</span><b>'+esc(s.classroom_name||'—')+'</b></div><div><span>Grade</span><b>'+esc(s.grade_name||'—')+'</b></div></div>'+
     '<div class="parent-report-metrics"><div><span>Overall Average</span><b>'+esc(p.overallAverage==null?'—':p.overallAverage+'%')+'</b></div><div><span>Class Position</span><b>'+esc(position)+'</b></div><div><span>Attendance</span><b>'+esc(a.rate||0)+'%</b></div>'+(Number(t.term_no)===3?'<div><span>Cumulative Average</span><b>'+esc(promo.annualAverage==null?'—':promo.annualAverage+'%')+'</b></div><div><span>Promotion Status</span><b>'+esc(String(promo.decision||cmt.promotion_decision||'Pending').replace('_',' '))+'</b></div>':'')+'<div><span>Present</span><b>'+esc(a.present||0)+'</b></div><div><span>Absent</span><b>'+esc(a.absent||0)+'</b></div></div>'+
     '<h3>Academic Performance</h3>'+table(x.subjects,[{key:'subject_name',label:'Subject'},{key:'class_assessment_score',label:'Continuous Assessment (30%)',render:function(r){return r.class_assessment_score==null?'—':esc(r.class_assessment_score)+' / 30'}},{key:'exam_score',label:'Exam (70%)',render:function(r){return r.exam_score==null?'—':esc(r.exam_score)+' / 70'}},{key:'total',label:'Total',render:function(r){return r.total==null?'—':'<b>'+esc(r.total)+'%</b>'}}])+
     '<div class="report-comments-parent"><div><h4>Class Teacher Remark</h4><p>'+esc(cmt.class_teacher_comment||'—')+'</p><h4>Conduct</h4><p>'+esc(cmt.conduct||'—')+'</p></div><div><h4>Headteacher Remark</h4><p>'+esc(cmt.headteacher_comment||'—')+'</p><h4>Next Term Begins</h4><p>'+esc(cmt.next_term_begins||t.next_term_begins||'—')+'</p></div></div>'+
     '<div class="report-comments-parent"><div><h4>Class Teacher Signature</h4>'+((x.signatures&&x.signatures.teacher&&x.signatures.teacher.imageData)?'<img src="'+esc(x.signatures.teacher.imageData)+'" style="max-width:150px;max-height:55px;object-fit:contain;background:white">':'')+'<p><b>'+esc(x.signatures&&x.signatures.teacher?x.signatures.teacher.name:'—')+'</b></p></div><div><h4>Headteacher Signature</h4>'+((x.signatures&&x.signatures.headteacher&&x.signatures.headteacher.imageData)?'<img src="'+esc(x.signatures.headteacher.imageData)+'" style="max-width:150px;max-height:55px;object-fit:contain;background:white">':'')+'<p><b>'+esc(x.signatures&&x.signatures.headteacher?x.signatures.headteacher.name:'—')+'</b></p></div></div></div>'+
     '<div class="report-footer-parent">Released school report • Generated by Revolt-X School</div></div>';
   E('printParentReport').onclick=function(){window.print()};
   E('downloadParentReport').onclick=async function(){var b=this,old=b.textContent;b.disabled=true;b.textContent='Preparing PDF...';try{var r=await fetch('/api/parent/students/'+id+'/report-card.pdf',{headers:{authorization:'Bearer '+token}});if(!r.ok){var j=await r.json().catch(function(){return null});throw Error(j&&j.error&&j.error.message?j.error.message:'Could not generate report PDF')}var blob=await r.blob(),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='report-card-'+String(s.admission_no||'student').replace(/[^A-Za-z0-9_-]/g,'_')+'.pdf';document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url)},2000)}catch(err){toast(err.message,true)}finally{b.disabled=false;b.textContent=old}}
 };
 E('tabStatement').onclick=async function(){
   var requests=await raw('/api/parent/students/'+id+'/academic-statement-requests');
   function renderRequests(){return table(requests,[{key:'requested_at',label:'Requested',render:function(r){return esc(new Date(r.requested_at).toLocaleString())}},{key:'purpose',label:'Purpose'},{key:'status'},{key:'statement_reference',label:'Reference',render:function(r){return esc(r.statement_reference||'—')}}],function(r){return r.status==='approved'?'<button class="ghost" data-view-statement="'+r.id+'">View statement</button>':''})}
   E('detail').innerHTML='<div class="panel"><div class="top"><div><h3>Cumulative Academic Statement</h3><p class="muted">Send a statement request directly to the school. You can track it here from requested/processing through approval, then open the issued statement.</p></div></div><label>Purpose</label><select id="statementPurpose"><option value="continuation">Continue at another school</option><option value="transfer">Transfer</option><option value="scholarship">Scholarship</option><option value="personal">Personal record</option><option value="other">Other</option></select><label>Additional note</label><textarea id="statementNote" rows="3" placeholder="Optional details for the school"></textarea><button id="requestStatement" class="primary">Send request to School</button></div><div class="panel"><h3>Requests</h3><div id="statementRequests">'+renderRequests()+'</div></div>';
   E('requestStatement').onclick=async function(){try{E('requestStatement').disabled=true;E('requestStatement').textContent='Submitting request...';await raw('/api/parent/students/'+id+'/academic-statement-requests',{method:'POST',body:JSON.stringify({purpose:E('statementPurpose').value,note:E('statementNote').value||undefined})});E('requestStatement').textContent='Request submitted';setTimeout(function(){E('tabStatement').click()},500)}catch(err){alert(err.message);E('requestStatement').disabled=false;E('requestStatement').textContent='Request academic statement'}};
   E('statementRequests').onclick=async function(ev){
     var rid=ev.target.dataset.viewStatement;if(!rid)return;
     var x=await raw('/api/parent/academic-statements/'+rid),st=x.statement,req=x.request;
     var terms=st.terms.map(function(t){return'<div class="panel"><h3>'+esc(t.academic_year)+' • '+esc(t.term_name)+' • '+esc(t.classroom_name||'')+'</h3><p><b>Term average:</b> '+esc(t.overallAverage==null?'—':t.overallAverage+'%')+'</p>'+table(t.subjects,[{key:'subject_name',label:'Subject'},{key:'percentage',label:'Final %'},{key:'grade'},{key:'remark'}])+'</div>'}).join('');
     E('detail').innerHTML='<div class="top"><div><h2>Cumulative Academic Statement</h2><p class="muted">Reference: '+esc(req.statement_reference||'')+'</p></div><button id="printAcademicStatement" class="ghost">Print / Save PDF</button></div><div class="panel"><h3>'+esc(st.school.school_name)+'</h3><p>'+esc(st.school.address||'')+'</p><p><b>Student:</b> '+esc(st.student.first_name+' '+st.student.last_name)+'<br><b>Admission No.:</b> '+esc(st.student.admission_no)+'<br><b>Academic years covered:</b> '+esc(st.summary.academicYears)+'<br><b>Terms recorded:</b> '+esc(st.summary.terms)+'</p></div>'+terms;
     E('printAcademicStatement').onclick=function(){window.print()}
   }
 };
 E('tabTimetable').onclick=async function(){
   var rows=await raw('/api/parent/students/'+id+'/timetable'),days=['','Monday','Tuesday','Wednesday','Thursday','Friday'];
   var board=[1,2,3,4,5].map(function(day){var list=rows.filter(function(r){return Number(r.day_of_week)===day});return'<div class="day-column"><h4>'+days[day]+'</h4>'+(list.length?list.map(function(r){return'<div class="period"><b>'+esc(r.subject_name||'Lesson')+'</b><small>'+esc(String(r.start_time).slice(0,5))+' - '+esc(String(r.end_time).slice(0,5))+(r.room?' • '+esc(r.room):'')+'</small></div>'}).join(''):'<div class="muted">No scheduled periods</div>')+'</div>'}).join('');
   E('detail').innerHTML='<div class="panel"><div class="top"><div><h3>Weekly Class Timetable</h3><p class="muted">A visual weekly schedule for '+esc(d.student.classroom_name||'this class')+'.</p></div><button id="printParentTimetable" class="ghost">Print timetable</button></div><div class="timetable-grid">'+board+'</div></div>';E('printParentTimetable').onclick=function(){window.print()}
 };
 E('tabAlerts').onclick=async function(){
   var detail=E('detail'),state=await raw('/api/parent/alerts'),alerts=state.alerts||[];
   if(id!==currentStudent||detail!==E('detail'))return;
   if(alertLink)alertLink.textContent=state.unread?'My Alerts ('+state.unread+')':'My Alerts';
   E('tabAlerts').textContent=state.unread?'My Alerts ('+state.unread+')':'My Alerts';
   detail.innerHTML='<div class="top"><h3>My Alerts</h3><span class="badge info">'+esc(state.unread||0)+' unread</span></div>'+
     (alerts.length?alerts.map(function(a){
       var read=!a.read_at?'<button class="ghost" data-read-alert="'+esc(a.id)+'">Mark read</button>':'';
       return '<article'+(a.payment||a.receipt_student_id?' data-rx-notice':'')+' class="panel alert-card '+(!a.read_at?'unread':'')+'"><div class="top"><b>'+esc(a.subject||'School alert')+'</b><small>'+esc(new Date(a.created_at).toLocaleDateString())+'</small></div>'+
         (a.payment?rxRequestCard(a.payment):'<p style="white-space:pre-wrap">'+esc(a.body||'')+'</p>'+(a.receipt_student_id?rxViewStatement(a.receipt_student_id):'')+idAlertLink(a))+read+'</article>';
     }).join(''):'<div class="panel">No notifications yet.</div>');
   detail.onclick=async function(ev){var b=ev.target.closest('[data-read-alert]');if(!b)return;await raw('/api/parent/alerts/'+b.dataset.readAlert+'/read',{method:'POST',body:'{}',silent:true});E('tabAlerts').click()};
   detail.scrollIntoView({block:'start'});
 };

 E('tabNews').onclick=function(){E('detail').innerHTML='<div class="panel"><h3>Announcements</h3>'+table(d.announcements,[{key:'title'},{key:'body'},{key:'published_at',label:'Published',render:function(r){return esc(r.published_at?new Date(r.published_at).toLocaleDateString():'')}}])+'</div>'};
 if(openFees&&has('fees')){E('tabFees').classList.add('active');await E('tabFees').onclick();return} if(has('canteen')&&new URLSearchParams(location.search).get('canteen')==='1'){E('tabCanteen').click();try{history.replaceState({},document.title,schoolWorkspacePath(location.pathname,schoolSlug))}catch(e){}}else if(has('teaching'))E('tabHomework').onclick();else E('detail').textContent='Choose a service above.';
}
if(E('schoolSlug'))E('schoolSlug').value=schoolSlug;
if(E('loginSchoolName'))E('loginSchoolName').textContent=document.body.dataset.schoolName||'Your school';
if(!schoolSlug){E('signin').disabled=true;E('loginError').textContent='Open the sign-in link provided by your school.';}
if(new URLSearchParams(location.search).get('expired')==='1')E('loginError').textContent='Your session expired. Please sign in again.';
E('signin').onclick=async function(){E('loginError').textContent='';try{var x=await raw('/api/parent/login',{method:'POST',body:JSON.stringify({schoolSlug:E('schoolSlug').value.trim()||undefined,phone:E('phone').value,studentId:E('admission').value})});token=x.token;sessionStorage.removeItem('rx_parent_session_expires_at');sessionStorage.setItem('rx_parent_token',token);await boot()}catch(e){E('loginError').textContent=e.message}};
E('logout').onclick=async function(){try{await raw('/api/parent/logout',{method:'POST',body:'{}'})}catch(e){}sessionStorage.removeItem('rx_parent_token');location.reload()};
boot();
})();
</script></body></html>`,'parent');

