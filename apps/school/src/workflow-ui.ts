/** Shared by the staff and teacher workspaces. All downloads go through the
 * authenticated School API; salary values are never kept in browser storage. */
export const workflowSharedUi=String.raw`
function payrollMoney(v,c){return esc(c||'GHS')+' '+Number(v||0).toLocaleString('en-GH',{minimumFractionDigits:2,maximumFractionDigits:2})}
async function downloadSchoolFile(path,name){var r=await fetch(path,{headers:token?{authorization:'Bearer '+token}:{}});if(!r.ok){var j=await r.json().catch(function(){return null});throw Error(j&&j.error&&j.error.message||'The export could not be generated')}var u=URL.createObjectURL(await r.blob()),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},1000)}
function classAttendanceTable(rows){return '<div class="panel" style="margin-top:12px"><h3>Attendance today by class</h3>'+table(rows||[],[{key:'classroom_name',label:'Class'},{key:'students',label:'Students'},{key:'present',label:'Present'},{key:'absent',label:'Absent'},{key:'late',label:'Late'},{key:'excused',label:'Excused'},{key:'unmarked',label:'Unmarked'}])+'</div>'}
function enhancePagination(root){
  root=root||E('content');if(!root)return;
  root.querySelectorAll('.table,#managerSubjectRows,#managerClassList,.grade-grid').forEach(function(wrap){
    var body=wrap.classList.contains('table')?wrap.querySelector('tbody'):wrap;if(!body)return;
    var rows=Array.from(body.children),previous=wrap._rxRows;
    if(previous&&previous.length===rows.length&&previous.every(function(r,i){return r===rows[i]}))return;
    wrap._rxRows=rows;if(wrap._rxBar){wrap._rxBar.remove();wrap._rxBar=null}rows.forEach(function(r){r.style.display=''});
    var size=10;if(rows.length<=size)return;
    var pageNo=1,total=Math.ceil(rows.length/size),bar=document.createElement('div');bar.className='rx-pagination';bar.setAttribute('aria-label','Record pages');bar.innerHTML='<button class="mini" data-prev>Previous</button><span aria-live="polite"></span><button class="mini" data-next>Next</button>';wrap.after(bar);wrap._rxBar=bar;
    function draw(){rows.forEach(function(r,i){r.style.display=i>=(pageNo-1)*size&&i<pageNo*size?'':'none'});bar.querySelector('span').textContent='Page '+pageNo+' of '+total+' · '+rows.length+' records';bar.querySelector('[data-prev]').disabled=pageNo<=1;bar.querySelector('[data-next]').disabled=pageNo>=total}
    bar.querySelector('[data-prev]').onclick=function(){if(pageNo>1){pageNo--;draw()}};bar.querySelector('[data-next]').onclick=function(){if(pageNo<total){pageNo++;draw()}};draw();
  });
}
async function renderOwnPayroll(){
  var now=new Date();E('content').innerHTML='<div class="section"><div><h1>My Payroll & Payslips</h1><p class="muted">Your paid earnings and deductions become available after HR publishes the payroll.</p></div></div><div class="panel"><div class="three"><div><label>Year</label><input id="ownPayYear" type="number" min="2000" max="2200" value="'+now.getFullYear()+'"></div><div><label>Month</label><select id="ownPayMonth"><option value="">All months</option>'+Array.from({length:12},function(_,i){return'<option value="'+(i+1)+'">'+new Date(2026,i,1).toLocaleString('en',{month:'long'})+'</option>'}).join('')+'</select></div><div><button id="ownPayGenerate" class="primary">Generate payslip</button></div></div><div id="ownPayRows"></div></div>';
  async function load(){var q='?year='+encodeURIComponent(E('ownPayYear').value)+(E('ownPayMonth').value?'&month='+E('ownPayMonth').value:''),rows=await raw('/api/payroll/me'+q);E('ownPayRows').innerHTML=rows.length?table(rows,[{key:'period_month',label:'Period',render:function(r){return esc(r.period_year+'-'+String(r.period_month).padStart(2,'0'))}},{key:'gross_earnings',label:'Earnings',render:function(r){return payrollMoney(r.gross_earnings,r.currency)}},{key:'total_deductions',label:'Deductions',render:function(r){return payrollMoney(r.total_deductions,r.currency)}},{key:'net_pay',label:'Net pay',render:function(r){return'<b>'+payrollMoney(r.net_pay,r.currency)+'</b>'}},{key:'components',label:'Breakdown',render:function(r){return(r.components||[]).map(function(c){return esc(c.name)+': '+payrollMoney(c.amount,r.currency)}).join('<br>')}}],function(r){return'<button class="mini" data-own-payslip="'+r.id+'">Download PDF</button>'}):'<div class="empty">No paid, HR-published payslips match this period.</div>';enhancePagination(E('content'))}
  E('ownPayGenerate').onclick=function(){load().catch(function(e){toast(e.message,true)})};E('ownPayRows').onclick=function(e){var b=e.target.closest('[data-own-payslip]');if(b)downloadSchoolFile('/api/payroll/me/'+b.dataset.ownPayslip+'/export','payslip.pdf').catch(function(e){toast(e.message,true)})};await load();
}
async function renderReportCentre(){
  var teacher=ctx.roleProfile&&ctx.roleProfile.portal_mode==='teacher';
  var data=await Promise.all([raw('/api/operations-reports'),can('academic.view')?raw('/api/academic-years'):[],can('academic.view')?raw('/api/terms'):[],teacher?raw('/api/teacher/classes'):can('classes.view')||can('academic.view')?raw('/api/classes?includeAllYears=true').catch(function(){return []}):[]]);
  var types=data[0],years=data[1],terms=data[2],classes=[],pageNo=1,sequence=0;
  data[3].forEach(function(c){var id=c.classroom_id||c.id;if(!classes.some(function(x){return x.id===id}))classes.push({id:id,name:c.classroom_name||c.name,year:c.academic_year_id})});
  if(!types.length){E('content').innerHTML='<h1>Reporting Centre</h1><div class="empty">No reporting datasets are available for your assigned role and plan.</div>';return}
  var selected=sessionStorage.getItem('rx_report_type')||types[0].key;if(!types.some(function(t){return t.key===selected}))selected=types[0].key;
  E('content').innerHTML='<div class="section"><div><h1>Reporting Centre</h1><p class="muted">Generate complete reports for the work your role can access. Filter by class, period, date and search words, then export all matching records.</p></div>'+(!teacher&&can('screen.reporting.view')&&can('finance.reports.view')&&moduleEnabled('school.finance')?'<button class="primary" id="openDailySchoolReport">Daily School Report</button>':'')+'</div><div class="panel"><label>Report</label><select id="reportKind">'+types.map(function(t){return'<option value="'+t.key+'"'+(t.key===selected?' selected':'')+'>'+esc(t.name)+'</option>'}).join('')+'</select><div id="reportPeriods" class="three"><div><label>Academic year</label><select id="opYear"><option value="">All years</option>'+years.map(function(y){return'<option value="'+y.id+'">'+esc(y.name)+'</option>'}).join('')+'</select></div><div><label>Term</label><select id="opTerm"><option value="">All terms</option></select></div><div><label>Class</label><select id="opClass"><option value="">All permitted classes</option>'+classes.map(function(c){return'<option value="'+c.id+'">'+esc(c.name)+'</option>'}).join('')+'</select></div></div><div class="three"><div><label>From</label><input id="opFrom" type="date"></div><div><label>To</label><input id="opTo" type="date"></div><div><label>Search</label><input id="opSearch" placeholder="Name, class, reference, subject or status"></div></div><div class="actions"><button id="opGenerate" class="primary">Generate report</button><button id="opXlsx" class="ghost">Download Excel</button><button id="opCsv" class="ghost">Export CSV</button><button id="opPdf" class="ghost">Export PDF</button></div></div><div id="opResult" class="panel" style="margin-top:12px"></div>';
  if(E('openDailySchoolReport'))E('openDailySchoolReport').onclick=function(){page('dailyreturns')};
  function syncTerms(){var y=E('opYear').value;E('opTerm').innerHTML='<option value="">All terms</option>'+terms.filter(function(t){return !y||t.academic_year_id===y}).map(function(t){return'<option value="'+t.id+'">'+esc(t.name)+'</option>'}).join('');E('opClass').innerHTML='<option value="">All permitted classes</option>'+classes.filter(function(c){return !y||!c.year||c.year===y}).map(function(c){return'<option value="'+c.id+'">'+esc(c.name)+'</option>'}).join('')}
  function url(format){var q=new URLSearchParams({page:String(pageNo),pageSize:'10',format:format||'json'}),t=types.find(function(t){return t.key===E('reportKind').value});if(t.period){if(E('opYear').value)q.set('academicYearId',E('opYear').value);if(E('opTerm').value)q.set('termId',E('opTerm').value);if(E('opClass').value)q.set('classroomId',E('opClass').value)}[['opFrom','from'],['opTo','to'],['opSearch','q']].forEach(function(p){if(E(p[0]).value)q.set(p[1],E(p[0]).value)});return'/api/operations-reports/'+E('reportKind').value+'?'+q.toString()}
  async function load(){var n=++sequence;E('opResult').innerHTML='<p>Generating report...</p>';try{var x=await raw(url());if(n!==sequence)return;E('opResult').innerHTML='<h3>'+esc(x.name)+'</h3><p class="muted">'+x.total+' matching records</p>'+table(x.rows,x.columns.map(function(c){return{key:c,label:c.replace(/_/g,' ')}}))+'<div class="rx-pagination"><button class="mini" id="opPrev"'+(x.page<=1?' disabled':'')+'>Previous</button><span>Page '+x.page+' of '+x.pages+'</span><button class="mini" id="opNext"'+(x.page>=x.pages?' disabled':'')+'>Next</button></div>';E('opPrev').onclick=function(){pageNo--;load()};E('opNext').onclick=function(){pageNo++;load()}}catch(e){if(n===sequence)E('opResult').innerHTML='<div class="notice">'+esc(e.message)+'</div>'}}
  E('opYear').onchange=syncTerms;E('reportKind').onchange=function(){sessionStorage.setItem('rx_report_type',this.value);E('reportPeriods').classList.toggle('hide',!types.find(function(t){return t.key===E('reportKind').value}).period);pageNo=1;load()};E('opGenerate').onclick=function(){pageNo=1;load()};E('opXlsx').onclick=function(){downloadSchoolFile(url('xlsx'),E('reportKind').value+'-report.xlsx').catch(function(e){toast(e.message,true)})};E('opCsv').onclick=function(){downloadSchoolFile(url('csv'),E('reportKind').value+'-report.csv').catch(function(e){toast(e.message,true)})};E('opPdf').onclick=function(){downloadSchoolFile(url('pdf'),E('reportKind').value+'-report.pdf').catch(function(e){toast(e.message,true)})};syncTerms();E('reportKind').onchange();
}
`;

