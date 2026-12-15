import { apply, expected } from './domain.js'
import { one, list, plus, groups, match } from './model.js'
import { optionDefaults, reconcile } from './commerce.js'

// One-time enrichment of the original Palm Court training records. No accounts or credentials.
export function training(d) {
  const h = d.hotel[0]
  if (!h.sample || h.trainingRevision >= 2) return false
  if (h.trainingRevision === 1) return arrival(d)
  const day = h.day,
    dt = (n) => plus(day, n),
    month = dt(-31).slice(0, 7)
  const u = {
    uid: 'training-desk',
    name: 'Naa Mills',
    role: 'Administrator',
    areas: Object.keys(groups).join(' '),
  }
  const command = (kind, values, action = 'save', id) => apply(d, u, { kind, action, values, id }).target
  const add = (kind, values) => command(kind, values)
  const staff = ['Comfort Ampofo', 'Naa Mills', 'Mabel Ofori', 'Daniel Mensah']
  for (const [i, b] of list(d, 'booking')
    .filter((b) => b.by === 'Sample data')
    .entries()) {
    b.by = staff[i % 2]
    b.bookedBy ??= b.source === 'Corporate' ? 'Akosua Asare' : b.source === 'Booking.com' ? b.name : b.by
    b.requests ||= [
      'Quiet floor, away from lift',
      'Early breakfast',
      'Extra pillows',
      'Airport transfer requested',
    ][i % 4]
    const g = one(d, 'guests', b.guest)
    if (g?.by === 'Sample data') {
      g.preferences ||= ['Vegetarian breakfast', 'Pool view', 'Feather-free pillows', 'Early check-in'][i % 4]
      g.identity ||= 'Passport ••••' + String(4010 + i)
      g.delivery ||= ['Email']
    }
  }
  for (const p of list(d, 'payments').filter((p) => p.by === 'Sample data')) {
    p.by = staff[1]
    p.created = p.date + 'T10:20:00Z'
    p.currency = 'GHS'
    if (p.receipt?.bookedBy === 'Sample data') delete p.receipt
  }
  for (const x of list(d, 'staff').filter((x) => x.by === 'Sample data')) {
    x.bankRef ||= 'TRAIN-' + x.id
    x.emergency = 'Desk extension 120 · ' + x.name.split(' ')[1] + ' family'
  }
  if (!h.bands) h.bands = '1000=0\n5000=10\n100000000=15'
  if (!h.taxId) h.taxId = 'TRAINING-PC-001'
  for (const [i, x] of list(d, 'items')
    .filter((x) => x.by === 'Sample data')
    .entries())
    x.batch ||= 'PC-LOT-0' + (i + 1)
  for (const [i, x] of list(d, 'assets')
    .filter((x) => x.by === 'Sample data')
    .entries()) {
    x.description ||= 'Preventive inspection every quarter'
    x.model ||= 'Commercial series ' + (300 + i)
    x.supplier ||= 'SUP'
    x.warranty ||= dt(160 + i * 15)
  }
  for (const m of list(d, 'menu').filter((x) => x.by === 'Sample data'))
    m.modifiers ||= m.category === 'Drinks' ? 'Chilled, No ice' : 'Mild, Medium, Hot'
  const event = one(d, 'events', 'EV1')
  if (event?.by === 'Sample data')
    Object.assign(event, {
      email: 'meetings@akwaaba.example',
      layout: 'Theatre',
      resource: 'Projector',
      notes: 'Registration desk outside the hall. Two wireless microphones.',
      cost: 3500,
    })
  for (const [i, n] of [2, 4, 7, 10].entries()) {
    const guest = one(d, 'guests', 'G' + (i + 2))
    const room = list(d, 'rooms').find(
      (r) =>
        r.status === 'Ready' &&
        !list(d, 'booking').some((b) => b.room === r.id && b.arrival < dt(n + 2) && b.departure > dt(n)),
    )
    if (room && guest?.by === 'Sample data')
      add('booking', {
        guest: guest.id,
        room: room.id,
        arrival: dt(n),
        departure: dt(n + 2),
        adults: 2,
        children: 0,
        source: 'Direct',
        arrivalTime: '14:30',
        requests: 'High floor if available',
        bookedBy: 'Comfort Ampofo',
      })
  }
  const partner = add('companies', {
    name: 'Cedar Coast Consulting',
    category: 'Corporate',
    contact: 'Akosua Asare',
    email: 'events@cedarcoast.example',
    phone: '+233 00 000 0180',
    commitment: 35,
    terms: 14,
    limit: 50000,
  })
  for (const b of list(d, 'booking'))
    if (
      b.bookedBy === 'Akosua Asare' &&
      b.source === 'Corporate' &&
      !b.company &&
      b.id.match(/^PC-1[0-9]{3}$/)
    )
      b.company = partner
  add('leads', {
    name: 'Regional managers retreat',
    company: partner,
    contact: 'Akosua Asare',
    amount: 32500,
    assigned: 'Comfort Ampofo',
    due: dt(3),
    notes: 'Twenty room nights and boardroom hire',
    status: 'Proposal',
  })
  add('packages', {
    name: 'Day delegate',
    price: 155,
    catering: 'Buffet lunch',
    refreshments: 'Tea and coffee twice daily',
    equipment: 'Display and Wi-Fi',
    notes: 'Per delegate, exclusive of hall hire',
  })
  add('setups', {
    event: 'EV1',
    name: 'Test projection and audio',
    assigned: 'Daniel Mensah',
    due: dt(3),
    notes: 'Two microphones and HDMI input',
    status: 'Assigned',
  })
  add('loyalty', { guest: 'G12', action: 'Reward', points: 20, reason: 'Repeat stay welcome' })
  const g = one(d, 'guests', 'G12')
  if (g?.by === 'Sample data' && !g.uid) {
    g.segment = 'Weekend club'
    g.consent = 'Marketing allowed'
    h.options.segment.push('Weekend club')
    add('outreach', {
      name: 'Weekend club welcome',
      segment: g.segment,
      subject: 'Your weekend at Palm Court',
      notes: 'Ask reception about weekend breakfast and late departure.',
    })
  }
  add('messages', {
    guest: 'G12',
    recipient: g.email,
    subject: 'Airport pickup',
    channel: 'Portal',
    notes: 'Your pickup is confirmed. Meet the driver beside the arrivals desk.',
  })
  const b = list(d, 'booking').find((x) => x.guest === 'G12')
  if (b)
    command(
      'requests',
      {
        booking: b.id,
        categories: ['Feedback'],
        notes: 'Quick check-in and a very helpful team.',
        rating: 5,
      },
      'services',
    )
  add('laundry', {
    linen: 'LN1',
    action: 'Issue',
    quantity: 14,
    location: 'First floor',
    assigned: 'Mabel Ofori',
    reason: 'Room turnover',
  })
  add('laundry', {
    linen: 'LN1',
    action: 'Send to laundry',
    quantity: 8,
    location: 'Laundry',
    assigned: 'Mabel Ofori',
    reason: 'Afternoon wash',
  })
  add('lost', {
    name: 'Blue reading glasses',
    location: 'Courtyard restaurant',
    date: dt(-1),
    reportedBy: 'Naa Mills',
    assigned: 'Mabel Ofori',
    notes: 'Sealed envelope at reception, register 21.',
    status: 'Held',
  })
  add('checks', {
    asset: 'AST1',
    location: 'Plant room',
    condition: 'Good',
    notes: 'Service label and operating log checked',
    next: dt(30),
  })
  add('transfers', {
    asset: 'AST0',
    action: 'Accept',
    department: 'Facilities',
    building: 'Main',
    location: 'Pool',
    custodian: 'Daniel Mensah',
    reason: 'Custody handover for quarterly inspection',
  })
  add('devices', {
    name: 'Reception receipt printer',
    category: 'Printer',
    serial: 'PCH-PR-019',
    location: 'Reception',
    supplier: 'SUP',
    installed: dt(-60),
    notes: 'Front desk counter 1',
    status: 'In service',
  })
  add('channels', {
    category: 'Channel manager',
    reference: 'TRAIN-OTA-110',
    notes: 'Training availability export for the next weekend',
  })
  for (let i = 0; i < 4; i++)
    add('meters', {
      name: 'Main supply',
      category: 'Electricity',
      reading: 14120 + i * 206,
      date: dt(i - 3),
      unit: 'kWh',
      price: 2.18,
      threshold: 250,
    })
  add('procurement', {
    item: 'SK3',
    supplier: 'SUP',
    quantity: 16,
    cost: 25,
    department: 'Restaurant',
    priority: 'Normal',
    due: dt(2),
    reason: 'Weekend conference stock',
  })
  add('moves', {
    item: 'SK5',
    action: 'Issue',
    quantity: 12,
    department: 'Housekeeping',
    reason: 'Guest amenities, floor three',
  })
  add('bills', {
    supplier: 'SUP',
    reference: 'SUP-2410',
    amount: 725,
    due: dt(8),
    notes: 'Kitchen supplies invoice',
  })
  add('taxes', {
    name: 'Accommodation tax review',
    period: month,
    category: 'Sales tax',
    amount: 2460,
    reference: 'TAX-DEMO-4',
    notes: 'Training values for review only',
  })
  add('rules', {
    role: 'Administrator',
    action: 'Disposal',
    department: 'Facilities',
    independent: 'Yes',
    limit: 10000,
  })
  add('recurring', {
    name: 'Daily revenue',
    recipient: 'owner',
    frequency: 'Daily',
    due: dt(1),
    status: 'Active',
  })
  add('incidents', {
    name: 'Wet floor near lobby',
    category: 'Safety',
    occurred: day + 'T08:20',
    location: 'Reception',
    severity: 'Low',
    persons: 'Housekeeping team',
    notes: 'Area marked while the floor dries',
    assigned: 'Mabel Ofori',
    due: day,
    status: 'Investigating',
  })
  add('visitors', {
    name: 'Elorm Tetteh',
    category: 'Contractor',
    host: 'Daniel Mensah',
    purpose: 'Lift inspection',
    start: day + 'T09:00',
    end: day + 'T10:15',
    pass: 'V-08',
  })
  add('patrols', {
    name: 'Evening handover',
    category: 'Handover',
    location: 'Reception',
    officer: 'Sena Ofori',
    occurred: dt(-1) + 'T18:00',
    notes: 'Visitor badges counted and returned to reception.',
  })
  for (let i = 0; i < 4; i++) {
    add('attendance', {
      employee: 'ST' + i,
      start: dt(-1) + 'T07:00',
      end: dt(-1) + 'T15:00',
      source: 'Manual',
      notes: 'Day shift signed off',
    })
    add('training', {
      employee: 'ST' + i,
      category: 'Training',
      name: 'Guest care and data privacy',
      date: dt(-25),
      due: dt(340),
      notes: 'Refresher due annually',
    })
  }
  add('leave', {
    employee: 'ST1',
    category: 'Annual',
    from: dt(12),
    to: dt(16),
    reason: 'Annual break with relief cover arranged',
  })
  add('payroll', {
    employee: 'ST3',
    period: month,
    allowance: 200,
    overtime: 120,
    deductions: 50,
    relief: 0,
    notes: 'Illustrative training payroll only',
  })
  const id = add('shifts', { name: 'Restaurant', opening: 200 })
  add('cash', { action: 'Cash out', amount: 25, reason: 'Petty cash transfer to reception' })
  const ticket = command(
    'orders',
    {
      service: 'Takeaway',
      notes: 'Counter collection',
      lines: [
        { id: 'FD0', qty: 2 },
        { id: 'FD1', qty: 1 },
      ],
    },
    'order',
  )
  command('orders', { method: 'Cash' }, 'settle', ticket)
  const pay = list(d, 'payments').find((x) => x.target === ticket)
  command('payments', {}, 'reconcile', pay.id)
  command(
    'shifts',
    { closing: expected(d, one(d, 'shifts', id)), notes: 'Count matched at handover' },
    'close',
    id,
  )
  const second = command(
    'orders',
    { service: 'Bar', notes: 'Pool terrace', lines: [{ id: 'FD1', qty: 2 }] },
    'order',
  )
  command('orders', { method: 'Card', reference: 'TRAIN-CARD-204' }, 'settle', second)
  add('bank', {
    date: day,
    reference: 'TRAIN-CARD-204',
    description: 'Card settlement · Palm Bar',
    amount: one(d, 'orders', second).amount,
  })
  const charge = command(
    'orders',
    {
      service: 'Room service',
      notes: 'Deliver with cutlery',
      lines: [
        { id: 'FD4', qty: 1 },
        { id: 'FD1', qty: 1 },
      ],
    },
    'order',
  )
  command('orders', { method: 'Room charge', booking: b.id }, 'settle', charge)
  add('adjustments', {
    target: b.id,
    action: 'Discount',
    amount: 15,
    reason: 'Service recovery for delayed order',
  })
  for (let i = 0; i < 3; i++) {
    const t = command(
      'orders',
      {
        service: 'Takeaway',
        notes: ['No ice', 'Mild seasoning', 'Sauce on the side'][i],
        lines: [{ id: 'FD' + (i + 1), qty: i + 1 }],
      },
      'order',
    )
    for (let n = 0; n < i; n++) command('orders', {}, 'next', t)
  }
  for (const rows of Object.values(d)) for (const x of rows) if (x.by === 'Sample data') x.by = staff[0]
  arrival(d)
  optionDefaults(d)
  reconcile(d)
  return true
}

