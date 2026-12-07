import ExcelJS from 'exceljs';
import { cents, periodAllocations, periodFeeActivity, periodKey, periodStats, rate, sum } from './model.js';
import type { DailyReport, DailySummary, ExportSelection, AmountLine, Value } from './model.js';
type Sheet=ExcelJS.Worksheet;
const navy='FF16364B', teal='FF086D69', pale='FFE4F0EF', line='FFD3E0E3', white='FFFFFFFF', ink='FF15304A';
const currencyFormat='#,##0.00;[Red](#,##0.00);0.00', pct='0.0%', dayFmt='dd mmm yyyy';
const isoDate=(date:string)=>new Date(date+'T00:00:00Z');
const col=(i:number)=>String.fromCharCode(64+i);
const formula=(expression:string,value:Value):ExcelJS.CellFormulaValue=>({formula:expression,result:value??''});
function paint(cell:ExcelJS.Cell,fill:string,color=ink,bold=false,size=10) {
  cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:fill}};cell.font={name:'Aptos',size,bold,color:{argb:color}};
}
function band(s:Sheet,r:number,start:number,end:number,title:string,main=false) {
  if(end>start)s.mergeCells(r,start,r,end);
  const c=s.getCell(r,start);c.value=title;paint(c,main?navy:pale,main?white:ink,true,main?13:10);
  c.alignment={vertical:'middle',wrapText:true,indent:1};s.getRow(r).height=main?27:22;
}
function headers(s:Sheet,r:number,values:string[],start=1){
  values.forEach((v,i)=>{const c=s.getCell(r,start+i);c.value=v;paint(c,teal,white,true);c.alignment={vertical:'middle',wrapText:true};});
  s.getRow(r).height=31;
}
function body(s:Sheet,r:number,c:number,v:ExcelJS.CellValue,format?:string){
  const cell=s.getCell(r,c);cell.value=v;
  cell.font={name:'Aptos',size:10,color:{argb:ink}};cell.alignment={vertical:'middle'};
  cell.border={bottom:{style:'hair',color:{argb:line}}};if(format)cell.numFmt=format;
  if(r%2===0)cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFF4F8F8'}};
  if(!s.getRow(r).height)s.getRow(r).height=16;
}
function sheet(book:ExcelJS.Workbook,name:string,widths:number[],frozen=3){
  const s=book.addWorksheet(name,{views:[{state:'frozen',ySplit:frozen,showGridLines:false}],properties:{defaultRowHeight:16},
    pageSetup:{paperSize:9,orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0,margins:{left:.28,right:.28,top:.45,bottom:.5,header:.18,footer:.22}},
    headerFooter:{oddFooter:'&LRevolt School&C'+name+'&RPage &P of &N'}});
  widths.forEach((w,i)=>s.getColumn(i+1).width=w);return s;
}
function lineTable(s:Sheet,row:number,title:string,lines:AmountLine[],start=1){
  band(s,row,start,start+2,title);
  for(const x of lines){row++;s.mergeCells(row,start,row,start+1);body(s,row,start,x.label);body(s,row,start+2,x.amount,currencyFormat);}
  return row+1;
}
function schoolTitle(s:Sheet,row:number,end:number,school:string,date:string,title:string,unit:string){
  band(s,row,1,end,school,true);band(s,row+1,1,end,title+'  |  '+date+'  |  '+unit);return row+3;
}
function details(summary:Sheet,fees:Sheet,days:DailyReport[],unit:string){
  let sr=1,fr=1;
  for(const d of days){
    const wb=d.source==='workbook';
    if(sr>1){summary.getRow(sr-1).addPageBreak();fees.getRow(fr-1).addPageBreak();}
    sr=schoolTitle(summary,sr,13,d.school,d.date,'Daily summary',unit);
    headers(summary,sr,['Class',wb?'On roll':'Entries marked','Present','Attendance','Cash received',wb?'Class cash total':'Posted payments',
      ...(wb?d.otherCash.map(x=>x.label):[]),...(wb?['Other cash total']:[])]);
    const first=++sr;
    for(const x of d.classes){
      body(summary,sr,1,x.name);body(summary,sr,2,x.enrolled);body(summary,sr,3,x.present);
      body(summary,sr,4,formula(`IF(OR(B${sr}="",C${sr}="",B${sr}=0),"",C${sr}/B${sr})`,rate(x.present,x.enrolled)===null?null:x.present!/x.enrolled!),pct);
      [x.dailyCash,x.totalCash,...(wb?[...x.other,x.otherTotal]:[])].forEach((v,i)=>body(summary,sr,i+5,v,currencyFormat));sr++;
    }
    const last=sr-1;body(summary,sr,1,'Total');
    for(let i=2;i<=(wb?13:6);i++){if(i===4)continue;const vals=d.classes.map(x=>i===2?x.enrolled:i===3?x.present:i===5?x.dailyCash:i===6?x.totalCash:i===13?x.otherTotal:(x.other[i-7]??null));
      const addr=col(i)+first+':'+col(i)+last;
      body(summary,sr,i,last<first?null:formula(`IF(COUNT(${addr})=0,"",SUM(${addr}))`,sum(vals)),i>=5?currencyFormat:undefined);
    }
    const valid=d.classes.filter(c=>c.enrolled!==null&&c.enrolled>0&&c.present!==null);
    const n=sum(valid.map(c=>c.present)),den=sum(valid.map(c=>c.enrolled));
    const attRate=rate(n,den);const denRange='B'+first+':B'+last, numRange='C'+first+':C'+last;
    const pair='('+denRange+'>0)*ISNUMBER('+numRange+')';
    body(summary,sr,4,last<first?null:formula(`IFERROR(SUMPRODUCT(${pair},${numRange})/SUMPRODUCT(${pair},${denRange}),"")`,attRate===null?null:attRate/100),pct);
    for(let i=1;i<=(wb?13:6);i++)paint(summary.getCell(sr,i),pale,ink,true);
    sr+=2;const start=sr;
    const left=wb?lineTable(summary,sr,'Cash allocations',[...d.allocations,{label:'Allocation subtotal',amount:d.allocationSubtotal},
      ...(d.salaryWorking===null?[]:[{label:'Salaries working figure (signed)',amount:d.salaryWorking}])]):
      lineTable(summary,sr,'Receipts by payment method',d.methods||[]);
    const middle=wb?lineTable(summary,sr,'Other cash and bank reconciliation',[
      ...d.otherCash,{label:'Other cash received',amount:d.summary.other},{label:'Daily cash received',amount:d.summary.dailyCash},
      {label:'Cash to bank',amount:d.summary.toBank},...d.banks,{label:'Total assigned to banks',amount:d.summary.banked},
      {label:'Banking difference',amount:d.summary.toBank!==null&&d.summary.banked!==null?cents(d.summary.toBank-d.summary.banked):null}],5):
      lineTable(summary,sr,'Collections by fee or income item',d.items||[],5);
    band(summary,start,9,13,wb?'New admissions in workbook':'New admissions');headers(summary,start+1,['No. / ID','Student','Class'],9);
    let ar=start+2;for(const a of d.admissions){body(summary,ar,9,a.serial);body(summary,ar,10,a.name);body(summary,ar,11,a.className);ar++;}
    if(!d.admissions.length){summary.mergeCells(ar,9,ar,13);body(summary,ar++,9,'No admissions listed.');}
    sr=Math.max(left,middle,ar)+1;
    if(!wb){
      const allocationEnd=lineTable(summary,sr,'Workbook cash allocation · general fees received in cash',[
        ...d.allocations,{label:'Allocation subtotal',amount:d.allocationSubtotal}]);
      let cr=sr;
      band(summary,cr++,5,10,'Other cash by class');headers(summary,cr++,['Class','Fee category','Cash received'],5);
      for(const cls of d.classes)for(const [i,entry] of d.otherCash.entries()){
        const amount=cls.other[i];
        if(!amount)continue;
        body(summary,cr,5,cls.name);body(summary,cr,6,entry.label);body(summary,cr,7,amount,currencyFormat);cr++;
      }
      body(summary,cr,5,'Total other cash');body(summary,cr++,7,d.summary.other,currencyFormat);
      sr=Math.max(allocationEnd,cr)+1;
    }
    if(d.schoolAdmissions?.length){
      band(summary,sr++,1,6,'New admissions in school records');
      headers(summary,sr++,['Student ID','Student','Class']);
      for(const a of d.schoolAdmissions){[a.serial,a.name,a.className].forEach((v,i)=>body(summary,sr,i+1,v));sr++;}
      sr++;
    }
    if(d.admissionEvents?.length){
      band(summary,sr++,1,6,'Admission application activity');
      headers(summary,sr++,['Application','Applicant','Status recorded']);
      for(const a of d.admissionEvents){[a.serial,a.name,a.status].forEach((v,i)=>body(summary,sr,i+1,v));sr++;}
      sr++;
    }
    if(d.activities?.length){
      band(summary,sr++,1,6,'Recorded school activities');headers(summary,sr++,['Activity','Entries']);
      for(const a of d.activities){body(summary,sr,1,a.label);body(summary,sr,2,a.count);sr++;}
      sr++;
    }
    for(const note of d.notes){summary.mergeCells(sr,1,sr,13);body(summary,sr,1,note);summary.getCell(sr,1).alignment={wrapText:true,vertical:'middle'};summary.getRow(sr++).height=30;}
    sr+=2;
    fr=schoolTitle(fees,fr,14,d.school,d.date,'School fees payment register',unit);
    const blocks=[[],[],[]] as DailyReport['payments'][];
    const size=Math.max(1,Math.ceil(d.payments.length/3));
    d.payments.forEach((p,i)=>{const b=p.block??Math.min(3,1+Math.floor(i/size));blocks[b-1]!.push(p);});
    const height=Math.max(1,...blocks.map(b=>b.length)),bodyStart=fr+1,subRow=bodyStart+height;
    blocks.forEach((block,b)=>{
      const offset=b*5+1;headers(fees,fr,[wb?'S/No.':'Student ID','Name of student','Class','Amount paid'],offset);
      block.forEach((p,i)=>{const r=bodyStart+i;body(fees,r,offset,p.serial);body(fees,r,offset+1,p.name);body(fees,r,offset+2,p.className);body(fees,r,offset+3,p.amount,currencyFormat);});
      fees.mergeCells(subRow,offset,subRow,offset+2);body(fees,subRow,offset,'Subtotal '+(b+1));
      const letter=col(offset+3);body(fees,subRow,offset+3,formula('SUM('+letter+bodyStart+':'+letter+(subRow-1)+')',sum(block.map(x=>x.amount))??0),currencyFormat);
      paint(fees.getCell(subRow,offset),pale,ink,true);paint(fees.getCell(subRow,offset+3),pale,ink,true);
    });
    const totalRow=subRow+2;fees.mergeCells(totalRow,1,totalRow,3);body(fees,totalRow,1,'Total payments recorded');
    body(fees,totalRow,4,d.summary.fees===null?null:formula('D'+subRow+'+I'+subRow+'+N'+subRow,d.summary.fees),currencyFormat);
    const p1=lineTable(fees,totalRow+2,'Overall worksheet summary',wb?d.worksheetTotals:[{label:'Posted payment entries',amount:d.summary.fees}]);
    const p2=lineTable(fees,totalRow+2,wb?'Bank destinations':'Payment methods',wb?d.banks:(d.methods||[]),6);
    fr=Math.max(p1,p2)+3;
  }
  summary.pageSetup.printArea='A1:M'+Math.max(3,sr-2);fees.pageSetup.printArea='A1:N'+Math.max(3,fr-2);
}
const series=['fees','payments','attendancePresent','attendanceBase','present','admissions','dailyCash','other','toBank','banked','billed','applications','activities','schoolAdmissions'] as const;
function periodSheets(dash:Sheet,hist:Sheet,school:string,unit:string,selection:ExportSelection,all:DailySummary[],days:DailyReport[]){
  const groups=[['Current',selection.anchor],['Previous',selection.prior]] as const;
  band(hist,1,1,16,school,true);band(hist,2,1,16,'Recorded days by comparison period | '+unit);
  headers(hist,3,['Period','Report date','Fees','Payments','Attendance numerator','Attendance denominator','Pupils present','Admissions','Cash receipts','Other cash','Cash to bank','Bank split','Fees billed','Applications received','Recorded activities','School admissions alongside workbook']);
  let r=4;
  for(const [name,anchor] of groups){
    for(const d of all.filter(x=>periodKey(x.date,selection.period)===periodKey(anchor,selection.period)).sort((a,b)=>a.date.localeCompare(b.date))){
      body(hist,r,1,name);body(hist,r,2,isoDate(d.date),dayFmt);
      series.forEach((k,i)=>body(hist,r,3+i,d[k],i===0||(i>=6&&i<=10)?currencyFormat:undefined));r++;
    }
  }
  hist.autoFilter={from:'A3',to:'P'+Math.max(3,r-1)};
  band(dash,2,2,6,'School reporting dashboard',true);band(dash,3,2,6,school+'  |  '+unit);
  const current=periodStats(all,selection.anchor,selection.period),prev=periodStats(all,selection.prior,selection.period);
  band(dash,5,2,6,'Current period: '+periodKey(selection.anchor,selection.period)+' ('+current.count+' recorded days)    |    Previous: '+periodKey(selection.prior,selection.period)+' ('+prev.count+' recorded days)');
  headers(dash,7,['Measure','Current','Previous','Change','Change %'],2);
  const end=Math.max(r-1,4),range=(l:string)=>"'Period History'!$"+l+'$4:$'+l+'$'+end;
  const value=(l:string,scope:string)=>'IF(COUNTIFS('+range('A')+',"'+scope+'",'+range(l)+',"<>" )=0,"",SUMIF('+range('A')+',"'+scope+'",'+range(l)+'))';
  const measures:[string,string,Value,Value,string][]=[
    ['Fees collected','C',current.total.fees,prev.total.fees,currencyFormat],['Payment entries','D',current.total.payments,prev.total.payments,'0'],
    ['Attendance rate','rate',current.attendance===null?null:current.attendance/100,prev.attendance===null?null:prev.attendance/100,pct],
    ['Pupil attendances','G',current.total.present,prev.total.present,'0'],[selection.source==='workbook'?'New admissions in workbook':'New admissions','H',current.total.admissions,prev.total.admissions,'0'],
    ['Cash receipts','I',current.total.dailyCash,prev.total.dailyCash,currencyFormat],[selection.source==='school'?'Other cash within cash receipts':'Other cash received','J',current.total.other,prev.total.other,currencyFormat],
    ['Cash to bank','K',current.total.toBank,prev.total.toBank,currencyFormat],['Bank split recorded','L',current.total.banked,prev.total.banked,currencyFormat]
  ];
  const more:[string,string,'billed'|'applications'|'activities'|'schoolAdmissions',string][]=[
    ['Fees billed','M','billed',currencyFormat],['Applications received','N','applications','0'],
    ['Recorded school activities','O','activities','0'],['New admissions in school records','P','schoolAdmissions','0']
  ];
  for(const [label,letter,key,format] of more)if(current.total[key]!==null||prev.total[key]!==null)
    measures.push([label,letter,current.total[key],prev.total[key],format]);
  measures.forEach(([label,k,c,p,nf],i)=>{
    const row=8+i;body(dash,row,2,label);
    for(const [j,[scope]] of groups.entries())body(dash,row,3+j,formula(k==='rate'?'IFERROR(SUMIF('+range('A')+',"'+scope+'",'+range('E')+')/SUMIF('+range('A')+',"'+scope+'",'+range('F')+'),"")':value(k,scope),j===0?c:p),nf);
    const delta=c===null||p===null?null:c-p;
    body(dash,row,5,formula(`IF(COUNT(C${row}:D${row})<2,"",(C${row}-D${row})${k==='rate'?'*100':''})`,delta===null?null:delta*(k==='rate'?100:1)),k==='rate'?'0.0" pp"':nf);
    if(k!=='rate')body(dash,row,6,formula(`IFERROR(IF(COUNT(C${row}:D${row})<2,"",(C${row}-D${row})/ABS(D${row})),"")`,delta===null||!p?null:delta/Math.abs(p)),pct);
  });
  let row=measures.length+10;
  band(dash,row,2,6,prev.count?'Totals cover the recorded days in each period. Attendance change is shown in percentage points.':'No records in the comparison period. Previous values and changes are blank.');
  dash.getRow(row++).height=30;
  const feeActivity=periodFeeActivity(days.map(d=>d.summary));
  if(feeActivity.length){
    band(dash,++row,2,6,'School fee activity for the selected period');
    headers(dash,++row,['Category','Billed','Collected','Of which cash'],2);
    for(const item of feeActivity){
      ++row;body(dash,row,2,item.label);
      [item.billed,item.collected,item.cash].forEach((v,i)=>body(dash,row,3+i,v,currencyFormat));
    }
  }
  const allocations=periodAllocations(days.map(d=>({...d.summary,allocations:d.allocations})));
  if(allocations.length){
    band(dash,++row,2,6,selection.source==='workbook'?'Cash allocations in workbook':'Workbook cash allocation · general fees received in cash');
    headers(dash,++row,['Allocation','Amount'],2);
    for(const item of allocations){++row;body(dash,row,2,item.label);body(dash,row,3,item.amount,currencyFormat);}
    ++row;body(dash,row,2,'Allocation subtotal');body(dash,row,3,sum(allocations.map(a=>a.amount)),currencyFormat);
  }
  band(dash,++row,2,6,'Collections by class in the selected period');headers(dash,++row,['Class','Fees collected'],2);
  const classes=new Map<string,number>();
  for(const d of days)for(const p of d.payments)if(p.amount!==null){const k=p.className||'Class unrecorded';classes.set(k,cents((classes.get(k)??0)+p.amount));}
  const ranked=[...classes.entries()].sort((a,b)=>b[1]-a[1]),firstRank=row+1;
  for(const [k,v] of ranked){++row;body(dash,row,2,k);body(dash,row,3,v,currencyFormat);}
  const bars:ExcelJS.DataBarRuleType & {color:Partial<ExcelJS.Color>}={type:'dataBar',priority:1,cfvo:[{type:'num',value:0},{type:'max'}],color:{argb:'FF59A69A'},showValue:true};
  if(ranked.length)dash.addConditionalFormatting({ref:'C'+firstRank+':C'+row,rules:[bars]});
  dash.pageSetup.printArea='B2:F'+row;
}
export async function exportWorkbook(school:string,unit:string,selection:ExportSelection,days:DailyReport[],history:DailySummary[]){
  const b=new ExcelJS.Workbook();b.creator='Revolt School';b.calcProperties.fullCalcOnLoad=true;
  const dash=sheet(b,'Dashboard',[3,36,21,21,19,18],0),summary=sheet(b,'Daily Summary',[25,14,14,13,19,19,17,17,18,26,19,18,19],4);
  const register=sheet(b,'School Fees Payment',[15,31,15,17,3,15,31,15,17,3,15,31,15,17],4);
  const hist=sheet(b,'Period History',[16,18,19,14,18,18,16,15,18,18,19,19,19,20,20,22]);
  details(summary,register,days,unit);periodSheets(dash,hist,school,unit,selection,history,days);
  if(days.some(d=>d.sheets.length)){
    const raw=sheet(b,'Source cells',[18,25,14,54,65]);band(raw,1,1,5,school,true);band(raw,2,1,5,'Original populated workbook cells and formula text');
    headers(raw,3,['Date','Worksheet','Excel cell','Original value','Original formula']);let row=4;
    for(const d of days)for(const s of d.sheets)for(const [addr,c] of Object.entries(s.cells)){[d.date,s.name,addr,c.v,c.f?'='+c.f:null].forEach((v,i)=>body(raw,row,i+1,v));row++;}
    raw.autoFilter={from:'A3',to:'E'+(row-1)};
  }
  if(days.some(d=>d.source==='school'&&d.payments.length)){
    const reg=sheet(b,'Payment details',[17,20,36,23,26,29,34,18]);band(reg,1,1,8,school,true);band(reg,2,1,8,'Posted student payments | '+unit);
    headers(reg,3,['Date','Student ID','Student','Class','Receipt','Method','Fee or income item','Amount']);let row=4;
    for(const d of days)for(const p of d.payments){[d.date,p.serial,p.name,p.className,p.receipt??'',p.method??'',p.item??'',p.amount].forEach((v,i)=>body(reg,row,i+1,v,i===7?currencyFormat:undefined));row++;}
    reg.autoFilter={from:'A3',to:'H'+(row-1)};
  }
  if(days.some(d=>d.bills?.length)){
    const bills=sheet(b,'Bills issued',[17,22,35,24,32,26,18]);
    band(bills,1,1,7,school,true);band(bills,2,1,7,'Student fees billed on each issue date | '+unit);
    headers(bills,3,['Date billed','Student ID','Student','Class','Fee item','Category','Net billed']);
    let row=4;
    for(const day of days)for(const b of day.bills??[]){
      [day.date,b.serial,b.name,b.className,b.item,b.category,b.amount].forEach((v,i)=>body(bills,row,i+1,v,i===6?currencyFormat:undefined));
      row++;
    }
    bills.autoFilter={from:'A3',to:'G'+(row-1)};
  }
  return b.xlsx.writeBuffer();
}
export async function exportTables(school:string,title:string,tables:{name:string;columns:string[];rows:any[]}[]){
  const b=new ExcelJS.Workbook();b.creator='Revolt School';
  for(const item of tables){
    const n=item.columns.length;if(!n)continue;
    const s=sheet(b,item.name.replace(/[\\/*?:[\]]/g,' ').slice(0,31)||'Records',item.columns.map(c=>Math.min(48,Math.max(16,c.length+5,...item.rows.slice(0,80).map(r=>String(r[c]??'').length+2)))));
    if(n>1){band(s,1,1,n,school,true);band(s,2,1,n,title+' | '+item.rows.length+' records');}else{s.getCell('A1').value=school;s.getCell('A2').value=title;}
    headers(s,3,item.columns.map(c=>c.replace(/_/g,' ')));
    item.rows.forEach((row,r)=>item.columns.forEach((c,i)=>{const v=row[c];body(s,r+4,i+1,v instanceof Date?v:v==null?null:typeof v==='number'||typeof v==='boolean'?v:typeof v==='object'?JSON.stringify(v):String(v));}));
    s.autoFilter={from:{row:3,column:1},to:{row:Math.max(3,item.rows.length+3),column:n}};
  }return b.xlsx.writeBuffer();
}
