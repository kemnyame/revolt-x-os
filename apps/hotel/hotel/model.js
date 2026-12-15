// Shared form schema, permissions vocabulary and pure domain calculations.
export const groups = {
  overview: ['Overview', ''],
  stays: ['Reservations', 'booking calendar rates'],
  board: ['Room board', 'rooms types'],
  people: ['Guests', 'guests requests loyalty messages'],
  cleaning: ['Housekeeping', 'tasks linen laundry lost'],
  engineering: ['Maintenance', 'work schedules meters'],
  stock: ['Inventory', 'items moves procurement suppliers'],
  assets: ['Assets', 'assets transfers checks'],
  dining: ['Point of sale', 'pos orders kitchen menu tables'],
  events: ['Events', 'events venues packages setups'],
  money: ['Finance', 'folio payments charges shifts cash adjustments night'],
  ledger: ['Accounting', 'journal accounts bills bank taxes'],
  sales: ['Sales & marketing', 'companies leads offers outreach'],
  workforce: ['Staff & payroll', 'staff roster attendance leave training payroll'],
  security: ['Security', 'incidents visitors patrols'],
  reports: ['Reports', 'reports recurring'],
  approvals: ['Approvals', 'approvals rules'],
  audit: ['Audit trail', 'audit'],
  settings: ['Settings', 'hotel access catalog checkout delivery channels devices imports members roles'],
}
export const roles = {
  Administrator: '*',
  Manager:
    'overview stays board people cleaning engineering stock assets dining events money ledger sales workforce security reports approvals audit',
  Reception: 'overview stays board people money',
  Finance: 'overview money ledger reports approvals',
  Housekeeping: 'cleaning',
  Restaurant: 'dining stock reports approvals',
  Cashier: 'dining money',
  Storekeeper: 'stock',
  Facilities: 'assets engineering',
  Technician: 'engineering',
  'Human resources': 'workforce',
  Security: 'security',
  Sales: 'sales events',
  Auditor: '*',
  Guest: '',
}
export const allowed = (user, area) => user?.areas === '*' || (user?.areas || '').split(' ').includes(area)
export const areaOf = (k) => Object.keys(groups).find((g) => groups[g][1].split(' ').includes(k))
export const schema = {}
function def(k, title, one, fields, columns, mode = 'edit') {
  schema[k] = { k, title, one, fields, columns: columns.split(' '), mode, area: areaOf(k) }
}
const methods = 'Cash/Card/Mobile money/Bank transfer'
const process = 'Open/Assigned/In progress/Resolved/Closed'
const person = 'name*|Full name,email*:email,phone*,preferences:long'
export const requestTypes = [
  'Towels',
  'Housekeeping',
  'Room service',
  'Maintenance',
  'Feedback',
  'Complaint',
  'Amendment',
  'Cancellation',
  'Enquiry',
  'Pre-arrival',
]
def(
  'booking',
  'Reservations',
  'reservation',
  'arrival*:date,departure*:date,adults*:int,children:int,room*:@rooms,plan:@rates,promo|Offer code,source*:Direct/Website/Walk-in/Corporate/Travel agent/Group/Booking.com/Expedia,group|Group reference,company:@companies,guest:@guests|Existing guest,name|Guest name,email:email,phone,requests:long|Special requests,accessibility,arrivalTime:time,recurring:num|Recurring charge per night,reason|Move or amendment note,bookedBy|Booked by',
  'id name room arrival departure total collected balance paymentStatus status',
  'flow',
)
def(
  'rooms',
  'Rooms',
  'room',
  'name*|Room number,type*:@types,floor*,building*,features,status*:Ready/Inspected/Dirty/Cleaning/Out of order/Out of service',
  'name type floor building features status',
)
def(
  'types',
  'Room types',
  'room type',
  'name*,category*,capacity*:int,rate*:num|Nightly rate,included*:int|Included guests,extra:num|Extra guest fee,amenities:long,photo|Photo URL or local path',
  'name category capacity rate amenities',
)
def(
  'rates',
  'Rate plans',
  'rate plan',
  'name*,type:@types,category*:Standard/Seasonal/Corporate/Weekend/Weekday/Package,price*:num,from:date,to:date,company:@companies,inclusions:long,status*:Active/Inactive',
  'name type category price from to status',
)
def(
  'guests',
  'Profiles',
  'guest',
  person +
    ',tier*:Standard/VIP/Gold/Platinum,segment,accessibility,identity|ID type and masked reference,consent*:Service only/Marketing allowed,channel*:Email/SMS/WhatsApp/Portal',
  'name email phone tier points segment',
)
def(
  'requests',
  'Service requests',
  'request',
  'booking:@booking,category*:' +
    requestTypes.join('/') +
    ',name,email:email,room:@rooms,notes*:long|Request details,rating:rating,department*,assigned,response:long,status*:' +
    process,
  'id category room department assigned status',
)
def(
  'loyalty',
  'Loyalty',
  'reward',
  'guest*:@guests,action*:Reward/Redeem,points*:int,reason*',
  'date guest action points reason',
  'add',
)
def(
  'messages',
  'Communications',
  'message',
  'guest:@guests,recipient*,channel*:Portal/Email/SMS/WhatsApp/Push,subject*,notes*:long',
  'date recipient channel subject status',
  'add',
)
def(
  'tasks',
  'Cleaning',
  'task',
  'room*:@rooms,category*:Departure/Stayover/Arrival/Deep clean/Inspection,assigned,due*:date,notes:long|Defects or handover',
  'room category assigned due status',
  'flow',
)
def(
  'linen',
  'Linen stock',
  'textile',
  'name*,category*:Towel/Bed linen/Uniform/Table linen/Other,location*,initial*:num|Opening stock,cost:num',
  'name category location quantity issued washing lost',
)
def(
  'laundry',
  'Movements',
  'linen movement',
  'linen*:@linen,action*:Issue/Send to laundry/Receive clean/Return/Damage/Write-off/Replace,quantity*:num,location*,assigned,reason',
  'date linen action quantity location status',
  'add',
)
def(
  'lost',
  'Lost & found',
  'item',
  'name*,location*,date*:date,reportedBy*,assigned,claimant,notes:long,status*:Held/Claimed/Transferred/Disposed',
  'date name location reportedBy claimant status',
)
def(
  'work',
  'Work orders',
  'work order',
  'name*|Reported fault,category*,room:@rooms,asset:@assets,location*,priority*:Normal/High/Urgent/Low,impact,department*,assigned|Technician or contractor,due*:date,labour:num,parts:num,external:num,downtime:num|Downtime in hours,notes:long|Resolution and completion notes,status*:Open/Accepted/In progress/Completed/Returned',
  'id name location priority assigned due status',
)
def(
  'schedules',
  'Preventive care',
  'schedule',
  'name*,asset:@assets,location*,interval*:int|Interval in days,due*:date,assigned,certificate,notes:long',
  'name asset location due assigned interval',
)
def(
  'meters',
  'Utilities',
  'meter reading',
  'name*|Meter name,category*:Electricity/Water/Fuel/Generator hours/Other,date*:date,reading*:num,unit*,price*:num|Unit cost,refuelled:num,threshold:num|Alert above consumption',
  'date name category reading usage cost status',
  'add',
)
def(
  'items',
  'Stock',
  'stock item',
  'name*,category*,unit*,location*,initial*:num|Opening quantity,cost*:num|Opening unit cost,reorder*:num,batch,expiry:date,supplier:@suppliers',
  'name location quantity unit cost value status',
)
def(
  'moves',
  'Movements',
  'stock movement',
  'item*:@items,action*:Receipt/Issue/Return/Transfer/Adjustment/Count/Wastage/Write-off,quantity*:signed,cost:num|Receipt unit cost,to:@items|Transfer destination item,batch,expiry:date,department*,reason*',
  'date item action quantity variance reason status',
  'add',
)
def(
  'procurement',
  'Purchasing',
  'requisition',
  'item*:@items,supplier*:@suppliers,quantity*:num,cost*:num|Unit cost,department*,priority*:Normal/Emergency,due*:date,reason*',
  'id supplier item amount received due status',
  'add',
)
def(
  'suppliers',
  'Suppliers',
  'supplier',
  'name*,contact*,phone*,email:email,products:long,terms,performance:long',
  'name contact phone email products',
)
def(
  'assets',
  'Register',
  'asset',
  'name*,tag*|Asset tag,category*,serial,model|Make and model,supplier:@suppliers,acquired*:date,cost*:num,life*:int|Useful life in years,method*:Straight line/Declining balance/None,residual:num,department*,building*,floor,location*,room:@rooms,custodian*,warranty:date,description:long',
  'tag name location custodian cost condition status',
)
def(
  'transfers',
  'Lifecycle',
  'asset action',
  'asset*:@assets,action*:Accept/Transfer/Temporary move/Return/Disposal/Write-off/Replacement,department,building,floor,room:@rooms,location,custodian,due:date,replacement:@assets,reason*',
  'date asset action location custodian status',
  'add',
)
def(
  'checks',
  'Verification',
  'verification',
  'asset*:@assets,location*,condition*:Good/Fair/Damaged/Missing/Impaired,notes:long|Findings,next:date|Next check',
  'date asset location condition notes next',
  'add',
)
def(
  'menu',
  'Menu',
  'menu item',
  'name*,category*,outlet*,period*,price*:num,modifiers,recipe:long|Recipe (stock ID = quantity per line),status*:Available/Unavailable',
  'name category outlet period price status',
)
def(
  'tables',
  'Tables',
  'table',
  'name*,outlet*,capacity*:int,status*:Available/Reserved/Unavailable',
  'name outlet capacity status',
)
def(
  'orders',
  'Orders',
  'order',
  '',
  'id outlet service table amount collected balance paymentStatus method status',
  'none',
)
def(
  'venues',
  'Venues',
  'venue',
  'name*,capacity*:int,layout*,facilities:long,equipment:long',
  'name capacity layout facilities equipment',
)
def(
  'packages',
  'Packages',
  'package',
  'name*,price*:num|Per person,catering,refreshments,equipment,notes:long',
  'name price catering refreshments equipment',
)
def(
  'events',
  'Functions',
  'event',
  'name*,client*,email:email,venue*:@venues,start*:datetime-local,end*:datetime-local,pax*:int|Attendees,layout,resource|Exclusive equipment or resource,package:@packages,price*:num|Venue and extras,service:num|Event service fee,cost:num|Projected costs,assigned,notes:long|Setup instructions,status*:Enquiry/Quotation/Hold/Confirmed/Completed/Cancelled',
  'name client venue start amount balance status',
)
def(
  'setups',
  'Setup tasks',
  'setup task',
  'event*:@events,name*,assigned*,due*:date,notes:long,status*:' + process,
  'event name assigned due status',
)
def(
  'payments',
  'Payments',
  'payment',
  'target*:@folio|Folio or event,amount*:num,method*:' + methods + ',reference,notes',
  'id target amount taxIncluded method reference date status',
  'add',
)
def(
  'charges',
  'Charges',
  'charge',
  'target*:@folio,description*,department*:Restaurant/Bar/Laundry/Room service/Events/Other,amount*:num',
  'date target description department amount',
  'add',
)
def(
  'shifts',
  'Cashiers',
  'shift',
  'name*|Till or outlet,opening*:num|Opening float',
  'date name by opening expected closing variance status',
  'add',
)
def(
  'cash',
  'Cash movements',
  'cash movement',
  'action*:Cash in/Cash out,amount*:num,reason*',
  'date shift by action amount reason',
  'add',
)
def(
  'adjustments',
  'Adjustments',
  'adjustment',
  'target*:@folio,action*:Refund/Discount/Complimentary/Write-off/Void/Correction,amount*:num,payment:@payments|Original payment for refund,reason*',
  'date target action amount reason status',
  'add',
)
def('night', 'Night audit', 'night audit', '', 'date occupied revenue collected by', 'none')
def(
  'accounts',
  'Chart of accounts',
  'account',
  'name*,category*:Asset/Liability/Equity/Income/Expense,code*',
  'code name category balance',
)
def(
  'journal',
  'General ledger',
  'journal entry',
  'debit*:@accounts,credit*:@accounts,amount*:num,description*,reference*',
  'date debit credit amount description reference',
  'add',
)
def(
  'bills',
  'Payables',
  'supplier invoice',
  'supplier*:@suppliers,reference*,amount*:num,due*:date,notes:long',
  'reference supplier amount due status',
  'add',
)
def(
  'bank',
  'Bank matching',
  'statement line',
  'date*:date,reference*,amount*:signed,description*',
  'date reference amount description status',
  'add',
)
def(
  'taxes',
  'Tax register',
  'return',
  'name*,period*:month,category*:Sales tax/Levy/Payroll/Pension/Other,amount*:num,reference,notes:long',
  'name period category amount reference status',
  'add',
)
def(
  'companies',
  'Accounts',
  'business account',
  'name*,category*:Corporate/Travel agent,contact*,email*:email,phone,commitment:int|Room nights,terms:int|Credit days,limit:num|Credit limit',
  'name category contact commitment terms balance',
)
def(
  'leads',
  'Pipeline',
  'lead',
  'name*,company:@companies,contact*,amount:num,assigned,due*:date,notes:long|Proposal,status*:Enquiry/Proposal/Negotiation/Won/Lost',
  'name company amount due assigned status',
)
def(
  'offers',
  'Offers',
  'promotion',
  'name*,code*,discount*:percent,from*:date,to*:date,notes:long,status*:Active/Inactive',
  'name code discount from to status',
)
def(
  'outreach',
  'Campaigns',
  'campaign',
  'name*,segment*,subject*,notes*:long',
  'date name segment recipients subject',
  'add',
)
def(
  'staff',
  'Employees',
  'employee',
  'name*,email*:email,phone*,department*,designation*,start*:date,emergency*,bankRef|Payroll beneficiary ID,salary*:num|Monthly base salary,status*:Active/On leave/Inactive',
  'name department designation phone start status',
)
def(
  'roster',
  'Duty roster',
  'shift',
  'employee*:@staff,name*|Shift,start*:datetime-local,end*:datetime-local,notes:long|Handover',
  'employee name start end notes',
)
def(
  'attendance',
  'Attendance',
  'attendance record',
  'employee*:@staff,start*:datetime-local,end:datetime-local,source*:Manual/Device,notes',
  'employee start end source hours',
)
def(
  'leave',
  'Leave',
  'leave request',
  'employee*:@staff,category*:Annual/Sick/Parental/Other,from*:date,to*:date,reason*',
  'employee category from to reason status',
  'add',
)
def(
  'training',
  'Development',
  'review',
  'employee*:@staff,category*:Training/Certification/Performance/Onboarding,name*,date*:date,due:date,notes:long|Outcome or training needs',
  'employee name category date due notes',
)
def(
  'payroll',
  'Payroll',
  'payslip',
  'employee*:@staff,period*:month,allowance:num,overtime:num,deductions:num,relief:num,notes:long',
  'employee period gross tax pension net status',
  'add',
)
def(
  'incidents',
  'Incidents',
  'incident',
  'name*,category*:Safety/Guest/Employee/Damage/Theft/Operational/Security,occurred*:datetime-local,location*,severity*:Low/Medium/High/Critical,persons,notes*:long|Narrative,cctv|CCTV reference,assigned,due:date,resolution:long|Corrective action,status*:Reported/Investigating/Escalated/Resolved',
  'id name occurred severity assigned due status',
)
def(
  'visitors',
  'Visitors',
  'visitor',
  'name*,category*:Visitor/Contractor,host*,purpose*,start*:datetime-local,end:datetime-local,pass',
  'name category host start end pass',
)
def(
  'patrols',
  'Shift logs',
  'log',
  'name*,category*:Patrol/Inspection/Handover,location*,officer*,occurred*:datetime-local,notes*:long',
  'occurred name category location officer notes',
)
def('approvals', 'Approval queue', 'approval', '', 'id action target amount by date status', 'none')
def(
  'rules',
  'Approval limits',
  'rule',
  'action*,role*:@roles,department,limit*:num,independent*:Yes/No',
  'action role department limit independent',
)
def(
  'recurring',
  'Scheduled reports',
  'schedule',
  'name*|Report,recipient*:@members,frequency*:Daily/Weekly/Monthly,due*:date,status*:Active/Paused',
  'name recipient frequency due status',
)
def(
  'members',
  'Users',
  'user',
  'name*,email*:email,role*:@roles,department,status*:Active/Disabled',
  'name email role department status',
)
def('roles', 'Roles', 'role', 'name*,areas*:areas,mode*:Edit/Read only', 'name areas mode')
def(
  'devices',
  'Hardware',
  'device',
  'name*,category*:Lock/Attendance/CCTV/Terminal/Scanner/Printer/Network/Other,serial*,location*,supplier:@suppliers,installed:date,notes:long,status*:Planned/Installed/Testing/In service/Offline',
  'name category location serial status',
)
def(
  'channels',
  'Integrations',
  'integration job',
  'category*:Channel manager/Accounting/Smart lock/Attendance/Bank/Tax filing/Payroll/Messaging/AI,reference*,notes*:long|Instructions or payload',
  'date category reference notes status',
  'add',
)
def(
  'hotel',
  'Property',
  'property',
  'name*,branch*,location*,email*:email,phone*,facilities:long,hours,description:long,announcement:long,social:url,policy:long,privacy:long,checkIn*:time,checkOut*:time,deposit*:percent,cancelDays*:int|Free cancellation days,penalty*:percent|Late cancellation fee %,noShow*:percent|No-show fee %,childFee*:num,tax*:percent,levy*:percent,service*:percent,rounding*:0.01/0.05/1,prefix*,loyaltyRate:num|Points per GHS,independent*:Yes/No|Require a second approver,limit*:num|Default approval limit,employeePension:percent,employerPension:percent,bands:long|Monthly bands (upper limit = percent per line),notifications*:Portal/Email/SMS/WhatsApp,reminderDays:int,retention:int|Backup retention days',
  'name branch phone email',
  'config',
)
def('audit', 'Audit trail', 'entry', '', 'at actor action target details', 'none')
export const title = (s) =>
  (s || '').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (x) => x.toUpperCase())
