import { unzipSync, strFromU8 } from 'fflate';
import { cents, classKey, emptyReport, otherLabels, schoolKey, sum } from './model.js';
import type { DailyReport, SourceSheet, SheetCell, Value } from './model.js';

export const maxWorkbookBytes = 2 * 1024 * 1024;
type Xml = (source: string) => Document;
const letters = (name: string) => name.replace(/\d+/g, '');
const rowOf = (name: string) => Number(name.replace(/[A-Z]/g, ''));
const textAt = (s: SourceSheet, a: string) => String(s.cells[a]?.v ?? '').trim();
const numberAt = (s: SourceSheet, a: string): Value => {
  const value = s.cells[a]?.v;
  if (value == null || value === '') return null;
  const n = typeof value === 'number' ? value : Number(value.replace(/,/g, '').trim());
  return Number.isFinite(n) ? n : null;
};
const elements = (root: Document | Element, name: string) => Array.from(root.getElementsByTagName(name));

// Excel stores a shared formula only at the first cell of its range.
function translateShared(formula: string, origin: string, target: string) {
  const colNumber = (label:string) => [...label].reduce((n,c)=>26*n+c.charCodeAt(0)-64,0);
  const colName = (n:number) => { let s=''; while(n>0){n--;s=String.fromCharCode(65+n%26)+s;n=Math.floor(n/26)} return s; };
  const rows = rowOf(target)-rowOf(origin), cols=colNumber(letters(target))-colNumber(letters(origin));
  return formula.replace(/"(?:[^"]|"")*"|'(?:[^']|'')*'|(?<![A-Za-z0-9_.])(\$?)([A-Z]{1,3})(\$?)([1-9]\d*)(?![A-Za-z0-9_(.])/g,
    (token, lockCol:string|undefined, col:string, lockRow:string, row:string) => {
      if(lockCol === undefined)return token;
      const x=colNumber(col)+(lockCol?0:cols), y=Number(row)+(lockRow?0:rows);
      return x<1 || y<1 ? '#REF!' : lockCol+colName(x)+lockRow+y;
    });
}
function readSheets(bytes: Uint8Array, parseXml: Xml): SourceSheet[] {
  if (!bytes.length || bytes.length > maxWorkbookBytes) throw Error('Choose an Excel .xlsx file of up to 2 MB.');
  let count = 0, size = 0;
  const files = unzipSync(bytes, { filter(entry) {
    if (++count > 600) throw Error('The workbook has too many files.');
    if (!/^xl\/(?:workbook\.xml|_rels\/workbook\.xml\.rels|sharedStrings\.xml|worksheets\/[^/]+\.xml)$/.test(entry.name)) return false;
    size += entry.originalSize;
    if (size > 12 * 1024 * 1024 || entry.originalSize > 5 * 1024 * 1024) throw Error('This daily workbook is too large to import.');
    return true;
  } });
  function xml(path: string) {
    if (!files[path]) throw Error('The Excel workbook is missing ' + path + '.');
    const source = strFromU8(files[path]!);
    if (/<!(DOCTYPE|ENTITY)\b/i.test(source)) throw Error('Unsupported worksheet XML.');
    const doc = parseXml(source);
    if (doc.getElementsByTagName('parsererror').length) throw Error('A worksheet could not be read.');
    return doc;
  }
  const workbook = xml('xl/workbook.xml'), rels = xml('xl/_rels/workbook.xml.rels');
  const lookup = new Map(elements(rels,'Relationship').map(r => [r.getAttribute('Id'), r.getAttribute('Target') || '']));
  const strings = files['xl/sharedStrings.xml'] ? elements(xml('xl/sharedStrings.xml'),'si').map(si =>
    elements(si,'t').map(t => t.textContent ?? '').join('')) : [];
  return ['Daily Summary','School Fees Payment'].map(required => {
    const sheet = elements(workbook,'sheet').find(s => s.getAttribute('name')?.trim().toLowerCase() === required.toLowerCase());
    if (!sheet) throw Error('The workbook needs a sheet named “' + required + '”.');
    const target = lookup.get(sheet.getAttribute('r:id'));
    if (!target) throw Error('The worksheet reference is missing.');
    const path = target.startsWith('/xl/') ? target.slice(1) : 'xl/' + target.replace(/^\.\//,'');
    if (!/^xl\/worksheets\/[^/]+\.xml$/.test(path)) throw Error('Unsupported worksheet reference.');
    const cells: Record<string,SheetCell> = {};
    const shared = new Map<string,{addr:string,formula:string}>(), followers:{addr:string,id:string}[]=[];
    for (const cell of elements(xml(path),'c')) {
      const addr = (cell.getAttribute('r') || '').toUpperCase();
      if (!/^[A-Z]{1,3}[1-9]\d{0,6}$/.test(addr)) continue;
      const t = cell.getAttribute('t'), raw = elements(cell,'v')[0]?.textContent, f=elements(cell,'f')[0], formula = f?.textContent;
      if(f?.getAttribute('t')==='shared'){
        const id=f.getAttribute('si') ?? '';
        if(formula)shared.set(id,{addr,formula});else followers.push({addr,id});
      }
      let value: string | number | null = raw ?? null;
      if (t === 's' && raw != null) value = strings[Number(raw)] ?? '';
      else if (t === 'inlineStr') value = elements(cell,'t').map(x => x.textContent ?? '').join('');
      else if ((!t || t === 'n') && raw != null && raw !== '' && Number.isFinite(Number(raw))) value = Number(raw);
      if ((value == null || value === '') && !f) continue;
      if (rowOf(addr) > 1200 || letters(addr).length > 1) throw Error('This file extends beyond the supported daily return layout.');
      cells[addr] = formula ? { v: value, f: formula } : { v: value };
    }
    for(const item of followers){
      const origin=shared.get(item.id);
      if(!origin)throw Error('A shared Excel formula has no reference cell.');
      cells[item.addr]!.f=translateShared(origin.formula,origin.addr,item.addr);
    }
    return { name: required, cells };
  });
}
function locate(s: SourceSheet, col: string, pattern: RegExp, after = 0): number {
  const found = Object.keys(s.cells).find(a => letters(a) === col && rowOf(a) > after && pattern.test(textAt(s, a)));
  if (!found) throw Error('The “' + s.name + '” sheet is missing a required section in column ' + col + '. Use the daily return layout.');
  return rowOf(found);
}
function getDate(s: SourceSheet, row: number): string {
  const cells = Object.entries(s.cells).filter(([a]) => rowOf(a) === row).map(([,c]) => c.v);
  const header = cells.join(' ');
  const iso = header.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/);
  const local = header.match(/\b(\d{1,2})[/. -](\d{1,2})[/. -](\d{4})\b/);
  let result = iso ? [iso[1],iso[2],iso[3]] : local ? [local[3],local[2],local[1]] : null;
  if (!result) {
    const serial = cells.find((v): v is number => typeof v === 'number' && v >= 33000 && v < 110000);
    if (serial) return new Date(Date.UTC(1899,11,30) + Math.floor(serial) * 86400000).toISOString().slice(0,10);
    throw Error('Enter the report date as day/month/year on both sheets.');
  }
  const date = result.map((v,i) => String(v).padStart(i === 0 ? 4 : 2,'0')).join('-');
  const check = new Date(date+'T00:00:00Z');
  if (!Number.isFinite(check.valueOf()) || check.toISOString().slice(0,10) !== date) throw Error('The report date is invalid.');
  return date;
}
const columns = ['I','J','K','L','M','N'];
// Keep each school's headings. Expand only the abbreviations in the standard daily sheet.
function cashHeading(sheet:SourceSheet,col:string,i:number) {
  const name=textAt(sheet,col+'3'),sub=textAt(sheet,col+'4');
  const norm=(name+' '+sub).toLowerCase().replace(/[^a-z0-9]/g,'');
  const common=[['uniformmw','mw','mondaywear'],['tw','thursdaywear'],['fw','fridaywear'],
    ['libraryfeebooks','libraryfeesandbooks'],['ucmas'],['admissionfee','admissionfees']];
  if(common[i]?.includes(norm))return otherLabels[i]!;
  if(name.toLowerCase()===sub.toLowerCase())return name||('Other cash '+(i+1));
  return [name,sub].filter(Boolean).join(' ')||('Other cash '+(i+1));
}
const informative = (a: Value, b: Value) => a !== null && b !== null && Math.abs(a-b) >= 0.01 - 1e-8;