// Keep earlier folios at their original price. Quote a new arrival at the training hotel's current rate.
function arrival(d) {
  const h = d.hotel[0]
  h.trainingRevision = 2
  const email = 'adwoa.boateng@training.example'
  if (list(d, 'guests').some((g) => g.email === email)) return false
  const values = {
    name: 'Adwoa Boateng',
    bookedBy: 'Rita Owusu',
    email,
    phone: '+233 00 000 0914',
    arrival: h.day,
    departure: plus(h.day, 2),
    adults: 2,
    children: 0,
    arrivalTime: '14:00',
    source: h.options.source.includes('Direct') ? 'Direct' : 'Website',
    requests: 'Quiet floor and airport pickup',
  }
  const room = list(d, 'rooms').find(
    (r) =>
      r.type === 'T0' &&
      ['Ready', 'Inspected'].includes(r.status) &&
      match(d, r, values) &&
      !list(d, 'booking').some((b) => b.room === r.id && b.status === 'In house'),
  )
  if (!room) return false
  const u = { uid: 'training-desk', name: 'Naa Mills', role: 'Administrator', areas: 'stays' }
  const { target } = apply(d, u, { kind: 'booking', action: 'save', values: { ...values, room: room.id } })
  const b = one(d, 'booking', target)
  const g = one(d, 'guests', b.guest)
  Object.assign(g, {
    tier: 'Standard',
    identity: 'Passport ••••0217',
    preferences: 'Quiet floor',
    segment: 'Leisure',
    delivery: ['Email', 'SMS', 'WhatsApp'],
  })
  return true
}