export function fields(spec) {
  return !spec
    ? []
    : spec.split(',').map((raw) => {
        let [pair, label] = raw.split('|'),
          [key, type = 'text'] = pair.split(':'),
          req = key.endsWith('*')
        key = key.replace('*', '')
        return {
          key,
          type,
          req,
          label: label || title(key),
          choices: type.includes('/') ? type.split('/') : null,
          link: type[0] === '@' ? type.slice(1) : null,
        }
      })
}
export const round = (v) => Math.round((+v + Number.EPSILON) * 100) / 100
export const sum = (a, key = 'amount') =>
  round(a.reduce((s, x) => s + +(typeof key === 'function' ? key(x) : x[key] || 0), 0))
export const iso = (d = new Date()) => new Date(d).toISOString().slice(0, 10)
export const plus = (d, n) => iso(new Date(d).getTime() + n * 86400000)
export const days = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000)
export const active = (b) => ['Confirmed', 'In house', 'Pending'].includes(b.status)
export const overlaps = (a, b, c, d) => a < d && c < b
export const list = (data, k) => data[k] || []
export const one = (d, k, id) => list(d, k).find((x) => x.id === id)
export const ready = (r) => !['Out of service', 'Out of order'].includes(r.status)
export const free = (d, r, v) =>
  ready(r) &&
  !list(d, 'booking').some(
    (b) =>
      b.id !== v.id &&
      active(b) &&
      b.room === r.id &&
      overlaps(v.arrival, v.departure, b.arrival, b.departure),
  )