export const payrollManagementUi=String.raw`
async function renderPayrollWorkspace(){
  if(!can('payroll.view'))return renderOwnPayroll();
  var data=await Promise.all([raw('/api/payroll/runs'),raw('/api/payroll/posting-accounts')]),runs=data[0],accounts=data[1];
  E('content').innerHTML='<div class="section"><div><h1>HR Payroll & Finance Payments</h1><p class="muted">HR prepares all configured staff salaries. Finance reviews and records payment. HR then publishes individual payslips.</p></div><div class="actions">'+(can('payroll.manage')?'<button id="createPayroll" class="primary">Prepare monthly payroll</button><button id="payrollHr" class="ghost">Salary grades & staff</button>':'')+(can('payroll.process')?'<button id="payrollGlSettings" class="ghost">Payroll GL settings</button>':'')+'<button id="payrollMine" class="ghost">My payslips</button></div></div><div class="notice">Draft → Submitted to Finance → Approved for payment → Paid → Published by HR</div><div class="panel" style="margin-top:12px">'+table(runs,[{key:'period_year',label:'Period',render:function(r){return esc(r.period_year+'-'+String(r.period_month).padStart(2,'0'))}},{key:'gross_total',label:'Earnings',render:function(r){return payrollMoney(r.gross_total,r.currency)}},{key:'deductions_total',label:'Deductions',render:function(r){return payrollMoney(r.deductions_total,r.currency)}},{key:'net_total',label:'Net pay',render:function(r){return payrollMoney(r.net_total,r.currency)}},{key:'status',render:function(r){return badge(r.status)}},{key:'published_at',label:'Staff visibility',render:function(r){return badge(r.published_at?'published':'not_published')}}],function(r){return'<button class="mini" data-open-payroll="'+r.id+'">Review staff list</button>'})+'</div>';
  E('payrollMine').onclick=renderOwnPayroll;if(E('payrollHr'))E('payrollHr').onclick=function(){page('hr')};
  if(E('payrollGlSettings'))E('payrollGlSettings').onclick=async function(){try{var settings=await raw('/api/payroll/account-settings');function options(kind,cash){return accounts.filter(function(a){return a.account_type===kind&&(!cash||a.is_cash_account)}).map(function(a){return{value:a.id,label:a.code+' · '+a.name}})}form('Payroll GL settings',[{key:'expenseAccountId',label:'Default salary expense GL',type:'select',options:options('expense')},{key:'payableAccountId',label:'Net salaries payable GL',type:'select',options:options('liability')},{key:'paymentAccountId',label:'Default salary payment bank / cash GL',type:'select',options:options('asset',true)}],{expenseAccountId:settings.expense_account_id,payableAccountId:settings.payable_account_id,paymentAccountId:settings.payment_account_id},function(v){return raw('/api/payroll/account-settings',{method:'PUT',body:JSON.stringify(v)})})}catch(e){toast(e.message,true)}};
  if(E('createPayroll'))E('createPayroll').onclick=function(){var now=new Date();form('Prepare monthly payroll',[{key:'year',label:'Year',type:'number'},{key:'month',label:'Month',type:'select',options:Array.from({length:12},function(_,i){return{value:String(i+1),label:new Date(2026,i,1).toLocaleString('en',{month:'long'})}})}],{year:now.getFullYear(),month:String(now.getMonth()+1)},function(v){return raw('/api/payroll/runs',{method:'POST',body:JSON.stringify({year:Number(v.year),month:Number(v.month)})})})};
  async function openRun(id){
    var x=await raw('/api/payroll/runs/'+id),r=x.run,period=r.period_year+'-'+String(r.period_month).padStart(2,'0');
    function accountName(id){var a=accounts.find(function(a){return a.id===id});return a?a.code+' · '+a.name:'GL mapping required'}
    modal('<h2>Payroll '+esc(period)+'</h2><p>'+badge(r.status)+' '+badge(r.published_at?'published':'not_published')+'</p><div class="notice">Earnings '+payrollMoney(r.gross_total,r.currency)+' · Deductions '+payrollMoney(r.deductions_total,r.currency)+' · Net pay '+payrollMoney(r.net_total,r.currency)+'</div>'+table(x.items,[{key:'staff_name',label:'Staff',render:function(i){return'<b>'+esc(i.staff_name)+'</b><br>'+esc(i.staff_id||'')+(i.salary_grade_name?'<br><small>Salary Grade: '+esc(i.salary_grade_name)+'</small>':'')}},{key:'bank_name',label:'Payment details',render:function(i){return esc([i.bank_name,i.bank_account_name,i.bank_account_number].filter(Boolean).join(' · '))+(i.mobile_money_number?'<br>'+esc([i.mobile_money_network,i.mobile_money_number].filter(Boolean).join(' · ')):'')}},{key:'components',label:'Earnings & deductions / GL',render:function(i){return(i.components||[]).map(function(c){return'<div>'+esc(c.name)+' · '+payrollMoney(c.amount,r.currency)+'<br><small class="muted">'+esc(accountName(c.posting_account_id))+'</small></div>'}).join('')}},{key:'gross_earnings',label:'Earnings',render:function(i){return payrollMoney(i.gross_earnings,r.currency)}},{key:'total_deductions',label:'Deductions',render:function(i){return payrollMoney(i.total_deductions,r.currency)}},{key:'net_pay',label:'Net pay',render:function(i){return payrollMoney(i.net_pay,r.currency)}}])+'<div class="actions"><button id="exportPayrollPdf" class="ghost">Export payment list PDF</button><button id="exportPayrollExcel" class="ghost">Export Excel</button>'+(r.status==='draft'&&can('payroll.manage')?'<button id="submitPayroll" class="primary">Submit staff list to Finance</button>':'')+(r.status==='submitted_to_finance'&&can('payroll.process')?'<button id="approvePayroll" class="primary">Approve payroll & post accrual</button>':'')+(r.status==='approved_for_payment'&&can('payroll.process')?'<button id="payPayroll" class="primary">Record salary payment</button>':'')+(r.status==='paid'&&!r.published_at&&can('payroll.publish')?'<button id="publishPayroll" class="primary">Publish payslips to staff</button>':'')+'</div>'+(r.payment_reference?'<p>Payment reference: '+esc(r.payment_reference)+'</p>':''));
    E('exportPayrollPdf').onclick=function(){downloadSchoolFile('/api/payroll/runs/'+id+'/export?format=pdf','payroll-'+period+'.pdf').catch(function(e){toast(e.message,true)})};E('exportPayrollExcel').onclick=function(){downloadSchoolFile('/api/payroll/runs/'+id+'/export?format=excel','payroll-'+period+'.xls').catch(function(e){toast(e.message,true)})};
    function transition(button,action){var el=E(button);if(el)el.onclick=async function(){el.disabled=true;try{await raw('/api/payroll/runs/'+id+'/'+action,{method:'POST',body:'{}'});close();await page('payroll')}catch(e){el.disabled=false;toast(e.message,true)}}}
    transition('submitPayroll','submit');transition('approvePayroll','approve');transition('publishPayroll','publish');
    if(E('payPayroll'))E('payPayroll').onclick=function(){form('Record completed salary payment',[{key:'paymentDate',label:'Payment date',type:'date'},{key:'paymentAccountId',label:'Paid from bank / cash GL',type:'select',options:accounts.filter(function(a){return a.account_type==='asset'&&a.is_cash_account}).map(function(a){return{value:a.id,label:a.code+' · '+a.name}})},{key:'reference',label:'Bank / payment batch reference'}],{paymentDate:new Date().toISOString().slice(0,10)},async function(v){return raw('/api/payroll/runs/'+id+'/pay',{method:'POST',body:JSON.stringify(v)})})};
    enhancePagination(E('modalBody'));
  }
  E('content').onclick=function(e){var b=e.target.closest('[data-open-payroll]');if(b)openRun(b.dataset.openPayroll).catch(function(e){toast(e.message,true)})};
  var pending=sessionStorage.getItem('rx_payroll_open');if(pending){sessionStorage.removeItem('rx_payroll_open');if(runs.some(function(r){return r.id===pending}))await openRun(pending)}
}
async function enhanceHrAccounting(components){
  var accounts=await raw('/api/payroll/posting-accounts');
  E('content').insertAdjacentHTML('beforeend','<div class="section"><h2>Component GL mappings</h2><button id="hrPayrollRuns" class="primary">Open payroll runs</button></div><div class="panel" id="hrGlRows">'+table(components,[{key:'name',label:'Component'},{key:'component_type',label:'Type'},{key:'posting_account_id',label:'Posting GL',render:function(c){var a=accounts.find(function(a){return a.id===c.posting_account_id});return esc(a?a.code+' · '+a.name:'Not mapped')}}],function(c){return'<button class="mini" data-component-edit="'+c.id+'">Edit component / GL</button>'})+'</div>');
  E('hrPayrollRuns').onclick=function(){page('payroll')};E('hrGlRows').onclick=function(e){var b=e.target.closest('[data-component-edit]');if(!b)return;var c=components.find(function(c){return c.id===b.dataset.componentEdit});form('Edit payroll component',[{key:'name',label:'Component name'},{key:'calculationType',label:'Calculation',type:'select',options:[{value:'fixed',label:'Fixed amount'},{value:'percent_basic',label:'Percent of basic salary'}]},{key:'defaultValue',label:'Fixed amount',type:'number'},{key:'ratePercent',label:'Percentage',type:'number'},{key:'postingAccountId',label:c.component_type==='earning'?'Expense GL':'Deduction liability / staff loan GL',type:'select',options:accounts.filter(function(a){return c.component_type==='earning'?a.account_type==='expense':['asset','liability'].indexOf(a.account_type)>=0}).map(function(a){return{value:a.id,label:a.code+' · '+a.name}})},{key:'isActive',label:'Status',type:'select',options:[{value:'true',label:'Active'},{value:'false',label:'Inactive'}]}],{name:c.name,calculationType:c.calculation_type,defaultValue:c.default_value,ratePercent:c.rate_percent,postingAccountId:c.posting_account_id,isActive:String(c.is_active)},function(v){return raw('/api/payroll/components/'+c.id,{method:'PATCH',body:JSON.stringify({name:v.name,calculationType:v.calculationType,defaultValue:Number(v.defaultValue),ratePercent:Number(v.ratePercent),postingAccountId:v.postingAccountId,isActive:v.isActive==='true'})})})};
}
`;

