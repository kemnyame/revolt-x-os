import { cents, classKey, periodAllocations, periodFeeActivity, periodKey, periodStats, rate, shiftPeriod, sum, schoolKey } from './model.js';
import type { AmountLine, DailyReport, DailySummary, Index, Period, Source, SourceSheet, Value, ExportSelection } from './model.js';
import { reportStyles } from './styles.js';
export interface ReportAccess {
  index():Promise<Index>; day(date:string,source:Source):Promise<DailyReport>;
  add?(file:File):Promise<{date:string;alreadySaved:boolean}>;
  saveCopy?():void;
  excel?(selection:ExportSelection):Promise<void>;
  preview?(files:File[]):Promise<void>;
  leavePreview?():Promise<void>;
  hideExports?:boolean;
  workbookOnly?:boolean;
}
const h = (v:unknown) => String(v ?? '').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const fmt = (n:Value, digits=0) => n == null ? '—' : n.toLocaleString('en-GH',{minimumFractionDigits:digits,maximumFractionDigits:digits});
const prettyDate = (date:string,period:Period='day',short=false) => new Intl.DateTimeFormat('en-GB',
  {timeZone:'UTC',year:short && period!=='year' ? undefined : 'numeric',month:period==='year' ? undefined : (short?'short':'long'),
    day:period==='day' ? 'numeric' : undefined}).format(new Date(date+'T00:00:00Z'));