export const match = (d, r, v) =>
  free(d, r, v) && Number(v.adults || 1) + Number(v.children || 0) <= one(d, 'types', r.type).capacity
export function quote(d, v) {
  const h = d.hotel[0],
    r = one(d, 'rooms', v.room),
    t = one(d, 'types', r?.type),
    n = days(v.arrival, v.departure),
    p = one(d, 'rates', v.plan)
  if (!t || !(n > 0 && n <= 366)) return { error: 'Choose a room and dates for a stay of 1 to 366 nights.' }
  if (
    v.plan &&
    (!p ||
      p.status !== 'Active' ||
      (p.type && p.type !== t.id) ||
      (p.company && p.company !== v.company) ||
      (p.from && p.from > v.arrival) ||
      (p.to && p.to < plus(v.departure, -1)))
  )
    return { error: 'This rate plan does not cover this stay.' }
  let offer = list(d, 'offers').find(
    (x) =>
      x.code.toUpperCase() === v.promo?.trim().toUpperCase() &&
      x.status === 'Active' &&
      x.from <= v.arrival &&
      x.to >= v.arrival,
  )
  if (v.promo && !offer) return { error: 'The offer code is invalid for these dates.' }
  const nights = []
  for (let i = 0; i < n; i++) {
    let date = plus(v.arrival, i),
      weekend = [5, 6].includes(new Date(date).getUTCDay()),
      apply = p && (!['Weekend', 'Weekday'].includes(p.category) || (p.category === 'Weekend') === weekend)
    let base = round(
      ((apply ? p.price : t.rate) +
        Math.max(0, +v.adults - t.included) * (t.extra || 0) +
        Number(v.children || 0) * h.childFee) *
        (1 - (offer?.discount || 0) / 100),
    )
    let tax = round((base * h.tax) / 100 + (date === v.arrival ? Number(h.flatTax || 0) : 0)),
      levy = round((base * h.levy) / 100),
      service = round((base * h.service) / 100),
      amount = round(
        Math.round((base + tax + levy + service + Number(v.recurring || 0)) / h.rounding) * h.rounding,
      )
    nights.push({ date, base, tax, levy, service, amount })
  }
  let total = sum(nights)
  return {
    nights,
    total,
    tax: sum(nights, 'tax'),
    levy: sum(nights, 'levy'),
    service: sum(nights, 'service'),
    deposit: round((total * h.deposit) / 100),
  }
}
export const lines = (d, k, id) => list(d, k).filter((x) => x.target === id)
export const paid = (d, id) =>
  sum(lines(d, 'payments', id).filter((x) => ['Paid', 'Reconciled', 'Refunded'].includes(x.status)))