export function parseDailyWorkbook(bytes: Uint8Array, filename: string, xml: Xml): DailyReport {
  const sheets = readSheets(bytes, xml);
  const s = sheets[0]!, p = sheets[1]!, school = textAt(s,'A1'), date = getDate(s,2);
  if (!school || schoolKey(school) !== schoolKey(textAt(p,'A1'))) throw Error('The school name must agree on both sheets.');
  if (date !== getDate(p,3)) throw Error('The dates on the two sheets do not agree.');
  if (!/^class$/i.test(textAt(s,'A3')) || !/name of student/i.test(textAt(p,'B4'))) throw Error('Use the Daily Summary and School Fees Payment layout.');
  const out = emptyReport(school, date, 'workbook');
  out.filename = filename; out.sheets = sheets;
  const totalRow = locate(s,'A',/^total$/i);
  for (let r=5; r<totalRow; r++) {
    const name = textAt(s,'A'+r); if (!name) continue;
    const other = columns.map(c => numberAt(s,c+r));
    const dailyCash = numberAt(s,'E'+r);
    out.classes.push({name, enrolled: numberAt(s,'B'+r), present: numberAt(s,'C'+r), dailyCash,
      totalCash: numberAt(s,'G'+r) ?? dailyCash, other, otherTotal: numberAt(s,'O'+r) ?? sum(other)});
  }
  if (!out.classes.length) throw Error('The daily summary needs at least one class.');
  for (const [index, cols] of [['A','B','C','D'],['F','G','H','I'],['K','L','M','N']].entries()) {
    const [serial, name, cls, amt] = cols as [string,string,string,string];
    const end = locate(p,name,new RegExp('^sub[ -]?total\\s*' + (index+1) + '$','i'));
    for (let r=5; r<end; r++) {
      const student = textAt(p,name+r), className = textAt(p,cls+r), amount = numberAt(p,amt+r);
      if (!student && !className && amount === null) continue;
      out.payments.push({serial:textAt(p,serial+r),name:student,className,amount,block:index+1});
    }
    const entries = out.payments.filter(x => x.block === index+1);
    out.blocks.push({label:'Payment block '+(index+1),amount:numberAt(p,amt+end) ?? (entries.length ? sum(entries.map(x=>x.amount)) : 0)});
  }
  const start = locate(s,'A',/^daily\s+cash\s+rec(?:ei|ie)ved$/i, totalRow);
  const end = locate(s,'E',/^sub[ -]?total$/i, start);
  for (let r=start+1; r<end; r++) {
    const label = textAt(s,'A'+r); if (!label) continue;
    const amount = numberAt(s,'F'+r) ?? numberAt(s,'G'+r);
    if (/salaries/i.test(label) && !Object.hasOwn(s.cells,'F'+r) && !Object.hasOwn(s.cells,'G'+r)) {
      out.salaryWorking = numberAt(s,'E'+r);
    } else out.allocations.push({label:label.replace(/maintenanc fees/i,'Maintenance Fees'),amount});
  }
  out.allocationSubtotal = numberAt(s,'F'+end) ?? sum(out.allocations.map(a=>a.amount));
  const bankRow = locate(s,'A',/^total\s+cash\s+to\s+bank/i,end);
  for (let r=start+2; r<=bankRow; r++) {
    const name = textAt(s,'J'+r), className = textAt(s,'O'+r);
    if (name || className) out.admissions.push({serial:textAt(s,'I'+r),name,className});
  }
  for (const [a,c] of Object.entries(p.cells)) if (letters(a)==='G' && /^cash\s+to\s+/i.test(String(c.v))) {
    out.banks.push({label:String(c.v).replace(/^cash\s+to\s+/i,''),amount:numberAt(p,'I'+rowOf(a))});
  }
  out.otherCash = columns.map((c,i) => ({label:cashHeading(s,c,i),amount:numberAt(s,c+totalRow) ?? sum(out.classes.map(x=>x.other[i] ?? null))}));
  const feeTotalRow = locate(p,'L',/^total fees$/i);
  const feeTotal = numberAt(p,'N'+feeTotalRow), detailFees = sum(out.payments.map(x=>x.amount));
  const dailyCash = numberAt(s,'G'+totalRow) ?? sum(out.classes.map(x=>x.totalCash));
  const other = numberAt(s,'O'+totalRow) ?? sum(out.otherCash.map(x=>x.amount));
  const toBank = numberAt(s,'F'+bankRow) ?? sum([dailyCash,other]);
  const banked = sum(out.banks.map(x=>x.amount));
  const paired = out.classes.filter(x => x.enrolled !== null && x.enrolled > 0 && x.present !== null);
  Object.assign(out.summary, { fees: detailFees ?? feeTotal, dailyCash, other, toBank, banked,
    enrolled: numberAt(s,'B'+totalRow) ?? sum(out.classes.map(x=>x.enrolled)),
    present: numberAt(s,'C'+totalRow) ?? sum(out.classes.map(x=>x.present)),
    attendanceBase: sum(paired.map(x=>x.enrolled)), attendancePresent: sum(paired.map(x=>x.present)),
    payments: out.payments.length, admissions: out.admissions.length, allocations: out.allocations });
  for (let r=feeTotalRow-3; r<=Math.max(...Object.keys(p.cells).map(rowOf)); r++) {
    const label = textAt(p,'L'+r); if (!label || /overall summary/i.test(label)) continue;
    out.worksheetTotals.push({label,amount:numberAt(p,'N'+r)});
  }
  const feeBank = out.worksheetTotals.find(l=>/^total\s+cash\s+to\s+bank/i.test(l.label))?.amount ?? null;
  const warnings = out.notes;
  if (informative(feeTotal, detailFees)) warnings.push('The fee-sheet total differs from the payment entries.');
  if (informative(dailyCash,out.summary.fees)) warnings.push('Daily cash differs from the itemised fee payments.');
  if (informative(toBank,feeBank)) warnings.push('The two worksheets show different amounts to bank.');
  if (informative(toBank,banked)) warnings.push('The recorded bank split differs from the amount to bank.');
  if (informative(dailyCash,out.allocationSubtotal)) warnings.push('The allocation subtotal differs from daily cash.');
  if (out.payments.some(x=>x.amount === null || !x.name || !x.className)) warnings.push('Some payment entries have missing names, classes or amounts.');
  const missing = out.classes.filter(x => x.enrolled === null || x.present === null);
  if (missing.length) warnings.push('Attendance was incomplete for ' + missing.map(x=>x.name.trim()).join(', ') + '. The rate uses classes with both a register and a headcount.');
  const classAmounts = new Map<string,number>();
  for (const p of out.payments) if (p.amount !== null) classAmounts.set(classKey(p.className),(classAmounts.get(classKey(p.className)) ?? 0)+p.amount);
  const differences = out.classes.filter(c => Math.abs(cents(c.totalCash ?? 0) - cents(classAmounts.get(classKey(c.name)) ?? 0)) > 0.009).map(c=>c.name);
  const unmatched = [...classAmounts.keys()].filter(k=>!out.classes.some(c=>classKey(c.name)===k));
  if (differences.length || unmatched.length) warnings.push('Class cash and payment entries need review for ' + [...differences,...unmatched].join(', ') + '.');
  return out;
}
