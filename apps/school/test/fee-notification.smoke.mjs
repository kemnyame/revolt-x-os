import test from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {feeActionScript} from '../dist/fee-ui.js';
import {requestLink,previewPayment} from '../dist/fee-actions.js';
import {parentFrontend} from '../dist/parent-ui.js';

const instruction={id:'request',student_id:'second',amount:'300.00',first_name:'Demo',last_name:'Child',admission_no:'S002',status:'open',note:'Term 2',testMode:true,preview:previewPayment(300,295)};
const flush=()=>new Promise(resolve=>setImmediate(resolve));

test('a GHS 300 simulation against GHS 295 projects GHS 5 credit independently on replay',()=>{
  for(let i=0;i<2;i++)assert.deepEqual(previewPayment(300,295),{applied:295,remaining:0,credit:5});
  assert.deepEqual(previewPayment(9.99,10.01),{applied:9.99,remaining:0.02,credit:0});
  assert.deepEqual(previewPayment(75,140,30),{applied:30,remaining:110,credit:45});
});
test('external notification links contain only the school and request key',()=>{
  const u=new URL(requestLink('https://school.example.org','test-school',instruction.id));
  assert.equal(u.pathname,'/parent');
  assert.deepEqual(Object.fromEntries(u.searchParams),{school:'test-school',payRequest:'request'});
});

function screen(search=''){
  const nodes={},calls=[],handlers={},navigation=[],students=[{id:'first',admission_no:'S001'}, {...instruction,id:'second'}];
  let tabClick;
  const E=id=>nodes[id]??={textContent:'',dataset:{},style:{},classList:{add(){},remove(){}},
    querySelector(selector){return {addEventListener(type,fn){if(selector==='.tabs'&&type==='click')tabClick=fn}}},
    scrollIntoView(){},click(){
      const result=this.onclick();
      if(id.startsWith('tab')&&tabClick)tabClick({target:{closest:()=>this}});
      return result;
    }};
  const ctx={document:{body:{dataset:{}},getElementById:E,addEventListener(k,f){handlers[k]=f}},
    window:{addEventListener(){},location:{assign(url){navigation.push(url)}}},
    location:{search,href:'https://school.example.org/parent'+search},
    history:{replaceState(){}},sessionStorage:{getItem:()=> 'signed-in',setItem(){},removeItem(){}},
    console,URL,URLSearchParams,setTimeout(){},schoolFromLocation:()=>'test-school',
    fetch:async(path,opt)=>({ok:true,json:async()=>{
      if(path.endsWith('/me'))return {guardian:{},students,school:{school_name:'School'},modules:['school.core','school.students','school.parent_portal','school.fees','school.payments','school.attendance']};
      if(path.endsWith('/payment-requests/request'))return instruction;
      if(path.endsWith('/dashboard'))return {student:students[path.includes('second')?1:0],homework:[],fees:{outstanding:295},attendance:{}};
      if(path.endsWith('/alerts'))return {alerts:[{id:'a',payment:instruction},{id:'r',receipt_student_id:'second'}],unread:2};
      if(path.endsWith('/fees'))return {items:[],payments:[],credit:0,testMode:true,testCheckouts:[]};
      if(path.endsWith('/payment-requests'))return [instruction];
      if(path.endsWith('/payment-intents')){calls.push(JSON.parse(opt.body));return {authorization_url:'https://checkout.paystack.com/code',reference:'ref'}}
      throw Error('Unexpected call '+path);
    }})};
  runInNewContext(parentFrontend.slice(parentFrontend.indexOf('var token=sessionStorage'),parentFrontend.lastIndexOf('boot();')),ctx);
  return {ctx,E,calls,navigation,handlers};
}

test('opening a message selects the linked child without creating a payment. One MoMo tap uses the exact request',async()=>{
  const {ctx,E,calls,navigation,handlers}=screen('?school=test-school&payRequest=request');
  await ctx.boot();await flush();
  assert.equal(ctx.currentStudent,'second');assert.equal(calls.length,0);
  assert.match(E('quickPay').innerHTML,/S002/);
  assert.match(ctx.location.search,/payRequest=request/);
  await E('tabAlerts').click();
  assert.equal(E('quickPay').innerHTML,'');
  assert.match(E('detail').innerHTML,/View statement/);
  const tag=E('detail').innerHTML.match(/<button[^>]+data-rx-method="mobile_money"[^>]*>/)[0],dataset={};
  for(const [,k,v] of tag.matchAll(/data-([a-z-]+)="([^"]*)"/g))dataset[k.replace(/-(.)/g,(_,x)=>x.toUpperCase())]=v;
  const btn={dataset,closest:()=>({querySelector:()=>({}),querySelectorAll:()=>[btn]})};
  assert.match(E('detail').innerHTML,/<article data-rx-notice/);
  const subject={preventDefault(){},target:{closest:s=>s.includes('[data-rx-notice]')?{querySelector:k=>k.includes('mobile_money')?btn:null}:null}};
  const direct={preventDefault(){},target:{closest:s=>s.includes('method')?btn:null}};
  await Promise.all([handlers.click(subject),handlers.click(direct)]);
  assert.deepEqual(calls,[{studentId:'second',paymentRequestId:'request',amount:300,method:'mobile_money'}]);
  assert.deepEqual(navigation,['https://checkout.paystack.com/code']);
});
test('inactive instructions have no payment buttons and text is escaped',()=>{
  const ctx={esc:s=>String(s).replaceAll('<','&lt;')};runInNewContext(feeActionScript,ctx);
  for(const status of ['paid','cancelled','expired','balance_changed']){
    const html=ctx.rxRequestCard({...instruction,status,note:'<b>untrusted</b>'});
    assert.doesNotMatch(html,/data-rx-method|<b>untrusted/);
    assert.match(html,/View statement/);
  }
});