export const schoolCatalogueUi=String.raw`
async function ensureSchoolSetupCatalogSections(){
  if(current!=='setup'||E('rxSetupCatalogue')||rxSetupCatalogueBusy)return;rxSetupCatalogueBusy=true;
  try{
    var rr=await Promise.all([raw('/api/academic-years'),raw('/api/classes?includeAllYears=true'),raw('/api/subjects'),raw('/api/class-subjects'),raw('/api/grade-levels'),raw('/api/staff/core-users').catch(function(){return[]}),raw('/api/staff/module-memberships').catch(function(){return[]})]);
    if(current!=='setup'||E('rxSetupCatalogue'))return;
    var years=rr[0],allClasses=rr[1],subjects=rr[2],classSubjects=rr[3],levels=rr[4],users=rr[5],members=rr[6];
    var yearId=sessionStorage.getItem('rx_setup_year')||(years.find(function(y){return y.status==='active'})||years[0]||{}).id||'';
    if(!years.some(function(y){return y.id===yearId}))yearId=(years[0]||{}).id||'';
    var classes=allClasses.filter(function(c){return c.academic_year_id===yearId}),year=years.find(function(y){return y.id===yearId}),editable=can('academic.edit')&&year&&!year.is_locked;
    var teacherOptions=members.filter(function(m){return m.status==='active'&&m.can_teach}).map(function(m){return{value:m.os_user_id,label:rxUserLabel(users,m.os_user_id)}});
    var box=document.createElement('section');box.id='rxSetupCatalogue';box.innerHTML='<div class="section"><h2>Classes, Subjects & Teachers</h2><div class="actions">'+(can('academic.create')?'<button id="addClass" class="primary"'+(!editable?' disabled':'')+'>Add class</button><button id="addSubject" class="ghost">Add subject</button>':'')+(can('teaching_assignments.manage')?'<button id="assignSubjectTeacher" class="ghost"'+(!editable?' disabled':'')+'>Assign subject teacher</button>':'')+'</div></div><div class="panel"><label>Academic year</label><select id="rxSetupYear">'+years.map(function(y){return'<option value="'+y.id+'"'+(y.id===yearId?' selected':'')+'>'+esc(y.name)+' · '+esc(y.status)+'</option>'}).join('')+'</select><p class="muted">Class is the student grouping. The progression order determines promotion. Salary Grades belong to HR and define staff pay.</p><div class="row"><input id="classCatalogueSearch" placeholder="Search class, stream or class teacher"><input id="subjectCatalogueSearch" placeholder="Search subject name, code or stage"></div><h3>Classes</h3><div id="classCatalogueRows"></div><h3 style="margin-top:18px">Subjects</h3><div id="subjectCatalogueRows"></div></div>';
    E('content').appendChild(box);
    function classForm(c){var level=levels.find(function(g){return g.id===(c&&c.grade_level_id)})||{};form(c?'Edit class':'Create class',[{key:'name',label:'Class name'},{key:'stage',label:'School stage',type:'select',options:[{value:'primary',label:'Primary'},{value:'jhs',label:'JHS'}]},{key:'levelOrder',label:'Progression order',type:'number'},{key:'stream',label:'Stream / arm',required:false},{key:'capacity',label:'Capacity',type:'number',required:false},{key:'classTeacherOsUserId',label:'Class Teacher',type:'select',required:false,options:[{value:'',label:'Not assigned'}].concat(teacherOptions)}],{name:c&&c.name||'',stage:level.stage||'primary',levelOrder:level.level_order||1,stream:c&&c.stream||'',capacity:c&&c.capacity||'',classTeacherOsUserId:c&&c.class_teacher_os_user_id||''},function(v){var body={name:v.name.trim(),stage:v.stage,levelOrder:Number(v.levelOrder),stream:v.stream||null,capacity:v.capacity?Number(v.capacity):null,classTeacherOsUserId:v.classTeacherOsUserId||null};if(!c){body.academicYearId=yearId;if(!body.stream)delete body.stream;if(!body.capacity)delete body.capacity;if(!body.classTeacherOsUserId)delete body.classTeacherOsUserId}return raw('/api/classes'+(c?'/'+c.id:''),{method:c?'PATCH':'POST',body:JSON.stringify(body)})})}
    function subjectForm(subject){form(subject?'Edit subject':'Create subject',[{key:'code',label:'Subject code'},{key:'name',label:'Subject name'},{key:'stage',label:'School stage',type:'select',options:[{value:'both',label:'Primary and JHS'},{value:'primary',label:'Primary'},{value:'jhs',label:'JHS'}]}],subject||{stage:'both'},function(v){return raw('/api/subjects'+(subject?'/'+subject.id:''),{method:subject?'PATCH':'POST',body:JSON.stringify(v)})})}
    function draw(){var cq=E('classCatalogueSearch').value.toLowerCase(),sq=E('subjectCatalogueSearch').value.toLowerCase();E('classCatalogueRows').innerHTML=table(classes.filter(function(c){return(c.name+' '+(c.stream||'')+' '+rxUserLabel(users,c.class_teacher_os_user_id)).toLowerCase().includes(cq)}),[{key:'name',label:'Class'},{key:'stream',label:'Stream'},{key:'class_teacher_os_user_id',label:'Class Teacher',render:function(c){return esc(rxUserLabel(users,c.class_teacher_os_user_id)||'Not assigned')}},{key:'student_count',label:'Students'},{key:'subject_count',label:'Subjects'}],function(c){return editable?'<button class="mini" data-edit-setup-class="'+c.id+'">Edit</button><button class="mini" data-setup-academics="'+c.id+'">Subjects & teachers</button>':''});E('subjectCatalogueRows').innerHTML=table(subjects.filter(function(s){return(s.name+' '+s.code+' '+s.stage).toLowerCase().includes(sq)}),[{key:'code'},{key:'name',label:'Subject'},{key:'stage'},{key:'is_active',label:'Status',render:function(s){return badge(s.is_active?'active':'inactive')}}],function(s){return can('academic.edit')?'<button class="mini" data-edit-setup-subject="'+s.id+'">Edit</button>':''});enhancePagination(box)}
    draw();E('classCatalogueSearch').oninput=draw;E('subjectCatalogueSearch').oninput=draw;E('rxSetupYear').onchange=function(){sessionStorage.setItem('rx_setup_year',this.value);box.remove();return ensureSchoolSetupCatalogSections()};
    if(E('addClass'))E('addClass').onclick=function(){classForm(null)};if(E('addSubject'))E('addSubject').onclick=function(){subjectForm(null)};
    if(E('assignSubjectTeacher'))E('assignSubjectTeacher').onclick=function(){if(!teacherOptions.length)return toast('Create an active teaching staff account in Access Management first',true);form('Assign subject teacher',[{key:'classroomId',label:'Class',type:'select',options:classes.filter(function(c){return c.is_active}).map(function(c){return{value:c.id,label:c.name}})},{key:'subjectId',label:'Subject',type:'select',options:subjects.filter(function(s){return s.is_active}).map(function(s){return{value:s.id,label:s.name}})},{key:'teacherOsUserId',label:'Teacher',type:'select',options:teacherOptions}],{},async function(v){await raw('/api/class-subjects',{method:'POST',body:JSON.stringify({academicYearId:yearId,classroomId:v.classroomId,subjectId:v.subjectId})});return raw('/api/teacher-assignments',{method:'POST',body:JSON.stringify({academicYearId:yearId,classroomId:v.classroomId,subjectId:v.subjectId,teacherOsUserId:v.teacherOsUserId,replaceExisting:true})})})};
    box.onclick=function(e){var b=e.target.closest('[data-edit-setup-class]');if(b)return classForm(classes.find(function(c){return c.id===b.dataset.editSetupClass}));b=e.target.closest('[data-edit-setup-subject]');if(b)return subjectForm(subjects.find(function(s){return s.id===b.dataset.editSetupSubject}));b=e.target.closest('[data-setup-academics]');if(b){sessionStorage.setItem('rx_manager_year',yearId);sessionStorage.setItem('rx_manager_class',b.dataset.setupAcademics);page('assignments')}};
  }finally{rxSetupCatalogueBusy=false}
}
`;

