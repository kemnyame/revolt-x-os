import test from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext,Script} from 'node:vm';
import {workspaceScript} from '../dist/workspace.js';
import {schoolDesignCss,schoolDesignScript,schoolDesignVersion} from '../dist/school-design.js';
import {schoolAppScript,schoolFrontend} from '../dist/ui.js';
import {teacherFrontend} from '../dist/teacher-ui.js';
import {parentFrontend} from '../dist/parent-ui.js';
import {studentFrontend} from '../dist/student-ui.js';
import {admissionsFrontend} from '../dist/admissions-ui.js';
import {loginFrontend,adminLoginFrontend} from '../dist/login-ui.js';
import {mobileExperienceCss,mobileExperienceScript} from '../dist/mobile-experience.js';

const ctx={esc:value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')};
runInNewContext(workspaceScript,ctx);
const rows=[{present:4,absent:1,late:2,excused:0,unmarked:5},{present:2,absent:0,late:1,excused:1,unmarked:0}];
const data={students:16,staff_users:7,classes:2,subjects:5,fees_billed:600,payments_received:125.25,present_today:6,absent_today:1,attendanceByClass:rows,activeTerm:{name:'Spring <term>'}};

test('dashboard keeps attendance categories separate and reports billed and collected amounts',()=>{
  const html=ctx.wsDashboard(data,false,'<admin>',[['students','Student records']]);
  assert.match(html,/<strong>11<\/strong><span>Marked/);
  assert.match(html,/Absent<strong>1/);
  assert.match(html,/Unmarked<strong>5/);
  assert.match(html,/Late<strong>3/);
  assert.match(html,/20.9% of billed fees received/);
  assert.match(html,/125.25/);
  assert.match(html,/600.00/);
  assert.match(html,/href="#ws-register"/);
  assert.match(html,/data-dashboard-page="students"/);
  assert.doesNotMatch(html,/<term>|<admin>|NaN/);
});

test('empty and unavailable dashboard totals have distinct states',()=>{
  const empty=ctx.wsDashboard({...data,fees_billed:0,payments_received:0,attendanceByClass:[],present_today:0,absent_today:0},false,'',[]);
  assert.match(empty,/No fees billed/);
  assert.match(empty,/No attendance recorded/);
  assert.doesNotMatch(empty,/NaN|Infinity|ws-register/);
  const failed=ctx.wsDashboard({...data,loadError:'unavailable'},false,'',[]);
  assert.match(failed,/Fee totals are unavailable/);
  assert.match(failed,/Attendance is unavailable/);
  assert.doesNotMatch(failed,/GHS|125.25|<strong>0</);
});

test('teacher dashboard omits financial information and only uses assigned actions',()=>{
  const html=ctx.wsDashboard({...data,assignedClasses:2,pendingAssessments:3,absentToday:1,presentToday:6},true,'Sam',[['homework','Homework']]);
  assert.match(html,/Teaching activity/);
  assert.match(html,/Pending assessment scores<strong class="ws-pending">3/);
  assert.match(html,/data-dashboard-page="homework"/);
  assert.doesNotMatch(html,/GHS|Fee collection|data-dashboard-page="finance"/);
});

test('the grouped menu keeps only permitted modules, including future modules, once each',()=>{
  const html=ctx.schoolMenu([['core','School'],['dashboard','Home',''],['payroll','Payroll',''],['extra','<Custom>',''],['reports','Reports','']]);
  assert.equal((html.match(/data-p=/g)||[]).length,4);
  assert.match(html,/Academic records/);
  assert.match(html,/&lt;Custom>/);
  assert.doesNotMatch(html,/data-p="finance"|Fees &amp; services|data-p="core"|data-p="staff"/);
});

test('all browser portals use the shared theme and existing sign-in and payment controls',()=>{
  for(const html of [schoolFrontend,teacherFrontend,loginFrontend,adminLoginFrontend,admissionsFrontend,parentFrontend,studentFrontend]){
    assert.ok(html.includes('/school-design.css?v='+schoolDesignVersion));
    for(const match of html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi))new Script(match[1]);
  }
  for(const script of [schoolAppScript,schoolDesignScript,mobileExperienceScript])new Script(script);
  for(const sheet of [schoolDesignCss,mobileExperienceCss])assert.match(sheet,/--campus:url\("data:image\/svg\+xml/);
  assert.match(schoolDesignCss,/\.ws-figures/);
  assert.match(loginFrontend,/id="staffId"/);
  assert.match(adminLoginFrontend,/id="email"/);
  assert.match(parentFrontend,/id="wsOpenFees"/);
  assert.match(parentFrontend,/id="wsAlertLink"/);
  assert.match(parentFrontend,/data-rx-notice/);
});

test('admissions asks for a school before collecting student details and retains the verified school',async()=>{
  const js=admissionsFrontend.split('<script>').at(-1).split('</script>')[0];
  async function open(search){
    const nodes={},calls=[];
    const ctx={URLSearchParams,location:{search},document:{getElementById:id=>nodes[id]??={hidden:true}},
      fetch:async path=>{calls.push(path);return {ok:true,json:async()=>({school:{tenant_slug:'demo',school_name:'Demo'},grades:[{code:'A',name:'Test grade'}]})}}};
    runInNewContext(js,ctx);
    await new Promise(resolve=>setImmediate(resolve));
    return {nodes,calls};
  }
  const start=await open('');
  assert.equal(start.nodes.admissionSchool.hidden,false);
  assert.equal(start.calls.length,0);
  assert.match(admissionsFrontend,/data-connect-target="admissions"/);
  assert.match(admissionsFrontend,/id="admissionForms" class="grid" hidden/);
  const school=await open('?school=demo');
  assert.equal(school.nodes.admissionForms.hidden,false);
  assert.equal(school.nodes.entryParent.href,'/parent?school=demo');
  assert.equal(school.nodes.entryStaff.href,'/s/demo/login');
  assert.match(school.nodes.grade.innerHTML,/Test grade/);
});
