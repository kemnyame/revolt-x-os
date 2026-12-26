export const reportsModuleUi=String.raw`
async function renderSchoolReportsHub(){
  if(!can('screen.reporting.view'))throw Error('Your role cannot open Reports.');
  var daily=can('finance.reports.view')&&moduleEnabled('school.finance')&&!(ctx.roleProfile&&ctx.roleProfile.portal_mode==='teacher');
  var entries=[
    [daily,'dailyreturns','Daily school report','Review admissions, school activities, fees billed, payments and daily cash allocations. Download the report in Excel.'],
    [can('reports.operations')&&moduleEnabled('school.analytics'),'operations','Operational reports','Generate and export the student, class, teaching and administrative records available to your role.'],
    [can('fees.view')&&moduleEnabled('school.fees'),'debtors','Students owing','Review outstanding fees, credits and balances by student, class and term.'],
    [can('screen.finance.view')&&can('finance.reports.view')&&moduleEnabled('school.finance'),'finreports','Financial statements','Open the income statement, balance sheet, trial balance, cash flow and general ledger.'],
    [can('screen.finance.view')&&can('finance.eod.view')&&moduleEnabled('school.finance'),'fineod','End-of-day reports','Open saved end-of-day reports and review the finance checks for a business date.'],
    [can('screen.report_cards.view')&&moduleEnabled('school.academics'),'reports','Academic report cards','Open the existing assessment, approval and release workflow.']
  ].filter(function(x){return x[0]});
  E('content').innerHTML='<div class="section"><div><h1>Reports</h1><p class="muted">'+esc(ctx.profile.school_name)+'</p></div></div>'+
    (entries.length?'<div class="two">'+entries.map(function(r){return '<section class="panel"><h2>'+r[2]+'</h2><p class="muted">'+r[3]+'</p><button class="'+(r[1]==='dailyreturns'?'primary':'ghost')+'" data-report-page="'+r[1]+'">Open '+r[2].toLowerCase()+'</button></section>'}).join('')+'</div>':'<div class="empty">No report datasets are assigned to your role.</div>');
  E('content').querySelectorAll('[data-report-page]').forEach(function(b){b.onclick=async function(){
    var dest=b.dataset.reportPage;
    if(dest==='finreports'||dest==='fineod'){await page('finance');var tab=E('content').querySelector('[data-fin-tab="'+(dest==='fineod'?'eod':'reports')+'"]');if(tab)tab.click();return}
    page(dest)
  }});
}
`;
