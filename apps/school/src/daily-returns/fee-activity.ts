import { cents } from './model.js';
import type { AmountLine, DailySummary, FeeActivity, Value } from './model.js';

export const generalFees = 'General school fees';
const mainCategories = [generalFees, 'Admission fees', 'Activities and events', 'Breakfast', 'Lunch', 'Transportation'];
const accounts: Record<string,string> = {
  '4000':generalFees, '4010':'Admission fees', '4020':'Transportation', '4030':'Meals and feeding',
  '4040':'Boarding', '4050':'Books, uniforms and materials', '4060':'Examinations', '4070':'Activities and events'
};
const names: [RegExp,string][] = [
  [/\badmissions?\b|\bregistration\b/,'Admission fees'],
  [/\bbreakfast\b/,'Breakfast'], [/\blunch\b/,'Lunch'],
  [/\b(transport\w*|bus|car|shuttle|fare)\b/,'Transportation'],
  [/\buc\s*mas\b/,'UC MAS'], [/\b(activit\w*|events?|clubs?|sports?|excursions?)\b/,'Activities and events'],
  [/\bmonday\s+wear\b/,'Monday wear'], [/\bthursday\s+wear\b/,'Thursday wear'], [/\bfriday\s+wear\b/,'Friday wear'],
  [/\b(library|books?)\b/,'Library fees and books'], [/\b(uniforms?|wear)\b/,'Uniforms'],
  [/\b(meals?|feeding|canteen)\b/,'Meals and feeding'], [/\breserves?\b/,'School reserves'],
  [/\bmaintenance\b/,'School maintenance'], [/\b(salaries|wages)\b/,'Salaries and wages']
];
export function feeCategory(item: string, accountCode: string | null, accountName: string | null): string {
  for (const text of [item, accountName ?? '']) {
    const match = names.find(([pattern]) => pattern.test(text.toLowerCase()));
    if (match) return match[1];
  }
  if (accountCode && accounts[accountCode]) return accounts[accountCode]!;
  if (/\b(tuition|school fees?|term fees?|academic fees?)\b/i.test(item)) return generalFees;
  return item || 'Unspecified fee';
}

// Daily class cash in the reference sheet is split before the other receipts are added to banking.
// Round each line in minor units, then assign the balance to salaries so the amounts reconcile.
export function workbookCashSplit(base: Value): AmountLine[] {
  const rules: [string,number][] = [
    ['Breakfast',12], ['Lunch',6], ['Transportation – route 1',12], ['Transportation – route 2',10],
    ['School reserves',6], ['School maintenance',6]
  ];
  const minor = base === null ? null : Math.round(base * 100);
  let allocated = 0;
  const lines: AmountLine[] = rules.map(([label,divisor]) => {
    if (minor === null) return { label, amount:null };
    const share = Math.round(minor / divisor);
    allocated += share;
    return { label, amount:share / 100 };
  });
  lines.push({label:'Salaries and wages',amount:minor === null ? null : (minor - allocated) / 100});
  return lines;
}
export class DayFees {
  private groups = new Map<string,FeeActivity>(mainCategories.map(label=>[label,{label,billed:0,collected:0,cash:0}]));
  private payments = 0;
  private bills = 0;

  record(category:string, billed:number, collected:number, cash:number, billCount:number, paymentCount:number) {
    const row = this.groups.get(category) ?? {label:category,billed:0,collected:0,cash:0};
    row.billed = cents(row.billed + billed);
    row.collected = cents(row.collected + collected);
    row.cash = cents(row.cash + cash);
    this.groups.set(category,row);
    this.bills += billCount;
    this.payments += paymentCount;
  }
  summarize(summary:DailySummary) {
    const rows = [...this.groups.values()];
    const total = (key:'cash'|'collected'|'billed') => cents(rows.reduce((sum,row)=>sum+row[key],0));
    summary.feeActivity = rows.sort((a,b)=>{
      const ai=mainCategories.indexOf(a.label),bi=mainCategories.indexOf(b.label);
      return (ai<0?mainCategories.length:ai)-(bi<0?mainCategories.length:bi)||a.label.localeCompare(b.label);
    });
    summary.billed = this.bills ? total('billed') : null;
    summary.payments = this.payments || null;
    summary.fees = this.payments ? total('collected') : null;
    summary.dailyCash = this.payments ? total('cash') : null;
    const base = this.payments ? this.groups.get(generalFees)!.cash : null;
    summary.other = base === null ? null : cents(summary.dailyCash! - base);
    summary.allocations = workbookCashSplit(base);
  }
}
