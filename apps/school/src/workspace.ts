/** These renderers receive only the modules and totals supplied by the current role. */
export const workspaceScript=String.raw`
function schoolMenu(items){
  var groups=[
    ['School office',['students','idcards','admissions','approvals','announcements','reporting']],
    ['Teaching',['classes','attendance','homework','assessments','lessonnotes','timetable','teacherschedule','assignments']],
    ['Fees & services',['fees','finance','studentstatements','debtors','canteenfees','canteen','transport']],
    ['Academic records',['reports','grading','signatures','signature','promotions']],
    ['Staff',['hr','payroll','leave']],
    ['Administration',['setup','staff','portals','systemcheck','licence']]
  ];
  var allowed=new Map(items.filter(function(n){return n[0]!=='core'}).map(function(n){return [n[0],n]}));
  function button(id){
    var n=allowed.get(id);
    if(!n)return '';
    allowed.delete(id);
    return '<button type="button" data-p="'+esc(n[0])+'" data-i="'+esc(n[2])+'">'+esc(n[1])+'</button>';
  }
  var start=button('dashboard'),blocks=groups.map(function(group,index){
    var rows=group[1].map(button).join('');
    if(!rows)return '';
    return '<details class="ws-group"'+(index<3?' open':'')+'><summary>'+esc(group[0])+'</summary>'+rows+'</details>';
  }).join('');
  return start+blocks+Array.from(allowed.keys()).map(button).join('');
}
function wsMoney(n){return 'GHS '+Number(n||0).toLocaleString('en-GH',{minimumFractionDigits:2,maximumFractionDigits:2})}
function wsTotal(v){
  return v==null||!Number.isFinite(Number(v))?'—':Number(v).toLocaleString('en-GH');
}
function wsAmount(v){
  return v==null||!Number.isFinite(Number(v))?'—':'<span class="rx-currency">GHS</span> '+Number(v).toLocaleString('en-GH',{minimumFractionDigits:2,maximumFractionDigits:2});
}
function wsAction(item){
  return '<button type="button" class="ws-action" data-dashboard-page="'+esc(item[0])+'"><span data-school-icon="'+esc(item[0])+'"></span>'+esc(item[1])+'</button>';
}
function wsHeading(title,name,term,year,quick){
  function date(v){
    var dt=v&&new Date(String(v).slice(0,10)+'T12:00:00Z');
    return dt&&Number.isFinite(dt.getTime())?dt.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}):'';
  }
  var termDates=term&&[date(term.start_date),date(term.end_date)].filter(Boolean).join(' – ');
  var parts=[year&&year.name,term&&term.name,termDates].filter(Boolean);
  return '<section class="ws-intro"><div class="ws-intro-text"><div class="ws-line"><h1>'+esc(title)+'</h1><span class="ws-date" data-school-date></span></div>'+
    '<h2>Welcome back'+(name?', '+esc(name):'')+'</h2>'+
    (parts.length?'<p>'+parts.map(esc).join(' · ')+'</p>':'')+'</div></section>'+
    (quick.length?'<div class="ws-actions" role="group" aria-label="Quick actions">'+quick.map(wsAction).join('')+'</div>':'');
}
function wsFigures(stats){
  return '<section class="ws-figures" aria-label="School overview">'+stats.map(function(r){
    return '<div class="ws-figure"><span class="ws-symbol" data-school-icon="'+esc(r[2])+'"></span><div><span>'+esc(r[0])+'</span><strong>'+wsTotal(r[1])+'</strong></div></div>';
  }).join('')+'</section>';
}
function wsAttendance(d,teacher){
  var present=teacher?d.presentToday:d.present_today,absent=teacher?d.absentToday:d.absent_today;
  var classes=Array.isArray(d.attendanceByClass)?d.attendanceByClass:[];
  var unavailable=d.loadError||(d.warnings||[]).some(function(x){return /attendance/.test(x)});
  if(unavailable||present==null||absent==null)return '<section class="ws-box"><h2>Attendance today</h2><p class="muted">Attendance is unavailable. Refresh to try again.</p></section>';
  function total(key){return classes.reduce(function(s,c){return s+Math.max(0,Number(c[key])||0)},0)}
  var stats=classes.length?[['Present',total('present')],['Late',total('late')],['Absent',total('absent')],['Excused',total('excused')],['Unmarked',total('unmarked')]]:
      [['Present',Number(present)],['Absent',Number(absent)]];
  var sum=stats.reduce(function(s,row){return s+row[1]},0);
  var recorded=sum-(classes.length?total('unmarked'):0);
  var offset=0,colors=['var(--accent)','#e9a23c','#de6276','#199b95','#e2e5f2'];
  var keys=stats.map(function(row,i){
    var color=colors[!classes.length&&i===1?2:i];
    var step=sum?100*row[1]/sum:0;
    var angle=offset;offset+=step;
    return {text:'<li><span class="ws-dot" style="background:'+color+'"></span>'+esc(row[0])+'<strong>'+wsTotal(row[1])+'</strong></li>',
      arc:step?'<circle cx="60" cy="60" r="49" pathLength="100" stroke="'+color+'" stroke-dasharray="'+step+' '+(100-step)+'" stroke-dashoffset="'+(-angle)+'"/>':''};
  });
  return '<section class="ws-box"><div class="ws-box-head"><h2>Attendance today</h2>'+
    (classes.length?'<a href="#ws-register" class="ws-link">By class ↓</a>':'')+'</div>'+
    '<div class="ws-attendance"><div class="ws-donut"><svg viewBox="0 0 120 120" aria-hidden="true" fill="none" stroke-width="14"><circle cx="60" cy="60" r="49" stroke="#eaf0ed"/>'+keys.map(function(k){return k.arc}).join('')+'</svg>'+
    '<div><strong>'+wsTotal(recorded)+'</strong><span>Marked</span></div></div><ul class="ws-key">'+keys.map(function(k){return k.text}).join('')+'</ul></div>'+
    (!recorded?'<p class="ws-hint">No attendance recorded yet today.</p>':'')+'</section>';
}
function wsCollections(d){
  var billed=Number(d.fees_billed),received=Number(d.payments_received);
  var ok=!d.loadError&&!(d.warnings||[]).some(function(w){return w==='fees'||w==='payments'})&&Number.isFinite(billed)&&Number.isFinite(received);
  var pct=ok&&billed>0?100*received/billed:null;
  return '<section class="ws-box ws-collections"><div class="ws-box-head"><h2>Fee collection</h2><span>All records</span></div>'+
    (!ok?'<p class="muted">Fee totals are unavailable. Refresh to try again.</p>':
      '<div class="ws-received"><span>Payments received</span><strong>'+wsAmount(received)+'</strong></div>'+
      '<div class="ws-meter" aria-hidden="true"><div style="width:'+Math.max(0,Math.min(pct||0,100))+'%"></div></div>'+
      '<div class="ws-billed"><span>Fees billed</span><b>'+wsAmount(billed)+'</b></div>'+
      '<p class="ws-hint">'+(pct==null?'No fees billed yet.':pct.toLocaleString('en-GH',{maximumFractionDigits:1})+'% of billed fees received')+'</p>')+'</section>';
}
function wsTeaching(d){
  var rows=[['Homework',d.homework],['Assessments',d.assessments],['Pending assessment scores',d.pendingAssessments],['Unread alerts',d.unreadNotifications]];
  return '<section class="ws-box"><div class="ws-box-head"><h2>Teaching activity</h2></div>'+
    (d.loadError?'<p class="muted">Teaching totals are unavailable.</p>':'<ul class="ws-key ws-activity">'+rows.map(function(r,i){return '<li>'+esc(r[0])+'<strong'+(i>=2&&Number(r[1])>0?' class="ws-pending"':'')+'>'+wsTotal(r[1])+'</strong></li>'}).join('')+'</ul>')+'</section>';
}
function wsTrend(rows){
 if(!Array.isArray(rows)||rows.length<7)return '';
 function period(n){
   var data=rows.slice(-n),days=data.map(function(row){
     var date=new Date(row.day+'T12:00:00Z');
     return {day:date.toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'}),amount:Number(row.amount)};
   });
   var total=days.reduce(function(t,r){return t+Math.round(r.amount*100)},0)/100;
   var max=Math.max(1,...days.map(function(day){return day.amount}));
   var points=days.map(function(row,i){return (i*480/(days.length-1)).toFixed(2)+','+(76-69*row.amount/max).toFixed(2)}).join(' ');
   var path='M'+points.replaceAll(' ',' L');
   var detail=days.map(function(row){return row.day+' · '+wsMoney(row.amount)});
   return '<div data-trend-days="'+n+'"'+(n===7?'':' hidden')+'>'+
     '<div class="trend-value"><strong>'+wsAmount(total)+'</strong><span>in '+n+' days</span></div>'+
     '<div class="trend-plot"><svg viewBox="0 0 480 80" preserveAspectRatio="none" aria-hidden="true">'+
     '<defs><linearGradient id="wash'+n+'" x1="0" x2="0" y1="0" y2="1"><stop stop-color="currentColor" stop-opacity=".23"/><stop offset="1" stop-color="currentColor" stop-opacity=".01"/></linearGradient></defs>'+
     '<path d="M0 8h480M0 42h480M0 76h480" fill="none" stroke="#e3e6f3" stroke-dasharray="4 4"/>'+
     '<path d="'+path+' L480 80 H0 Z" fill="url(#wash'+n+')"/>'+
     '<path d="'+path+'" vector-effect="non-scaling-stroke" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/></svg>'+
     '<span class="trend-rule"></span><input type="range" min="0" max="'+(days.length-1)+'" value="'+(days.length-1)+'" step="1" aria-label="Explore daily receipts" aria-valuetext="'+esc(detail.at(-1))+'" data-values="'+esc(JSON.stringify(detail))+'"></div>'+
     '<div class="trend-legend"><span>'+esc(days[0].day)+'</span><output>'+esc(detail.at(-1))+'</output></div></div>';
 }
 return '<section class="ws-box ws-trend"><div class="ws-box-head"><h2>Daily collections</h2><div class="trend-controls" role="group" aria-label="Collection period"><button type="button" data-range="7" aria-pressed="true">7 days</button><button type="button" data-range="30" aria-pressed="false">30 days</button></div></div>'+period(7)+period(30)+'</section>';
}
function wsRegisterSummary(d){
 var rows=d.attendanceByClass||[];
 if(!rows.length||d.loadError)return '';
 var pending=rows.filter(function(r){return Number(r.unmarked)>0});
 var total=rows.reduce(function(sum,r){return sum+Number(r.unmarked||0)},0);
 return '<section class="ws-box ws-progress"><div class="ws-box-head"><h2>Class registers</h2><a class="ws-link" href="#ws-register">View all →</a></div>'+
   '<div class="trend-value"><strong>'+wsTotal(rows.length-pending.length)+' / '+wsTotal(rows.length)+'</strong><span>completed today</span></div>'+
   '<div class="register-blocks" aria-hidden="true">'+rows.slice(0,45).map(function(row){return '<i class="'+(Number(row.unmarked)?'todo':'done')+'"></i>'}).join('')+'</div>'+
   '<p class="ws-hint">'+(total?wsTotal(total)+' students still need a mark.':'All students have a mark for today.')+'</p></section>';
}

function wsDashboard(d,teacher,first,quick){
  var stats=teacher?[['Teaching classes',d.assignedClasses,'classes'],['Students in my classes',d.students,'students'],['Subject assignments',d.subjectAssignments,'subjects'],['Class teacher classes',d.classTeacherClasses,'school']]:
    [['Students',d.students,'students','students'],['Classes',d.classes,'classes','classes'],['Subjects',d.subjects,'subjects','subjects'],['School staff',d.staff_users,'staff','staff']];
  stats.forEach(function(row){if(d.loadError||(row[3]&&(d.warnings||[]).indexOf(row[3])!==-1))row[1]=null});
  return wsHeading(teacher?'My Dashboard':'School Dashboard',first,teacher?d.term:d.activeTerm,d.activeYear,quick)+wsFigures(stats)+
    '<div class="ws-split">'+wsAttendance(d,teacher)+(teacher?wsTeaching(d):wsCollections(d)+wsTrend(d.collections)+(d.collections?wsRegisterSummary(d):''))+'</div>';
}
`;
