import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync, readdirSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { demo } from '../hotel/seed.js'
import { apply, userFor, auditDay, expected, write } from '../hotel/domain.js'
import {
  paid,
  due,
  one,
  list,
  active,
  match,
  quote,
  plus,
  round,
  sum,
  roomState,
  schema,
} from '../hotel/model.js'
import { view, snapshot, change, init, mutations } from '../hotel/service.js'
const day = '2026-12-15',
  tom = plus(day, 1),
  u = { uid: 'owner', name: 'Owner', role: 'Administrator', areas: '*', email: 'owner@example.com' },
  staff = { ...u, uid: 'staff', name: 'Second manager', email: 'second@example.com', role: 'Manager' },
  g = { uid: 'visitor', email: 'guest@example.com', name: 'Visitor', role: 'Guest', areas: '' }
const data = () => demo(u, day)
const call = (d, action, kind, id, values = {}, user = u) => apply(d, user, { action, kind, id, values })
const add = (d, k, v, id) => one(d, k, call(d, 'save', k, id, v).target)
const book = (d, data = {}) =>
  add(d, 'booking', {
    name: 'Test Guest',
    email: 'test@example.com',
    room: 'R62',
    arrival: day,
    departure: tom,
    adults: 2,
    source: 'Direct',
    ...data,
  })
const approve = (d, user = staff) =>
  call(
    d,
    'decide',
    'approvals',
    d.approvals[0].id,
    { decision: 'Approved', reason: 'Verified request' },
    user,
  )
const online = (d) =>
  call(
    d,
    'book',
    null,
    null,
    { name: 'Test', phone: '011', arrival: day, departure: tom, adults: 2, type: 'T1' },
    g,
  )
