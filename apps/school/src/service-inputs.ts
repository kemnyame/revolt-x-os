// Shared between the staff workspace and the narrowly scoped offline page.
export const deskStyle=String.raw`
.svc{--ink:var(--text,#162b3b);--accent:var(--primary,#15624e);--edge:var(--line,#dbe4e8);color:var(--ink);max-width:100%;min-width:0}
.svc *{box-sizing:border-box}
.svc h1,.svc h2,.svc h3,.svc p{margin:0 0 9px;line-height:1.35;letter-spacing:normal}
.svc h1{font-size:24px;font-weight:750;letter-spacing:-.5px}
.svc h2{font-size:18px}.svc h3{font-size:15px}
.svc p,.svc small{color:var(--muted,#576977);line-height:1.55}.svc p{font-size:14px}
.svc small{font-size:12px;display:block;margin-top:4px;overflow-wrap:anywhere}
.svc .sv-box{background:var(--panel,#fff);border:1px solid var(--edge);border-radius:15px;padding:clamp(14px,2vw,24px);margin:12px 0;min-width:0}
.svc .sv-row,.svc .sv-head,.svc .sv-tabs{display:flex;align-items:center;gap:9px;flex-wrap:wrap;min-width:0}
.svc .sv-head{justify-content:space-between;margin-bottom:12px}
.svc .sv-row>*{min-width:0}.svc .sv-tabs{border-bottom:1px solid var(--edge);gap:4px;margin:12px 0 18px;padding-bottom:8px}
.svc .sv-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(205px,100%),1fr));gap:14px;align-items:end;margin:14px 0}
.svc label{display:flex;flex-direction:column;gap:6px;min-width:0;font-size:13px;font-weight:600;margin:0}
.svc :is(input,select,textarea){margin:0;width:100%;min-width:0;min-height:43px;border:1px solid var(--edge);border-radius:9px;background:var(--panel,#fff);padding:9px 11px;font:inherit;font-size:14px;color:inherit}
.svc :is(input,select,textarea,button):focus-visible{outline:3px solid #5391d8;outline-offset:2px}
.svc button,.svc .sv-link{cursor:pointer;background:var(--panel,#fff);color:inherit;min-height:38px;border:1px solid var(--edge);border-radius:9px;padding:9px 14px;margin:0;font:inherit;font-size:13px;font-weight:650;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;line-height:1.3;white-space:normal}
.svc .sv-main,.svc .sv-tabs [aria-selected=true],.svc .sv-day:has(input:checked){background:var(--accent);border-color:var(--accent);color:white}
.svc .sv-tabs button:not([aria-selected=true]){background:transparent;border-color:transparent}
.svc button:disabled{opacity:.55;cursor:default}.svc button:hover:not(:disabled){filter:brightness(.94)}
.svc .sv-warn,.svc .sv-warn small{color:#98320d;background:#fff4e7}
.svc .sv-ok{color:#155346;background:#e7f6ef}
.svc .sv-note{border-radius:10px;padding:12px;margin:12px 0;font-size:14px;line-height:1.45;overflow-wrap:anywhere}
.svc .sv-note:empty{display:none}
.svc .sv-day{display:block;position:relative;border:1px solid var(--edge);border-radius:8px;padding:10px;cursor:pointer;text-align:center;min-width:51px}
.svc .sv-day input{position:absolute;opacity:0;inset:0;cursor:pointer}.svc .sv-day:focus-within{outline:3px solid #5391d8}
.svc .sv-stat{padding:14px 16px;border:1px solid var(--edge);border-radius:10px;flex:1 1 155px;font-size:13px}
.svc .sv-stat b{display:block;margin-top:5px;font-size:21px;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.svc .sv-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(295px,100%),1fr));gap:10px;margin-top:16px}
.svc .sv-card{border:1px solid var(--edge);padding:15px;border-radius:12px;min-width:0;overflow-wrap:anywhere}
.svc .sv-card .sv-row{margin-top:10px}.svc .sv-grid{overflow:auto;max-width:100%;margin:12px 0}
.svc .sv-grid table{width:100%;border-collapse:collapse;font-size:13px;min-width:0}
.svc .sv-grid :is(td,th){padding:12px;text-align:left;vertical-align:top;border-bottom:1px solid var(--edge);white-space:normal;min-width:100px;font-variant-numeric:tabular-nums}
.svc .sv-grid th{background:#f4f7f9;color:#405668}.svc details summary{cursor:pointer}.svc .sv-total{font-weight:700}
@media(max-width:620px){.svc .sv-form{grid-template-columns:1fr}.svc .sv-tabs button{flex:1 1 auto}.svc :is(input,select,textarea){font-size:16px}.svc .sv-row{gap:6px}.svc .sv-head{align-items:stretch}.svc .sv-main{min-height:44px}}
`;

