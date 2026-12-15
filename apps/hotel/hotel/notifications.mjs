import { list, one, schema, due } from './model.js'
import { check } from './domain.js'
import { seal, unseal } from './mfa.js'
import { admin, activeLicense } from './platform.mjs'

const channels = ['Email', 'SMS', 'WhatsApp']
const secretNames = ['resend', 'token']
const mobile = (v) =>
  String(v || '')
    .replace(/[\s()-]/g, '')
    .replace(/^0(?=\d{9}$)/, '+233')
const valid = (c, val) =>
  c === 'Email'
    ? /^[^\s<>,@]+@[^\s<>,@]+\.[^\s<>,@]+$/.test(val || '')
    : /^\+[1-9]\d{7,14}$/.test(mobile(val))
const ready = (c, s) =>
  c === 'Email' ? s.resend && s.from : s.sid && s.token && (c === 'SMS' ? s.sms : s.whatsapp && s.template)
const read = async (q, id) =>
  (await q('select settings from notification_settings where tenant=$1', [id])).rows[0]?.settings || {
    enabled: [],
  }
export async function notificationState(q, p, env) {
  const s = await read(q, p.id)
  const { resend, token, ...publicSettings } = s
  const records = (
    await q(
      'select id::text,audience,channel,recipient,subject,body,reference,status,detail,attempts,at,provider_id from notifications where tenant=$1 order by notifications.id desc limit 200',
      [p.id],
    )
  ).rows
  return { ...publicSettings, secure: !!env.MFA_KEY, hasResend: !!resend, hasToken: !!token, records }
}
export async function configure(q, p, u, v, env) {
  admin(u)
  const old = await read(q, p.id)
  const s = { enabled: channels.filter((c) => v.enabled?.includes(c)) }
  if (v.action === 'retry') {
    const result = await q(
      "update notifications set status='Queued',detail='' where id=$1 and tenant=$2 and status='Rejected' and attempts<4 returning id",
      [v.id, p.id],
    )
    check(result.rows.length, 'Only rejected messages can be retried.')
    return { target: v.id }
  }
  for (const k of ['from', 'sid', 'sms', 'whatsapp', 'template', 'officeEmail', 'officePhone']) {
    const val = String(v[k] || '').trim()
    check(val.length <= 180 && !/[\r\n]/.test(val), 'Check the delivery settings.')
    s[k] = val
  }
  for (const k of secretNames) {
    if (v[k]) {
      check(
        env.MFA_KEY && typeof v[k] === 'string' && /^\S{12,200}$/.test(v[k]),
        'Enter valid provider credentials.',
      )
      s[k] = await seal(Buffer.from(v[k]), env.MFA_KEY, p.id + ':delivery:' + k)
    } else if (!v.clear && old[k]) s[k] = old[k]
  }
  if (s.from) check(valid('Email', s.from), 'Enter a sender email.')
  if (s.sid) check(/^AC[a-f0-9]{32}$/i.test(s.sid), 'Check the Twilio account SID.')
  if (s.template) check(/^HX[a-f0-9]{32}$/i.test(s.template), 'Check the approved WhatsApp Content SID.')
  for (const k of ['sms', 'whatsapp', 'officePhone'])
    if (s[k]) check(/^\+[1-9]\d{7,14}$/.test(s[k]), 'Use international numbers with country code.')
  if (s.officeEmail) check(valid('Email', s.officeEmail), 'Enter the operations email.')
  if (p.document.hotel[0].sample) s.enabled = []
  for (const c of s.enabled) check(ready(c, s), 'Complete the ' + c + ' sender settings first.')
  await q(
    'insert into notification_settings(tenant,settings) values($1,$2) on conflict(tenant) do update set settings=excluded.settings',
    [p.id, s],
  )
  return { target: p.slug }
}
// Capture relevant fields before applying a command so retries and unrelated edits create no duplicates.
const monitored = [
  'booking',
  'payments',
  'requests',
  'orders',
  'events',
  'charges',
  'messages',
  'loyalty',
  'guests',
  'tasks',
  'work',
  'schedules',
  'incidents',
  'patrols',
  'visitors',
  'lost',
  'procurement',
  'approvals',
  'leave',
  'roster',
  'training',
  'bills',
  'taxes',
  'payroll',
  'setups',
  'transfers',
  'checks',
  'shifts',
  'adjustments',
  'leads',
  'laundry',
  'moves',
  'night',
  'attendance',
  'channels',
  'bank',
  'rooms',
  'assets',
  'devices',
  'recurring',
  'staff',
  'suppliers',
  'companies',
  'items',
  'linen',
  'meters',
  'offers',
  'packages',
  'rates',
  'venues',
  'types',
  'tables',
  'menu',
  'rules',
  'journal',
  'accounts',
  'cash',
  'members',
  'roles',
]
const signature = (x) =>
  JSON.stringify([
    x.status,
    x.arrival,
    x.departure,
    x.room,
    x.total,
    x.paymentStatus,
    x.amount,
    x.response,
    x.assigned,
    x.start,
    x.end,
    x.due,
    x.name,
    x.reason,
    x.price,
    x.department,
    x.roles,
  ])
