export const auditStyles=String.raw`
:is(#activityRows,#osAuditRows) td{white-space:normal;overflow-wrap:anywhere;vertical-align:top;text-align:left}
:is(#activityRows,#osAuditRows) details summary{font-weight:600}
@media(max-width:760px){
 :is(#activityRows,#osAuditRows) :is(table,tbody,tr,td){display:block!important;width:100%!important;min-width:0!important;max-width:100%!important}
 :is(#activityRows,#osAuditRows) thead{display:none!important}
 :is(#activityRows,#osAuditRows) tr{padding:12px 0;border-bottom:1px solid #8195ad55}
 :is(#activityRows,#osAuditRows) tr td{display:grid!important;grid-template-columns:32% minmax(0,1fr);gap:3px 9px;border:0!important;padding:6px 0!important;font-size:13px!important;white-space:normal!important;overflow-wrap:anywhere}
 :is(#activityRows,#osAuditRows) td>*{grid-column:2;min-width:0!important}
 :is(#activityRows,#osAuditRows) td:before{grid-column:1;grid-row:1 / span 4;font-size:11px;opacity:.78;font-weight:600;text-transform:uppercase}
 :is(#activityRows,#osAuditRows) td:nth-child(1):before{content:'Time (UTC)'}:is(#activityRows,#osAuditRows) td:nth-child(2):before{content:'By'}
 :is(#activityRows,#osAuditRows) td:nth-child(3):before{content:'Action'}:is(#activityRows,#osAuditRows) td:nth-child(4):before{content:'Affected'}
 :is(#activityRows,#osAuditRows) td:nth-child(5):before{content:'Details'}
}
`;
// Shared by the OS workspace and Commercial Control. All stored values are text, never trusted markup.
export const auditScript=String.raw`
function auditText(v){return String(v||'').replace(/[._]+/g,' ').replace(/^./,function(c){return c.toUpperCase()})}
function auditLine(v){return v==null||v===''?'':'<div style="margin-top:4px;font-size:12px;opacity:.82;overflow-wrap:anywhere">'+esc(v)+'</div>'}
function auditTime(r){return esc(new Date(r.created_at).toISOString().replace('T',' ').slice(0,19))}
function auditRef(r){
 var lines=[['Event',r.id],['Actor',r.actor_os_user_id||r.actor_user_id],['Record',r.resource_id],['Student',r.student_id],['Reversal journal',r.reversal_entry_id],['Action',r.action],['Source',r.source],['Severity',r.severity]];
 return '<details style="margin-top:6px"><summary style="cursor:pointer">Record details</summary>'+lines.filter(function(x){return x[1]}).map(function(x){return auditLine(x[0]+' · '+x[1])}).join('')+'</details>'
}
function auditTrailTable(rows,school){
 if(!rows.length)return '<div class="empty">No matching events.</div>';
 var actions={'payment.voided':'Voided fee payment','finance.student_receipt.reversed':'Reversed student receipt','payment.recorded':'Recorded payment','finance.student_receipt.posted':'Posted student receipt','finance.expense_voided':'Voided expense'};
 return table(rows,[
  {key:'created_at',label:'Time (UTC)',render:auditTime},
  {key:'performed_by',label:'Performed by',render:function(r){return '<b>'+esc(r.performed_by||r.actor_name||'Actor not recorded')+'</b>'+auditLine([auditText(r.actor_role),r.actor_staff_id].filter(Boolean).join(' · '))}},
  {key:'action',label:'Action',render:function(r){return '<b>'+esc(actions[r.action]||auditText(r.action))+'</b>'+auditLine(r.outcome||[r.previous_status,r.new_status].filter(Boolean).join(' → '))}},
  {key:'performed_on',label:'Affected person or record',render:function(r){return '<b>'+esc(r.performed_on||r.resource_id||auditText(r.resource_type))+'</b>'+auditLine([auditText(r.resource_type),r.fee_name].filter(Boolean).join(' · '))+auditLine(r.captured===false?'Earlier entry · current records used':'')}},
  {key:'changes',label:school?'Transaction and reason':'Changes and details',render:function(r){
   var money=r.amount!=null?[r.currency,Number(r.amount).toLocaleString('en-GH',{minimumFractionDigits:2,maximumFractionDigits:2})].filter(Boolean).join(' '):'';
   return '<div style="min-width:165px;max-width:350px;white-space:normal;overflow-wrap:anywhere">'+esc([money,r.changes,r.changed_fields].filter(Boolean).join(' · '))+
    auditLine([r.payment_method,r.reference,r.receipt_no!==r.reference?r.receipt_no:null].filter(Boolean).join(' · '))+
    auditLine(r.voided_payments!=null?'Payments voided · '+r.voided_payments:'')+auditLine(r.reason?'Reason · '+r.reason:'')+auditRef(r)+'</div>'
  }}
 ])
}
function auditPager(container,rows,offset,go){
 if(!rows.length)return;
 var count=Number(rows[0].total_count||rows.length);
 if(!offset&&count<=rows.length)return;
 var bar=document.createElement('div');bar.className='row';bar.style.cssText='display:flex;gap:12px;align-items:center;margin-top:14px;flex-wrap:wrap';
 bar.innerHTML='<button class="mini" data-prev>Newer</button><span>'+esc((offset+1)+'–'+(offset+rows.length)+' of '+count)+'</span><button class="mini" data-next>Older</button>';
 var prev=bar.querySelector('[data-prev]'),next=bar.querySelector('[data-next]');
 prev.disabled=!offset;next.disabled=offset+rows.length>=count;
 prev.onclick=function(){go(Math.max(0,offset-50))};next.onclick=function(){go(offset+50)};
 container.appendChild(bar)
}
function osAuditPanel(){
 return '<div class="panel" style="min-width:0;margin-top:14px"><h3>OS audit trail</h3><input type="search" maxlength="120" id="osAuditSearch" aria-label="Search OS audit trail" placeholder="Search staff, action, organisation or record" style="max-width:100%;width:420px;margin:8px 0 14px"><div id="osAuditRows" aria-live="polite"></div></div>'
}
function bindOsAudit(initial,endpoint){
 var input=E('osAuditSearch'),el=E('osAuditRows'),version=0,timer;
 function show(rows,offset){el.innerHTML=auditTrailTable(rows,false);auditPager(el,rows,offset,load)}
 async function load(offset){
  var seq=++version;
  try{var rows=await raw(endpoint+'?limit=50&offset='+offset+'&q='+encodeURIComponent(input.value.trim()));if(seq===version)show(rows,offset)}
  catch(e){if(seq===version)el.textContent=e.message}
 }
 input.oninput=function(){++version;clearTimeout(timer);timer=setTimeout(function(){load(0)},250)};
 show(initial||[],0)
}
`;