export const deskInputs=String.raw`
function serviceTools(){
  const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
  const opt=(v,t,selected=false)=>'<option value="'+esc(v)+'"'+(selected?' selected':'')+'>'+esc(t)+'</option>';
  const day=()=>new Date().toISOString().slice(0,10);
  const dateTime=v=>new Date(v).toISOString().slice(0,19).replace('T',' ');
  const money=(n,c)=>esc(c)+' '+(n/100).toLocaleString('en-GH',{minimumFractionDigits:2,maximumFractionDigits:2});
  const row=(label,v)=>'<div class="sv-stat">'+esc(label)+'<b>'+v+'</b></div>';
  const note=(el,message,err=false)=>{el.className='sv-note '+(err?'sv-warn':'sv-ok');el.textContent=message};
  const button=(id,title,primary=false)=>'<button type="button" id="'+id+'" class="'+(primary?'sv-main':'')+'">'+esc(title)+'</button>';
  const label=(text,control)=>'<label>'+esc(text)+control+'</label>';
  const select=(id,text,items)=>label(text,'<select required id="'+id+'">'+items+'</select>');
  const input=(id,text,type='text',value='',attrs='')=>label(text,'<input id="'+id+'" type="'+type+'" value="'+esc(value)+'" '+attrs+'>');
  const name=s=>[s.name,s.admission_no,s.classroom].filter(Boolean).join(' · ');
  function studentPicker(el,students,change,selected){
    el.innerHTML='<div class="sv-form">'+input('svSearch','Find student','search','','placeholder="Name, admission number or class" autocomplete="off"')+select('svStudent','Student','')+'</div>';
    const find=el.querySelector('#svSearch'),list=el.querySelector('#svStudent');
    function refresh(value){
      const term=find.value.trim().toLowerCase(),found=students.filter(s=>name(s).toLowerCase().includes(term));
      list.innerHTML=opt('',found.length?'Select one of '+found.length+' students':'No matching students')+found.map(s=>opt(s.id,name(s),s.id===value)).join('');
      if(found.length===1&&term)list.value=found[0].id;
      change(list.value);
    }
    find.oninput=()=>refresh('');list.onchange=()=>change(list.value);refresh(selected);
    return list;
  }
  function operation(identity,studentId){
    return {schoolId:identity.schoolId,operatorId:identity.operatorId,studentId,operationId:crypto.randomUUID(),observedAt:new Date().toISOString()};
  }
  function feeForm(root,data,submit){
    const $=s=>root.querySelector('#'+s);
    root.innerHTML='<form class="sv-box" id="svCollect"><div class="sv-head"><h2>Record a payment</h2><div>Collector · <b>'+esc(data.operator)+'</b></div></div><div id="svPick"></div>'+
      '<div class="sv-form">'+select('svMeal','Meal',opt('lunch','Lunch')+opt('breakfast','Breakfast')+opt('snack','Snack'))+
      select('svPeriod','Coverage',opt('day','One day')+opt('week','Weekly')+opt('month','Monthly'))+
      input('svStart','Service date','date',day(),'required')+
      select('svPay','Payment method',opt('cash','Cash')+opt('mobile_money','Mobile money')+opt('bank','Bank'))+
      input('svAmount','Total received ('+data.currency+')','number','','required min="0.01" step="0.01" max="1000000" inputmode="decimal" placeholder="0.00"')+'</div>'+
      '<div id="svDates"></div><div class="sv-note sv-ok" id="svPreview"></div><button class="sv-main" id="svSubmit">Record payment</button><div role="status" id="svResult"></div></form>';
    const chosen=()=>[...root.querySelectorAll('#svDates input:checked')].map(x=>x.value);
    function preview(){
      const days=chosen(),total=Math.round(Number($('svAmount').value)*100);
      $('svPreview').textContent=(student?.value?student.selectedOptions[0].textContent+' · ':'')+data.currency+' '+(total/100).toFixed(2)+' total · '+days.length+' service day'+(days.length===1?'':'s')+(days.length?' · '+days[0]+(days.length>1?' to '+days.at(-1):''):'');
    }
    let student;student=studentPicker($('svPick'),data.students,()=>{if(student)preview()});
    function dates(){
      const period=$('svPeriod').value,start=$('svStart').value;
      $('svStart').closest('label').firstChild.textContent=period==='week'?'Week starting':period==='month'?'Any date in month':'Service date';
      if(!start){$('svDates').innerHTML='';preview();return}
      const first=new Date(start+'T00:00:00Z');
      if(period==='month')first.setUTCDate(1);
      const count=period==='month'?new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate():period==='week'?7:1;
      let html='';
      for(let i=0;i<count;i++){
        const dt=new Date(first.getTime()+i*86400000),v=dt.toISOString().slice(0,10),n=dt.getUTCDay();
        html+='<label class="sv-day"><input type="checkbox" value="'+v+'" aria-label="'+v+'" '+(count===1||n>0&&n<6?'checked':'')+'>'+['Su','Mo','Tu','We','Th','Fr','Sa'][n]+' '+v.slice(-2)+'</label>';
      }
      $('svDates').innerHTML=(count>1?'<p>Weekdays are selected. Tap dates to exclude holidays or add weekends.</p>':'')+'<div class="sv-row" '+(count===1?'style="display:none"':'')+'>'+html+'</div>';
      preview();
    }
    $('svPeriod').onchange=dates;$('svStart').onchange=dates;$('svDates').onchange=preview;$('svAmount').oninput=preview;dates();
    $('svCollect').onsubmit=async e=>{
      e.preventDefault();
      const days=chosen(),amountMinor=Math.round(Number($('svAmount').value)*100),out=$('svResult'),btn=$('svSubmit');
      if(!days.length||amountMinor<days.length)return note(out,'Select service days and enter a total of at least 0.01 per day.',true);
      if(btn.disabled)return;
      const child=student.selectedOptions[0].textContent,statement=data.currency+' '+(amountMinor/100).toFixed(2)+' · '+child;
      const payload={...operation(data,student.value),meal:$('svMeal').value,period:$('svPeriod').value,days,method:$('svPay').value,currency:data.currency,amountMinor};
      btn.disabled=true;
      const controls=[...root.querySelectorAll('input,select')];controls.forEach(c=>c.disabled=true);
      try{
        const message=await submit(payload,statement);
        note(out,message+' · '+statement);
        $('svAmount').value='';$('svSearch').disabled=false;$('svSearch').value='';$('svSearch').dispatchEvent(new Event('input'));$('svSearch').focus({preventScroll:true});preview();
      }catch(err){note(out,err.message,true)}finally{btn.disabled=false;controls.forEach(c=>c.disabled=false)}
    }
  }
  function tripCards(root,data,events,routeId,direction,submit){
    const route=data.routes.find(r=>r.id===routeId);
    const passengers=data.assignments.filter(a=>a.route_id===routeId&&[direction,'both'].includes(a.directions));
    if(direction==='return')passengers.reverse();
    const latest=new Map(events.filter(x=>x.direction===direction).map(x=>[x.student_id,x]));
    const count=status=>passengers.filter(a=>latest.get(a.student_id)?.status===status).length;
    const enabled=route?.active&&data.buses.some(b=>b.id===route.bus_id&&b.status==='active');
    root.innerHTML=(!enabled&&route?'<div class="sv-note sv-warn">Route paused or bus out of service.</div>':'')+
      '<div class="sv-row">'+row('Assigned',passengers.length)+row('On board',count('boarded'))+row('Absent',count('absent'))+row(direction==='return'?'Dropped off':'At school',count('arrived'))+'</div>'+
      '<div class="sv-list">'+passengers.map(a=>{
        const hit=latest.get(a.student_id),status=hit?.status,blocked=hit&&hit.assignment_id!==a.id;
        let actions='';
        if(enabled&&submit&&!blocked&&a.student_status==='active'){
          if(!status)actions='<button class="sv-main" data-trip="boarded">Boarded</button><button data-trip="absent">Absent</button>';
          if(status==='boarded')actions='<button class="sv-main" data-trip="arrived">'+(direction==='return'?'Dropped off':'Arrived at school')+'</button>';
        }
        return '<div class="sv-card" data-passenger="'+esc(a.id)+'"><h3>'+esc(a.name)+'</h3><p>'+esc(a.admission_no)+' · '+esc(a.stop)+'</p>'+
          '<b>'+esc(a.student_status!=='active'?'Inactive student':blocked?'Assignment changed':({boarded:'On board',absent:'Absent',arrived:direction==='return'?'Dropped off':'At school'})[status]||'Waiting')+'</b>'+
          (hit?'<small>'+esc(hit.actor_name)+' · '+dateTime(hit.observed_at).slice(11)+' GMT'+(hit.pending?' · Pending sync':'')+'</small>':'')+
          '<div class="sv-row">'+actions+'</div><div role="status"></div></div>';
      }).join('')+'</div>'+(passengers.length?'':'<p>No students assigned for this trip.</p>');
    root.querySelectorAll('[data-trip]').forEach(btn=>btn.onclick=async()=>{
      const card=btn.closest('[data-passenger]'),a=passengers.find(x=>x.id===card.dataset.passenger);
      if(!confirm(btn.textContent+' · '+a.name+' · '+a.stop+'?'))return;
      const payload={...operation(data,a.student_id),assignmentId:a.id,routeId,busId:route.bus_id,direction,status:btn.dataset.trip};
      card.querySelectorAll('button').forEach(b=>b.disabled=true);
      try{await submit(payload,a.name+' · '+a.admission_no+' · '+a.route_name+' · '+direction+' · '+payload.status)}
      catch(e){note(card.querySelector('[role=status]'),e.message,true);card.querySelectorAll('button').forEach(b=>b.disabled=false)}
    });
  }
  return {esc,opt,day,dateTime,money,row,note,button,label,select,input,name,studentPicker,feeForm,tripCards};
}
`;
