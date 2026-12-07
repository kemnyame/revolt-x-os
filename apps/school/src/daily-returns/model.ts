export type Value = number | null;
export type Source = 'workbook' | 'school';
export type Period = 'day' | 'month' | 'year';
export type AmountLine = { label: string; amount: Value };
export const otherLabels = ['Monday wear', 'Thursday wear', 'Friday wear', 'Library fees and books', 'UC MAS', 'Admission fees'];

export type ClassLine = {
  name: string; enrolled: Value; present: Value; dailyCash: Value; totalCash: Value;
  other: Value[]; otherTotal: Value;
};
export type PaymentLine = { serial: string; name: string; className: string; amount: Value; block?: number; method?: string; item?: string; receipt?: string; category?: string; cash?: number };
export type AdmissionLine = { serial: string; name: string; className: string };
export type SheetCell = { v: string | number | null; f?: string };
export type SourceSheet = { name: string; cells: Record<string, SheetCell> };
export type FeeActivity = { label: string; billed: number; collected: number; cash: number };
export type BillLine = { serial: string; name: string; className: string; item: string; category: string; amount: number };
export type CountLine = { label: string; count: number };
export type AdmissionEvent = { serial: string; name: string; status: string };
type SummaryValues = {
  date: string; fees: Value; dailyCash: Value; other: Value; toBank: Value; banked: Value;
  payments: Value; enrolled: Value; present: Value; attendanceBase: Value; attendancePresent: Value;
  admissions: Value; schoolAdmissions: Value; billed: Value; applications: Value; activities: Value;
};
export type DailySummary = SummaryValues & { allocations?: AmountLine[]; feeActivity?: FeeActivity[] };
export interface DailyReport {
  school: string; date: string; source: Source; filename: string; summary: DailySummary;
  classes: ClassLine[]; payments: PaymentLine[]; admissions: AdmissionLine[];
  methods?: AmountLine[]; items?: AmountLine[]; bills?: BillLine[];
  schoolAdmissions?: AdmissionLine[]; admissionEvents?: AdmissionEvent[]; activities?: CountLine[];
  allocations: AmountLine[]; allocationSubtotal: Value; salaryWorking: Value;
  otherCash: AmountLine[]; banks: AmountLine[]; blocks: AmountLine[];
  worksheetTotals: AmountLine[]; sheets: SourceSheet[]; notes: string[];
}
export type Index = { school: string; currency: string; workbook: DailySummary[]; schoolRecords: DailySummary[] };
export const blankSummary = (date: string): SummaryValues => ({
  date, fees: null, dailyCash: null, other: null, toBank: null, banked: null, payments: null,
  enrolled: null, present: null, attendanceBase: null, attendancePresent: null, admissions: null, schoolAdmissions: null, billed: null, applications: null, activities: null
});
export function emptyReport(school: string, date: string, source: Source): DailyReport {
  return { school, date, source, filename: '', summary: blankSummary(date), classes: [], payments: [],
    admissions: [], allocations: [], allocationSubtotal: null, salaryWorking: null, otherCash: [],
    banks: [], blocks: [], worksheetTotals: [], sheets: [], notes: [] };
}
export const cents = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
export function sum(values: Value[]): Value {
  const recorded = values.filter((v): v is number => v !== null);
  return recorded.length ? cents(recorded.reduce((a, b) => a + b, 0)) : null;
}
export const rate = (n: Value, d: Value): Value => n !== null && d !== null && d > 0 ? n * 100 / d : null;
export function periodKey(date: string, period: Period) {
  return date.slice(0, period === 'day' ? 10 : period === 'month' ? 7 : 4);
}
export function shiftPeriod(date: string, period: Period, offset: number) {
  const d = new Date(date + 'T00:00:00Z');
  if (period === 'year') { d.setUTCMonth(0, 1); d.setUTCFullYear(d.getUTCFullYear() + offset); }
  if (period === 'month') { d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + offset); }
  if (period === 'day') d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}
export function periodStats(days: DailySummary[], anchor: string, period: Period) {
  const selected = days.filter(d => periodKey(d.date, period) === periodKey(anchor, period));
  const total = blankSummary(anchor);
  const fields = Object.keys(total).filter(k => k !== 'date') as (keyof Omit<SummaryValues,'date'>)[];
  const coverage = {} as Record<typeof fields[number],number>;
  for (const k of fields) {
    total[k] = sum(selected.map(d => d[k] ?? null));
    coverage[k] = selected.filter(d => d[k] != null).length;
  }
  const attendance = rate(total.attendancePresent, total.attendanceBase);
  const averageFees = total.fees !== null && coverage.fees ? total.fees / coverage.fees : null;
  return { total, count: selected.length, coverage, attendance, averageFees, dates: selected.map(d => d.date).sort().reverse() };
}
export function periodAllocations(days: DailySummary[]): AmountLine[] {
  const values = new Map<string, Value[]>();
  for (const day of days) for (const line of day.allocations ?? []) {
    const amounts = values.get(line.label) ?? [];
    amounts.push(line.amount);
    values.set(line.label, amounts);
  }
  return [...values].map(([label, amounts]) => ({ label, amount: sum(amounts) }));
}
export function periodFeeActivity(days: DailySummary[]): FeeActivity[] {
  const totals = new Map<string, FeeActivity>();
  for (const day of days) for (const row of day.feeActivity ?? []) {
    const total = totals.get(row.label) ?? { label: row.label, billed: 0, collected: 0, cash: 0 };
    total.billed = cents(total.billed + row.billed);
    total.collected = cents(total.collected + row.collected);
    total.cash = cents(total.cash + row.cash);
    totals.set(row.label, total);
  }
  return [...totals.values()];
}
export function classKey(value: string) {
  const numbers = ['one','two','three','four','five','six'];
  return value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[\s._-]+/g,'')
    .replace(/^(?:primary|basic|class|p|b)(one|two|three|four|five|six|[1-6])$/, (_all, n: string) => 'b' + (numbers.includes(n) ? numbers.indexOf(n) + 1 : n))
    .replace(/^(?:nursery|nur|n)([12])$/, 'n$1').replace(/^kindergarten/, 'kg');
}
export function schoolKey(value: string) {
  return value.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]/gu, '');
}

export type ExportSelection = {anchor:string; prior:string; period:Period; source:Source};
export function bounds(anchor:string,period:Period):[string,string]{
  if(period==='day')return [anchor,anchor];
  const start=period==='month'?anchor.slice(0,7)+'-01':anchor.slice(0,4)+'-01-01';
  return [start,shiftPeriod(shiftPeriod(start,period,1),'day',-1)];
}
