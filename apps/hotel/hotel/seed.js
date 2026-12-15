import { roles, iso, plus, quote, round } from './model.js'
export function demo(owner, day = iso(), sample = true) {
  const d = {},
    at = new Date().toISOString()
  const add = (kind, id, o) => {
    const x = { kind, id, by: 'Sample data', date: day, created: at, ...o }
    ;(d[kind] ??= []).push(x)
    return x
  }
  add('hotel', 'property', {
    name: 'Palm Court Hotel',
    branch: 'Accra',
    location: 'Airport Residential Area, Accra, Ghana',
    email: 'stay@palmcourt.example',
    phone: '+233 00 000 0000',
    facilities: 'Outdoor pool · All-day dining · Fitness studio · Airport transfers · Meeting rooms',
    hours: 'Reception 24 hours · Dining 6 am – 10 pm · Pool 7 am – 7 pm',
    description: 'Quiet rooms, garden views and Ghanaian hospitality in Accra.',
    announcement: 'Breakfast is included with every direct booking.',
    policy:
      'Check in with a valid photo ID. Children must stay with an adult. Late departures are subject to availability.',
    privacy:
      'We use your contact and stay details to manage your booking. Contact reception for access or correction. This test property uses fictional records. Enter sample details only.',
    checkIn: '14:00',
    checkOut: '11:00',
    deposit: 30,
    cancelDays: 2,
    penalty: 25,
    noShow: 50,
    childFee: 0,
    tax: 0,
    levy: 0,
    service: 0,
    rounding: '0.01',
    prefix: 'PC',
    loyaltyRate: 0.05,
    independent: 'Yes',
    limit: 100000,
    employeePension: 0,
    employerPension: 0,
    bands: '',
    notifications: 'Portal',
    reminderDays: 1,
    retention: 14,
    day,
    sample,
  })
  for (const [name, areas] of Object.entries(roles))
    add('roles', name, { name, areas, mode: name === 'Auditor' ? 'Read only' : 'Edit' })
  add('members', 'owner', {
    name: owner.name || 'Hotel administrator',
    email: owner.email,
    role: 'Administrator',
    department: 'Management',
    status: 'Active',
    uid: owner.uid,
    by: 'Setup',
  })
  ;[
    'Reception',
    'Cash',
    'Card',
    'Mobile money',
    'Bank transfer',
    'Online',
    'Corporate',
    'Inventory',
    'Fixed assets',
    'Bank',
    'Payable',
    'Tax',
    'Pension',
    'Payroll payable',
    'Room',
    'Services',
    'Food & beverage',
    'Events',
    'Adjustments',
    'Wages',
    'Cost of sales',
    'Opening equity',
  ].forEach((name, i) =>
    add('accounts', 'GL' + i, {
      name,
      code: String(1000 + i),
      category: i < 10 ? 'Asset' : i < 14 ? 'Liability' : i < 18 ? 'Income' : i < 21 ? 'Expense' : 'Equity',
    }),
  )
  if (!sample) return d
  const date = (i) => plus(day, i)
  const types = [
    ['Classic King', 780, 2, 'classic'],
    ['Deluxe Twin', 960, 3, 'deluxe'],
    ['Executive Suite', 1450, 4, 'suite'],
  ]
  types.forEach(([name, rate, capacity, photo], i) =>
    add('types', 'T' + i, {
      name,
      rate,
      capacity,
      included: 2,
      extra: 120,
      category: ['Classic', 'Deluxe', 'Suite'][i],
      amenities: [
        'King bed · Walk-in shower · Wi-Fi',
        'Twin beds · Reading nook · Wi-Fi',
        'Private lounge · King bed · Bathtub · Wi-Fi',
      ][i],
      photo: '/' + photo + '.jpg',
    }),
  )
  add('rates', 'RP1', {
    name: 'Weekend escape',
    price: 720,
    category: 'Weekend',
    type: 'T0',
    inclusions: 'Breakfast and late checkout on Friday and Saturday nights',
    status: 'Active',
  })
  add('offers', 'O1', {
    name: 'Direct booking special',
    code: 'COURT10',
    discount: 10,
    from: date(-30),
    to: date(90),
    notes: 'Save 10% on your stay',
    status: 'Active',
  })
  const names =
    'Ama Mensah,James Wilson,Akosua Owusu,Michael Chen,Abena Asante,David Okafor,Sarah Thompson,Kofi Boateng,Nana Adjei,Fatima Bello,Daniel Osei,Olivia Reed,Samuel Arthur,Esther Agyeman,George Addo,Efua Arthur'.split(
      ',',
    )
  const first =
      'Elena,Henry,Kwame,Melissa,Emmanuel,Yaw,Amelia,Anita,Nadia,Kojo,Ethan,Anna,Maame,Eunice'.split(','),
    last = 'Adams,Quaye,Brown,Jackson,Annan,Johnson,Fraser,Baah,Evans,Appiah,Clark,Banks,Asare'.split(',')
  let seq = 0
  for (let i = 0; i < 80; i++) {
    let id = 'R' + i,
      type = 'T' + (i % 3),
      r = add('rooms', id, {
        name: String(101 + Math.floor(i / 16) * 100 + (i % 16)),
        type,
        floor: String(Math.floor(i / 16) + 1),
        building: 'Main',
        features: i % 2 ? 'Pool view' : 'Garden view',
        status: i >= 77 ? 'Out of order' : i >= 71 ? 'Dirty' : 'Ready',
      })
    if (i >= 71 && i < 77)
      add('tasks', 'HK' + i, {
        room: id,
        category: 'Departure',
        assigned: i % 2 ? 'Mabel Ofori' : 'Vera Tetteh',
        due: day,
        status: 'Assigned',
      })
    if (i >= 62) continue
    let j = i >= 52 ? i - 52 : i + 10
    let name = names[j] || first[j % 14] + ' ' + last[(j * 3) % 13]
    let g = add('guests', 'G' + i, {
      name,
      email: 'guest' + i + '@example.com',
      phone: '+233 00 000 00' + String(i).padStart(2, '0'),
      tier: i % 11 ? 'Standard' : 'VIP',
      segment: i % 3 ? 'Leisure' : 'Corporate',
      consent: 'Service only',
      channel: 'Portal',
      points: i * 5,
    })
    let start = i >= 52 ? 0 : -(1 + ((i * 11) % 5)),
      end = i < 8 ? 0 : (i % 4) + 1 + (i >= 52 ? 1 : 0)
    let b = add('booking', 'PC-' + (1038 + j), {
      room: id,
      guest: g.id,
      name,
      email: g.email,
      phone: g.phone,
      arrival: date(start),
      departure: date(end),
      adults: (i % 2) + 1,
      children: 0,
      source: ['Direct', 'Booking.com', 'Walk-in', 'Corporate'][i % 4],
      status: i >= 52 ? 'Confirmed' : 'In house',
      date: date(start - 1 - (i % 8)),
      arrivalTime: 12 + (j % 6) + ':00',
    })
    Object.assign(b, quote(d, b))
    for (let row of b.nights.filter((n) => n.date < day))
      add('charges', 'RC' + ++seq, {
        date: row.date,
        description: 'Accommodation',
        department: 'Rooms',
        nightly: true,
        target: b.id,
        amount: row.amount,
      })
    add('payments', 'PM' + i, {
      target: b.id,
      method: ['Card', 'Mobile money', 'Bank transfer'][i % 3],
      reference: 'TEST-' + (540 + i),
      amount: i < 8 || i % 3 === 0 ? b.total : b.deposit,
      date: date(start - 1),
      status: 'Reconciled',
    })
  }
  for (let i = 0; i < 14; i++) {
    const revenue = [
        28100, 24500, 36900, 35200, 30900, 45100, 41200, 36600, 44800, 39800, 52500, 47900, 57500, 52400,
      ][i],
      date0 = date(i - 14)
    // Historical closing summaries pre-date the current open stays.
    let occupied = [42, 45, 51, 47, 54, 49, 43, 46, 55, 51, 57, 53, 46, 49][i]
    add('night', 'D' + i, {
      date: date0,
      occupied,
      revenue,
      collected: round(revenue * 0.95),
      arrivals: [7, 9, 11, 8, 6, 12, 10, 9, 14, 11, 6, 11, 7, 8][i],
      departures: [6, 8, 5, 12, 8, 10, 13, 7, 5, 9, 12, 8, 10, 6][i],
      guests: Math.floor(occupied * 1.46),
    })
    let delta = round(revenue - (d.charges || []).reduce((s, c) => s + (c.date === date0 ? c.amount : 0), 0))
    if (delta > 0)
      add('charges', 'HIST' + i, {
        date: date0,
        description: 'Historical daily sales',
        department: 'Restaurant',
        target: 'Opening sales',
        amount: delta,
      })
  }
  ;[
    ['Rooms', 'Reception', 'Comfort Ampofo'],
    ['Housekeeping', 'Supervisor', 'Mabel Ofori'],
    ['Engineering', 'Technician', 'Daniel Mensah'],
    ['Restaurant', 'Cashier', 'Naa Mills'],
  ].forEach(([department, designation, name], i) => {
    add('staff', 'ST' + i, {
      name,
      department,
      designation,
      email: 'staff' + i + '@example.com',
      phone: '+233 00 000 0000',
      start: date(-385),
      status: 'Active',
      salary: 3500 + 200 * i,
      emergency: 'On file',
    })
    add('roster', 'RS' + i, {
      employee: 'ST' + i,
      start: day + 'T07:00',
      end: day + 'T15:00',
      name: 'Morning',
    })
  })
  add('companies', 'CO1', {
    name: 'Akwaaba Travel',
    contact: 'J. Addai',
    category: 'Travel agent',
    email: 'travel@example.com',
    commitment: 60,
    terms: 30,
    limit: 25000,
  })
  add('suppliers', 'SUP', {
    name: 'Coastline Supply',
    contact: 'K. Antwi',
    phone: '+233 00 000 0000',
    email: 'supply@example.com',
    products: 'Beverages and dry goods',
    terms: '30 days',
  })
  ;[
    ['Jasmine rice', 'kg', 26, 40],
    ['Chicken', 'kg', 18, 55],
    ['Water', 'bottles', 96, 5],
    ['Pineapple juice', 'litres', 8, 25],
    ['Coffee', 'kg', 4, 100],
    ['Bath soap', 'units', 110, 10],
  ].forEach(([name, unit, quantity, cost], i) =>
    add('items', 'SK' + i, {
      name,
      unit,
      quantity,
      initial: quantity,
      cost,
      category: i === 5 ? 'Amenities' : 'Food & beverage',
      location: i === 5 ? 'Stores' : 'Kitchen',
      supplier: 'SUP',
      reorder: 5,
      expiry: date(35 + i * 10),
    }),
  )
  ;[
    ['Jollof & grilled chicken', 95, 'SK0=0.2\nSK1=0.25'],
    ['Pineapple juice', 30, 'SK3=0.25'],
    ['Still water', 15, 'SK2=1'],
    ['Espresso', 25, 'SK4=0.02'],
    ['Chicken skewers', 65, 'SK1=0.2'],
    ['Steamed rice', 35, 'SK0=0.2'],
  ].forEach(([name, price, recipe], i) =>
    add('menu', 'FD' + i, {
      name,
      price,
      recipe,
      category: i >= 1 && i <= 3 ? 'Drinks' : 'Kitchen',
      outlet: i === 1 || i === 3 ? 'Palm Bar' : 'Courtyard',
      period: 'All day',
      status: 'Available',
    }),
  )
  for (let i = 1; i <= 8; i++)
    add('tables', 'TB' + i, { name: 'Table ' + i, outlet: 'Courtyard', capacity: 4, status: 'Available' })
  ;['Pool pump', 'Standby generator', 'Commercial oven', 'Laundry dryer', 'Lobby air conditioner'].forEach(
    (name, i) =>
      add('assets', 'AST' + i, {
        name,
        tag: 'PCH-00' + i,
        category: 'Equipment',
        serial: 'SN-401' + i,
        department: 'Facilities',
        building: 'Main',
        location: ['Pool', 'Plant room', 'Kitchen', 'Laundry', 'Lobby'][i],
        custodian: 'Daniel Mensah',
        cost: 12000 + i * 2500,
        life: 8,
        method: 'Straight line',
        acquired: date(-500),
        warranty: date(14 + i * 80),
        status: 'In service',
        condition: 'Good',
      }),
  )
  add('work', 'WO1', {
    name: 'Replace worn fan belt',
    category: 'Mechanical',
    asset: 'AST3',
    priority: 'High',
    location: 'Laundry',
    department: 'Housekeeping',
    assigned: 'Daniel Mensah',
    due: day,
    status: 'Accepted',
  })
  add('schedules', 'SC1', {
    name: 'Generator service',
    asset: 'AST1',
    location: 'Plant room',
    interval: 90,
    due: date(5),
    assigned: 'Daniel Mensah',
  })
  add('linen', 'LN1', {
    name: 'White bath towel',
    category: 'Towel',
    location: 'Linen store',
    quantity: 120,
    initial: 120,
    issued: 0,
    washing: 0,
    lost: 0,
    cost: 60,
  })
  add('venues', 'V1', {
    name: 'Garden Hall',
    capacity: 150,
    layout: 'Banquet, theatre',
    equipment: 'Projector, PA',
  })
  add('venues', 'V2', {
    name: 'Palm Boardroom',
    capacity: 20,
    layout: 'Boardroom',
    equipment: 'Display, video conferencing',
  })
  add('events', 'EV1', {
    name: 'Annual leadership meeting',
    client: 'Akwaaba Travel',
    venue: 'V1',
    start: date(4) + 'T09:00',
    end: date(4) + 'T16:00',
    pax: 60,
    price: 8200,
    amount: 8200,
    status: 'Confirmed',
    assigned: 'Comfort Ampofo',
  })
  add('requests', 'SR1', {
    name: d.guests[0].name,
    booking: d.booking[0].id,
    room: 'R0',
    department: 'Housekeeping',
    category: 'Towels',
    notes: 'Two extra bath towels, please.',
    status: 'Open',
  })
  return d
}