test('Capacity, blocked inventory, adjacent reservations and room conflicts', () => {
  let d = data()
  assert.throws(() => book(d, { room: 'R77' }), /unavailable/)
  assert.throws(() => book(d, { adults: 10 }), /too small/)
  let x = book(d)
  assert.throws(() => book(d), /unavailable/)
  assert.ok(book(d, { arrival: tom, departure: plus(day, 2) }))
  assert.throws(() => add(d, 'rooms', { ...d.rooms[62], status: 'Out of order' }, 'R62'), /active/)
})
test('Two-night price, promotional rate, extra guest and charges', () => {
  let d = data()
  Object.assign(d.hotel[0], { tax: 10, levy: 2, service: 3, childFee: 20 })
  let x = book(d, { adults: 3, children: 1, promo: 'COURT10', departure: plus(day, 2) })
  assert.equal(x.total, 3291.3)
  assert.equal(x.deposit, 987.39)
})
test('Guest isolation, deposit confirmation, requests and masked room links', () => {
  let d = data(),
    b = one(d, 'booking', online(d).target)
  assert.equal(b.status, 'Pending')
  let a = view(d, g, true)
  assert.equal(a.stays.length, 1)
  assert.equal(a.stays[0].id, b.id)
  assert.ok(!JSON.stringify(a).includes('guest52@example.com'))
  assert.ok(!JSON.stringify(a).includes('PC-1038'))
  assert.ok(!a.staff)
  assert.throws(
    () => call(d, 'request', null, null, { booking: 'PC-1038', category: 'Feedback', notes: 'X' }, g),
    /belong/,
  )
  assert.throws(
    () => call(d, 'request', null, null, { booking: b.id, category: 'Towels', notes: 'Two' }, g),
    /current/,
  )
  add(d, 'payments', { target: b.id, method: 'Card', reference: 'card', amount: b.deposit })
  assert.equal(b.status, 'Confirmed')
})
test('Stay, payment split, post, checkout, housekeeping and loyalty', () => {
  let d = data(),
    b = book(d)
  let registration = 'ID ***123'
  call(d, 'checkIn', 'booking', b.id, { registration })
  assert.equal(roomState(d, d.rooms[62]), 'Occupied')
  add(d, 'charges', { target: b.id, department: 'Laundry', amount: 50, description: 'Press' })
  assert.throws(() => call(d, 'checkOut', 'booking', b.id), /Settle/)
  let s = add(d, 'shifts', { opening: 100, name: 'Desk' })
  add(d, 'payments', { target: b.id, amount: 500, method: 'Cash' })
  assert.equal(expected(d, s), 600)
  add(d, 'payments', { target: b.id, amount: due(d, b), method: 'Mobile money', reference: 'MM1' })
  assert.equal(due(d, b), 0)
  call(d, 'checkOut', 'booking', b.id)
  assert.equal(due(d, b), 0)
  assert.equal(d.rooms[62].status, 'Dirty')
  let t = d.tasks[0]
  for (let i = 0; i < 3; i++) call(d, 'next', 'tasks', t.id)
  assert.equal(t.status, 'Released')
  assert.equal(d.rooms[62].status, 'Inspected')
  assert.ok(d.loyalty[0].points > 0)
})
test('Duplicate and excessive receipts, independent approval and refund audit', () => {
  let d = data(),
    x = book(d),
    p = { target: x.id, amount: 100, method: 'Bank transfer', reference: 'X1' }
  let first = add(d, 'payments', p)
  assert.throws(() => add(d, 'payments', p), /exists|already/)
  assert.throws(() => add(d, 'payments', { ...p, reference: 'X2', amount: 3000 }), /exceed/)
  let req = add(d, 'adjustments', {
    target: x.id,
    action: 'Refund',
    payment: first.id,
    amount: 65,
    reason: 'Test partial reimbursement',
  })
  assert.throws(() => approve(d, u), /second/)
  approve(d)
  assert.equal(req.status, 'Posted')
  assert.equal(paid(d, x.id), 35)
  assert.throws(() => approve(d), /already/)
})
test('Restaurant ticket, room posting, stock and duplicate settlement', () => {
  let d = data(),
    id = call(d, 'order', null, null, { service: 'Takeaway', lines: [{ id: 'FD0', qty: 2 }] }).target,
    x = d.booking[0],
    before = due(d, x)
  let values = { method: 'Room charge', booking: x.id }
  call(d, 'settle', 'orders', id, values)
  assert.equal(due(d, x), before + 190)
  assert.equal(d.items[0].quantity, 25.6)
  assert.throws(() => call(d, 'settle', 'orders', id, values), /approval|status/)
  assert.equal(d.items[0].quantity, 25.6)
})
test('Requisition, part receipts, approved count and weighted cost', () => {
  let d = data(),
    p = add(d, 'procurement', {
      item: 'SK0',
      supplier: 'SUP',
      quantity: 4,
      cost: 55,
      department: 'Kitchen',
      priority: 'Normal',
      due: tom,
      reason: 'Stock',
    })
  assert.throws(() => call(d, 'order', 'procurement', p.id), /approval/)
  approve(d)
  call(d, 'order', 'procurement', p.id)
  call(d, 'receive', 'procurement', p.id, { quantity: 4, reference: 'S-34' })
  assert.equal(d.items[0].cost, 42)
  assert.equal(p.status, 'Received')
  let m = add(d, 'moves', {
    item: 'SK0',
    action: 'Count',
    quantity: 28,
    department: 'Kitchen',
    reason: 'Count',
  })
  assert.equal(d.items[0].quantity, 30)
  approve(d)
  assert.equal(m.variance, -2)
  assert.equal(d.items[0].quantity, 28)
})
test('Linen accountability, service scheduling and asset control', () => {
  let d = data()
  for (let action of ['Issue', 'Send to laundry', 'Receive clean'])
    add(d, 'laundry', { action, linen: 'LN1', quantity: 4, location: 'A' })
  assert.equal(d.linen[0].quantity, 120)
  assert.equal(d.linen[0].washing, 0)
  let asset = d.assets[0]
  add(d, 'transfers', {
    asset: asset.id,
    action: 'Transfer',
    location: 'New wing',
    custodian: 'Sam',
    reason: 'Transfer',
  })
  assert.equal(asset.location, 'Pool')
  approve(d)
  assert.equal(asset.location, 'New wing')
  d.schedules[0].due = day
  call(d, 'daily')
  call(d, 'daily')
  assert.equal(d.work.length, 2)
})
test('Venue and shared resource exclusions', () => {
  let d = data(),
    v = {
      name: 'A',
      client: 'New client',
      venue: 'V1',
      resource: 'Sound',
      pax: 12,
      price: 1500,
      start: day + 'T10:00',
      end: day + 'T12:00',
      status: 'Hold',
    }
  add(d, 'events', v)
  assert.throws(() => add(d, 'events', { ...v, venue: 'V2' }), /already booked/)
  assert.throws(() => add(d, 'events', { ...v, resource: 'B' }), /already booked/)
  assert.throws(() => add(d, 'events', { ...v, pax: 1000 }), /capacity/)
})
test('Payroll configuration required, bands applied then approved', () => {
  let d = data(),
    v = { employee: 'ST0', period: '2026-12', allowance: 500 }
  assert.throws(() => add(d, 'payroll', v), /bands/)
  Object.assign(d.hotel[0], { bands: '1000=0\n100000=10', employeePension: 5, employerPension: 10 })
  let pay = add(d, 'payroll', v)
  assert.equal(pay.net, 3542.5)
  approve(d)
  assert.equal(pay.status, 'Approved')
  assert.equal(sum(d.journal), 4350)
})
test('Read-only audit, role limits and masked records', () => {
  let d = data()
  add(d, 'members', { name: 'A', email: 'a@example.com', role: 'Auditor', status: 'Active' })
  let a = userFor(d, { email: 'a@example.com', uid: '2' })
  assert.equal(write(a, 'rooms'), false)
  assert.throws(() => call(d, 'save', 'tasks', null, {}, a), /role/)
  let supervisor = { role: 'Housekeeping', areas: 'cleaning' }
  let masked = view(d, supervisor)
  assert.ok(!masked.staff && !masked.guests && !masked.payments && !masked.booking)
  assert.ok(masked.tasks)
  assert.throws(() => call(d, 'save', 'members', null, {}, g), /role/)
})
test('Closing is blocked until all arrivals and departures are resolved', () => {
  let d = data()
  assert.throws(() => call(d, 'closeDay'), /departure/)
  for (let b of d.booking) {
    if (b.status === 'Confirmed') call(d, 'cancel', 'booking', b.id, { reason: 'Changed dates' })
    else if (b.departure === day) call(d, 'checkOut', 'booking', b.id)
  }
  assert.equal(auditDay(d).problems.length, 0)
  let x = d.booking[9],
    bill = due(d, x)
  call(d, 'closeDay')
  assert.equal(d.hotel[0].day, tom)
  assert.equal(due(d, x), bill)
  assert.equal(d.night[0].date, day)
})
function database() {
  const db = new DatabaseSync(':memory:')
  db.exec('PRAGMA foreign_keys=ON')
  for (let name of readdirSync('drizzle').filter((x) => x.endsWith('.sql')))
    db.exec(readFileSync('drizzle/' + name, 'utf8'))
  function prepare(sql) {
    let q = db.prepare(sql),
      args = []
    return {
      bind(...v) {
        args = v
        return this
      },
      first() {
        return q.get(...args)
      },
      all() {
        return { results: q.all(...args) }
      },
      run() {
        return q.run(...args)
      },
    }
  }
  return {
    prepare,
    batch(cmds) {
      db.exec('BEGIN')
      try {
        for (let c of cmds) c.run()
        db.exec('COMMIT')
      } catch (e) {
        db.exec('ROLLBACK')
        throw e
      }
    },
  }
}
test('Relational snapshot, optimistic concurrency, duplicate request replay and rollback', async () => {
  let db = database()
  await init(db, u)
  let a = await snapshot(db),
    b = await snapshot(db)
  assert.equal(a.revision, 1)
  let t = a.d.hotel[0].day,
    cmd = {
      action: 'save',
      kind: 'booking',
      values: {
        arrival: t,
        departure: plus(t, 1),
        room: 'R62',
        name: 'Sample',
        email: 'dev@example.com',
        source: 'Direct',
        adults: 1,
      },
    }
  let z = await change(db, a, u, cmd, 'unique1')
  await assert.rejects(change(db, b, u, cmd, 'unique2'), /Another change/)
  let next = await snapshot(db),
    replay = await change(db, next, u, cmd, 'unique1')
  assert.equal(replay.target, z.target)
  assert.equal(next.revision, 2)
  assert.equal(next.d.booking.filter((x) => x.room === 'R62' && active(x)).length, 1)
  let test = await snapshot(db),
    bad = {
      action: 'import',
      kind: 'guests',
      values: {
        rows: [
          {
            name: 'A',
            email: 'a@example.com',
            phone: 'abc',
            tier: 'VIP',
            consent: 'Service only',
            channel: 'Email',
          },
          {},
        ],
      },
    }
  await assert.rejects(change(db, test, u, bad, 'bad'), /Row 3/)
  assert.equal((await snapshot(db)).d.guests.length, next.d.guests.length)
})
import { restore } from '../tools/recover.mjs'
import { otp, base32, seal, unseal } from '../hotel/mfa.js'
import { backup } from '../hotel/service.js'
test('Backup roundtrip reconstructs active allocations, audit and master records', async () => {
  let DB = database()
  await init(DB, u)
  let s = await snapshot(DB),
    saved
  let BUCKET = {
    put(name, bytes) {
      saved = bytes
    },
    list() {
      return { objects: [] }
    },
  }
  await backup({ DB, BUCKET }, s, true)
  let z = restore(JSON.parse(saved), ':memory:')
  assert.equal(z.revision, s.revision)
  assert.equal(z.records, Object.values(s.d).flat().length)
  assert.equal(
    z.allocations,
    sum(s.d.booking, (b) => b.nights.length),
  )
  assert.throws(() => restore({ version: 1 }, ':memory:'), /incomplete/)
})
test('Authenticator test vector and per-user encryption binding', async () => {
  let seed = new TextEncoder().encode('12345678901234567890')
  assert.equal(await otp(seed, 1), '287082')
  assert.equal(base32(new TextEncoder().encode('foo')), 'MZXW6')
  const key = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))))
  let sealed = await seal(seed, key, 'user1')
  assert.deepEqual(await unseal(sealed, key, 'user1'), seed)
  await assert.rejects(unseal(sealed, key, 'user2'))
})
test('25 readers compete for the last room, only one commit succeeds', async () => {
  let db = database()
  await init(db, u)
  let snapshots = await Promise.all(Array.from({ length: 25 }, () => snapshot(db))),
    start = snapshots[0].d.hotel[0].day
  let results = await Promise.allSettled(
    snapshots.map((s, i) =>
      change(
        db,
        s,
        u,
        {
          action: 'save',
          kind: 'booking',
          values: {
            room: 'R68',
            arrival: start,
            departure: plus(start, 3),
            name: 'Guest ' + i,
            email: 'guest@example.com',
            adults: 1,
            source: 'Direct',
          },
        },
        'request-' + i,
      ),
    ),
  )
  assert.equal(results.filter((x) => x.status === 'fulfilled').length, 1)
  assert.equal(results.filter((x) => x.reason?.status === 409).length, 24)
})
test('Shifts reconcile, deposits match and redemptions cannot exceed earned points', () => {
  let d = data(),
    b = book(d),
    s = add(d, 'shifts', { opening: 120, name: 'Reception' })
  add(d, 'cash', { action: 'Cash out', amount: 20, reason: 'Float' })
  add(d, 'payments', { target: b.id, amount: 80, method: 'Cash' })
  call(d, 'close', 'shifts', s.id, { closing: 180 })
  assert.equal(s.variance, 0)
  let p = add(d, 'payments', { target: b.id, amount: 150, method: 'Card', reference: 'B2' })
  let statement = add(d, 'bank', { reference: 'B2', date: day, amount: 150, description: 'Deposit' })
  assert.equal(statement.status, 'Matched')
  assert.equal(p.status, 'Reconciled')
  assert.throws(
    () => add(d, 'loyalty', { guest: b.guest, action: 'Redeem', points: 500, reason: 'Upgrade' }),
    /Insufficient/,
  )
})
test('Move, extension and transfer of receivable to company', () => {
  let d = data(),
    b = book(d)
  call(d, 'checkIn', 'booking', b.id, { registration: 'Passport **48' })
  add(d, 'booking', { ...b, room: 'R65', departure: plus(day, 3) }, b.id)
  assert.equal(b.total, 4350)
  assert.equal(one(d, 'rooms', 'R62').status, 'Dirty')
  call(d, 'transfer', 'booking', b.id, { to: 'CO1' })
  assert.equal(due(d, d.companies[0]), 4350)
  assert.equal(due(d, b), 0)
})
test('Clean setup never includes demonstration transactions', async () => {
  let db = database()
  await init(db, u, false)
  let s = await snapshot(db)
  assert.ok(!s.d.booking && !s.d.guests && !s.d.rooms)
  assert.equal(s.d.hotel[0].sample, false)
})
