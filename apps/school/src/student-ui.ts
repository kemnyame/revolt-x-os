import {studentBadgeScript} from './id-art.js';
import {personalScript} from './personal-ui.js';
import { schoolSessionScript } from './session-ui.js';
import { applySchoolDesign } from './school-design.js';

export const studentFrontend=applySchoolDesign(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Revolt-X School Student Portal</title>
<style>
:root{--bg:#071018;--panel:#0e1e29;--line:#203844;--text:#f4f8fa;--muted:#90a8b5;--green:#45ddb2;--blue:#48a9ff}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:14px Arial,sans-serif}.wrap{max-width:1100px;margin:auto;padding:22px}.brand{font-size:20px;font-weight:900;margin-bottom:22px}.brand span{color:var(--green)}.panel{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:16px;margin-bottom:12px}.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}.stat b{display:block;font-size:25px;margin-top:6px}.muted{color:var(--muted)}input,select,textarea{width:100%;padding:11px;margin:6px 0 12px;background:#f7f9fb;border:1px solid var(--line);border-radius:8px;color:var(--text)}.primary,.ghost{padding:10px 14px;border-radius:9px;cursor:pointer}.primary{border:0;background:linear-gradient(90deg,var(--green),var(--blue));font-weight:800;color:#041018}.ghost{border:1px solid var(--line);background:transparent;color:var(--text)}.top{display:flex;justify-content:space-between;gap:12px;align-items:center}.hide{display:none}.toast{position:fixed;right:18px;bottom:18px;background:#edf4ef;border:1px solid #2c6d5c;border-radius:9px;padding:11px 14px;z-index:40;max-width:min(420px,90vw)}.table{overflow:auto}.table table{width:100%;border-collapse:collapse}.table td,.table th{padding:9px;border-bottom:1px solid var(--line);text-align:left}.table th{color:var(--muted);font-size:11px;text-transform:uppercase}.tabs{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}.badge{display:inline-block;padding:4px 7px;border-radius:10px;background:#edf4ef;color:#2a6d48;font-size:11px}.badge.warn{background:#fff5e8;color:#855c20}.badge.gray{background:#f7f9fb;color:#35658d}.badge.info{background:#f7f9fb;color:#35658d}.error{color:#a63b4e}@media(max-width:760px){.grid{grid-template-columns:1fr 1fr}.top{align-items:flex-start;flex-direction:column}}@media(max-width:520px){.grid{grid-template-columns:1fr}}
</style></head><body>
<div class="wrap"><div class="brand"><span>RX</span> Revolt School <span class="muted">Student Portal</span></div>
<section id="login" class="panel" style="max-width:520px;margin:70px auto"><h2>Student Portal</h2><div id="testStudentLogin" class="hide"><div class="badge info">DEMO ACCESS</div><p class="muted">Use the generic Demo Access password once, then choose a student. The selected student receives a real authenticated portal session.</p><div id="studentDemoGate"><label>Demo access password</label><input id="studentDemoPassword" type="password" autocomplete="current-password"><button id="studentDemoUnlock" class="primary" style="width:100%">Unlock Student Demo Access</button></div><div id="studentDemoChooser" class="hide"><label>Student</label><select id="testStudentSelect"></select><button id="testStudentSignin" class="primary" style="width:100%">Open Student Portal</button></div></div><div id="normalStudentLogin"><p class="muted">Enter your admission number and school-issued PIN.</p><p id="loginSchoolName" class="muted">Your school</p><input id="schoolSlug" type="hidden"><label>Admission number</label><input id="admission"><label>PIN</label><input id="pin" type="password" maxlength="6"><button id="signin" class="primary" style="width:100%">Sign in</button></div><p id="err" class="error"></p></section>
<section id="portal" class="hide"><div class="top ws-family"><div><div class="ws-who">Student dashboard</div><h2 id="studentName"></h2><div id="schoolName" class="muted"></div></div><div class="ws-family-tools"><button type="button" id="familyProfile" class="ghost">My profile</button><button id="logout" class="ghost">Sign out</button></div></div><div id="summary" class="grid"></div><div class="tabs"><button id="homework" class="ghost">Homework</button><button id="results" class="ghost">Results</button><button id="statement" class="ghost">Academic Statement</button><button id="timetable" class="ghost">Timetable</button><button id="announcements" class="ghost">Announcements</button></div><div id="detail"></div></section>
</div><div id="toast" class="toast hide"></div>
<script>
${schoolSessionScript('student')}
(function(){
var token=sessionStorage.getItem('rx_student_token')||'',me=null;var schoolSlug=schoolFromLocation();
${personalScript}
${studentBadgeScript}
function E(i){return document.getElementById(i)}function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}function statusBadge(v){var s=String(v||'not_submitted'),cls=/late/.test(s)?'warn':/not_submitted/.test(s)?'gray':/submitted/.test(s)?'info':'';return'<span class="badge '+cls+'">'+esc(s.replace(/_/g,' '))+'</span>'}function toast(m,b){var t=E('toast');if(!t)return;t.textContent=m;t.style.borderColor=b?'#71323a':'#2c6d5c';t.classList.remove('hide');setTimeout(function(){t.classList.add('hide')},3200)}
function table(rows,cols){if(!rows||!rows.length)return'<p class="muted">No records yet.</p>';return'<div class="table"><table><thead><tr>'+cols.map(function(c){return'<th>'+esc(c.label||c.key)+'</th>'}).join('')+'</tr></thead><tbody>'+rows.map(function(r){return'<tr>'+cols.map(function(c){var v=c.render?c.render(r):r[c.key];return'<td>'+String(v==null?'':v)+'</td>'}).join('')+'</tr>'}).join('')+'</tbody></table></div>'}
async function raw(path,opt){opt=opt||{};var method=String(opt.method||'GET').toUpperCase();var baseHeaders=opt.body==null?{}:{'content-type':'application/json'};opt.headers=Object.assign(baseHeaders,opt.headers||{},token?{authorization:'Bearer '+token}:{});var r=await fetch(path,opt),j=null;try{j=await r.json()}catch(e){}if(!r.ok){var msg=j&&j.error&&j.error.message?j.error.message:'Request failed ('+r.status+')';if(j&&j.error&&j.error.errorId)msg+=' • Error ref: '+j.error.errorId;toast(msg,true);throw Error(msg)}if(method!=='GET'&&method!=='HEAD'&&!opt.silent){var msgOk=path.indexOf('/login')>=0?'Signed in successfully':path.indexOf('academic-statement')>=0?'Request submitted successfully':path.indexOf('/logout')>=0?'Signed out successfully':'Action completed successfully';toast(msgOk,false)}return j}
async function configureLogin(){
  try{
    var state=await fetch('/api/test-access/status').then(function(r){return r.json()});
    if(!state.enabled)return;
    E('normalStudentLogin').classList.add('hide');E('testStudentLogin').classList.remove('hide');

    async function loadStudents(){
      try{
        var r=await fetch('/api/test-access/students'),students=await r.json();
        if(!r.ok)throw Object.assign(Error(students&&students.error&&students.error.message?students.error.message:'Could not load demo students'),{status:r.status});
        E('studentDemoGate').classList.add('hide');E('studentDemoChooser').classList.remove('hide');
        E('testStudentSelect').innerHTML=students.length?students.map(function(x){return'<option value="'+x.id+'">'+esc(x.first_name+' '+x.last_name+' • '+x.admission_no+' • '+(x.classroom_name||'No class'))+'</option>'}).join(''):'<option value="">No students configured</option>';
      }catch(err){
        if(err.status===401){E('studentDemoGate').classList.remove('hide');E('studentDemoChooser').classList.add('hide');return}
        E('err').textContent=err.message
      }
    }

    E('studentDemoUnlock').onclick=async function(){
      E('err').textContent='';var btn=E('studentDemoUnlock');btn.disabled=true;btn.textContent='Unlocking...';
      try{
        var r=await fetch('/api/test-access/unlock',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({password:E('studentDemoPassword').value})});
        var x=await r.json();if(!r.ok)throw Error(x&&x.error&&x.error.message?x.error.message:'Could not unlock Demo Access');
        await loadStudents()
      }catch(e){E('err').textContent=e.message;btn.disabled=false;btn.textContent='Unlock Student Demo Access'}
    };
    E('studentDemoPassword').onkeydown=function(e){if(e.key==='Enter')E('studentDemoUnlock').click()};
    E('testStudentSignin').onclick=async function(){
      E('err').textContent='';
      if(!E('testStudentSelect').value)return;
      try{
        var r=await fetch('/api/test-access/student-login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({studentId:E('testStudentSelect').value})});
        var x=await r.json();if(!r.ok)throw Error(x&&x.error&&x.error.message?x.error.message:'Could not open demo student');
        token=x.token;sessionStorage.setItem('rx_student_token',token);me=await raw('/api/student/me');show()
      }catch(e){E('err').textContent=e.message}
    };
    if(state.unlocked)await loadStudents();
  }catch(e){}
}
async function boot(){await configureLogin();if(!token)return;try{me=await raw('/api/student/me');show()}catch(e){sessionStorage.removeItem('rx_student_token');token=''}}
function show(){E('login').classList.add('hide');E('portal').classList.remove('hide');familyProfile('student',me.student,me.school);E('studentName').innerHTML=studentLabel(me.student);E('schoolName').textContent=me.school.school_name+' • '+(me.student.classroom_name||'No current class');E('summary').innerHTML=[['Admission No.',me.student.admission_no],['Grade',me.student.grade_name||'—'],['Present days',me.attendance.present||0],['Absent days',me.attendance.absent||0]].map(function(x){return'<div class="panel stat"><span class="muted">'+esc(x[0])+'</span><b>'+esc(x[1])+'</b></div>'}).join('');var services={homework:'teaching',results:'academics',statement:'academics',timetable:'timetable',announcements:'communications'};
 var keys=me.modules||[];
 Object.keys(services).forEach(function(id){E(id).style.display=keys.includes('school.'+services[id])?'':'none'});
 if(!keys.includes('school.attendance'))Array.from(E('summary').children).slice(2).forEach(function(el){el.remove()});
 if(keys.includes('school.teaching'))E('homework').click();else E('detail').textContent='Choose an available service above.'}
if(E('schoolSlug'))E('schoolSlug').value=schoolSlug;
if(E('loginSchoolName'))E('loginSchoolName').textContent=document.body.dataset.schoolName||'Your school';
if(!schoolSlug){E('signin').disabled=true;E('err').textContent='Open the sign-in link provided by your school.';}
if(new URLSearchParams(location.search).get('expired')==='1')E('err').textContent='Your session expired. Please sign in again.';
E('signin').onclick=async function(){E('err').textContent='';try{var x=await raw('/api/student/login',{method:'POST',body:JSON.stringify({schoolSlug:E('schoolSlug').value.trim()||undefined,admissionNo:E('admission').value,pin:E('pin').value})});token=x.token;sessionStorage.removeItem('rx_student_session_expires_at');sessionStorage.setItem('rx_student_token',token);me=await raw('/api/student/me');show()}catch(e){E('err').textContent=e.message}}
E('logout').onclick=async function(){try{await raw('/api/student/logout',{method:'POST',body:'{}'})}catch(e){}sessionStorage.removeItem('rx_student_token');location.reload()};
E('homework').onclick=function(){E('detail').innerHTML='<div class="panel"><h3>Homework</h3>'+table(me.homework,[{key:'subject_name',label:'Subject'},{key:'title'},{key:'due_at',label:'Due',render:function(r){return esc(r.due_at?new Date(r.due_at).toLocaleString():'')}},{key:'submission_status',label:'Status',render:function(r){return statusBadge(r.submission_status)}}])+'</div>'};
E('results').onclick=async function(){var r=await raw('/api/student/latest-report'),cm=r.comments||{},promo=r.promotion||{},third=Number(r.term&&r.term.term_no)===3;E('detail').innerHTML='<div class="panel"><h3>'+(r.term?esc(r.term.name):'Latest Report')+'</h3>'+(third?'<p><b>Cumulative average:</b> '+esc(promo.annualAverage==null?'—':promo.annualAverage+'%')+' &nbsp; <b>Promotion status:</b> '+esc(String(promo.decision||cm.promotion_decision||'Pending').replace('_',' '))+'</p>':'')+table(r.subjects,[{key:'subject_name',label:'Subject'},{key:'class_assessment_score',label:'Continuous Assessment (30%)',render:function(x){return x.class_assessment_score==null?'—':esc(x.class_assessment_score)+' / 30'}},{key:'exam_score',label:'Exam (70%)',render:function(x){return x.exam_score==null?'—':esc(x.exam_score)+' / 70'}},{key:'total',label:'Total',render:function(x){return x.total==null?'—':'<b>'+esc(x.total)+'%</b>'}}])+'<p><b>Class Teacher comment:</b> '+esc(cm.class_teacher_comment||'')+'</p><p><b>Headteacher comment:</b> '+esc(cm.headteacher_comment||'')+'</p><p><b>Next term begins:</b> '+esc(cm.next_term_begins||(r.term&&r.term.next_term_begins)||'—')+'</p></div>'};
E('statement').onclick=async function(){
  var requests=await raw('/api/student/academic-statement-requests');
  function reqTable(){return table(requests,[{key:'requested_at',label:'Requested',render:function(r){return esc(new Date(r.requested_at).toLocaleString())}},{key:'purpose',label:'Purpose'},{key:'status'},{key:'statement_reference',label:'Reference',render:function(r){return esc(r.statement_reference||'—')}}])}
  E('detail').innerHTML='<div class="panel"><h3>Cumulative Academic Statement</h3><p class="muted">Request your cumulative academic record for continuation, transfer, scholarship or personal use.</p><label>Purpose</label><select id="studentStatementPurpose"><option value="continuation">Continue at another school</option><option value="transfer">Transfer</option><option value="scholarship">Scholarship</option><option value="personal">Personal record</option><option value="other">Other</option></select><label>Note</label><textarea id="studentStatementNote" rows="3"></textarea><button id="studentStatementRequest" class="primary">Request statement</button></div><div class="panel"><h3>My requests</h3>'+reqTable()+'<div id="statementActions"></div></div>';
  var approved=requests.find(function(r){return r.status==='approved'});
  if(approved)E('statementActions').innerHTML='<button id="viewStudentStatement" class="ghost">View latest approved statement</button>';
  E('studentStatementRequest').onclick=async function(){try{E('studentStatementRequest').disabled=true;E('studentStatementRequest').textContent='Submitting...';await raw('/api/student/academic-statement-requests',{method:'POST',body:JSON.stringify({purpose:E('studentStatementPurpose').value,note:E('studentStatementNote').value||undefined})});E('studentStatementRequest').textContent='Request submitted';setTimeout(function(){E('statement').click()},500)}catch(err){E('studentStatementRequest').disabled=false;E('studentStatementRequest').textContent='Request statement';alert(err.message)}};
  var view=E('viewStudentStatement');if(view)view.onclick=async function(){var x=await raw('/api/student/academic-statements/'+approved.id),st=x.statement;E('detail').innerHTML='<div class="top"><div><h2>Cumulative Academic Statement</h2><p class="muted">Reference: '+esc(x.request.statement_reference||'')+'</p></div><button id="printStudentStatement" class="ghost">Print / Save PDF</button></div><div class="panel"><h3>'+esc(st.school.school_name)+'</h3><p><b>Student:</b> '+esc(st.student.first_name+' '+st.student.last_name)+'<br><b>Admission No.:</b> '+esc(st.student.admission_no)+'</p></div>'+st.terms.map(function(t){return'<div class="panel"><h3>'+esc(t.academic_year)+' • '+esc(t.term_name)+'</h3><p><b>Class:</b> '+esc(t.classroom_name||'—')+' • <b>Average:</b> '+esc(t.overallAverage==null?'—':t.overallAverage+'%')+'</p>'+table(t.subjects,[{key:'subject_name',label:'Subject'},{key:'percentage',label:'Final %'},{key:'grade'},{key:'remark'}])+'</div>'}).join('');E('printStudentStatement').onclick=function(){window.print()}}
};
E('timetable').onclick=async function(){var rows=await raw('/api/student/timetable');E('detail').innerHTML='<div class="panel"><h3>My Timetable</h3>'+table(rows,[{key:'day_of_week',label:'Day',render:function(r){return['','Mon','Tue','Wed','Thu','Fri'][r.day_of_week]}},{key:'start_time',label:'Start',render:function(r){return esc(String(r.start_time).slice(0,5))}},{key:'end_time',label:'End',render:function(r){return esc(String(r.end_time).slice(0,5))}},{key:'subject_name',label:'Subject'},{key:'room'}])+'</div>'};
E('announcements').onclick=function(){E('detail').innerHTML='<div class="panel"><h3>Announcements</h3>'+table(me.announcements,[{key:'title'},{key:'body'},{key:'published_at',label:'Published',render:function(r){return esc(r.published_at?new Date(r.published_at).toLocaleDateString():'')}}])+'</div>'};
boot();
})();
</script></body></html>`,'student');

