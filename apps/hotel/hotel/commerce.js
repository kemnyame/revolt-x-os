import { list, one, fields, schema, requestTypes, sum, round, due, paid, lines } from './model.js'
export const stages = ['Before arrival', 'In house', 'After departure', 'Any stay']
export function stage(b) {
  return b.status === 'In house'
    ? stages[1]
    : ['Pending', 'Confirmed'].includes(b.status)
      ? stages[0]
      : stages[2]
}
export function services(h, b) {
  return (h.services || []).filter((s) => s.active && [stage(b), stages[3]].includes(s.stage))
}
export const dropdowns = {
  department: [
    'Reception',
    'Restaurant',
    'Housekeeping',
    'Engineering',
    'Finance',
    'Management',
    'Security',
    'Sales',
    'Human resources',
    'Laundry',
    'Bar',
    'Room service',
    'Events',
    'Other',
  ],
  source: fields(schema.booking.fields).find((f) => f.key === 'source').choices,
  outlet: ['Restaurant', 'Bar', 'Room service', 'Pool bar'],
  unit: ['Piece', 'Box', 'Bottle', 'Bag', 'Pack', 'Roll', 'kg', 'g', 'L', 'ml'],
  period: ['Breakfast', 'Lunch', 'Dinner', 'All day', 'Late night'],
  building: ['Main', 'Annex', 'Garden'],
  designation: ['Manager', 'Supervisor', 'Receptionist', 'Chef', 'Room attendant', 'Technician', 'Cashier'],
  layout: ['Theatre', 'Classroom', 'Boardroom', 'Banquet', 'Cocktail', 'U-shape'],
  floor: ['Ground', '1', '2', '3', '4', '5'],
  location: ['Main store', 'Kitchen', 'Laundry', 'Reception', 'Restaurant', 'Bar'],
  category: ['Food', 'Drinks', 'Housekeeping', 'Linen', 'Electrical', 'Furniture', 'Plumbing', 'Other'],
}
export function defaultConfig(d, sample) {
  const h = d.hotel[0]
  h.options = Object.fromEntries(
    Object.entries(dropdowns).map(([k, def]) => [
      k,
      [
        ...new Set([
          ...def,
          ...Object.values(d)
            .flat()
            .filter(
              (x) =>
                x.kind !== 'hotel' &&
                (k !== 'source' || x.kind === 'booking') &&
                (k !== 'period' || x.kind === 'menu'),
            )
            .map((x) => x[k])
            .filter((x) => typeof x === 'string' && x.length > 0 && x.length <= 70),
        ]),
      ],
    ]),
  )
  h.services = requestTypes
    .filter((n) => n !== 'Enquiry')
    .map((name) => ({
      name,
      active: true,
      department:
        {
          Towels: 'Housekeeping',
          Housekeeping: 'Housekeeping',
          'Room service': 'Restaurant',
          Maintenance: 'Engineering',
        }[name] || 'Reception',
      stage: ['Amendment', 'Cancellation', 'Pre-arrival'].includes(name)
        ? stages[0]
        : ['Complaint', 'Feedback'].includes(name)
          ? stages[3]
          : stages[1],
    }))
  h.minPay = 30
  h.maxPay = 100
  h.flatTax = 0
  h.allowFull = true
  if (sample) {
    h.tax = 5
    h.services.push({ name: 'Airport pickup', department: 'Reception', stage: stages[0], active: true })
  }
}
export function choicesFor(d, f) {
  const h = d.hotel?.[0],
    k = f.key
  if (!h?.options || f.link) return f.choices
  if (k === 'category' && f.choices?.includes('Pre-arrival'))
    return h.services.map((x) => x.name).concat('Enquiry')
  if (k === 'source' && f.choices?.includes('Website')) return h.options.source
  if (f.choices) return f.choices
  if (f.type === 'text' && (k !== 'location' || !f.req) && Object.hasOwn(dropdowns, k)) return h.options[k]
  return f.choices
}
export function limits(h, b) {
  const balance = round(b.balance),
    total = round(b.gross ?? b.total)
  const min = Math.min(
    balance,
    Math.max(0.01, round((total * (h.minPay ?? 30)) / 100), round(b.deposit - (b.collected || 0))),
  )
  const max = Math.min(balance, Math.max(min, round((total * (h.maxPay ?? 100)) / 100)))
  return { min, max, balance, full: !!h.allowFull || max === balance }
}
export function inRange(amount, r) {
  return (
    Number.isFinite(amount) &&
    amount > 0 &&
    round(amount) === amount &&
    ((amount >= r.min && amount <= r.max) || (r.full && amount === r.balance))
  )
}
export function bill(d, b) {
  const collected = paid(d, b.id),
    balance = due(d, b),
    gross = round(balance + collected)
  const charges = lines(d, 'charges', b.id).filter((c) => !c.nightly)
  const taxTotal = round((b.tax || 0) + (b.levy || 0) + sum(charges, 'tax') + sum(charges, 'levy'))
  return {
    gross,
    collected,
    balance,
    taxTotal,
    paymentStatus: balance <= 0 ? (balance < 0 ? 'Credit' : 'Paid') : collected > 0 ? 'Part paid' : 'Unpaid',
  }
}
export function taxPortion(b, amount) {
  if (!(b.gross > 0)) return 0
  const portion = (n) => round(b.taxTotal * Math.max(0, Math.min(1, n / b.gross)))
  return round(portion(round(b.collected + amount)) - portion(b.collected))
}
// Reservations are paid first. Excess covers posted restaurant bills oldest first.
// Recompute from settled amounts so refunds also reverse the allocation.
export function reconcile(d) {
  for (const b of list(d, 'booking')) {
    const v = bill(d, b)
    const orders = list(d, 'orders')
      .filter((x) => x.booking === b.id && x.method === 'Room charge')
      .reverse()
    let remaining = Math.max(0, round(v.collected - Math.max(0, v.gross - sum(orders))))
    for (const x of orders) {
      x.collected = round(Math.min(remaining, x.amount))
      remaining = round(remaining - x.collected)
      x.balance = round(x.amount - x.collected)
      x.paymentStatus = x.balance === 0 ? 'Paid' : x.collected ? 'Part paid' : 'Unpaid'
    }
    let prior = 0
    for (const p of lines(d, 'payments', b.id).reverse()) {
      if (['Paid', 'Refunded', 'Reconciled'].includes(p.status)) {
        if (p.taxIncluded == null) p.taxIncluded = taxPortion({ ...v, collected: prior }, p.amount)
        prior = round(prior + p.amount)
      }
    }
  }
  for (const x of list(d, 'orders'))
    if (!x.booking) {
      x.collected = x.status === 'Paid' ? x.amount : 0
      x.paymentStatus = x.status === 'Paid' ? 'Paid' : 'Unpaid'
      x.balance = round(x.amount - x.collected)
    }
}
export const publicOrder = (x) => ({
  id: x.id,
  booking: x.booking,
  date: x.date,
  outlet: x.outlet,
  amount: x.amount,
  collected: x.collected,
  balance: x.balance,
  paymentStatus: x.paymentStatus,
  tax: x.tax,
  levy: x.levy,
})
