import test from 'node:test'
import assert from 'node:assert/strict'
import { generateKeyPairSync, sign } from 'node:crypto'
import { hash, random } from '../hotel/platform.mjs'
import { iso, plus, round } from '../hotel/model.js'
import { build } from '../server.mjs'

test('Revolt-X Hotel PostgreSQL and HTTP workflows', async (t) => {
  const keys = generateKeyPairSync('ed25519'),
    org = crypto.randomUUID(),
    code = random(),
    password = random()
  const app = await build({
    LOCAL_DB: 'true',
    BOOTSTRAP_HASH: hash(code),
    OS_PROVIDER: org,
    LOCAL_OS_KEY: keys.publicKey.export({ type: 'spki', format: 'pem' }),
  })
  const server = app.listen(0, '127.0.0.1')
  await new Promise((ok) => server.once('listening', ok))
  t.after(async () => {
    server.close()
    await app.locals.close()
  })
  const host = 'http://127.0.0.1:' + server.address().port + '/api/'
  function client(slug = 'palm-court') {
    let cookie = ''
    return async (op, body, status = 200, key = crypto.randomUUID(), tenant = slug) => {
      const r = await fetch(host + tenant + '/v1/' + op, {
        headers: { Cookie: cookie, 'Content-Type': 'application/json', 'Idempotency-Key': key },
        ...(body ? { body: JSON.stringify(body), method: 'POST' } : {}),
      })
      if (r.headers.has('set-cookie')) cookie = r.headers.get('set-cookie').split(';')[0]
      const z = await r.json()
      assert.equal(r.status, status, op + ' ' + JSON.stringify(z).slice(0, 150))
      return z
    }
  }
  async function os(command, permission = 'commercial.manage', status = 200, nonce = crypto.randomUUID()) {
    const raw = JSON.stringify({
      command,
      permission,
      nonce,
      actor: 'OS admin',
      time: Date.now(),
      org,
      aud: 'revolt-x-hotel',
    })
    const r = await fetch(host + 'v1/os', {
      method: 'POST',
      body: raw,
      headers: {
        'Content-Type': 'application/json',
        'x-hotel-signature': sign(null, Buffer.from(raw), keys.privateKey).toString('base64url'),
      },
    })
    const z = await r.json()
    assert.equal(r.status, status, JSON.stringify(z).slice(0, 150))
    return z
  }
  const admin = client(),
    guest = client(),
    other = client(),
    staff = client()
  const manage = async (v, status = 200) =>
    admin('manage', { ...v, version: (await admin('state')).version }, status)
  const cmd = async (kind, action, id, values = {}, status = 200) =>
    admin('command', { kind, id, values, action, version: (await admin('state')).version }, status)
  const activate = { email: 'admin@palmcourt.example', code, password }
  let b, receipt, order, staffId, custom, property
  await t.test('one-time administrator setup, staff vs guest isolation', async () => {
    assert.equal((await admin('state')).login, true)
    await admin('activate', activate)
    await guest('activate', activate, 403)
    await guest('register', { name: 'Visitor', email: 'guest-one@example.com', password })
    await other('register', { name: 'Other', email: 'second-guest@example.com', password })
    const state = await guest('portal')
    assert.equal(state.data.members, undefined)
    await guest('command', { action: 'daily', version: state.version }, 403)
    assert.equal((await admin('state')).data.rooms.length, 80)
  })
  await t.test('custom service options, tax, payment policy and actual reservation', async () => {
    const {
      data: {
        hotel: [h],
      },
    } = await admin('state')
    await manage({
      action: 'catalog',
      options: { ...h.options, department: [...h.options.department, 'Concierge'] },
      services: [
        ...h.services,
        { name: 'Meet and greet', department: 'Concierge', active: true, stage: 'Before arrival' },
      ],
    })
    await manage({
      action: 'policy',
      minPay: 20,
      maxPay: 60,
      allowFull: true,
      deposit: 25,
      tax: 7.5,
      levy: 1,
      flatTax: 5,
      service: 2,
    })
    const result = await guest('book', {
      name: 'Visitor',
      phone: '555',
      arrival: iso(),
      departure: plus(iso(), 2),
      type: 'T2',
      adults: 2,
      children: 0,
    })
    b = (await guest('portal')).data.stays[0]
    assert.equal(b.id, result.target)
    assert.ok(b.taxTotal > 5)
    assert.equal(b.gross, b.balance)
  })
  await t.test('service selections are atomic and route independently', async () => {
    await guest('request', { booking: b.id, categories: ['Airport pickup', 'Towels'] }, 422)
    assert.equal((await guest('portal')).data.requests.length, 0)
    await guest('request', { booking: b.id, categories: ['Airport pickup', 'Meet and greet'] })
    assert.deepEqual((await guest('portal')).data.requests.map((x) => x.category).sort(), [
      'Airport pickup',
      'Meet and greet',
    ])
    assert.equal((await admin('state')).data.requests[0].department, 'Concierge')
  })
  await t.test('ownership and bounds, declined and cancelled payments, safe retry', async () => {
    await other('pay', { id: b.id, amount: b.balance }, 403)
    await guest('pay', { id: b.id, amount: 0.01 }, 422)
    await guest('pay', { id: b.id, amount: round(0.8 * b.balance) }, 422)
    for (const outcome of ['cancel', 'decline']) {
      const { reference } = await guest('pay', { id: b.id, amount: b.balance })
      await other('simulate', { reference, outcome: 'approve' }, 403)
      await guest('simulate', { reference, outcome })
      assert.equal((await guest('portal')).data.stays[0].balance, b.balance)
    }
    const k = random(),
      params = { id: b.id, amount: b.deposit }
    const [a, z] = await Promise.all([guest('pay', params, 200, k), guest('pay', params, 200, k)])
    assert.equal(a.reference, z.reference)
    await guest('pay', params, 422)
    const approve = { reference: a.reference, outcome: 'approve' }
    await Promise.all([guest('simulate', approve), guest('simulate', approve)])
    const s = (await guest('portal')).data
    receipt = s.payments[0]
    assert.equal(s.stays[0].status, 'Confirmed')
    assert.equal(s.stays[0].balance, round(b.balance - b.deposit))
    assert.equal((await guest('portal')).config.wallet, round(10000 - b.deposit))
    assert.equal((await other('portal')).config.wallet, 10000)
    assert.equal(receipt.taxIncluded, round((b.taxTotal * b.deposit) / b.gross))
    assert.equal(s.payments.filter((x) => x.status === 'Reconciled').length, 1)
    assert.equal((await admin('state')).data.booking.find((x) => x.id === b.id).paymentStatus, 'Part paid')
  })
  await t.test('full settlement updates reservation and posted restaurant order including tax', async () => {
    await cmd('booking', 'checkIn', b.id, { registration: 'test ••41' })
    order = (await cmd('orders', 'order', null, { service: 'Room service', lines: [{ id: 'FD2', qty: 2 }] }))
      .target
    await cmd('orders', 'next', order)
    await cmd('orders', 'next', order)
    await cmd('orders', 'settle', order, { method: 'Room charge', booking: b.id })
    const { data } = await guest('portal')
    assert.equal(data.orders[0].paymentStatus, 'Unpaid')
    const { reference } = await guest('pay', { id: b.id, amount: data.stays[0].balance })
    await guest('simulate', { reference, outcome: 'approve' })
    const z = (await guest('portal')).data
    assert.equal(z.stays[0].balance, 0)
    assert.equal(z.orders[0].paymentStatus, 'Paid')
    assert.equal(round(z.payments[0].taxIncluded + receipt.taxIncluded), z.stays[0].taxTotal)
    assert.equal((await admin('state')).data.orders[0].paymentStatus, 'Paid')
  })
  await t.test(
    'Cash shift opens atomically, gets reused, closes at the expected balance, receipts stay fixed',
    async () => {
      const v = { name: 'Reception', opening: 250 }
      const info = (await admin('state')).data.booking.find(
        (x) => x.status === 'Confirmed' && x.balance > 100 && x.arrival === iso(),
      )
      const pay = async (amount, status = 200) =>
        admin(
          'command',
          {
            kind: 'payments',
            action: 'save',
            openShift: v,
            values: { target: info.id, amount, method: 'Cash' },
            version: (await admin('state')).version,
          },
          status,
        )
      await pay(info.balance + 1, 422)
      assert.equal((await admin('state')).config.myShift, undefined)
      const first = await pay(20)
      const s = await admin('state')
      assert.ok(s.config.myShift)
      const second = await pay(30)
      const z = await admin('state')
      assert.equal(z.data.shifts.filter((x) => x.status === 'Open').length, 1)
      const p = z.data.payments.find((x) => x.id === first.target)
      assert.equal(p.shift, s.config.myShift)
      assert.equal(z.data.payments.find((x) => x.id === second.target).shift, p.shift)
      assert.equal(p.receipt.balance, round(info.balance - 20))
      assert.equal(p.receipt.bookedBy, info.bookedBy)
      assert.ok(p.taxIncluded > 0)
      assert.equal(p.receipt.name, 'Palm Court Hotel')
      assert.ok(!z.config.delivery.records.some((x) => x.status !== 'Preview'))
      assert.equal((await guest('portal')).config.delivery, undefined)
      assert.equal(
        (await guest('portal')).data.payments.find((x) => x.id === p.id),
        undefined,
      )
      await cmd('shifts', 'close', p.shift, { closing: 300 })
      assert.equal((await admin('state')).data.shifts.find((x) => x.id === p.shift).variance, 0)
    },
  )
  await t.test('Staff multi-service entry routes each service and rejects invalid combinations', async () => {
    const bad = { booking: b.id, categories: ['Towels', 'Airport pickup'] }
    const count = (await admin('state')).data.requests.length
    await cmd('requests', 'services', null, bad, 422)
    assert.equal((await admin('state')).data.requests.length, count)
    const result = await cmd('requests', 'services', null, {
      booking: b.id,
      categories: ['Towels', 'Maintenance'],
    })
    assert.equal(result.ids.length, 2)
    const z = await admin('state')
    assert.deepEqual(
      z.data.requests
        .filter((x) => result.ids.includes(x.id))
        .map((x) => x.department)
        .sort(),
      ['Engineering', 'Housekeeping'],
    )
    assert.equal(
      z.config.delivery.records.filter((x) => x.reference === result.ids[0] && x.audience === 'guest').length,
      3,
    )
  })
  await t.test('test wallet cannot overdraw or create unbound credit', async () => {
    const result = await guest('book', {
      name: 'Visitor',
      phone: '555',
      arrival: plus(iso(), 20),
      departure: plus(iso(), 42),
      type: 'T1',
      adults: 2,
      children: 0,
    })
    const stay = (await guest('portal')).data.stays.find((x) => x.id === result.target)
    const { reference } = await guest('pay', { id: stay.id, amount: stay.balance })
    await guest('simulate', { reference, outcome: 'approve' }, 422)
    await other('fund', { reference }, 403)
    await guest('fund', { reference })
    await guest('fund', { reference }, 422)
    await guest('simulate', { reference, outcome: 'approve' })
    assert.equal((await guest('portal')).config.wallet, 0)
  })
  await t.test(
    'mapped custom read and edit rights, staff activation, suspension and session revocation',
    async () => {
      custom = (
        await manage({
          action: 'role',
          name: 'Floor lead',
          rights: { engineering: 'view', cleaning: 'edit' },
        })
      ).target
      const member = {
        action: 'member',
        email: 'cleaning@example.com',
        name: 'Floor staff',
        roles: [custom, 'Security'],
        department: 'Housekeeping',
        active: true,
      }
      const r = await manage(member)
      staffId = r.target
      assert.equal(r.code.length, 8)
      assert.ok((await staff('login', { email: member.email, password: r.code })).mustChange)
      assert.ok((await staff('state')).login)
      await staff('change', { email: member.email, temporary: r.code, password: 'short' }, 422)
      await staff('change', { email: member.email, temporary: r.code, password })
      await staff('change', { email: member.email, temporary: r.code, password }, 401)
      await manage({ ...member, roles: ['Administrator'], id: staffId }, 422)
      const z = await staff('state')
      assert.ok(z.data.work && z.data.tasks)
      assert.ok(!z.data.payments && !z.data.booking)
      await staff('command', { action: 'save', kind: 'work', version: z.version, values: {} }, 403)
      await staff('manage', { action: 'role', version: z.version }, 403)
      await manage({ ...member, active: false, id: staffId })
      assert.ok((await staff('state')).login)
      await staff('login', { email: member.email, password }, 403)
    },
  )
  await t.test('Temporary passwords expire in 48 hours', async (tt) => {
    const v = {
      action: 'member',
      name: 'Temporary',
      email: 'temporary@test.example',
      department: 'Reception',
      active: true,
      roles: ['Reception'],
    }
    const r = await manage(v)
    tt.mock.timers.enable({ apis: ['Date'], now: Date.now() })
    tt.mock.timers.tick(49 * 60 * 60 * 1000)
    await client()('login', { email: v.email, password: r.code }, 401)
    tt.mock.timers.reset()
  })
  await t.test('Only OS can add, reset or disable administrators', async () => {
    const p = (await os({ action: 'list' })).hotels[0]
    const v = { action: 'admin', id: p.id, adminName: 'Test manager', email: 'manager@lodge.example' }
    await os(v, 'commercial.read', 403)
    const r = await os(v)
    const member = r.hotels[0].administrators.find((m) => m.email === v.email).id
    const m = client()
    await m('change', { email: v.email, password, temporary: r.code })
    assert.equal((await m('state')).identity.role, 'Administrator')
    await manage({ action: 'reset', id: member }, 403)
    await os({ action: 'adminStatus', member, id: p.id, active: false })
    assert.ok((await m('state')).login)
    await os({ action: 'adminStatus', member: 'owner', id: p.id, active: false }, 'commercial.manage', 422)
  })
  await t.test('OS grants, commercial permissions, tenant separation and licence enforcement', async () => {
    const v = {
      action: 'create',
      name: 'Another lodge',
      slug: 'lodge',
      email: activate.email,
      adminName: 'Second admin',
      plan: 'Starter',
      seats: 1,
      rooms: 15,
      start: iso(),
      end: plus(iso(), 30),
      status: 'Active',
    }
    await os(v, 'commercial.read', 403)
    const result = await os(v)
    property = result.hotels.find((r) => r.slug === 'lodge')
    assert.ok((await admin('state', undefined, 200, random(), 'lodge')).login)
    const lodge = client('lodge')
    assert.equal(result.code.length, 8)
    await lodge('change', { email: activate.email, password, temporary: result.code })
    const z = await lodge('state')
    assert.equal(z.data.hotel[0].name, v.name)
    assert.equal(z.config.mode, 'Reception')
    assert.ok(!z.data.booking?.length)
    await lodge(
      'manage',
      {
        version: z.version,
        action: 'member',
        email: 'x@demo.example',
        name: 'Person',
        department: 'Reception',
        active: true,
        roles: ['Reception'],
      },
      422,
    )
    const updated = await os({
      ...v,
      action: 'license',
      version: z.version,
      id: property.id,
      status: 'Suspended',
    })
    await lodge('state', undefined, 423)
    await os({
      ...v,
      action: 'license',
      version: updated.hotels.find((x) => x.id === property.id).version,
      id: property.id,
      status: 'Active',
    })
    assert.ok((await lodge('state')).login)
    assert.equal((await admin('state')).data.rooms.length, 80)
  })
})
