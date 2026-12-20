import {test} from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {readFileSync} from 'node:fs';
import {z} from 'zod';
import {schoolTenantDocument} from '../dist/tenant-ui.js';
import {appearanceOf,choices} from '../dist/appearance.js';
import {isProfileImage} from '../dist/profile-photo.js';
import {personalScript} from '../dist/personal-ui.js';
import {workspaceScript} from '../dist/workspace.js';
import {feeActionScript} from '../dist/fee-ui.js';
import {guardianRequests} from '../dist/fee-actions.js';
import {schoolAppScript} from '../dist/ui.js';
import {teacherFrontend} from '../dist/teacher-ui.js';
import {mobileExperienceScript} from '../dist/mobile-experience.js';

const src=readFileSync(new URL('../dist/server.js',import.meta.url),'utf8');
const appearance={font:'manrope',accent:'jade',navigation:'light',spacing:'compact',corners:'square'};
const picture='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
function handlers(role='school_admin'){
 const routes={},queries=[];
 const register=(path,fn)=>{routes[path]=fn};
 const db={query:async(sql,args)=>{queries.push([sql,args]);return {rows:[]}}};
 const env={app:{get(){},patch:register,put:register},choices,z,db,config:{},audit:async()=>{},
   authorize:async()=>({role,core:{organisation_id:'school',id:'self'}}),
   guardianAuth:async()=>({guardian_id:'guardian',organisation_id:'school'}),
   studentAuth:async()=>({student_id:'student',organisation_id:'school'}),
   one:async(_,sql,args)=>{queries.push([sql,args]);return {appearance:JSON.parse(args[0])}},
   isProfileImage,fail:(status,msg)=>Object.assign(new Error(msg),{status})};
 runInNewContext(src.slice(src.indexOf("app.put('/api/school/appearance'"),src.indexOf("app.patch('/api/school/promotion-settings'")),env);
 return {routes,queries};
}
test('school choices are validated and only school administrators may publish them',async()=>{
 for(const role of ['teacher','accountant','registrar']){
   const {routes,queries}=handlers(role);
   await assert.rejects(routes['/api/school/appearance']({body:appearance}),/administrator/);
   assert.equal(queries.length,0);
 }
 const {routes,queries}=handlers();
 for(const invalid of [{font:'url(private)'},{accent:'anything'},{organisation_id:'elsewhere'}]){
   await assert.rejects(routes['/api/school/appearance']({body:{...appearance,...invalid}}));
 }
 assert.equal(queries.length,0);
 const result=await routes['/api/school/appearance']({body:appearance});
 assert.deepEqual(result.appearance,appearance);
 assert.equal(queries[0][1][1],'school');assert.match(queries[0][0],/jsonb_set/);
});
test('school documents include only allowlisted public theme settings',()=>{
 const tenant={tenant_slug:'school',school_name:'Demo',settings:{appearance,secret:'private'}};
 const html=schoolTenantDocument('<html lang="en"><body></body></html>',tenant);
 for(const [key,val] of Object.entries(appearance))assert.ok(html.includes('data-ui-'+key+'="'+val+'"'));
 assert.doesNotMatch(html,/private|secret/);
 assert.equal(appearanceOf({font:'" onload="x'}).font,'dm-sans');
});
test('personal profile changes are strictly photo only on every portal',async()=>{
 for(const [path,id] of [['/api/me/profile','self'],['/api/parent/me/photo','guardian'],['/api/student/me/photo','student']]){
  const {queries,routes}=handlers('teacher');
  for(const body of [{firstName:'Other'},{email:'other@example.test',profilePhotoData:picture},{profilePhotoData:null},{profilePhotoData:''},
   {id:'other',profilePhotoData:picture},{role:'school_admin'},{profilePhotoData:'data:image/png;base64,SGVsbG8='},{profilePhotoData:'data:image/svg+xml;base64,eA=='}]){
     await assert.rejects(routes[path]({body}));
  }
  assert.equal(queries.length,0);
  await routes[path]({body:{profilePhotoData:picture}});
  assert.equal(queries.length,1);
  for(const val of [id,'school',picture])assert.ok(queries[0][1].includes(val));
 }
});
test('read-only profiles retain the photo control, and mobile and desktop no longer submit account fields',()=>{
 const env={esc:String};runInNewContext(personalScript,env);
 const html=env.personalCard({firstName:'Staff',email:'test@example.org'},picture);
 assert.match(html,/test@example.org/);assert.match(html,/type="file"/);
 assert.equal(html.match(/<input/g).length,1);
 for(const source of [schoolAppScript,teacherFrontend,mobileExperienceScript]){
   assert.doesNotMatch(source,/teacherProfileFirst|myFirstName|mProfileFirst|removeMyPhoto/);
   assert.match(source,/profilePhotoData:selected/);
 }
});
test('daily collections use actual daily values and are omitted without data',()=>{
 const env={esc:String};runInNewContext(workspaceScript,env);
 const html=env.wsTrend(Array.from({length:30},(_,i)=>({day:'2026-11-'+String(i+1).padStart(2,'0'),amount:'5.15'})));
 assert.match(html,/36\.05/);assert.match(html,/154\.50/);assert.match(html,/Explore daily receipts/);
 assert.equal(env.wsTrend(null),'');
});
test('an adjusted MoMo amount is sent for the linked student and request on both clients',async()=>{
 for(const mobile of [true,false]){
   const sent=[],events={},ctx={URL,esc:String,sessionStorage:{setItem(){}},document:{addEventListener:(k,v)=>{events[k]=v}},window:{addEventListener(){},location:{assign(){}}}};
   runInNewContext(feeActionScript,ctx);
   ctx.rxConnectPayments(async body=>{sent.push(JSON.parse(JSON.stringify(body)));return {authorization_url:'https://checkout.paystack.com/test'}},()=>{},assert.fail,mobile);
   const button={dataset:{rxStudent:'student',rxFee:'fee',rxRequest:'req',rxMethod:'mobile_money',rxAmount:'220.00',verb:'Pay with MoMo'},closest:()=>card};
   const field={value:'220.01',dataset:{applied:'220'},closest:()=>card,setAttribute(){},focus(){}},error={},hint={};
   const card={querySelector:s=>({'.rx-error':error,'.rx-after':hint,'.rx-pay':button,'[data-rx-input]':field}[s]),querySelectorAll:()=>[button]};
   const click=()=>events.click({target:{closest:s=>s.includes('method')?button:null},preventDefault(){}});
   for(const invalid of ['','0','-1','12.005','220.01','1e2','Infinity']){
     field.value=invalid;await click();assert.equal(sent.length,0);
   }
   field.value='125.55';await click();
   assert.match(hint.textContent,/94.45/);
   assert.deepEqual(sent,[{studentId:'student',amount:125.55,method:'mobile_money',studentFeeId:'fee',paymentRequestId:'req',...(mobile?{mobile:true}:{})}]);
 }
});
test('fee cards show only the unpaid request or lower current fee balance',async()=>{
 const rows=[{status:'open',student_fee_id:'fee',amount:'300',received:'80',total:'295',selected:'250'},
             {status:'open',student_fee_id:'fee',amount:'300',received:'80',total:'295',selected:'75.25'},
             {status:'open',amount:'300',received:'80',total:'215'},
             {status:'paid',amount:'300',received:'300',total:'80'}];
 const cards=await guardianRequests({query:async()=>({rows})},{organisation_id:'org',guardian_id:'guardian'},true);
 assert.deepEqual(cards.map(x=>x.payable),[220,75.25,220,0]);
 assert.equal(cards[2].preview.credit,5);
 const env={esc:String};runInNewContext(feeActionScript,env);
 assert.match(env.rxRequestCard(cards[1]),/value="75.25"/);
 assert.doesNotMatch(env.rxRequestCard(cards[3]),/data-rx-input/);
});
