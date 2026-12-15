import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { demo } from '../hotel/seed.js'
import { defaultConfig } from '../hotel/commerce.js'
import { init, random } from '../hotel/platform.mjs'
import {
  beforeChanges,
  configure,
  deliver,
  notificationState,
  recordChanges,
  worker,
} from '../hotel/notifications.mjs'
import { iso, plus, schema } from '../hotel/model.js'

test('Existing property upgrade and delivery provider contracts', async (t) => {
  const db = new PGlite()
  t.after(() => db.close())
  const q = (s, v = []) => db.query(s, v)
  await db.exec(readFileSync(new URL('../db.sql', import.meta.url), 'utf8'))
  const env = { MFA_KEY: Buffer.alloc(32, 2).toString('base64') }
  const uid = crypto.randomUUID(),
    d = demo({ uid, name: 'Desk', email: 'desk@training.example' }, iso(), true)
  defaultConfig(d, true)
  delete d.hotel[0].options.till
  d.booking.push({
    ...d.booking[0],
    id: 'User-reservation',
    by: 'Existing operator',
    requests: 'Keep these notes',
  })
  d.members.push({
    id: 'user-2',
    name: 'Existing colleague',
    status: 'Active',
    role: 'Reception',
    uid: crypto.randomUUID(),
  })
  const licence = {
    start: iso(),
    end: plus(iso(), 10),
    status: 'Active',
    modules: ['settings', 'money', 'stays'],
    rooms: 100,
    seats: 10,
  }
  const insert = (name, data) =>
    q('insert into properties(id,organisation_id,slug,name,license,document) values ($1,$2,$1,$1,$3,$4)', [
      name,
      'org',
      licence,
      data,
    ])
  await insert('palm-court', d)
  await t.test('Upgrade preserves user content, populates every module, and runs once', async () => {
    await init(q, env)
    const load = async () =>
      (await q("select version,document from properties where id='palm-court'")).rows[0]
    const p = await load()
    await init(q, env)
    assert.deepEqual(await load(), p)
    assert.equal(p.document.members.length, 2)
    const demoArrival = p.document.booking.find((b) => b.email === 'adwoa.boateng@training.example')
    assert.equal(demoArrival.total, 1638)
    assert.equal(demoArrival.tax, 78)
    assert.equal(demoArrival.bookedBy, 'Rita Owusu')
    assert.equal(p.document.members[0].uid, uid)
    assert.equal(p.document.booking.find((x) => x.id === 'User-reservation').requests, 'Keep these notes')
    for (const k of Object.keys(schema).filter((k) => k !== 'audit')) assert.ok(p.document[k]?.length, k)
    assert.ok(p.document.hotel[0].options.till.length > 0)
    const statuses = (await q('select distinct status from notifications')).rows
    assert.deepEqual(statuses, [{ status: 'Preview' }])
  })
  await t.test(
    'Provider credentials stay sealed, guest opt-in is enforced and adapters send to test doubles',
    async () => {
      const d2 = demo({ uid, name: 'Owner', email: 'manager@lodge.example' }, iso(), false)
      defaultConfig(d2, false)
      const p = { id: 'lodge', slug: 'lodge', document: d2, license: licence }
      await insert(p.id, d2)
      const u = { role: 'Administrator', areas: 'settings', uid }
      const resend = random(),
        token = random(),
        channels = ['Email', 'SMS', 'WhatsApp']
      const config = {
        from: 'desk@lodge.example',
        enabled: channels,
        resend,
        sid: 'AC' + '1'.repeat(32),
        sms: '+12025550114',
        whatsapp: '+12025550112',
        token,
        template: 'HX' + '2'.repeat(32),
      }
      await configure(q, p, u, config, env)
      const s = (await q("select settings from notification_settings where tenant='lodge'")).rows[0].settings
      assert.notEqual(s.resend, resend)
      assert.notEqual(s.token, token)
      assert.equal((await notificationState(q, p, env)).token, undefined)
      const previous = beforeChanges(d2)
      d2.guests = [
        { id: 'g', name: 'Guest', phone: '+12025550123', email: 'guest@fiction.test', delivery: [] },
      ]
      d2.booking = [
        {
          id: 'b',
          kind: 'booking',
          guest: 'g',
          arrival: iso(),
          departure: plus(iso(), 2),
          status: 'Confirmed',
          total: 100,
        },
      ]
      assert.equal(await recordChanges(q, p, previous), 0)
      d2.guests[0].delivery = channels
      assert.equal(await recordChanges(q, p, previous), 3)
      const jobs = (await q("select * from notifications where tenant='lodge'")).rows
      for (const job of jobs) {
        const status = await deliver(job, s, env.MFA_KEY, async (url, opts) => {
          if (job.channel === 'Email') {
            assert.equal(JSON.parse(opts.body).to[0], 'guest@fiction.test')
            assert.equal(opts.headers.Authorization, 'Bearer ' + resend)
          } else if (job.channel === 'SMS') assert.equal(opts.body.get('To'), '+12025550123')
          else {
            assert.equal(opts.body.get('To'), 'whatsapp:+12025550123')
            assert.equal(opts.body.get('ContentSid'), config.template)
            assert.ok(JSON.parse(opts.body.get('ContentVariables'))['1'].includes('Reservation'))
          }
          return Response.json({ id: 'receipt', sid: 'message' })
        })
        assert.equal(status[0], 'Accepted')
        assert.equal(
          (await deliver(job, s, env.MFA_KEY, async () => Response.json({}, { status: 400 })))[0],
          'Rejected',
        )
      }
      await configure(q, p, u, { enabled: [], clear: true }, env)
      await worker((fn) => fn(q), env)()
      assert.equal(
        (await q("select count(*)::int as n from notifications where tenant='lodge' and status='Disabled'"))
          .rows[0].n,
        3,
      )
    },
  )
})
