// The web and mobile parent portals share the same payment actions.
export const feeActionCss=String.raw`
.rx-fee{display:grid;gap:9px;margin:12px 0;padding:16px;background:#fff;color:#15382f;border:1px solid #d4e6dd;border-radius:16px;min-width:0;overflow-wrap:anywhere;box-shadow:0 2px 5px #133e2c05}
[data-rx-notice],.rx-fee[data-rx-card]:has(button.rx-pay){cursor:pointer}
.rx-fee[data-rx-card]:has(button.rx-pay):hover{border-color:#52977a}
.rx-fee .rx-fee-title{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;font-size:16px;font-weight:700;line-height:1.35}
.rx-fee .rx-fee-meta,.rx-fee small{color:#536960;font-size:13px;line-height:1.5;overflow-wrap:anywhere}
.rx-fee .rx-fee-note{white-space:pre-line;font-size:14px;line-height:1.45}
.rx-fee .rx-tag{font-size:12px;font-weight:700;background:#e7f6ef;color:#15553f;border-radius:7px;padding:4px 8px}
.rx-fee .rx-test{background:#fff1cf;color:#745000}
.rx-fee .rx-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.rx-fee button.rx-pay,.rx-fee button.rx-secondary{display:flex;align-items:center;justify-content:center;gap:8px;cursor:pointer;min-height:44px;border-radius:10px;font:inherit;font-size:14px;font-weight:700;padding:11px 14px;margin:0;line-height:1.35}
.rx-fee button.rx-pay{background:#126347!important;color:#fff!important;border:1px solid #126347;flex:1 1 210px}
.rx-fee button.rx-pay:hover{background:#0b4f37!important}
.rx-fee button.rx-secondary{color:#18593f!important;border:1px solid #c8ded4;background:#f6faf8!important}
.rx-fee button:disabled{opacity:.65;cursor:wait}
.rx-fee button:focus-visible{outline:3px solid #b67916;outline-offset:3px}
.rx-fee .rx-figures{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:10px;padding:12px;background:#f1f6f3;border-radius:10px}
.rx-fee .rx-figures b{display:block;font-size:15px;color:#174837}
.rx-fee summary{cursor:pointer;font-weight:600;font-size:13px}
.rx-fee details{font-size:13px;line-height:1.6;overflow-wrap:anywhere}
.rx-fee .rx-error{color:#a33829;line-height:1.45}
.rx-fee .rx-error:empty{display:none}
.rx-fee .rx-edit{cursor:auto;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 12px;align-items:end;padding:13px 0 7px}
.rx-fee .rx-edit label{min-width:0;margin:0;display:grid;gap:6px;color:var(--text,#202937);font-size:13px;font-weight:600}
.rx-fee .rx-edit .rx-entry{display:flex;align-items:center;background:white;border:1px solid #aab3c5;border-radius:10px;padding-left:13px;gap:10px;color:#4d596f}
.rx-fee .rx-entry:focus-within{border-color:var(--green);box-shadow:0 0 0 3px var(--accent-soft,#dfe6ff)}
.rx-fee .rx-edit .rx-entry input{min-width:0;flex:1;margin:0!important;width:100%;padding:9px 6px!important;min-height:44px;color:var(--text,#202937);font:inherit;font-size:18px!important;border:0!important;outline:0!important;box-shadow:none!important;background:white}
.rx-fee .rx-edit .rx-fill{color:var(--green);background:var(--accent-soft,#eef1fc);font:inherit;font-size:13px;min-height:46px;width:auto;margin:0;padding:10px 14px;border:0;border-radius:10px;font-weight:650}
.rx-edit small{grid-column:1/-1;line-height:1.5;font-size:12px}
.rx-fee .rx-edit .rx-entry:has([aria-invalid=true]){border-color:#b23932}
@media(max-width:500px){.rx-fee{padding:13px}.rx-fee .rx-row button{width:100%}.rx-fee .rx-figures{grid-template-columns:repeat(2,minmax(0,1fr))}}
`;
export const feeActionScript=String.raw`
function rxCash(n){return 'GHS '+Number(n||0).toLocaleString('en-GH',{minimumFractionDigits:2,maximumFractionDigits:2})}
function rxParseAmount(value,max){
 var input=String(value).trim();
 if(!/^(?:\d+|\d*\.\d{1,2})$/.test(input))return null;
 var n=Math.round(Number(input)*100);
 return Number.isSafeInteger(n)&&n>0&&n<=Math.round(Number(max)*100)?n/100:null;
}
function rxChangeAmount(field,submit){
 var card=field.closest('.rx-fee'),btn=card.querySelector('.rx-pay'),max=Number(btn.dataset.rxAmount);
 var error=card.querySelector('.rx-error'),hint=card.querySelector('.rx-after'),value=rxParseAmount(field.value,max);
 var applied=Number(field.dataset.applied),partial=value!==null&&value<max;
 var credit=Math.max(0,Math.round((value-applied)*100)/100);
 btn.textContent=btn.dataset.verb+(value===null?'':' · '+rxCash(value));
 hint.textContent='Up to '+rxCash(max)+(partial?' · '+rxCash((Math.round(max*100)-Math.round(value*100))/100)+' left after payment':'')+
  (credit?' · '+rxCash(credit)+' as advance credit':'');
 var invalid=value===null&&(submit||field.value!=='');
 field.setAttribute('aria-invalid',String(invalid));
 error.textContent=invalid?'Enter an amount from GHS 0.01 to '+rxCash(max)+' with up to two decimal places.':'';
 if(submit&&invalid)field.focus();
 return value;
}
function rxFeeButtons(student,fee,request,amount,test,repeat,applied){
 var attrs=' data-rx-student="'+esc(student)+'" data-rx-fee="'+esc(fee||'')+'" data-rx-request="'+esc(request||'')+'" data-rx-amount="'+Number(amount).toFixed(2)+'"';
 var verb=test?(repeat?'Test MoMo again':'Test MoMo'):'Pay with MoMo';
 var limit=Number(amount).toFixed(2),credit=applied==null?0:Math.max(0,amount-Number(applied));
 return '<div class="rx-edit"><label>Amount to pay<span class="rx-entry"><span>GHS</span><input type="text" inputmode="decimal" autocomplete="off" required data-rx-input data-applied="'+Number(applied==null?limit:applied).toFixed(2)+'" value="'+limit+'" aria-label="Amount to pay in Ghana cedis"></span></label>'+
 '<button type="button" class="rx-fill" data-rx-full>Full amount</button><small class="rx-after" aria-live="polite">Up to '+rxCash(amount)+(credit?' · '+rxCash(credit)+' as advance credit':'')+'</small></div>'+
 '<div class="rx-row"><button type="button" class="rx-pay" data-verb="'+verb+'" data-rx-method="mobile_money"'+attrs+'>'+verb+' · '+rxCash(amount)+'</button>'+
 '<button type="button" class="rx-secondary" data-rx-method="paystack"'+attrs+'>Card or other methods</button></div><div class="rx-error" role="alert"></div>';
}
function rxViewStatement(student){return '<button type="button" class="rx-secondary" data-rx-view="'+esc(student)+'">View statement</button>'}
function rxRequestCard(r){
 var open=r.status==='open',repeat=open&&r.testMode&&r.test_reference;
 var label=({paid:'Paid',cancelled:'Cancelled',expired:'Expired',balance_changed:'Balance changed'})[r.status]||(open?(repeat?'Test completed':r.testMode?'Test mode':'Payment requested'):'Closed');
 var max=r.payable==null?Number(r.amount):Number(r.payable);
 var info='<div class="rx-fee-meta">Requested '+rxCash(r.amount)+(Number(r.received)>0?' · Received '+rxCash(r.received):'')+'</div>';
 return '<section class="rx-fee" data-rx-card="'+esc(r.id)+'"><div class="rx-fee-title"><span>'+esc(r.fee_name||'School fees')+'</span><span class="rx-tag '+(r.testMode&&open?'rx-test':'')+'">'+label+'</span></div>'+
 '<div class="rx-fee-meta">'+esc(r.first_name+' '+r.last_name)+' · '+esc(r.admission_no)+'</div>'+
 (r.note?'<div class="rx-fee-note">'+esc(r.note)+'</div>':'')+
 info+(open?(r.testMode?'<small>Test only. No money will be collected.</small>':'')+
 rxFeeButtons(r.student_id,r.student_fee_id,r.id,max,r.testMode,repeat,r.preview&&r.preview.applied)+
 (repeat?'<button type="button" class="rx-secondary" data-rx-view="'+esc(r.student_id)+'" data-rx-example="'+esc(r.test_reference)+'">View demo statement</button>':''):
 rxViewStatement(r.student_id))+'</section>';
}
function rxFeeCard(student,f,test,statementOnly){
 return '<section class="rx-fee"><div class="rx-fee-title"><span>'+esc(f.fee_name)+'</span><span>'+rxCash(f.balance)+'</span></div>'+
 '<div class="rx-fee-meta">Billed '+rxCash(f.due)+' · Paid '+rxCash(f.paid)+'</div>'+
 (Number(f.balance)>0?statementOnly?'':rxFeeButtons(student,f.id,'',f.balance,test,false):'<div><span class="rx-tag">Paid</span></div>')+'</section>';
}
function rxPreview(row){
 var p=row.preview;
 if(!p)return '';
 function figure(title,value){return '<div><small>'+title+'</small><b>'+rxCash(value)+'</b></div>'}
 return '<div class="rx-figures">'+figure('Test amount',row.amount)+figure('Towards fees',p.applied)+figure('Demo balance',p.remaining)+figure('New credit',p.credit)+'</div>';
}
function rxDemoStatement(rows,ref){
 if(!rows||!rows.length)return '';
 var current=ref&&rows.find(function(r){return r.reference===ref})||rows[0];
 return '<section class="rx-fee" data-rx-preview><div class="rx-fee-title">Demo statement <span class="rx-tag rx-test">Test only</span></div>'+
 rxPreview(current)+'<small>Each test shows how one payment would apply to current fees. No money was collected.</small>'+
 '<details><summary>Reference and earlier tests</summary>'+rows.map(function(r){return '<p>'+esc(new Date(r.updated_at).toLocaleString())+' · '+rxCash(r.amount)+'<br>'+esc(r.reference)+'</p>'}).join('')+'</details></section>';
}
var rxOpening=false;
function rxConnectPayments(send,view,failed,mobile){
 document.addEventListener('input',function(e){
   if(e.target.matches('[data-rx-input]'))rxChangeAmount(e.target,false);
 });
 document.addEventListener('click',async function(e){
   var full=e.target.closest('[data-rx-full]');
   if(full){
     var owner=full.closest('.rx-fee'),input=owner.querySelector('[data-rx-input]');
     input.value=owner.querySelector('.rx-pay').dataset.rxAmount;rxChangeAmount(input,false);return;
   }
   var show=e.target.closest('[data-rx-view]');
   if(show){view(show.dataset.rxView,show.dataset.rxExample);return}
   var btn=e.target.closest('button[data-rx-method]');
   if(!btn&&!e.target.closest('button,a,input,label,details,select,summary,.rx-edit,.rx-error')){
     var request=e.target.closest('[data-rx-card],[data-rx-notice]');
     if(request){
       btn=request.querySelector('[data-rx-method="mobile_money"]');
       if(!btn){
         var statement=request.querySelector('[data-rx-view]');
         if(statement)view(statement.dataset.rxView,statement.dataset.rxExample);
         return;
       }
     }
   }
   if(!btn||rxOpening||btn.disabled)return;
   e.preventDefault();
   var d=btn.dataset,card=btn.closest('.rx-fee'),old=btn.textContent,errorBox=card.querySelector('.rx-error');
   var field=card.querySelector('[data-rx-input]');
   var amount=field&&typeof field.value==='string'?rxChangeAmount(field,true):Number(d.rxAmount);
   if(amount===null)return;
   rxOpening=true;
   var body={studentId:d.rxStudent,amount:amount,method:d.rxMethod};
   if(d.rxFee)body.studentFeeId=d.rxFee;
   if(d.rxRequest)body.paymentRequestId=d.rxRequest;
   if(mobile)body.mobile=true;
   errorBox.textContent='';
   btn.textContent='Opening Paystack…';
   card.querySelectorAll('[data-rx-method],[data-rx-input],[data-rx-full]').forEach(function(b){b.disabled=true});
   try{
     var result=await send(body);
     var url=new URL(result.authorization_url);
     if(!['https://checkout.paystack.com','https://checkout.paystack.co'].includes(url.origin)||url.username||url.password)throw Error('The checkout address is invalid.');
     if(mobile){sessionStorage.setItem('rx_mobile_child',body.studentId);sessionStorage.setItem('rx_mobile_payment_reference',result.reference)}
     window.location.assign(url.href);
   }catch(err){
     rxOpening=false;btn.textContent=old;
     card.querySelectorAll('[data-rx-method],[data-rx-input],[data-rx-full]').forEach(function(b){b.disabled=false});
     errorBox.textContent=err.message||'Please try again.';failed(err);
   }
 });
 window.addEventListener('pageshow',function(e){if(e.persisted&&rxOpening)location.reload()});
}
`;