const signed = (n:number,digits:number) => (n>0?'+':'') + fmt(n,digits);
const empty = (text:string) => '<p class="empty">'+h(text)+'</p>';
const moneyNum = (n:Value) => fmt(n,2);
const percent = (n:Value) => n === null ? '—' : fmt(n,1)+'%';
const dayISO = () => new Date().toISOString().slice(0,10);
function table(head:string[],rows:(string|number)[][],numeric:number[]=[]):string {
  if (!rows.length) return empty('No entries recorded.');
  const cell = (tag:string,value:unknown,i:number) => '<'+tag+(numeric.includes(i)?' class="num"':'')+'>'+h(value)+'</'+tag+'>';
  return '<div class="scroller"><table><thead><tr>'+head.map((v,i)=>cell('th',v,i)).join('')+'</tr></thead><tbody>'+
    rows.map(row=>'<tr>'+row.map((v,i)=>cell('td',v,i)).join('')+'</tr>').join('')+'</tbody></table></div>';
}
function amountTable(lines:AmountLine[],unit:string) {
  return table(['Item',unit],lines.map(l=>[l.label,moneyNum(l.amount)]),[1]);
}
function grid(sheet:SourceSheet, formulas:boolean) {
  const addresses = Object.keys(sheet.cells);
  const lastCol = Math.max(1,...addresses.map(a=>a.charCodeAt(0)-64));
  const lastRow = Math.max(1,...addresses.map(a=>Number(a.slice(1))));
  const cols = Array.from({length:lastCol},(_,i)=>String.fromCharCode(65+i));
  const rows = Array.from({length:lastRow},(_,i)=>'<tr><th scope="row">'+(i+1)+'</th>'+cols.map(c=>{
    const cell=sheet.cells[c+(i+1)];
    return '<td>'+h(cell?.v)+(formulas && cell?.f ? '<span>='+h(cell.f)+'</span>' : '')+'</td>';
  }).join('')+'</tr>');
  return '<div class="sheet-grid" tabindex="0" aria-label="'+h(sheet.name)+'"><table><thead><tr><th></th>'+cols.map(c=>'<th>'+c+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div>';
}
export async function openLive(root:HTMLElement, request:(url:string,opts?:any)=>Promise<any>, options:{canImport:boolean;canExport:boolean;download:(url:string,name:string)=>Promise<void>}) {
  const base='/api/finance/daily-returns';
  const adapter:ReportAccess={
    index:()=>request(base),day:(date,source)=>request(base+'/'+date+'?source='+source),hideExports:!options.canExport
  };
  if(options.canExport)adapter.excel=selection=>options.download(base+'/export.xlsx?'+new URLSearchParams({...selection}),'School_Report_'+periodKey(selection.anchor,selection.period)+'.xlsx');
  adapter.preview=async files=>{
    const tools=await import('./spreadsheet-tools.js'), archive:DailyReport[]=[];
    const add=async(file:File)=>{
      const report=await tools.previewFile(file);
      if(archive.length && schoolKey(report.school)!==schoolKey(archive[0]!.school))throw Error('Choose workbooks from one school for this preview.');
      const match=archive.find(d=>d.date===report.date);
      if(match && JSON.stringify(match.sheets)!==JSON.stringify(report.sheets))throw Error('A different report for this day is already open.');
      if(!match)archive.push(report);
      return {date:report.date,alreadySaved:!!match};
    };
    for(const file of files)await add(file);
    if(!archive.length)return;
    const privateIndex=await adapter.index();
    const local:ReportAccess={
      index:async()=>({school:archive[0]!.school,currency:privateIndex.currency,workbook:archive.map(d=>d.summary),schoolRecords:[]}),
      day:async date=>archive.find(d=>d.date===date)!,add,workbookOnly:true,hideExports:!options.canExport,
      leavePreview:()=>mountReport(root,adapter)
    };
    if(options.canExport)local.excel=async selection=>{
        const days=archive.filter(d=>periodKey(d.date,selection.period)===periodKey(selection.anchor,selection.period));
        const bytes=await tools.exportWorkbook(archive[0]!.school,privateIndex.currency,selection,days,archive.map(d=>d.summary));
        downloadFile('School_Report_'+periodKey(selection.anchor,selection.period)+'.xlsx',new Blob([new Uint8Array(bytes as ArrayBuffer)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
    };
    await mountReport(root,local);
  };
  if(options.canImport) adapter.add=async(file:File)=>{
    if(file.size>2*1024*1024)throw Error('Choose an Excel workbook of up to 2 MB.');
    const bytes = new Uint8Array(await file.arrayBuffer());
    let binary=''; for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return request(base+'/import',{method:'POST',silent:true,body:JSON.stringify({filename:file.name,content:btoa(binary)})});
  };
  await mountReport(root,adapter);
}
export async function mountReport(root:HTMLElement, api:ReportAccess) {
  let index=await api.index(), source:Source=index.schoolRecords.length || !index.workbook.length&&!api.workbookOnly&&!api.saveCopy ? 'school':'workbook';
  const rows = () => source==='workbook'?index.workbook:index.schoolRecords;
  const latest = () => rows().map(r=>r.date).sort().at(-1) || dayISO();
  let anchor=latest(),period:Period='day',custom=false,compare='',detailDate='',tab='classes',search='',showFormulas=false;
  let seq=0,detail:DailyReport|undefined,detailKey='',busy=false,message='',bad=false;
  const cash = (n:Value) => n===null?'—':index.currency+' '+moneyNum(n);
  const el = <T extends HTMLElement=HTMLElement>(name:string) => root.querySelector<T>('[data-dr="'+name+'"]');
  const hook = (name:string,fn:(e:Event)=>void,event='click') => el(name)?.addEventListener(event,fn);
  const prior = () => custom&&compare ? compare : shiftPeriod(anchor,period,-1);
  const option = (v:string,label:string,current:string) => '<option value="'+h(v)+'"'+(v===current?' selected':'')+'>'+h(label)+'</option>';
  const periodInput = (name:string,date:string) => '<input data-dr="'+name+'" type="'+(period==='year'?'number':period==='month'?'month':'date')+'" '+
    (period==='year'?'min="1900" max="2200" ':'')+'value="'+periodKey(date,period)+'">';
  const inputDate = (v:string) => {
    const d=period==='day'?v:period==='month'?v+'-01':v+'-01-01';
    const t=new Date(d+'T00:00:00Z');
    return /^(\d{4})-\d{2}-\d{2}$/.test(d)&&d>='1900'&&d<'2201'&&Number.isFinite(t.valueOf())&&t.toISOString().slice(0,10)===d ? d:null;
  };
  function say(m:string,isBad=false){message=m;bad=isBad;const n=el('status');if(n){n.className='notice '+(isBad?'error':'');n.textContent=m;}}
  function draw() {
    const selected=periodStats(rows(),anchor,period), prev=periodStats(rows(),prior(),period);
    if(!selected.dates.includes(detailDate))detailDate=selected.dates[0] || '';
    const btn=(p:Period,label:string)=>'<button type="button" data-period="'+p+'" aria-pressed="'+(period===p)+'">'+label+'</button>';
    const fromFile = source === 'workbook';
    const currentDays=rows().filter(d=>periodKey(d.date,period)===periodKey(anchor,period));
    const allocations=periodAllocations(currentDays), feeActivity=periodFeeActivity(currentDays);
    const allocationPanel=allocations.length?'<section class="card"><h2>'+ (fromFile?'Cash allocations in workbook':'Workbook cash allocation')+'</h2>'+
      '<p class="fine">'+(fromFile?'Amounts from the daily worksheets in this period.':'Calculated from general school fees received in cash. Each transport line represents one route in the workbook formula.')+'</p>'+
      amountTable([...allocations,{label:'Allocation subtotal',amount:sum(allocations.map(a=>a.amount))}],index.currency)+'</section>':'';
    const feePanel=feeActivity.length?'<section class="card"><h2>School fee activity</h2><p class="fine">'+h(prettyDate(anchor,period))+' · '+h(index.currency)+
      '</p>'+table(['Category','Billed','Collected','Of which cash'],feeActivity.map(r=>[r.label,moneyNum(r.billed),moneyNum(r.collected),moneyNum(r.cash)]),[1,2,3])+'</section>':'';
    const denom = fromFile?(period==='day'?'pupils':'pupil-days'):'marked entries';
    const tile=(label:string,value:string,caption:string)=>'<div class="kpi"><span class="metric-label">'+h(label)+'</span><strong class="big">'+h(value)+'</strong><span class="muted">'+h(caption)+'</span></div>';
    const scope=prettyDate(anchor,period),before=prettyDate(prior(),period);
    const coverage=(n:number)=>n+' recorded '+(n===1?'day':'days');
    const completeBankSplit=selected.count>0 && rows().filter(x=>periodKey(x.date,period)===periodKey(anchor,period)).every(x=>x.toBank!==null && x.banked!==null);
    const bankDifference=completeBankSplit ? cents(selected.total.toBank!-selected.total.banked!) : null;
    const kpis=tile('Fees collected',cash(selected.total.fees),selected.total.payments===null?'No payment records':fmt(selected.total.payments)+' payment entries')+
      tile('Attendance',percent(selected.attendance),selected.attendance===null?'No attendance figures':fmt(selected.total.attendancePresent)+' of '+fmt(selected.total.attendanceBase)+' '+denom)+
      (fromFile?tile('Cash to bank',cash(selected.total.toBank),'Daily cash plus other receipts'):tile('New admissions',fmt(selected.total.admissions),'By recorded admission date'))+
      (fromFile?tile('Banking difference',cash(bankDifference),selected.total.banked===null?'Bank split unavailable':cash(selected.total.banked)+' assigned to banks'):tile('Fees billed',cash(selected.total.billed),'By bill issue date'));
    const measures:[string,Value,Value,'cash'|'count'|'rate',number,number][]=[
      ['Fee collections',selected.total.fees,prev.total.fees,'cash',selected.coverage.fees,prev.coverage.fees],
      ['Payment entries',selected.total.payments,prev.total.payments,'count',selected.coverage.payments,prev.coverage.payments],
      ['Attendance rate',selected.attendance,prev.attendance,'rate',selected.coverage.attendanceBase,prev.coverage.attendanceBase],
      [period==='day'?'Pupils present':'Pupil attendances',selected.total.present,prev.total.present,'count',selected.coverage.present,prev.coverage.present],
      [fromFile?'New admissions in workbook':'New admissions',selected.total.admissions,prev.total.admissions,'count',selected.coverage.admissions,prev.coverage.admissions],
    ];
    for(const [key,label,unit] of [
      ['billed','Fees billed','cash'],['applications','Applications received','count'],['activities','Recorded school activities','count'],
      ['schoolAdmissions','New admissions in school records','count']
    ] as const)if(selected.total[key]!==null||prev.total[key]!==null)
      measures.push([label,selected.total[key],prev.total[key],unit,selected.coverage[key],prev.coverage[key]]);
    if(fromFile){
      measures.push(['Daily class cash',selected.total.dailyCash,prev.total.dailyCash,'cash',selected.coverage.dailyCash,prev.coverage.dailyCash],
        ['Other cash',selected.total.other,prev.total.other,'cash',selected.coverage.other,prev.coverage.other],
        ['Cash to bank',selected.total.toBank,prev.total.toBank,'cash',selected.coverage.toBank,prev.coverage.toBank],
        ['Bank split recorded',selected.total.banked,prev.total.banked,'cash',selected.coverage.banked,prev.coverage.banked]);
    }
    measures.push(['Average fees per recorded fee day',selected.averageFees,prev.averageFees,'cash',selected.coverage.fees,prev.coverage.fees]);
    const comparison = measures.map(([name,c,p,kind,cc,pc])=>{
      const val = (n:Value) => n===null?'No record':kind==='rate'?percent(n):kind==='cash'?moneyNum(n):fmt(n);
      const change=c!==null&&p!==null?cents(c-p):null;
      const pct=c!==null&&p!==null&&p!==0&&kind!=='rate'?signed((c-p)/Math.abs(p)*100,1)+'%':'—';
      return [name,val(c),val(p),change===null?'—':kind==='rate'?signed(change,1)+' pp':signed(change,kind==='cash'?2:0),pct,
        period==='day'?'':cc+' / '+pc];
    });
    if(period==='day')comparison.forEach(r=>r.pop());
    const heads=['Measure',scope,before,'Change','Change %'];if(period!=='day')heads.push('Days, current / prior');
    const last=Array.from({length:period==='year'?5:7},(_,i)=>i);
    const buckets=last.map((_,i)=>{const d=shiftPeriod(anchor,period,i-last.length+1),x=periodStats(rows(),d,period);return{date:d,fees:x.total.fees}});
    const maximum=Math.max(...buckets.map(x=>x.fees ?? 0),1);
    const chart=buckets.map(x=>'<div class="plotcol" title="'+h(prettyDate(x.date,period)+' · '+(x.fees===null?'No record':cash(x.fees)))+'"><span class="plotval">'+
      (x.fees===null?'—':h(fmt(x.fees,Number.isInteger(x.fees)?0:2)))+'</span><div class="plotarea">'+(x.fees===null?'<span class="nobar"></span>':'<span class="plotbar" style="height:'+Math.max(0,100*x.fees/maximum)+'%"></span>')+'</div><span class="plotdate">'+h(prettyDate(x.date,period,true))+'</span></div>').join('');
    root.innerHTML='<style>'+reportStyles+'</style><article class="dr"><header class="mast"><div><div class="brand">Revolt School &nbsp;/&nbsp; Reporting</div><h1>Daily school report</h1><p>'+h(index.school)+'</p></div>'+
      '<div class="actions noprint">'+(api.leavePreview?'<button data-dr="leave">Back to school records</button>':'')+
      (api.excel&&selected.count?'<button class="mainbtn" data-dr="excel">Download Excel</button>':'')+
      (api.preview?'<label class="upload">Preview workbook<input class="sr" data-dr="preview" type="file" accept=".xlsx" multiple></label>':'')+(api.add?'<label class="upload">Add daily workbook<input class="sr" data-dr="file" type="file" accept=".xlsx" multiple></label>':'')+
      (api.saveCopy?'<button data-dr="save" class="mainbtn">Save report copy</button>':'')+(!api.hideExports?'<button data-dr="print">Print / Save PDF</button>':'')+'</div></header>'+
      '<div class="controls noprint">'+(!api.saveCopy&&!api.workbookOnly?'<label class="ctrl">Data source<select data-dr="source">'+option('workbook','Excel daily returns',source)+option('school','School records',source)+'</select></label>':'')+
      '<div class="periods" aria-label="Reporting period">'+btn('day','Day')+btn('month','Month')+btn('year','Year')+'</div>'+
      '<label class="ctrl">Report '+period+periodInput('anchor',anchor)+'</label><label class="ctrl">Compare with<select data-dr="compareMode">'+option('previous','Previous calendar '+period,custom?'custom':'previous')+option('custom','Choose a '+period,custom?'custom':'previous')+'</select></label>'+
      (custom?'<label class="ctrl">Comparison '+period+periodInput('compare',prior())+'</label>':'')+'</div>'+
      '<p class="coverage"><b>'+h(scope)+'</b> · '+coverage(selected.count)+' &nbsp;|&nbsp; '+h(before)+' · '+coverage(prev.count)+' &nbsp;|&nbsp; '+(api.leavePreview?'Private workbook preview · processed in this browser':fromFile?'Excel daily returns':'School records')+'</p>'+
      '<p class="notice '+(bad?'error':'')+'" role="status" data-dr="status">'+h(message)+'</p>'+
      (!selected.count?empty(fromFile?'No workbook is recorded for this period. Choose another date or add a daily workbook.':'No school records were found for this period.'):'')+
      '<div class="kpis">'+kpis+'</div>'+(feePanel||allocationPanel?'<div class="split">'+feePanel+allocationPanel+'</div>':'')+'<div class="split"><section class="card"><div class="heading"><div><h2>Fee collection trend</h2><p class="small">'+h(index.currency)+' by '+period+' · a dash means no record</p></div></div><div class="plots">'+chart+'</div></section>'+
      '<section class="card"><h2>'+ (period==='day'?'Collections by class':'Highest collection days')+'</h2><p class="small">'+(period==='day'?'From the selected day’s fee entries.':'Up to five recorded days in this period.')+'</p><div data-dr="ranking">'+(period==='day'?'':ranking(rows().filter(x=>selected.dates.includes(x.date)&&x.fees!==null).map(x=>[prettyDate(x.date,'day',true),x.fees!])) )+'</div></section></div>'+
      '<section class="card"><div class="heading"><div><h2>Period comparison</h2><p class="small">Amounts in '+h(index.currency)+'. Attendance changes are in percentage points (pp).</p></div></div>'+
      (!prev.count?'<p class="notice">No records for '+h(before)+'. Changes will appear when that period has records.</p>':'')+
      (period!=='day'?'<p class="fine">Totals cover the recorded days shown for each measure. Attendance is weighted by the number of pupil records.</p>':'')+
      table(heads,comparison,heads.map((_,i)=>i).slice(1))+'</section>'+
      '<section class="card"><div class="heading"><div><h2>Daily detail</h2><p class="small">'+(detailDate?h(prettyDate(detailDate)):'No day selected')+'</p></div>'+
      (selected.count?'<div class="actions noprint"><label class="ctrl">Recorded day<select data-dr="detailDate">'+selected.dates.map(d=>option(d,prettyDate(d),detailDate)).join('')+'</select></label>'+(!api.hideExports?'<button data-dr="csv">Export daily CSV</button>':'')+'</div>':'')+'</div><div data-dr="details">'+(detailDate?'<p class="muted">Loading the daily entries…</p>':empty('No daily detail for this period.'))+'</div></section></article>';
    root.querySelectorAll<HTMLButtonElement>('[data-period]').forEach(b=>b.onclick=()=>{period=b.dataset.period as Period;compare='';custom=false;draw()});
    hook('anchor',()=>{const v=inputDate(el<HTMLInputElement>('anchor')!.value);if(v){anchor=v;draw()}},'change');
    hook('compareMode',()=>{custom=el<HTMLSelectElement>('compareMode')!.value==='custom';compare=shiftPeriod(anchor,period,-1);draw()},'change');
    hook('compare',()=>{const v=inputDate(el<HTMLInputElement>('compare')!.value);if(v){compare=v;draw()}},'change');
    hook('source',()=>{source=el<HTMLSelectElement>('source')!.value as Source;anchor=latest();detailDate='';tab='classes';search='';message='';draw()},'change');
    hook('detailDate',()=>{detailDate=el<HTMLSelectElement>('detailDate')!.value;search='';draw()},'change');
    hook('file',async(e)=>{const input=e.target as HTMLInputElement;if(!input.files || !api.add || busy)return;
      busy=true;input.disabled=true;const files=Array.from(input.files);let n=0,last='',duplicates=0;const errors:string[]=[];
      for(const f of files){try{const v=await api.add(f);last=v.date;if(v.alreadySaved)duplicates++;else n++}catch(e){errors.push(f.name+' — '+(e as Error).message)}}
      try{index=await api.index();if(last){source='workbook';anchor=last;detailDate=last;detailKey='';}message=[n+' workbook(s) added',duplicates?duplicates+' already recorded':'',...errors].filter(Boolean).join('. ');bad=!!errors.length;draw();}
      catch(e){say((e as Error).message,true)}finally{busy=false;input.disabled=false;}
    },'change');
    hook('excel',async()=>{const button=el<HTMLButtonElement>('excel');if(!button||!api.excel)return;button.disabled=true;button.textContent='Preparing Excel…';try{await api.excel({anchor,prior:prior(),period,source});}catch(e){say((e as Error).message,true)}finally{button.disabled=false;button.textContent='Download Excel'}});
    hook('preview',async e=>{const input=e.target as HTMLInputElement;if(!api.preview||!input.files?.length)return;try{await api.preview(Array.from(input.files));}catch(e){say((e as Error).message,true);input.value=''}},'change');
    hook('leave',()=>{api.leavePreview?.().catch(e=>say(e.message,true))});
    hook('save',()=>api.saveCopy?.());
    hook('print',()=>window.print());
    hook('csv',()=>{if(detail && detailKey===source+'/'+detailDate)exportDay(detail,index.currency);});
    const token=++seq,key=source+'/'+detailDate;
    if(detailDate){if(detail && detailKey===key)paintDetail(detail);
      else api.day(detailDate,source).then(d=>{if(seq===token){detail=d;detailKey=key;paintDetail(d)}})
        .catch(e=>{if(seq===token){el('details')!.innerHTML=empty('Daily entries could not be loaded.');say((e as Error).message,true)}});}
    else if(period==='day')el('ranking')!.innerHTML=empty('No fee entries for this date.');
  }
  function ranking(list:[string,number][]) {
    const sorted=list.filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]).slice(0,5),max=sorted[0]?.[1] ?? 1;
    if(!sorted.length)return empty('No positive collections recorded.');
    return sorted.map(([name,v])=>'<div class="rank"><div class="bar-label"><span>'+h(name)+'</span><b>'+h(cash(v))+'</b></div><div class="track"><div class="fill" style="width:'+100*v/max+'%"></div></div></div>').join('');
  }
  function paintDetail(day:DailyReport){
    const workbook=day.source==='workbook', target=el('details');if(!target)return;
    if(period==='day'){
      const grouped = new Map<string,number>();
      for(const p of day.payments)if(p.amount!==null){const label=day.classes.find(c=>classKey(c.name)===classKey(p.className))?.name || p.className || 'Unassigned class';grouped.set(label,(grouped.get(label) || 0)+p.amount);}
      el('ranking')!.innerHTML=ranking([...grouped.entries()]);
    }
    const tabs=workbook?[['classes','Classes'],['payments','Fee payments'],['cash','Cash & banking'],['admissions','Admissions'],['source','Source sheets']]:
      [['classes','Attendance'],['payments','Fee payments'],['cash','Payment breakdown'],['bills','Bills issued'],['admissions','Admissions']];
    if(workbook&&day.bills?.length)tabs.push(['bills','Bills issued']);
    if(day.activities)tabs.push(['activities','School activities']);
    if(!tabs.some(t=>t[0]===tab))tab='classes';
    const panel=(id:string,html:string)=>'<div class="detail-sheet '+(id==='source'?'source-panel':'')+'" data-panel="'+id+'"'+(tab===id?'':' hidden')+'>'+html+'</div>';
    const c=day.summary;
    const cashHeaders=workbook?['Daily cash','Total cash received','Other cash']:['Cash received','All posted payments'];
    const classRows=day.classes.map(x=>[x.name,fmt(x.enrolled),fmt(x.present),fmt(x.enrolled===null||x.present===null?null:x.enrolled-x.present),percent(rate(x.present,x.enrolled)),
      ...(workbook?[moneyNum(x.dailyCash),moneyNum(x.totalCash),moneyNum(x.otherTotal)]:[moneyNum(x.dailyCash),moneyNum(x.totalCash)])]);
    if(classRows.length)classRows.push(['Total',fmt(workbook?c.enrolled:c.attendanceBase),fmt(c.present),
      fmt(c.attendanceBase===null||c.attendancePresent===null?null:c.attendanceBase-c.attendancePresent),percent(rate(c.attendancePresent,c.attendanceBase)),
      ...(workbook?[moneyNum(c.dailyCash),moneyNum(c.dailyCash),moneyNum(c.other)]:[moneyNum(c.dailyCash),moneyNum(c.fees)])]);
    const classes=table(['Class',workbook?'On roll':'Marked','Present',workbook?'Absent':'Other marks','Attendance',...cashHeaders],classRows,[1,2,3,4,5,6,7]);
    const schoolHead='<h3>Class attendance'+(workbook?' and cash':'')+'</h3><p class="fine">'+(workbook?'A dash marks an empty cell. Cash totals follow the workbook.':'Present includes late marks. The denominator is the number of attendance entries marked that day.')+'</p>';
    const otherClass=day.otherCash.length?'<h3>Other cash by class ('+h(index.currency)+')</h3>'+table(['Class',...day.otherCash.map(l=>l.label),'Total'],day.classes.map(x=>[x.name,...x.other.map(moneyNum),moneyNum(x.otherTotal)]),day.otherCash.map((_,i)=>i+1).concat(day.otherCash.length+1)):'';
    const payRows = (q:string) => day.payments.filter(p=>!q || [p.name,p.className,p.serial,p.receipt,p.method,p.item].join(' ').toLowerCase().includes(q.toLowerCase().trim()));
    const drawPayments=(q:string)=>table([workbook?'Serial':'Student ID','Student','Class',index.currency,...(workbook?[]:['Receipt or reference','Method','Fee or income item'])],payRows(q).map(p=>[p.serial,p.name,p.className,moneyNum(p.amount),...(workbook?[]:[p.receipt||'—',p.method||'—',p.item||'—'])]),[3]);
    const payments='<h3>Fee payment register</h3><div class="subhead"><p class="fine">'+day.payments.length+' entries · '+h(cash(c.fees))+'</p><label class="ctrl noprint">Find a payment<input type="search" data-dr="search" value="'+h(search)+'" placeholder="Name, class or number"></label></div><div class="screen-register" data-dr="paymentRows">'+drawPayments('')+'</div><div class="print-register">'+drawPayments('')+'</div>'+
      (workbook?'<h3>Payment blocks</h3>'+amountTable(day.blocks,index.currency):'');
    const admissionsTable=(rows:DailyReport['admissions'],serial:string)=>table([serial,'Student','Class'],rows.map(a=>[a.serial,a.name,a.className]));
    const admissionsPanel='<h3>'+(workbook?'New admissions in workbook':'New admissions')+'</h3>'+admissionsTable(day.admissions,workbook?'Serial':'Student ID')+
      (day.schoolAdmissions?'<h3>New admissions in school records</h3>'+admissionsTable(day.schoolAdmissions,'Student ID'):'')+
      (day.admissionEvents?'<h3>Admission application activity</h3>'+table(['Application','Applicant','Status recorded'],day.admissionEvents.map(a=>[a.serial,a.name,a.status])):'');
    const billPanel=day.bills?panel('bills','<h3>Bills issued</h3>'+table(['Student ID','Student','Class','Fee item','Category',index.currency],
      day.bills.map(b=>[b.serial,b.name,b.className,b.item,b.category,moneyNum(b.amount)]),[5])):'';
    const activityPanel=day.activities?panel('activities','<h3>Recorded school activities</h3>'+table(['Activity','Entries'],day.activities.map(a=>[a.label,fmt(a.count)]),[1])):'';
    const variance = c.toBank===null||c.banked===null?null:cents(c.toBank-c.banked);
    const bankLines=[{label:'Daily cash received',amount:c.dailyCash},{label:'Other cash received',amount:c.other},{label:'Total cash to bank',amount:c.toBank},
      ...day.banks,{label:'Total assigned to banks',amount:c.banked},{label:'Amount to bank less bank split',amount:variance}];
    const wear=day.otherCash.filter(x=>/\b(?:wear|uniform)\b/i.test(x.label));
    const uniform:AmountLine[]=wear.length?[{label:'Uniform total',amount:sum(wear.map(x=>x.amount))}]:[];
    const cashPanel=workbook?panel('cash','<div class="split"><div><h3>Cash allocations</h3>'+amountTable([...day.allocations,{label:'Allocation subtotal',amount:day.allocationSubtotal}],index.currency)+
      (day.salaryWorking===null?'':'<p class="fine">The worksheet also shows '+h(cash(day.salaryWorking))+' as the signed salaries working figure. The salaries allocation shown above is the amount included in the subtotal.</p>')+
      '<h3>Other cash received</h3>'+amountTable([...day.otherCash,...uniform],index.currency)+'</div><div><h3>Bank reconciliation</h3>'+amountTable(bankLines,index.currency)+
      '<h3>Payment-sheet summary as entered</h3>'+amountTable(day.worksheetTotals,index.currency)+'</div></div>'):panel('cash','<div class="split"><div><h3>Receipts by payment method</h3>'+amountTable(day.methods||[],index.currency)+'</div><div><h3>Collections by fee or income item</h3>'+amountTable(day.items||[],index.currency)+'</div></div>');
    target.innerHTML='<p class="fine">'+(workbook?'Workbook · '+h(day.filename)+(day.schoolAdmissions?' · School records for this date are labelled separately.':''):'School records · charges by issue date, payments by receipt date and students by admission date.')+'</p>'+
      '<div class="tabs noprint">'+tabs.map(([id,label])=>'<button data-tab="'+id+'" aria-pressed="'+(tab===id)+'">'+label+'</button>').join('')+'</div>'+
      panel('classes',schoolHead+classes+otherClass)+panel('payments',payments)+cashPanel+
      billPanel+panel('admissions',admissionsPanel)+activityPanel+
      (workbook?panel('source','<h3>Original worksheet values</h3><label class="ctrl noprint"><span><input type="checkbox" data-dr="formulas" '+(showFormulas?'checked':'')+'> Show Excel formulas</span></label><div data-dr="sheets"></div>'):'')+
      (day.notes.length?'<h3>Workbook notes</h3><ul>'+day.notes.map(n=>'<li>'+h(n)+'</li>').join('')+'</ul>':'');
    const paintSheets=()=>{const s=el('sheets');if(s)s.innerHTML=day.sheets.map(x=>'<h4>'+h(x.name)+'</h4>'+grid(x,showFormulas)).join('');};
    const changeTab=()=>{target.querySelectorAll<HTMLElement>('[data-panel]').forEach(x=>x.hidden=x.dataset.panel!==tab);
      target.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.tab===tab)));
      if(tab==='source')paintSheets();};
    target.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab!;changeTab()});
    if(tab==='source')paintSheets();
    hook('formulas',()=>{showFormulas=el<HTMLInputElement>('formulas')!.checked;paintSheets()},'change');
    hook('search',()=>{search=el<HTMLInputElement>('search')!.value;el('paymentRows')!.innerHTML=drawPayments(search)},'input');
    if(search)el('paymentRows')!.innerHTML=drawPayments(search);

  }
  draw();
}
export function downloadFile(name:string,blob:Blob){
  const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function exportDay(day:DailyReport,currency:string){
  const values:(string|number|null)[][]=[[day.school,day.date,currency],['Source',day.filename || 'School records'],[]];
  const line=(label:string,arr:AmountLine[])=>{values.push([], [label,currency],...arr.map(x=>[x.label,x.amount]));};
  values.push(['Class',day.source==='workbook'?'On roll':'Marked','Present','Attendance %','Daily cash','Total cash',...day.otherCash.map(l=>l.label),'Other cash']);
  for(const c of day.classes)values.push([c.name,c.enrolled,c.present,rate(c.present,c.enrolled),c.dailyCash,c.totalCash,...c.other,c.otherTotal]);
  values.push([],['Payment entries','Student','Class',currency],...day.payments.map(p=>[p.serial,p.name,p.className,p.amount]));
  line('Payment blocks',day.blocks);line('Allocations',[...day.allocations,{label:'Subtotal',amount:day.allocationSubtotal},{label:'Salary working figure',amount:day.salaryWorking}]);
  line('Other cash',day.otherCash);line('Banks',day.banks);line('Payment-sheet summary',day.worksheetTotals);
  line('Day totals',[{label:'Fees',amount:day.summary.fees},{label:'Daily cash',amount:day.summary.dailyCash},{label:'Other cash',amount:day.summary.other},
    {label:'Cash to bank',amount:day.summary.toBank},{label:'Bank split recorded',amount:day.summary.banked}]);
  values.push([],['New admissions','Student','Class'],...day.admissions.map(a=>[a.serial,a.name,a.className]),[],['Notes'],...day.notes.map(n=>[n]));
  if(day.bills?.length)values.push([],['Bills issued','Student','Class','Fee item','Category',currency],...day.bills.map(b=>[b.serial,b.name,b.className,b.item,b.category,b.amount]));
  if(day.summary.feeActivity)values.push([],['Fee category','Billed','Collected','Of which cash'],...day.summary.feeActivity.map(f=>[f.label,f.billed,f.collected,f.cash]));
  if(day.schoolAdmissions)values.push([],['New admissions in school records','Student','Class'],...day.schoolAdmissions.map(a=>[a.serial,a.name,a.className]));
  if(day.admissionEvents)values.push([],['Application','Applicant','Status recorded'],...day.admissionEvents.map(a=>[a.serial,a.name,a.status]));
  if(day.activities)values.push([],['School activity','Entries'],...day.activities.map(a=>[a.label,a.count]));
  const cell=(v:string|number|null)=>{let s=String(v ?? '');if(typeof v==='string' && /^\s*[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
  downloadFile('school-daily-report-'+day.date+'.csv',new Blob(['\ufeff'+values.map(row=>row.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
}