export const outstandingFeesUi=String.raw`
async function renderOutstandingFees(container){
 var root=document.createElement('div');
 (container||E('content')).replaceChildren(root);
 root.innerHTML='<p class="muted">Loading outstanding fees...</p>';
 var values;
 try{
   values=await Promise.all([raw('/api/academic-years'),raw('/api/terms'),raw('/api/classes?includeAllYears=true')]);
 }catch(error){
   root.innerHTML='<div class="notice">'+esc(error.message)+'</div>';
   return;
 }
 if(!root.isConnected)return;
 var years=values[0],terms=values[1],classes=values[2],pageNo=1,requestNo=0,currency=ctx.profile&&ctx.profile.currency;
 var heading=container?'h2':'h1';
 root.innerHTML='<'+heading+'>Students Owing</'+heading+'><p class="muted">Current balances for students with unpaid fees, including earlier terms and academic years. Available deposits reduce the amount owing.</p>'+
   '<div class="panel"><div class="three"><div><label for="debtYear">Academic year</label><select id="debtYear"><option value="">All years</option>'+
   years.map(function(y){return'<option value="'+esc(y.id)+'">'+esc(y.name)+'</option>'}).join('')+
   '</select></div><div><label for="debtTerm">Term</label><select id="debtTerm"></select></div><div><label for="debtClass">Class</label><select id="debtClass"></select></div></div>'+
   '<div class="toolbar"><input id="debtSearch" aria-label="Search students owing" placeholder="Student name, ID, class, guardian or phone"><button class="primary" id="debtLoad">Find students owing</button><button class="ghost" id="debtXlsx">Download Excel</button><button class="ghost" id="debtCsv">Export CSV</button><button class="ghost" id="debtPdf">Export PDF</button></div></div>'+
   '<div id="debtResults" style="margin-top:14px"></div>';

 function field(id){return root.querySelector('#'+id)}
 function money(value){return payrollMoney(value,currency)}
 var year=field('debtYear'),term=field('debtTerm'),classroom=field('debtClass'),search=field('debtSearch'),results=field('debtResults');
 function periods(){
   var selectedYear=year.value;
   term.innerHTML='<option value="">All terms</option>'+terms.filter(function(t){return !selectedYear||t.academic_year_id===selectedYear}).map(function(t){
     var academicYear=years.find(function(y){return y.id===t.academic_year_id});
     return '<option value="'+esc(t.id)+'">'+esc(t.name)+' · '+esc(academicYear&&academicYear.name||'')+'</option>';
   }).join('');
   classroom.innerHTML='<option value="">All classes</option>'+classes.filter(function(c){return !selectedYear||c.academic_year_id===selectedYear}).map(function(c){
     return '<option value="'+esc(c.id)+'">'+esc(c.name)+' · '+esc(c.academic_year_name||'')+'</option>';
   }).join('');
 }
 function url(format){
   var q=new URLSearchParams({page:String(pageNo),pageSize:'10',format:format||'json'});
   [['academicYearId',year],['termId',term],['classroomId',classroom],['q',search]].forEach(function(pair){if(pair[1].value)q.set(pair[0],pair[1].value)});
   return '/api/fees/outstanding?'+q.toString();
 }
 async function load(){
   var seq=++requestNo;
   results.innerHTML='<p>Loading balances...</p>';
   try{
     var report=await raw(url());
     if(seq!==requestNo||!root.isConnected)return;
     pageNo=report.page;
     results.innerHTML='<div class="grid"><div class="panel stat"><span>Students owing</span><b>'+report.summary.students+'</b></div>'+
       '<div class="panel stat"><span>Total amount owing</span><b>'+money(report.summary.amount_owing)+'</b></div></div>'+
       '<div class="panel" style="margin-top:12px">'+table(report.rows,[
         {key:'admission_no',label:'Student ID'},{key:'student',label:'Student'},{key:'class',label:'Class'},{key:'guardian',label:'Guardian'},{key:'phone',label:'Phone'},
         {key:'unpaid_fees',label:'Unpaid fees',render:function(row){return money(row.unpaid_fees)}},
         {key:'available_credit',label:'Credit',render:function(row){return money(row.available_credit)}},
         {key:'amount_owing',label:'Amount owing',render:function(row){return'<b>'+money(row.amount_owing)+'</b>'}}
       ],function(row){return '<button class="mini" data-debt-details="'+esc(row.id)+'">Fee breakdown</button>'})+
       '<div class="rx-pagination"><button class="mini" id="debtPrev"'+(report.page<=1?' disabled':'')+'>Previous</button>'+
       '<span>Page '+report.page+' of '+report.pages+'</span><button class="mini" id="debtNext"'+(report.page>=report.pages?' disabled':'')+'>Next</button></div></div>';
     field('debtPrev').onclick=function(){pageNo--;load()};
     field('debtNext').onclick=function(){pageNo++;load()};
     results.onclick=function(event){
       var button=event.target.closest('[data-debt-details]');if(!button)return;
       var row=report.rows.find(function(r){return r.id===button.dataset.debtDetails});
       modal('<h2>'+esc(row.student)+' · '+esc(row.admission_no)+'</h2><p>'+esc(row.class)+' · '+esc(row.guardian||'')+' · '+esc(row.phone||'')+'</p>'+
         '<div class="notice">Amount owing '+money(row.amount_owing)+' · Available credit '+money(row.available_credit)+'</div>'+table(row.fees,[
           {key:'fee',label:'Fee'},{key:'academic_year',label:'Year'},{key:'term',label:'Term'},
           {key:'billed',label:'Billed',render:function(fee){return money(fee.billed)}},
           {key:'paid',label:'Paid',render:function(fee){return money(fee.paid)}},
           {key:'balance',label:'Outstanding',render:function(fee){return money(fee.balance)}}
         ]));
     };
   }catch(error){
     if(seq===requestNo&&root.isConnected)results.innerHTML='<div class="notice">'+esc(error.message)+'</div>';
   }
 }
 function applyFilters(){pageNo=1;return load()}
 year.onchange=periods;
 field('debtLoad').onclick=applyFilters;
 search.onkeydown=function(e){if(e.key==='Enter')applyFilters()};
 field('debtXlsx').onclick=function(){return downloadSchoolFile(url('xlsx'),'students-owing.xlsx').catch(function(e){toast(e.message,true)})};
 field('debtCsv').onclick=function(){return downloadSchoolFile(url('csv'),'students-owing.csv').catch(function(e){toast(e.message,true)})};
 field('debtPdf').onclick=function(){return downloadSchoolFile(url('pdf'),'students-owing.pdf').catch(function(e){toast(e.message,true)})};
 periods();
 await load();
}
`;