export const due = (d, x) =>
  round(
    (x.kind === 'booking'
      ? x.total - sum(lines(d, 'charges', x.id).filter((c) => c.nightly))
      : x.kind === 'events'
        ? x.amount
        : 0) +
      sum(lines(d, 'charges', x.id)) -
      paid(d, x.id),
  )
export const roomState = (d, r) =>
  list(d, 'booking').some((b) => b.status === 'In house' && b.room === r.id)
    ? 'Occupied'
    : !ready(r)
      ? 'Out of service'
      : ['Dirty', 'Cleaning'].includes(r.status)
        ? 'Housekeeping'
        : list(d, 'booking').some((b) => active(b) && b.room === r.id && b.arrival <= d.hotel[0].day)
          ? 'Reserved'
          : 'Available'
export const money = (v, cur = true) =>
  (cur ? 'GHS ' : '') +
  Number(v || 0).toLocaleString('en-GB', {
    maximumFractionDigits: 2,
    minimumFractionDigits: Number.isInteger(Number(v)) ? 0 : 2,
  })
export const dateText = (v, year = false) =>
  !v
    ? '—'
    : new Date(v + 'T12:00:00Z').toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: year ? 'numeric' : undefined,
        timeZone: 'UTC',
      })
export const unique = {
  rooms: 'name',
  assets: 'tag',
  members: 'email',
  roles: 'name',
  rates: 'name',
  offers: 'code',
  types: 'name',
  devices: 'serial',
  accounts: 'code',
  payments: 'reference',
  venues: 'name',
  tables: 'name',
  bank: 'reference',
}
export const folios = (d) => [...list(d, 'booking'), ...list(d, 'events'), ...list(d, 'companies')]
export const label = (x) => (x ? x.name || x.tag || x.subject || x.description || x.id : '—')
export function depreciation(x, date) {
  let years = Math.max(0, days(x.acquired, date) / 365),
    net = x.cost
  if (x.method === 'Straight line') net -= (years * (x.cost - (x.residual || 0))) / x.life
  if (x.method === 'Declining balance') net *= Math.pow(1 - Math.min(1, 2 / x.life), years)
  return round(Math.max(x.residual || 0, net))
}

export const hasJob = (u, ...names) =>
  u.grants
    ? u.grants.some((g) => g.edit.length && names.includes(g.name))
    : names.includes(u.role) && !u.readOnly
export const departments = (u) =>
  ['Housekeeping', 'Restaurant', 'Technician']
    .filter((n) => hasJob(u, n))
    .map((n) => (n === 'Technician' ? 'Engineering' : n))
