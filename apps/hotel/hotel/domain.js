import {
  groups,
  hasJob,
  departments,
  schema,
  areaOf,
  allowed,
  fields,
  round,
  sum,
  one,
  list,
  days,
  plus,
  overlaps,
  active,
  ready,
  match,
  quote,
  folios,
  paid,
  due,
  lines,
  unique,
  requestTypes,
} from './model.js'
import { choicesFor, services } from './commerce.js'
export class HotelError extends Error {
  constructor(msg, status = 422) {
    super(msg)
    this.status = status
  }
}
export function check(v, msg, status) {
  if (!v) throw new HotelError(msg, status)
  return v
}
export const uid = (prefix = '') =>
  prefix + crypto.randomUUID().replaceAll('-', '').slice(0, 10).toUpperCase()
export const needsApproval = [
  'adjustments',
  'procurement',
  'leave',
  'transfers',
  'payroll',
  'journal',
  'bills',
  'taxes',
  'offers',
  'rates',
]

export function userFor(d, u) {
  const m = list(d, 'members').find(
    (x) => x.uid === u.uid || (!x.uid && x.email.toLowerCase() === u.email.toLowerCase()),
  )
  const role = m?.status === 'Active' ? one(d, 'roles', m.role) : null
  return {
    ...u,
    name: m?.name || u.name,
    role: role?.name || 'Guest',
    areas: role?.areas || '',
    readOnly: role?.mode === 'Read only',
    member: m?.id,
  }
}
export function write(u, k) {
  if (u.grants)
    return !!u.grants.some(
      (r) => r.edit.includes(areaOf(k)) && write({ role: r.name, areas: r.edit.join(' ') }, k),
    )
  if (u.readOnly || !allowed(u, areaOf(k)) || ['audit'].includes(k)) return false
  if (['rules', 'recurring'].includes(k) && u.role !== 'Administrator' && u.role !== 'Manager') return false
  if (u.role === 'Reception')
    return !['rooms', 'types', 'rates', 'loyalty', 'adjustments', 'night'].includes(k)
  if (u.role === 'Cashier') return ['orders', 'payments', 'shifts', 'cash', 'adjustments'].includes(k)
  if (u.role === 'Technician') return ['work', 'meters'].includes(k)
  if (u.role === 'Restaurant' && areaOf(k) === 'stock') return false
  return true
}
export function validate(d, spec, input, partial = false) {
  const result = {}
  for (let f of fields(spec)) {
    let val = input[f.key]
    if (partial && val === undefined) continue
    if (val == null || val === '') {
      check(!f.req, f.label + ' is required.')
      result[f.key] = ''
      continue
    }
    check(typeof val === 'string' || typeof val === 'number', 'Invalid ' + f.label)
    val = String(val).trim()
    check((!f.req || val) && val.length <= (f.type === 'long' ? 4000 : 220), 'Check ' + f.label + '.')
    if (f.choices) check(choicesFor(d, f).includes(val), 'Select a valid ' + f.label + '.')
    if (f.link)
      check(
        (f.link === 'folio' ? folios(d) : list(d, f.link)).find((x) => x.id === val),
        'Select a valid ' + f.label + '.',
      )
    if (['num', 'int', 'signed', 'rating', 'percent'].includes(f.type)) {
      val = Number(val)
      check(
        Number.isFinite(val) &&
          Math.abs(val) < 1e10 &&
          (val >= 0 || f.type === 'signed') &&
          (f.type !== 'int' || Number.isInteger(val)) &&
          (f.type !== 'percent' || val <= 100) &&
          (f.type !== 'rating' || (val >= 1 && val <= 5)),
        f.label + ' is outside the allowed range.',
      )
      val = round(val)
    }
    if (f.type === 'date' || f.type === 'datetime-local')
      check(
        /^\d{4}-\d\d-\d\d$/.test(val.slice(0, 10)) &&
          Number.isFinite(Date.parse(val)) &&
          new Date(val.slice(0, 10)).toISOString().slice(0, 10) === val.slice(0, 10) &&
          val.length === (f.type === 'date' ? 10 : 16),
        'Invalid ' + f.label,
      )
    if (f.type === 'month') check(/^\d{4}-(0[1-9]|1[0-2])$/.test(val), 'Invalid period')
    if (f.type === 'email') {
      val = val.toLowerCase()
      check(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(val), 'Enter a valid email.')
    }
    if (f.type === 'url' || f.key === 'photo')
      check(/^https:\/\//.test(val) || /^\/[\w.-]+$/.test(val), 'Use an HTTPS link or a local image.')
    result[f.key] = val
  }
  return result
}
export function recipe(d, s) {
  return (s || '')
    .split('\n')
    .filter((x) => x.trim())
    .map((row) => {
      let [key, n] = row.split('=').map((x) => x.trim()),
        item = one(d, 'items', key)
      check(item && +n > 0 && isFinite(n), 'Use one stock ID = quantity per line, for example SK0=0.2.')
      return { item, qty: +n }
    })
}
export function payCalc(d, v) {
  const h = d.hotel[0],
    base = one(d, 'staff', v.employee).salary,
    gross = round(base + (v.allowance || 0) + (v.overtime || 0)),
    pension = round((base * h.employeePension) / 100),
    employer = round((base * h.employerPension) / 100),
    taxable = Math.max(0, gross - pension - (v.relief || 0))
  let last = 0,
    tax = 0
  for (let line of (h.bands || '').split('\n').filter(Boolean)) {
    let [upper, r] = line.split('=').map(Number)
    check(
      upper > last && r >= 0 && r <= 100,
      'Configure ascending payroll bands using upper limit = percent.',
    )
    tax += (Math.max(0, Math.min(upper, taxable) - last) * r) / 100
    last = upper
  }
  check(last >= taxable, 'Set payroll bands through the highest taxable amount in Property settings first.')
  let net = round(gross - pension - tax - (v.deductions || 0))
  check(net >= 0, 'Deductions exceed earnings.')
  return { base, gross, pension, employer, tax: round(tax), net }
}
export function auditDay(d) {
  const day = d.hotel[0].day,
    stays = list(d, 'booking'),
    house = stays.filter((x) => x.status === 'In house'),
    problems = []
  for (let [rows, description] of [
    [house.filter((b) => b.departure <= day), 'departures to settle or extend'],
    [
      stays.filter((b) => ['Pending', 'Confirmed'].includes(b.status) && b.arrival <= day),
      'arrivals to check in or mark as no-shows',
    ],
    [list(d, 'payments').filter((p) => p.status === 'Pending'), 'pending online payments'],
    [
      list(d, 'orders').filter((x) => !['Paid', 'Posted', 'Voided'].includes(x.status)),
      'open restaurant checks',
    ],
    [list(d, 'shifts').filter((x) => x.status === 'Open'), 'open cashier shifts'],
    [house.filter((b) => b.departure > day && !b.nights?.some((n) => n.date === day)), 'missing room rates'],
    [list(d, 'events').filter((e) => e.status === 'Hold' && e.start.slice(0, 10) <= day), 'past event holds'],
  ])
    if (rows.length) problems.push(rows.length + ' ' + description)
  let warnings = [
    list(d, 'payments').filter((x) => x.status === 'Paid').length + ' collections awaiting reconciliation',
    house.filter((x) => paid(d, x.id) < x.deposit).length + ' stays below deposit',
  ]
  return {
    problems,
    warnings,
    occupied: house.length,
    scheduled: sum(house, (b) => b.nights?.find((n) => n.date === day)?.amount || 0),
  }
}
export function expected(d, s) {
  return round(
    s.opening +
      sum(list(d, 'payments').filter((p) => p.shift === s.id && p.method === 'Cash')) +
      sum(
        list(d, 'cash').filter((x) => x.shift === s.id),
        (x) => (x.action === 'Cash out' ? -x.amount : x.amount),
      ),
  )
}
export function apply(d, u, cmd) {
  const { action: a, kind: k, id } = cmd,
    h = d.hotel[0],
    day = h.day,
    by = u.name,
    now = new Date().toISOString(),
    v = cmd.values || {}
  let target = null,
    reason = ''
  const row = (kind, key) => check(one(d, kind, key), 'Record not found.', 404)
  const create = (kind, obj, prefix) => {
    let x = {
      id: uid((prefix || kind.slice(0, 3).toUpperCase()) + '-'),
      kind,
      date: day,
      created: now,
      by,
      ...obj,
    }
    ;(d[kind] ??= []).unshift(x)
    return x
  }
  const requireWrite = (kind) => check(write(u, kind), 'Your role cannot make that change.', 403)
  const recipient = (guest, subject, notes, channel) =>
    create('messages', {
      guest: guest?.id,
      recipient: guest?.email || guest?.name || 'Reception',
      subject,
      notes,
      channel: channel || guest?.channel || h.notifications,
      status: (channel || guest?.channel || h.notifications) === 'Portal' ? 'Delivered' : 'Queued',
    })
  const shift = () => list(d, 'shifts').find((s) => s.status === 'Open' && s.operator === u.uid)
  function cashShift() {
    if (!shift() && cmd.openShift) save('shifts', cmd.openShift)
    return check(shift(), 'Open a cashier shift before collecting or issuing cash.')
  }
  const gl = (debit, credit, amount, description, reference) => {
    if (amount)
      create('journal', {
        debit: amount > 0 ? debit : credit,
        credit: amount > 0 ? credit : debit,
        amount: Math.abs(round(amount)),
        description,
        reference,
        status: 'Posted',
      })
  }
  const charge = (x, description, department, amount, opts = {}) => {
    let c = create('charges', { target: x.id, description, department, amount: round(amount), ...opts })
    gl(
      'GL0',
      department === 'Rooms'
        ? 'GL14'
        : department === 'Events'
          ? 'GL17'
          : ['Restaurant', 'Bar', 'Room service'].includes(department)
            ? 'GL16'
            : amount < 0
              ? 'GL18'
              : 'GL15',
      amount,
      description,
      c.id,
    )
    return c
  }
  function pay(x, p, online = false) {
    check(
      p.amount > 0 && p.amount <= due(d, x),
      'Payment must be positive and cannot exceed the outstanding balance.',
    )
    check(!['Enquiry', 'Quotation'].includes(x.status), 'This account is not open for payment.')
    if (p.method === 'Cash') cashShift()
    else check(p.reference, 'Provide a transaction reference.')
    check(
      !p.reference || !list(d, 'payments').some((m) => m.reference === p.reference),
      'That payment reference is already recorded.',
    )
    const item = create(
      'payments',
      {
        ...p,
        currency: 'GHS',
        target: x.id,
        shift: shift()?.id,
        reference: p.reference || uid('CASH-'),
        status: online ? 'Reconciled' : 'Paid',
      },
      'PAY',
    )
    gl(
      'GL' + (['Cash', 'Card', 'Mobile money', 'Bank transfer', 'Online'].indexOf(p.method) + 1),
      'GL0',
      item.amount,
      'Collection',
      item.id,
    )
    if (x.guest)
      recipient(
        row('guests', x.guest),
        'Payment received',
        x.id + ' · GHS ' + item.amount + ' · ' + item.reference,
      )
    if (x.status === 'Pending' && paid(d, x.id) >= x.deposit) x.status = 'Confirmed'
    return item
  }
  function postNights(b, until) {
    for (let n of b.nights.filter(
      (n) => n.date < until && !lines(d, 'charges', b.id).some((c) => c.nightly && c.date === n.date),
    )) {
      charge(b, 'Accommodation · ' + n.date, 'Rooms', n.amount, {
        nightly: true,
        date: n.date,
        tax: n.tax,
        levy: n.levy,
        service: n.service,
        room: b.room,
      })
      if (n.tax + n.levy) gl('GL14', 'GL11', n.tax + n.levy, 'Tax payable', b.id)
    }
  }
  function task(room, category) {
    let r = row('rooms', room)
    if (category === 'Departure') r.status = 'Dirty'
    if (
      !list(d, 'tasks').some(
        (x) =>
          x.room === room &&
          x.due === day &&
          x.category === category &&
          (x.status !== 'Released' || category !== 'Departure'),
      )
    )
      create('tasks', { room, category, due: day, status: 'Open' }, 'HK')
  }
  function ask(x, action, amount, extra = {}) {
    check(
      !list(d, 'approvals').some((y) => y.target === x.id && y.status === 'Pending'),
      'A decision is already pending.',
    )
    return create(
      'approvals',
      {
        action,
        target: x.id,
        entity: x.kind,
        amount: round(amount || 0),
        requester: u.uid,
        department: x.department || '',
        reason: x.reason || reason,
        status: 'Pending',
        ...extra,
      },
      'APR',
    )
  }
  function reserve(form, b, guest = false) {
    const val = validate(d, schema.booking.fields, form)
    check(!b || active(b), 'Only active reservations can be amended.')
    if (b?.status === 'In house') {
      check(b.guest === val.guest, 'The registered guest cannot change after check-in.')
      check(
        val.arrival === b.arrival && val.departure > day,
        'Keep the original arrival and select a departure after the business date.',
      )
    } else check(val.arrival >= day, 'Arrival must be on or after the business date.')
    let r = row('rooms', val.room)
    check(
      val.adults >= 1 && match(d, r, { ...val, id: b?.id }),
      'This room is unavailable or too small for the selected stay.',
      409,
    )
    if (b?.status === 'In house' && b.room !== val.room) {
      check(
        ['Ready', 'Inspected'].includes(r.status) &&
          !list(d, 'booking').some((x) => x.room === r.id && x.status === 'In house'),
        'Choose an inspected, vacant room.',
      )
      task(b.room, 'Departure')
      val.previousRoom = b.room
    }
    let price = quote(d, val)
    check(!price.error, price.error)
    if (b && paid(d, b.id) > 0) check(val.guest === b.guest, 'Paid stays must retain the original guest.')
    let g = val.guest
      ? row('guests', val.guest)
      : guest
        ? list(d, 'guests').find((x) => x.uid === u.uid)
        : null
    if (!g) {
      check(val.name && val.email, 'Enter a guest name and email or select an existing guest.')
      g = create(
        'guests',
        {
          name: val.name,
          email: val.email,
          phone: val.phone,
          tier: 'Standard',
          points: 0,
          accessibility: val.accessibility,
          consent: 'Service only',
          channel: h.notifications,
          ...(guest ? { uid: u.uid } : {}),
        },
        'G',
      )
    }
    if (b?.status === 'In house') {
      price.nights = price.nights.map((n) =>
        n.date < day ? b.nights.find((old) => old.date === n.date) || n : n,
      )
      price.total = sum(price.nights)
      for (let key of ['tax', 'levy', 'service']) price[key] = sum(price.nights, key)
      price.deposit = round((price.total * h.deposit) / 100)
    }
    let data = {
      ...val,
      ...price,
      bookedBy: val.bookedBy || b?.bookedBy || b?.by || (guest ? u.name : by),
      guest: g.id,
      name: g.name,
      email: g.email,
      phone: g.phone,
    }
    let booking = b
      ? Object.assign(b, data)
      : create('booking', { ...data, status: guest && h.deposit > 0 ? 'Pending' : 'Confirmed' }, h.prefix)
    recipient(
      g,
      b ? 'Reservation amended' : 'Reservation ' + booking.status.toLowerCase(),
      booking.id + ' · ' + val.arrival + ' to ' + val.departure + ' · GHS ' + price.total,
    )
    return booking
  }
  function movement(x) {
    let i = row('items', x.item),
      q = x.quantity
    check(['Count', 'Adjustment'].includes(x.action) || q > 0, 'Enter a positive quantity.')
    if (x.action === 'Count') {
      check(q >= 0, 'A count cannot be negative.')
      q = round(q - i.quantity)
    }
    if (['Wastage', 'Write-off', 'Issue', 'Transfer'].includes(x.action)) q = -q
    check(i.quantity + q >= 0, 'Insufficient stock for ' + i.name)
    if (x.action === 'Receipt') {
      check(x.cost !== '' && x.cost != null, 'A receipt needs a unit cost.')
      i.cost = round((i.cost * i.quantity + q * x.cost) / (i.quantity + q))
      if (x.expiry) i.expiry = x.expiry
      if (x.batch) i.batch = x.batch
    } else if (x.action === 'Transfer') {
      let to = row('items', x.to)
      check(
        to !== i && to.unit === i.unit && to.name === i.name,
        'Transfer to the same item and unit in another location.',
      )
      to.cost = round((to.quantity * to.cost - q * i.cost) / (to.quantity - q))
      to.quantity = round(to.quantity - q)
    }
    x.variance = q
    x.status = 'Posted'
    x.stockBefore = i.quantity
    i.quantity = round(i.quantity + q)
    x.stockAfter = i.quantity
    x.unitCost = i.cost
    if (x.action !== 'Transfer')
      gl('GL7', x.action === 'Receipt' ? 'GL10' : 'GL20', q * i.cost, x.action + ' · ' + i.name, x.id)
  }
  function textile(x) {
    let l = row('linen', x.linen),
      q = x.quantity
    check(q > 0, 'Enter a positive quantity.')
    const [from, to] = {
      Issue: ['quantity', 'issued'],
      'Send to laundry': ['issued', 'washing'],
      'Receive clean': ['washing', 'quantity'],
      Return: ['issued', 'quantity'],
      Damage: ['issued', 'lost'],
      'Write-off': ['quantity', 'lost'],
      Replace: [null, 'quantity'],
    }[x.action]
    if (from) {
      check(l[from] >= q, 'Not enough linen in ' + from)
      l[from] -= q
    }
    l[to] += q
    x.status = 'Posted'
    if (x.action === 'Receive clean') {
      let sent = list(d, 'laundry')
        .filter((z) => z.linen === l.id && z.action === 'Send to laundry' && !z.returned)
        .at(-1)
      if (sent) {
        x.turnaround = days(sent.date, day)
        sent.returned = day
      }
    }
  }

  function finalize(x, req) {
    switch (x.kind) {
      case 'adjustments': {
        const f = check(
          folios(d).find((p) => p.id === x.target),
          'Invalid account.',
        )
        if (x.action === 'Refund') {
          let original = row('payments', x.payment)
          check(
            original.target === f.id &&
              original.amount > 0 &&
              ['Paid', 'Reconciled'].includes(original.status) &&
              original.amount + sum(list(d, 'payments').filter((p) => p.original === original.id)) >=
                x.amount,
            'Refund exceeds the original collection.',
          )
          if (original.method === 'Online') {
            x.status = 'Awaiting provider'
            break
          }
          if (original.method === 'Cash') cashShift()
          create('payments', {
            target: f.id,
            original: original.id,
            method: original.method,
            amount: -x.amount,
            currency: 'GHS',
            reference: uid('REF-'),
            status: 'Refunded',
            shift: shift()?.id,
          })
          gl(
            'GL0',
            'GL' + (['Cash', 'Card', 'Mobile money', 'Bank transfer'].indexOf(original.method) + 1),
            x.amount,
            x.reason,
            x.id,
          )
        } else {
          check(x.amount <= due(d, f), 'Adjustment exceeds the unpaid amount.')
          charge(f, x.action + ' · ' + x.reason, 'Adjustment', -x.amount)
        }
        x.status = 'Posted'
        break
      }
      case 'moves':
        movement(x)
        break
      case 'laundry':
        textile(x)
        break
      case 'transfers': {
        let asset = row('assets', x.asset)
        check(!['Disposal', 'Write-off', 'Replaced'].includes(asset.status), 'Asset has left service.')
        if (x.action === 'Replacement')
          check(x.replacement && x.replacement !== asset.id, 'Select a different replacement.')
        if (['Temporary move', 'Transfer'].includes(x.action))
          check(x.location && x.custodian, 'Destination and custodian are required.')
        if (x.action === 'Temporary move')
          asset.origin = {
            location: asset.location,
            custodian: asset.custodian,
            department: asset.department,
            room: asset.room || '',
            building: asset.building,
            floor: asset.floor || '',
          }
        if (x.action === 'Return' && asset.origin) {
          Object.assign(asset, asset.origin)
          delete asset.origin
        } else {
          for (let key of ['location', 'custodian', 'department', 'room', 'building', 'floor'])
            if (x[key]) asset[key] = x[key]
          if (x.location && !x.room) asset.room = ''
        }
        asset.status =
          x.action === 'Replacement'
            ? 'Replaced'
            : ['Disposal', 'Write-off', 'Temporary move'].includes(x.action)
              ? x.action
              : 'In service'
        x.status = 'Approved'
        break
      }
      case 'bills':
        x.status = 'Approved'
        gl('GL20', 'GL10', x.amount, 'Supplier invoice', x.id)
        break
      case 'journal':
        x.status = 'Posted'
        break
      case 'payroll':
        x.status = 'Approved'
        gl('GL19', 'GL13', x.net, 'Net salary', x.id)
        gl('GL19', 'GL11', x.tax + x.deductions, 'Deductions', x.id)
        gl('GL19', 'GL12', x.pension + x.employer, 'Pension', x.id)
        break
      case 'rates':
      case 'offers':
        x.status = x.requested || 'Active'
        break
      case 'orders':
        check(!['Paid', 'Posted'].includes(x.status), 'Order is already settled.')
        if (req.action === 'Void') x.status = 'Voided'
        else {
          x.tax = round(((x.tax || 0) * (x.amount - req.amount)) / x.amount)
          x.levy = round(((x.levy || 0) * (x.amount - req.amount)) / x.amount)
          x.discount = req.amount
          x.amount = round(x.amount - req.amount)
        }
        break
      case 'incidents':
        x.status = 'Closed'
        break
      default:
        x.status = 'Approved'
    }
  }
  function save(kind, input, key) {
    check(Object.hasOwn(schema, kind), 'Unknown module.')
    requireWrite(kind)
    let def = schema[kind],
      old = key ? row(kind, key) : null
    check(
      def.mode !== 'none' &&
        (!old || ['edit', 'flow', 'config'].includes(def.mode)) &&
        (def.mode !== 'config' || old),
      'This record is controlled by its workflow.',
    )
    let val = validate(d, def.fields, input)
    if (kind === 'booking') return reserve(val, old)
    if (val.from && val.to) check(val.to >= val.from, 'End date precedes start date.')
    if (val.start && val.end) check(val.start < val.end, 'End must be after start.')
    if (unique[kind] && val[unique[kind]])
      check(
        !list(d, kind).some(
          (y) =>
            y !== old && String(y[unique[kind]]).toLowerCase() === String(val[unique[kind]]).toLowerCase(),
        ),
        'A record with this identifier already exists.',
      )
    if (['payments', 'charges', 'cash', 'journal', 'adjustments', 'bills'].includes(kind))
      check(val.amount > 0, 'Enter a positive amount.')
    if (['payments', 'bank'].includes(kind) && val.reference)
      check(
        !/\d{13,19}/.test(val.reference.replace(/[ -]/g, '')),
        'Use a provider reference without card or account numbers.',
      )
    if (kind === 'guests' && old?.uid)
      check(val.email === old.email, 'Verified guest email cannot be reassigned.')
    if (kind === 'payments')
      return pay(
        folios(d).find((x) => x.id === val.target),
        val,
      )
    if (kind === 'charges')
      return charge(
        folios(d).find((x) => x.id === val.target),
        val.description,
        val.department,
        val.amount,
      )
    if (kind === 'members') {
      check(!['Guest'].includes(val.role), 'Guest accounts are created in the portal.')
      check(
        key !== 'owner' && (!old || old.id !== u.member),
        'You cannot edit the property owner or yourself.',
      )
      if (old && old.email !== val.email) val.uid = ''
    }
    if (kind === 'roles') {
      check(!val.name.match(/^(?:__proto__|constructor|prototype|toString)$/i), 'Invalid role name')
      check(
        !['Administrator', 'Guest'].includes(key) && !['Guest', 'Administrator'].includes(val.name),
        'Reserved role.',
      )
      check(
        val.areas.split(' ').every((a) => Object.hasOwn(groups, a)),
        'Unknown module.',
      )
      check(!old || old.name === val.name, 'Role name cannot change.')
      if (!old) {
        check(
          !Object.values(d)
            .flat()
            .some((x) => x.id === val.name),
          'This identifier is in use.',
        )
        val.id = val.name
      }
    }
    if (kind === 'hotel') {
      check(val.retention >= 1 && val.retention <= 365, 'Choose 1–365 retention days.')
      check(/^[A-Z0-9]{1,8}$/.test(val.prefix), 'Use 1–8 capital letters or digits for the prefix.')
    }
    if (kind === 'items' && old)
      check(val.location === old.location, 'Use a transfer to change stock location.')
    if (kind === 'guests' && val.identity)
      check(!/\d{7,}/.test(val.identity), 'Use a masked identification reference.')
    if (kind === 'rooms' && !old) val.token = crypto.randomUUID()
    if (kind === 'rooms' && old) {
      if (!ready(val))
        check(
          !list(d, 'booking').some((b) => b.room === old.id && active(b)),
          'Move active reservations before blocking this room.',
        )
      check(
        !list(d, 'booking').some(
          (b) =>
            b.room === key && active(b) && b.adults + Number(b.children) > row('types', val.type).capacity,
        ),
        'Active booking exceeds room capacity.',
      )
    }
    if (kind === 'types' && old)
      check(
        !list(d, 'booking').some(
          (b) =>
            active(b) &&
            one(d, 'rooms', b.room)?.type === key &&
            b.adults + Number(b.children || 0) > val.capacity,
        ),
        'A current booking exceeds the new capacity.',
      )
    if (kind === 'types')
      check(
        val.capacity > 0 && val.included <= val.capacity && val.rate > 0,
        'Check capacity, included guests and nightly rate.',
      )
    if (kind === 'shifts') {
      check(!shift(), 'Close your current cashier shift first.')
      val.operator = u.uid
      val.status = 'Open'
    }
    if (kind === 'bills')
      check(
        !list(d, 'bills').some((b) => b.reference === val.reference && b.supplier === val.supplier),
        'Invoice already recorded for that supplier.',
      )
    if (kind === 'cash') val.shift = cashShift().id
    if (kind === 'journal') check(val.debit !== val.credit, 'Debit and credit accounts must differ.')
    if (kind === 'assets') {
      check(val.life > 0 && Number(val.residual) <= val.cost, 'Check useful life and residual value.')
      if (old)
        check(
          ['custodian', 'location', 'department', 'building', 'floor', 'room'].every(
            (p) => (old[p] || '') === val[p],
          ),
          'Record location or custodian changes through Lifecycle.',
        )
      else Object.assign(val, { status: 'In service', condition: 'Good' })
    }
    if (kind === 'schedules') check(val.interval > 0, 'Choose a positive interval.')
    if (kind === 'incidents') {
      check(
        !old || !list(d, 'approvals').some((q) => q.target === key && q.status === 'Pending'),
        'Await the pending decision first.',
      )
      check(old?.status !== 'Closed', 'Closed incident.')
      if (val.status === 'Resolved') check(val.resolution, 'Record the corrective action.')
    }
    if (kind === 'work') {
      if (val.status === 'Completed') check(val.notes, 'Record completion notes.')
      recipient(
        { name: val.department },
        'Work order ' + val.status,
        val.name + ' · ' + (val.assigned || 'Unassigned'),
        'Portal',
      )
      if (val.status === 'Completed') val.completed = day
    }
    if (kind === 'checks') {
      let item = row('assets', val.asset)
      item.condition = val.condition
      item.lastCheck = day
    }
    if (kind === 'meters') {
      let prev = list(d, 'meters')
        .filter((i) => i.name === val.name)
        .sort((x, y) => y.date.localeCompare(x.date))[0]
      check(!prev || prev.date < val.date, 'Use a later reading date.')
      val.usage = prev
        ? round(
            val.category === 'Fuel'
              ? prev.reading + (val.refuelled || 0) - val.reading
              : val.reading - prev.reading,
          )
        : 0
      check(val.usage >= 0, 'Check the reading and refuelling figures.')
      val.cost = round(val.usage * val.price)
      val.status = val.threshold && val.usage > val.threshold ? 'Exception' : 'Normal'
    }
    if (kind === 'tasks' && old) check(old.status !== 'Released', 'This task has been released.')
    if (kind === 'tasks') val.status = old?.status || (val.assigned ? 'Assigned' : 'Open')
    if (kind === 'linen' || kind === 'items') {
      if (!old)
        Object.assign(val, {
          quantity: val.initial,
          ...(kind === 'linen' ? { issued: 0, washing: 0, lost: 0 } : {}),
        })
      else
        check(
          old.initial === val.initial && old.cost === val.cost,
          'Record quantity and cost changes through movements.',
        )
    }
    if (kind === 'procurement') {
      check(val.quantity > 0, 'Set the required quantity.')
      val.amount = round(val.cost * val.quantity)
      val.received = 0
    }
    if (kind === 'menu') {
      recipe(d, val.recipe)
      check(val.price > 0, 'Set a positive menu price.')
    }
    if (kind === 'events') {
      check(val.pax > 0 && val.pax <= row('venues', val.venue).capacity, 'Venue capacity exceeded.')
      if (['Hold', 'Confirmed', 'Completed'].includes(val.status))
        check(
          !list(d, 'events').some(
            (e) =>
              e !== old &&
              ['Hold', 'Confirmed', 'Completed'].includes(e.status) &&
              (e.venue === val.venue ||
                (val.resource && e.resource?.trim().toLowerCase() === val.resource.toLowerCase())) &&
              overlaps(val.start, val.end, e.start, e.end),
          ),
          'Venue or equipment is already booked.',
          409,
        )
      val.amount = round(
        val.price + (val.service || 0) + (val.package ? row('packages', val.package).price * val.pax : 0),
      )
      check(
        !old ||
          (!old.posted &&
            old.status !== 'Completed' &&
            paid(d, key) <= val.amount &&
            !(paid(d, key) && val.status === 'Cancelled')),
        'Settle existing payments or check the event status before editing.',
      )
      if (val.status === 'Completed') gl('GL0', 'GL17', val.amount, 'Event · ' + val.name, key || val.name)
    }
    if (kind === 'visitors' && val.end) check(val.end >= val.start, 'Exit time precedes entry.')
    if (kind === 'attendance' && val.end)
      val.hours = round((Date.parse(val.end) - Date.parse(val.start)) / 3600000)
    if (kind === 'roster' || kind === 'attendance')
      check(
        !list(d, kind).some(
          (r) =>
            r !== old &&
            r.employee === val.employee &&
            overlaps(val.start, val.end || '9999', r.start, r.end || '9999'),
        ),
        'An overlapping shift exists.',
      )
    if (kind === 'payroll') {
      check(
        !list(d, 'payroll').some(
          (x) => x.employee === val.employee && x.period === val.period && x.status !== 'Rejected',
        ),
        'Payslip exists for this period.',
      )
      Object.assign(val, payCalc(d, val))
    }
    if (kind === 'loyalty') {
      check(val.points > 0, 'Enter a positive number of points.')
      let g = row('guests', val.guest)
      g.points = (g.points || 0) + val.points * (val.action === 'Redeem' ? -1 : 1)
      check(g.points >= 0, 'Insufficient points.')
    }
    if (kind === 'requests' && old?.booking)
      check(val.booking === old.booking, 'Original booking cannot change.')
    if (kind === 'requests' && ['Resolved', 'Closed'].includes(val.status)) {
      val.completed = day
      if (val.booking)
        recipient(
          row('guests', row('booking', val.booking).guest),
          'Request ' + val.status,
          val.response || val.category,
        )
    }
    if (kind === 'outreach') {
      let audience = list(d, 'guests').filter(
        (g) => g.segment === val.segment && g.consent === 'Marketing allowed',
      )
      check(audience.length, 'No opted-in guests in this segment.')
      val.recipients = audience.length
      for (let g of audience) recipient(g, val.subject, val.notes)
    }
    if (kind === 'messages') {
      val.manual = true
      if (['Email', 'SMS', 'WhatsApp'].includes(val.channel)) {
        const guest = one(d, 'guests', val.guest)
        check(
          h.sample || (guest ? guest.delivery?.includes(val.channel) : input.consentConfirmed === true),
          'Confirm that the recipient has agreed to this channel.',
        )
        val.consentConfirmed = true
        if (guest) val.recipient = val.channel === 'Email' ? guest.email : guest.phone
        check(val.recipient, 'Add a contact to the guest profile.')
      }
      if (val.channel === 'Portal') check(val.guest, 'Select a guest for portal delivery.')
    }
    if (kind === 'messages' || kind === 'channels')
      val.status = val.channel === 'Portal' ? 'Delivered' : 'Queued'
    if (kind === 'bank') {
      let m = list(d, 'payments').find(
        (p) => p.reference === val.reference && p.amount === val.amount && p.status === 'Paid',
      )
      val.status = m ? 'Matched' : 'Unmatched'
      if (m) m.status = 'Reconciled'
    }
    if (kind === 'accounts' && old && key.startsWith('GL')) check(false, 'Built-in accounts are protected.')
    if (kind === 'offers' || kind === 'rates')
      check(!old || old.status !== 'Pending', 'A decision is pending.')
    let x = old ? Object.assign(old, val) : create(kind, val)
    if (
      needsApproval.includes(kind) ||
      (kind === 'moves' && ['Count', 'Adjustment', 'Write-off', 'Wastage'].includes(val.action)) ||
      (kind === 'laundry' && ['Damage', 'Write-off'].includes(val.action)) ||
      (kind === 'incidents' && val.status === 'Resolved')
    ) {
      x.requested = val.status
      x.status = 'Pending'
      ask(
        x,
        x.action || def.one,
        x.amount ||
          x.gross ||
          x.price ||
          x.discount ||
          (x.item ? Math.abs(x.quantity) * row('items', x.item).cost : 0),
      )
    } else if (kind === 'moves') movement(x)
    else if (kind === 'laundry') textile(x)
    else if (kind === 'transfers') finalize(x)
    if (kind === 'leave')
      check(
        !list(d, 'leave').some(
          (l) =>
            l !== x &&
            l.employee === val.employee &&
            l.status !== 'Rejected' &&
            l.from <= val.to &&
            l.to >= val.from,
        ),
        'Overlapping leave request.',
      )
    return x
  }
  if (a === 'services' && k === 'requests') {
    requireWrite('requests')
    const b = row('booking', v.booking)
    const selections = Array.isArray(v.categories) ? [...new Set(v.categories)] : []
    check(selections.length && selections.length <= 30, 'Choose one or more services.')
    const batch = uid('REQ-')
    const choices = services(h, b)
    const data = validate(d, 'notes:long,rating:rating', v)
    const ids = selections.map((name) => {
      const service = check(
        choices.find((s) => s.name === name),
        'Select services available for this stay.',
      )
      return create('requests', {
        booking: b.id,
        room: b.room,
        name: b.name,
        email: b.email,
        category: service.name,
        notes: data.notes || name,
        rating: name === 'Feedback' ? data.rating : '',
        department: service.department,
        status: 'Open',
        batch,
      }).id
    })
    return { target: ids[0], ids }
  } else if (a === 'save') target = save(k, v, id)
  else if (a === 'import') {
    check(
      u.role === 'Administrator' &&
        [
          'rooms',
          'types',
          'guests',
          'items',
          'staff',
          'assets',
          'suppliers',
          'attendance',
          'bank',
          'booking',
        ].includes(k),
      'Import is restricted.',
      403,
    )
    check(Array.isArray(v.rows) && v.rows.length && v.rows.length <= 100, 'Import 1–100 rows at a time.')
    for (let [i, data] of v.rows.entries())
      try {
        target = save(k, data)
      } catch (e) {
        throw new HotelError('Row ' + (i + 2) + ' · ' + e.message)
      }
  } else if (a === 'book' || a === 'profile' || a === 'request' || a === 'enquire') {
    let g = list(d, 'guests').find((p) => p.uid === u.uid)
    if (a !== 'enquire') check(u.uid, 'Sign in to continue.', 401)
    if (a === 'book') {
      check(
        !g || list(d, 'booking').filter((b) => b.guest === g.id && b.status === 'Pending').length < 4,
        'Please complete an existing deposit or contact reception.',
      )

      const occupied = new Set(
        list(d, 'booking')
          .filter((x) => x.status === 'In house')
          .map((x) => x.room),
      )
      const rank = (r) =>
        v.arrival === day
          ? Number(occupied.has(r.id)) * 2 + Number(!['Ready', 'Inspected'].includes(r.status))
          : 0
      let room = [...list(d, 'rooms')]
        .sort((a, b) => rank(a) - rank(b))
        .find(
          (r) =>
            r.type === v.type &&
            match(d, r, v) &&
            (!v.feature ||
              (r.features + ' ' + row('types', r.type).amenities)
                .toLowerCase()
                .includes(String(v.feature).toLowerCase())),
        )
      check(room, 'No rooms available for these dates.', 409)
      check(!v.plan || !row('rates', v.plan).company, 'Select a public rate.')
      target = reserve(
        {
          room: room.id,
          source: 'Website',
          arrival: v.arrival,
          departure: v.departure,
          adults: v.adults,
          children: v.children,
          plan: v.plan,
          promo: v.promo,
          name: v.name,
          email: u.email,
          phone: v.phone,
          requests: v.requests,
          accessibility: v.accessibility,
        },
        null,
        true,
      )
    } else if (a === 'profile') {
      let data = validate(
        d,
        'name*,phone*,preferences:long,accessibility,channel*:Portal/Email/SMS/WhatsApp,consent*:Service only/Marketing allowed',
        v,
      )
      target = g
        ? Object.assign(g, data)
        : create('guests', { ...data, uid: u.uid, email: u.email, tier: 'Standard', points: 0 })
    } else {
      let data = validate(d, 'notes*:long,rating:rating', v)
      if (a === 'enquire')
        target = create('requests', {
          ...data,
          ...validate(d, 'name*,email*:email', v),
          category: 'Enquiry',
          department: 'Reception',
          status: 'Open',
        })
      else {
        const b = row('booking', v.booking)
        check(g && b.guest === g.id, 'This stay does not belong to your account.', 403)
        let service = h.services && services(h, b).find((s) => s.name === v.category)
        check(
          h.services ? service : requestTypes.includes(v.category),
          'Select a service available for this stay.',
        )
        if (v.token)
          check(
            b.status === 'In house' && v.token === row('rooms', b.room).token,
            'This room code does not match your stay.',
          )
        if (['Towels', 'Housekeeping', 'Room service', 'Maintenance'].includes(v.category))
          check(
            b.status === 'In house' && (!v.token || v.token === row('rooms', b.room).token),
            'This service requires the matching current stay.',
          )
        if (['Cancellation', 'Amendment'].includes(v.category))
          check(['Pending', 'Confirmed'].includes(b.status), 'This booking cannot be changed online.')
        let department =
          {
            Towels: 'Housekeeping',
            Housekeeping: 'Housekeeping',
            'Room service': 'Restaurant',
            Maintenance: 'Engineering',
          }[v.category] || 'Reception'
        target = create('requests', {
          ...data,
          booking: b.id,
          name: g.name,
          room: b.room,
          category: v.category,
          department: service?.department || department,
          status: 'Open',
        })
      }
    }
  } else if (a === 'order' && k !== 'procurement') {
    requireWrite('orders')
    check(Array.isArray(v.lines) && v.lines.length > 0 && v.lines.length <= 60, 'Add 1 to 60 items.')
    let items = v.lines.map((l) => {
      let m = row('menu', l.id)
      check(
        m.status === 'Available' && Number.isInteger(l.qty) && l.qty > 0 && l.qty < 100,
        'Invalid menu selection.',
      )
      return {
        id: m.id,
        name: m.name,
        outlet: m.outlet,
        qty: l.qty,
        amount: round(m.price * l.qty),
        notes: String(l.notes || '').slice(0, 150),
      }
    })
    let val = validate(d, 'service*:Dine-in/Takeaway/Bar/Room service,table:@tables,notes:long', v)
    if (val.service === 'Dine-in') {
      check(val.table && row('tables', val.table).status === 'Available', 'Choose an available table.')
      check(
        !list(d, 'orders').some(
          (x) => x.id !== id && x.table === val.table && !['Paid', 'Posted', 'Voided'].includes(x.status),
        ),
        'There is an open order at this table.',
      )
    }
    let current = id ? row('orders', id) : null
    if (current)
      check(
        current.status === 'Sent' &&
          !current.discount &&
          !list(d, 'approvals').some((q) => q.target === id && q.status === 'Pending'),
        'This order is locked.',
      )
    let data = {
      ...val,
      lines: items,
      outlet: [...new Set(items.map((x) => x.outlet))].join(', '),
      subtotal: sum(items),
      tax: round((sum(items) * h.tax) / 100),
      levy: round((sum(items) * h.levy) / 100),
      amount: round(sum(items) + round((sum(items) * h.tax) / 100) + round((sum(items) * h.levy) / 100)),
      status: 'Sent',
    }
    target = current ? Object.assign(current, data) : create('orders', data, 'POS')
  } else if (a === 'generate') {
    requireWrite('tasks')
    for (let b of list(d, 'booking').filter(active)) {
      if (b.status === 'In house' && b.departure > day) task(b.room, 'Stayover')
      else if (b.status !== 'In house' && b.arrival === day) task(b.room, 'Arrival')
    }
    target = h
  } else if (a === 'daily' || a === 'closeDay') {
    requireWrite('night')
    if (a === 'closeDay') {
      let summary = auditDay(d)
      check(!summary.problems.length, summary.problems.join(', '))
      for (let b of list(d, 'booking').filter((b) => b.status === 'In house')) postNights(b, plus(day, 1))
      target = create('night', {
        ...summary,
        arrivals: list(d, 'booking').filter((b) => b.arrival === day && b.arrived).length,
        departures: list(d, 'booking').filter((b) => b.departure === day && b.departed).length,
        guests: sum(
          list(d, 'booking').filter((b) => b.status === 'In house'),
          (b) => b.adults + Number(b.children || 0),
        ),
        revenue: round(
          sum(list(d, 'charges').filter((c) => c.date === day && c.department !== 'Transfer')) +
            sum(list(d, 'events').filter((e) => e.status === 'Completed' && e.end.startsWith(day))),
        ),
        collected: sum(
          list(d, 'payments').filter(
            (p) => p.date === day && ['Paid', 'Refunded', 'Reconciled'].includes(p.status),
          ),
        ),
      })
      h.day = plus(day, 1)
    } else {
      for (let b of list(d, 'booking').filter((b) => active(b) && b.arrival <= day && b.departure > day))
        task(b.room, b.status === 'In house' ? 'Stayover' : 'Arrival')
      for (let x of list(d, 'schedules').filter((x) => x.due <= day)) {
        create(
          'work',
          {
            name: x.name,
            asset: x.asset,
            location: x.location,
            priority: 'Normal',
            category: 'Preventive',
            department: 'Engineering',
            assigned: x.assigned,
            due: x.due,
            status: 'Open',
            schedule: x.id,
          },
          'WO',
        )
        do {
          x.due = plus(x.due, Math.max(x.interval, 1))
        } while (x.due <= day)
      }
      for (let b of list(d, 'booking').filter(
        (b) => b.status === 'Confirmed' && b.arrival === plus(day, h.reminderDays || 0) && b.reminded !== day,
      )) {
        recipient(row('guests', b.guest), 'Your upcoming stay', b.id + ' · Arrival ' + b.arrival)
        b.reminded = day
      }
      for (let s of list(d, 'recurring').filter((r) => r.status === 'Active' && r.due <= day)) {
        let m = row('members', s.recipient)
        if (
          m.status === 'Active' &&
          allowed(userFor(d, { uid: m.uid || 'scheduled', email: m.email }), 'reports')
        )
          recipient(
            { email: m.email },
            'Report ready · ' + s.name,
            'Sign in to view this report under Reports. Access is checked at sign-in.',
            h.notifications,
          )
        s.due = plus(day, { Daily: 1, Weekly: 7, Monthly: 30 }[s.frequency])
      }
      target = h
    }
  } else {
    check(Object.hasOwn(schema, k), 'Unknown module.')
    let x = row(k, id)
    target = x
    if (a === 'refundVerified' && cmd.internal === true) {
      check(
        k === 'adjustments' && x.action === 'Refund' && x.status === 'Awaiting provider',
        'Approval is required before verification.',
      )
      let original = row('payments', x.payment)
      check(
        original.method === 'Online' &&
          original.target === x.target &&
          original.amount + sum(list(d, 'payments').filter((p) => p.original === original.id)) >= x.amount,
        'Invalid refund balance.',
      )
      check(
        !list(d, 'payments').some((p) => p.reference === v.reference),
        'This refund has already been posted.',
      )
      create('payments', {
        target: x.target,
        original: original.id,
        method: 'Online',
        amount: -x.amount,
        currency: 'GHS',
        reference: v.reference,
        status: 'Refunded',
      })
      gl('GL0', 'GL5', x.amount, x.reason, x.id)
      x.status = 'Posted'
      x.reference = v.reference
    } else if (a === 'verified' && cmd.internal === true) {
      check(
        x.kind === 'payments' && x.method === 'Online' && x.status === 'Pending',
        'Payment has already been handled.',
      )
      let b = row('booking', x.target)
      if (v.success) {
        x.providerId = v.providerId
        x.verifiedAt = now
        x.status = 'Reconciled'
        gl('GL5', 'GL0', x.amount, 'Verified online payment', x.id)
        if (b.status === 'Pending' && paid(d, b.id) >= b.deposit) b.status = 'Confirmed'
        recipient(row('guests', b.guest), 'Online payment received', x.reference + ' · GHS ' + x.amount)
      } else x.status = 'Failed'
    } else if (a === 'startPayment' && cmd.internal === true) {
      check(
        k === 'booking' &&
          active(x) &&
          row('guests', x.guest).uid === u.uid &&
          v.amount <= due(d, x) &&
          v.amount > 0,
        'Invalid payment request.',
        403,
      )
      check(
        !lines(d, 'payments', id).some((p) => p.status === 'Pending'),
        'A payment is already pending. Check its status first.',
      )
      target = create('payments', {
        amount: v.amount,
        target: id,
        reference: v.reference,
        method: 'Online',
        currency: 'GHS',
        status: 'Pending',
      })
    } else {
      if (k === 'requests' && a === 'respond' && !write(u, 'requests') && departments(u).length > 0)
        check(departments(u).includes(x.department), 'Access denied.', 403)
      else if (k === 'booking' && a === 'transfer' && write(u, 'payments') && hasJob(u, 'Finance')) {
      } else requireWrite(k)
      let op = k + '.' + a
      if (op === 'booking.checkIn') {
        check(
          x.status === 'Confirmed' && x.arrival <= day && x.departure > day,
          'Confirm the reservation and check arrival and departure dates.',
        )
        let r = row('rooms', x.room)
        check(
          ['Ready', 'Inspected'].includes(r.status) &&
            !list(d, 'booking').some((b) => b.room === r.id && b.status === 'In house'),
          'Room is occupied or not released by housekeeping.',
        )
        let info = validate(d, 'registration*|ID type and masked reference,notes', v)
        check(!/\d{7,}/.test(info.registration), 'Use a masked reference, not a full ID number.')
        row('guests', x.guest).identity = info.registration
        x.arrivalNote = info.notes
        x.arrived = now
        x.status = 'In house'
      } else if (op === 'booking.checkOut') {
        check(x.status === 'In house', 'Check in first.')
        check(x.departure >= day, 'Extend the stay to cover the departure date first.')
        check(
          due(d, x) === 0,
          'Settle the guest balance or transfer it to an approved business account first.',
        )
        postNights(x, x.departure)
        x.status = 'Checked out'
        x.departed = now
        x.departureNote = String(v.notes || '').slice(0, 220)
        task(x.room, 'Departure')
        let g = row('guests', x.guest),
          points = Math.floor(x.total * h.loyaltyRate)
        g.points = (g.points || 0) + points
        create('loyalty', { guest: g.id, action: 'Reward', points, reason: x.id })
        recipient(g, 'How was your stay?', 'Please rate your visit from My stays.')
      } else if (['booking.cancel', 'booking.noShow'].includes(op)) {
        check(
          ['Confirmed', 'Pending'].includes(x.status) && (a !== 'noShow' || x.arrival <= day),
          'This action is unavailable for this reservation.',
        )
        reason = validate(d, 'reason*', v).reason
        x.status = a === 'cancel' ? 'Cancelled' : 'No-show'
        x.reason = reason
        x.original = x.total
        x.total = round(
          (x.total * (a === 'noShow' ? h.noShow : days(day, x.arrival) < h.cancelDays ? h.penalty : 0)) / 100,
        )
        if (x.total) gl('GL0', 'GL15', x.total, x.status, x.id)
        recipient(row('guests', x.guest), x.status, x.id + ' · Fee GHS ' + x.total)
      } else if (['booking.transfer', 'events.transfer'].includes(op)) {
        let dest = check(
          folios(d).find(
            (p) => p.id === v.to && (p.kind === 'companies' || (k === 'events' && p.status === 'In house')),
          ),
          'Select a corporate account or eligible stay.',
        )
        let amount = due(d, x)
        check(
          amount > 0 && !x.posted && ['Confirmed', 'Completed', 'In house'].includes(x.status),
          'No open balance to transfer.',
        )
        if (dest.kind === 'companies' && dest.limit)
          check(due(d, dest) + amount <= dest.limit, 'Credit limit exceeded.')
        create('charges', {
          target: dest.id,
          description: 'Transferred from ' + id,
          department: 'Transfer',
          amount,
        })
        create('charges', {
          target: id,
          description: 'Transferred to ' + dest.id,
          department: 'Transfer',
          amount: -amount,
        })
        x.posted = dest.id
        if (k === 'events' && x.status !== 'Completed') {
          x.status = 'Completed'
          gl('GL0', 'GL17', x.amount, 'Event', x.id)
        }
      } else if (op === 'booking.confirm') {
        check(x.status === 'Pending' && paid(d, id) >= x.deposit, 'Collect the required deposit first.')
        x.status = 'Confirmed'
      } else if (op === 'requests.respond') {
        Object.assign(
          x,
          validate(d, 'assigned,response*:long,status*:Assigned/In progress/Resolved/Closed', v),
        )
        if (x.status === 'Resolved' || x.status === 'Closed') x.completed = day
        if (x.booking)
          recipient(row('guests', row('booking', x.booking).guest), 'Request ' + x.status, x.response)
      } else if (op === 'tasks.next') {
        const next = {
          Open: 'Cleaning',
          Assigned: 'Cleaning',
          Cleaning: 'Inspection',
          Inspection: 'Released',
        }[x.status]
        check(next, 'Already released.')
        let r = row('rooms', x.room)
        check(ready(r), 'Room is out of service.')
        x.status = next
        r.status = next === 'Released' ? 'Inspected' : 'Cleaning'
        if (next === 'Released') x.completed = day
      } else if (op === 'shifts.close') {
        check(
          x.status === 'Open' && x.operator === u.uid,
          'Only the cashier who opened this shift can close it.',
        )
        x.expected = expected(d, x)
        Object.assign(x, validate(d, 'closing*:num,notes', v))
        x.variance = round(x.closing - x.expected)
        x.status = 'Closed'
      } else if (op === 'payments.reconcile') {
        check(
          x.status === 'Paid' && hasJob(u, 'Administrator', 'Manager', 'Finance'),
          'Only Finance can reconcile collected payments.',
        )
        x.status = 'Reconciled'
      } else if (op === 'procurement.order') {
        check(x.status === 'Approved', 'Requisition needs approval.')
        x.status = 'Ordered'
        x.po = uid('PO-')
      } else if (op === 'procurement.receive') {
        let val = validate(d, 'quantity*:num,reference*|Invoice number,batch,expiry:date', v)
        check(
          ['Ordered', 'Part received'].includes(x.status) &&
            val.quantity > 0 &&
            x.received + val.quantity <= x.quantity,
          'Quantity exceeds the remaining order.',
        )
        check(
          !list(d, 'bills').some((b) => b.reference === val.reference && b.supplier === x.supplier),
          'Invoice already recorded for that supplier.',
        )
        movement(
          create('moves', {
            ...val,
            item: x.item,
            action: 'Receipt',
            cost: x.cost,
            department: x.department,
            reason: x.po,
          }),
        )
        x.received = round(x.received + val.quantity)
        x.status = x.received === x.quantity ? 'Received' : 'Part received'
        create('bills', {
          supplier: x.supplier,
          order: x.id,
          reference: val.reference,
          amount: round(val.quantity * x.cost),
          due: x.due,
          status: 'Matched',
        })
      } else if (op === 'orders.next') {
        check(['Sent', 'Preparing'].includes(x.status), 'Invalid order state.')
        x.status = x.status === 'Sent' ? 'Preparing' : 'Ready'
      } else if (op === 'orders.adjust') {
        let p = validate(d, 'action*:Void/Discount/Complimentary,amount:num,reason*', v)
        reason = p.reason
        let n = p.action === 'Discount' ? p.amount : x.amount
        check(
          n > 0 && n <= x.amount && !x.discount && ['Sent', 'Preparing', 'Ready'].includes(x.status),
          'Check the adjustment amount and order status.',
        )
        ask(x, p.action, n)
      } else if (op === 'orders.settle') {
        check(
          ['Sent', 'Preparing', 'Ready'].includes(x.status) &&
            !list(d, 'approvals').some((p) => p.target === id && p.status === 'Pending'),
          'Resolve outstanding approvals or check the order status.',
        )
        let val = validate(
          d,
          'method*:Cash/Card/Mobile money/Bank transfer/Room charge,booking:@booking,reference',
          v,
        )
        for (let l of x.lines)
          for (let { item, qty } of recipe(d, row('menu', l.id).recipe))
            movement(
              create('moves', {
                item: item.id,
                action: 'Issue',
                quantity: round(qty * l.qty),
                reason: id,
                department: 'Restaurant',
              }),
            )
        x.method = val.method
        if (x.tax || x.levy) gl('GL16', 'GL11', round((x.tax || 0) + (x.levy || 0)), 'POS tax payable', id)
        x.cashier = by
        x.shift = val.method === 'Cash' ? cashShift().id : undefined
        if (val.method === 'Room charge') {
          let b = row('booking', val.booking)
          check(b.status === 'In house', 'Select an in-house guest.')
          charge(b, 'Order ' + id, 'Restaurant', x.amount, {
            orderId: id,
            tax: x.tax || 0,
            levy: x.levy || 0,
          })
          x.booking = b.id
          x.status = 'Posted'
        } else {
          if (x.amount) {
            create('charges', {
              target: id,
              description: 'POS ' + id,
              department: 'Restaurant',
              amount: x.amount,
            })
            gl('GL0', 'GL16', x.amount, 'POS', id)
            pay(x, { amount: x.amount, method: val.method, reference: val.reference })
          }
          x.status = 'Paid'
        }
      } else if (op === 'approvals.decide') {
        check(x.status === 'Pending', 'This decision has already been recorded.')
        let val = validate(d, 'decision*:Approved/Rejected,reason*', v),
          subject = row(x.entity, x.target)
        let rules = list(d, 'rules').filter(
            (r) =>
              r.action.toLowerCase() === x.action.toLowerCase() &&
              (!r.department || r.department === x.department),
          ),
          rule = rules.find((r) => r.role === u.role || u.roleIds?.includes(r.role))
        check(
          rules.length
            ? rule
            : hasJob(u, 'Administrator', 'Manager') ||
                (hasJob(u, 'Finance') && ['adjustments', 'bills', 'journal', 'taxes'].includes(x.entity)) ||
                (hasJob(u, 'Restaurant') && x.entity === 'orders'),
          'No applicable approval permission.',
          403,
        )
        check(
          (rule?.independent || h.independent) === 'No' || x.requester !== u.uid,
          'A second authorised user must decide this request.',
          403,
        )
        check(x.amount <= (rule?.limit ?? h.limit), 'This is above your approval limit.', 403)
        if (val.decision === 'Approved') finalize(subject, x)
        else if (subject.kind !== 'orders') subject.status = 'Rejected'
        x.status = val.decision
        x.approver = by
        x.decisionReason = val.reason
        x.decided = now
        reason = val.reason
      } else if (['bills.settle', 'payroll.settle', 'taxes.settle'].includes(op)) {
        check(['Approved', 'Matched'].includes(x.status), 'Approval required.')
        Object.assign(x, validate(d, 'settlement*|Bank or filing confirmation', v))
        x.status = k === 'taxes' ? 'Filed' : 'Paid'
        if (k !== 'taxes') gl(k === 'bills' ? 'GL10' : 'GL13', 'GL9', x.amount || x.net, x.settlement, x.id)
      } else if (
        a === 'attach' &&
        cmd.internal &&
        ['assets', 'work', 'incidents', 'staff', 'training', 'checks', 'bills', 'transfers'].includes(k)
      ) {
        ;(x.files ??= []).push(v)
      } else if (a === 'delivered' && cmd.internal && ['channels', 'messages'].includes(k)) {
        x.status = v.success ? 'Delivered' : 'Failed'
        x.trace = v.trace
      } else throw new HotelError('Unknown workflow action.')
    }
  }
  return { target: target?.id || '', reason: reason || target?.reason || '' }
}