export function beforeChanges(d) {
  const before = new Map()
  for (const k of monitored) for (const x of list(d, k)) before.set(k + x.id, signature(x))
  return before
}
export async function recordChanges(q, p, before) {
  const d = p.document,
    h = d.hotel[0],
    events = []
  const add = (ref, subject, body, guest, source = null) => {
    events.push({ ref, subject, body, guest, source })
  }
  const guestFor = (id) => one(d, 'guests', one(d, 'booking', id)?.guest)
  const ghs = (v) => 'GHS ' + Number(v || 0).toFixed(2)
  const changed = (k, x) => before.get(k + x.id) !== signature(x)
  const newMessages = list(d, 'messages').filter((x) => !before.has('messages' + x.id))
  for (const k of monitored)
    for (const x of list(d, k)) {
      if (!changed(k, x)) continue
      const created = !before.has(k + x.id),
        id = x.id,
        status = x.status || (created ? 'created' : 'updated')
      if (k === 'booking') {
        const stage =
          x.status === 'In house'
            ? 'Check-in confirmed'
            : x.status === 'Checked out'
              ? 'Check-out complete'
              : !created && x.status === 'Confirmed'
                ? 'Reservation confirmed or amended'
                : 'Reservation ' + status
        const title = stage + ' · ' + id
        add(
          id,
          title,
          x.arrival + ' to ' + x.departure + '. Total ' + ghs(x.total) + '. Balance ' + ghs(due(d, x)) + '.',
          one(d, 'guests', x.guest),
        )
      } else if (k === 'payments') {
        const r = x.receipt
        if (!created && x.status === 'Reconciled' && before.get(k + id)?.startsWith('["Paid"')) continue
        const guest = guestFor(x.target) || one(d, 'events', x.target) || one(d, 'companies', x.target)
        add(
          id,
          (x.amount < 0 ? 'Refund' : r ? 'Payment received' : 'Payment ' + status) + ' · ' + x.target,
          ghs(Math.abs(x.amount)) +
            (r
              ? ' including tax and levy ' +
                ghs(Math.abs(x.taxIncluded || 0)) +
                '. Balance ' +
                ghs(r.balance) +
                '. Receipt ' +
                r.number
              : '. Reference ' + x.reference),
          guest,
        )
      } else if (k === 'requests') {
        const g = guestFor(x.booking)
        const subject = x.category + ' · ' + status
        add(
          id,
          subject,
          'Request ' + id + '. ' + (x.response || 'Reception has your request.'),
          g || { email: x.email },
        )
        if (g && created)
          (d.messages ??= []).unshift({
            kind: 'messages',
            id: crypto.randomUUID(),
            guest: g.id,
            recipient: g.email,
            subject,
            notes: 'Request ' + id + ' received by ' + x.department + '.',
            channel: 'Portal',
            date: h.day,
            created: new Date().toISOString(),
            status: 'Delivered',
            by: h.name,
          })
      } else if (k === 'orders') {
        add(
          id,
          'Order ' + status + ' · ' + id,
          ghs(x.amount) + ' · ' + (x.paymentStatus || status),
          guestFor(x.booking),
        )
      } else if (k === 'charges' && !x.nightly && !x.orderId && !one(d, 'orders', x.target)) {
        add(
          id,
          'Charge · ' + x.target,
          'A charge of ' + ghs(x.amount) + ' was posted to your account.',
          guestFor(x.target),
        )
      } else if (k === 'events')
        add(id, 'Event ' + status + ' · ' + id, x.name + ' · ' + x.start + ' · ' + ghs(x.amount), x)
      else if (k === 'messages') {
        if (
          !newMessages.includes(x) ||
          (!x.manual &&
            /^(Reservation |Payment received$|Online payment received$|Request |Cancelled$|No-show$)/.test(
              x.subject,
            ))
        )
          continue
        const recipient = one(d, 'guests', x.guest)
        if (recipient || (!x.guest && x.consentConfirmed)) {
          const contact = recipient || { delivery: [x.channel], email: x.recipient, phone: x.recipient }
          add(id, x.subject, x.notes, contact, x)
        }
      } else if (k === 'loyalty')
        add(id, 'Loyalty · ' + x.action, x.points + ' points.', one(d, 'guests', x.guest))
      else if (k === 'guests' || k === 'journal' || k === 'charges') continue
      else add(id, (schema[k]?.one || k) + ' · ' + status, 'Open record ' + id + ' in the staff workspace.')
    }
  if (!events.length) return 0
  const s = await read(q, p.id),
    rows = []
  for (const e of events) {
    const office = {
      email: s.officeEmail || (h.sample ? h.email : ''),
      phone: s.officePhone || (h.sample ? h.phone : ''),
    }
    const audiences = e.guest ? [e.guest] : []
    if (!e.source && (h.sample || office.email || office.phone)) audiences.push(office)
    for (const g of audiences) {
      const internal = g === office
      const selected = internal ? channels : g.delivery || []
      for (const c of channels) {
        if (e.source?.manual && e.source.channel !== c) continue
        if (!h.sample && !selected.includes(c)) continue
        const to = c === 'Email' ? g.email : mobile(g.phone)
        const validTo = valid(c, to) && !(c === 'Email' && /(@example\.(com|org|net)|\.example)$/i.test(to))
        if (internal && !to && !h.sample) continue
        const status = h.sample
          ? 'Preview'
          : !validTo
            ? 'No contact'
            : s.enabled.includes(c) && ready(c, s)
              ? 'Queued'
              : 'Disabled'
        const subject = internal ? 'Operations · ' + e.subject : e.subject
        const body = (
          h.name +
          ' · ' +
          (internal ? 'Review ' + e.ref + ' in the staff workspace.' : e.body)
        ).slice(0, 1200)
        if (e.source && e.source.channel === c)
          e.source.status = status === 'Queued' ? 'See delivery history' : status
        rows.push({
          channel: c,
          recipient: to || 'No contact',
          subject: subject.slice(0, 240),
          body,
          reference: e.ref,
          status,
          audience: internal ? 'staff' : 'guest',
        })
      }
    }
  }
  if (!rows.length) return 0
  await q(
    'insert into notifications(tenant,channel,recipient,subject,body,reference,status,audience) select $1,n.* from jsonb_to_recordset($2::jsonb) as n(channel text,recipient text,subject text,body text,reference text,status text,audience text)',
    [p.id, JSON.stringify(rows)],
  )
  return rows.filter((r) => r.status === 'Queued').length
}
export async function deliver(job, s, key, transport = fetch) {
  const email = job.channel === 'Email',
    wa = job.channel === 'WhatsApp'
  const secret = email ? 'resend' : 'token'
  const raw = Buffer.from(await unseal(s[secret], key, job.tenant + ':delivery:' + secret)).toString()
  let url, body, headers
  if (email) {
    url = 'https://api.resend.com/emails'
    headers = {
      Authorization: 'Bearer ' + raw,
      'Content-Type': 'application/json',
      'Idempotency-Key': 'hotel-' + job.tenant + '-' + job.id,
    }
    body = JSON.stringify({ from: s.from, to: [job.recipient], subject: job.subject, text: job.body })
  } else {
    url = 'https://api.twilio.com/2010-04-01/Accounts/' + s.sid + '/Messages.json'
    headers = {
      Authorization: 'Basic ' + Buffer.from(s.sid + ':' + raw).toString('base64'),
      'Content-Type': 'application/x-www-form-urlencoded',
    }
    const text = (job.subject + ' · ' + job.body).replace(/\s+/g, ' ').trim().slice(0, 1500)
    body = new URLSearchParams(
      wa
        ? {
            To: 'whatsapp:' + job.recipient,
            From: 'whatsapp:' + s.whatsapp,
            ContentSid: s.template,
            ContentVariables: JSON.stringify({ 1: text }),
          }
        : { To: job.recipient, From: s.sms, Body: text },
    )
  }
  const res = await transport(url, {
    method: 'POST',
    headers,
    body,
    signal: AbortSignal.timeout(12000),
    redirect: 'error',
  })
  const data = await res.json().catch(() => ({}))
  const id = email ? data.id : data.sid
  if (res.ok && id) return ['Accepted', String(id), 'Provider accepted the message.']
  return [res.status >= 400 && res.status < 500 ? 'Rejected' : 'Unknown', null, 'Provider HTTP ' + res.status]
}
// Claim each job once. An ambiguous network result requires provider review, never a blind resend.
export function worker(tx, env) {
  let running = false,
    again = false
  return async function drain() {
    if (running) {
      again = true
      return
    }
    running = true
    try {
      do {
        again = false
        const job = await tx(
          async (q) =>
            (
              await q(
                "update notifications set status='Sending',attempts=attempts+1,changed=now() where id=(select id from notifications where status='Queued' order by id limit 1 for update skip locked) returning *",
              )
            ).rows[0],
        )
        if (!job) {
          if (again) continue
          break
        }
        again = true
        const [s, p] = await tx(async (q) => [
          await read(q, job.tenant),
          (
            await q("select license,document->'hotel'->0->>'sample' as sample from properties where id=$1", [
              job.tenant,
            ])
          ).rows[0],
        ])
        let result = ['Disabled', null, 'Check licence and channel settings.']
        if (
          p?.sample === 'false' &&
          activeLicense(p.license) &&
          s.enabled.includes(job.channel) &&
          ready(job.channel, s)
        )
          result = await deliver(job, s, env.MFA_KEY).catch(() => [
            'Unknown',
            null,
            'Check provider logs before resending.',
          ])
        await tx((q) =>
          q('update notifications set status=$1,provider_id=$2,detail=$3,changed=now() where id=$4', [
            ...result,
            job.id,
          ]),
        )
      } while (again)
    } catch (e) {
      console.error('Notification queue error', e.code || 'retry later')
    } finally {
      running = false
      if (again) setTimeout(drain, 15000).unref()
    }
  }
}

export async function sampleMessages(q, p, onlyArrival = false) {
  const d = p.document
  if (!d.hotel[0].sample) return
  const before = beforeChanges(d)
  for (const kind of onlyArrival ? ['booking'] : ['payments', 'requests', 'booking']) {
    const sample = list(d, kind).find((x) => x.by === 'Naa Mills' && (kind !== 'payments' || x.receipt))
    if (sample) before.delete(kind + sample.id)
  }
  await recordChanges(q, p, before)
}
