import { apply, check, HotelError, userFor, write, uid } from './domain.js'
import {
  departments,
  allowed,
  areaOf,
  unique,
  active,
  one,
  list,
  iso,
  plus,
  due,
  round,
  schema,
} from './model.js'
import { demo } from './seed.js'
export const encode = JSON.stringify
const fail = (msg, status = 400) => {
  throw new HotelError(msg, status)
}
export function view(d, u, portal = false) {
  const out = {},
    h = d.hotel[0]
  if (portal || u.role === 'Guest') {
    let g = list(d, 'guests').find((x) => u.uid && x.uid === u.uid),
      mine = g ? list(d, 'booking').filter((b) => b.guest === g.id) : []
    const mask = (obj, keys) => Object.fromEntries(keys.split(' ').map((k) => [k, obj[k]]))
    out.hotel = [
      mask(
        h,
        'name branch location email phone hours description facilities announcement social policy privacy checkIn checkOut deposit cancelDays penalty noShow childFee tax levy service rounding day sample',
      ),
    ]
    out.types = d.types || []
    out.rates = list(d, 'rates').filter((x) => !x.company && x.status === 'Active')
    out.offers = list(d, 'offers').filter((o) => o.status === 'Active')
    out.rooms = list(d, 'rooms').map((r, i) => ({
      id: 'slot' + i,
      type: r.type,
      status: r.status,
      features: r.features,
    }))
    out.booking = list(d, 'booking')
      .filter(active)
      .map((x) => ({
        room: 'slot' + list(d, 'rooms').findIndex((r) => r.id === x.room),
        arrival: x.arrival,
        departure: x.departure,
        status: 'Confirmed',
      }))
    out.stays = mine.map((x) => ({
      ...mask(x, 'id name arrival departure adults children status total deposit requests promo'),
      type: one(d, 'rooms', x.room)?.type,
      balance: due(d, x),
    }))
    out.guests = g
      ? [mask(g, 'name email phone preferences accessibility tier channel consent points delivery')]
      : []
    out.requests = list(d, 'requests')
      .filter((x) => mine.some((b) => b.id === x.booking))
      .map((x) => mask(x, 'id date booking category notes status response rating'))
    out.messages = g
      ? list(d, 'messages')
          .filter((m) => m.guest === g.id)
          .map((x) => mask(x, 'id subject notes date'))
      : []
    out.payments = list(d, 'payments')
      .filter((p) => mine.some((b) => b.id === p.target))
      .map((x) => mask(x, 'id target method date amount status reference'))
    return out
  }
  for (let [k, rows] of Object.entries(d)) {
    if (allowed(u, areaOf(k)) || k === 'hotel') out[k] = rows
  }
  if (!allowed(u, 'settings')) {
    const { bands, employeePension, employerPension, ...publicH } = h
    out.hotel = [publicH]
  }
  if (
    !allowed(u, 'board') &&
    ['stays', 'engineering', 'assets', 'cleaning', 'money', 'dining', 'people', 'events'].some((a) =>
      allowed(u, a),
    )
  ) {
    out.rooms = list(d, 'rooms').map(({ id, kind, name, type, status, floor }) => ({
      id,
      kind,
      name,
      type,
      status,
      floor,
    }))
    out.types = list(d, 'types').map(({ id, name, capacity, kind }) => ({ id, name, capacity, kind }))
  }
  if (!allowed(u, 'stays') && ['money', 'dining', 'events', 'people'].some((a) => allowed(u, a)))
    out.booking = list(d, 'booking')
      .filter((b) => allowed(u, 'money') || allowed(u, 'people') || b.status === 'In house')
      .map(({ id, kind, name, room, status, arrival, departure, total, deposit }) => ({
        id,
        kind,
        name,
        room,
        status,
        arrival,
        departure,
        ...(allowed(u, 'money') ? { total, deposit } : {}),
      }))
  if (!allowed(u, 'people') && departments(u).length > 0)
    out.requests = list(d, 'requests')
      .filter((x) => departments(u).includes(x.department))
      .map(({ email, name, ...x }) => x)
  if (!allowed(u, 'assets') && allowed(u, 'engineering'))
    out.assets = list(d, 'assets').map(({ id, name, tag, kind }) => ({ id, name, tag, kind }))
  if (!allowed(u, 'sales') && ['money', 'stays', 'events'].some((a) => allowed(u, a)))
    out.companies = list(d, 'companies').map(({ id, name, kind }) => ({ id, name, kind }))
  if (!allowed(u, 'events') && allowed(u, 'money'))
    out.events = list(d, 'events').map(({ id, kind, name, status, amount }) => ({
      id,
      kind,
      name,
      status,
      amount,
    }))
  if (!allowed(u, 'stock') && ['assets', 'ledger', 'settings'].some((a) => allowed(u, a)))
    out.suppliers = list(d, 'suppliers').map(({ id, name }) => ({ id, name }))
  if (allowed(u, 'approvals') && !allowed(u, 'settings')) out.roles = d.roles
  if (out.guests) out.guests = out.guests.map(({ uid, ...x }) => x)
  if (out.members) out.members = out.members.map(({ uid, ...x }) => x)
  return out
}
export async function snapshot(db) {
  let { results } = await db
    .prepare(
      "SELECT kind,data,revision FROM records UNION ALL SELECT '_version','{}',COALESCE(MAX(revision),0) FROM commits",
    )
    .all()
  let d = {},
    revision = 0
  for (let r of results)
    if (r.kind === '_version') revision = r.revision
    else (d[r.kind] ??= []).push(JSON.parse(r.data))
  for (let a of Object.values(d)) a.sort((x, y) => y.created.localeCompare(x.created))
  return { d, revision }
}
export function mutations(db, revision, request, actor, action, result, before, d) {
  const stmt = (sql, ...args) => db.prepare(sql).bind(...args)
  let changed = [],
    slots = [],
    release = [],
    details = []
  for (let [k, rows] of Object.entries(d))
    for (let x of rows) {
      let raw = encode(x),
        old = before.get(x.id)
      if (raw === old) continue
      let key = x[unique[k]] || null
      changed.push({ id: x.id, kind: k, data: raw, key: key ? String(key).trim().toLowerCase() : null })
      if (old) {
        let prev = JSON.parse(old)
        let diffs = Object.keys(x).filter((p) => encode(prev[p]) !== encode(x[p]))
        if (details.length < 4)
          details.push(
            x.id +
              ' · ' +
              diffs
                .map((p) =>
                  [
                    'status',
                    'room',
                    'custodian',
                    'department',
                    'location',
                    'amount',
                    'quantity',
                    'role',
                    'due',
                    'condition',
                  ].includes(p)
                    ? p + ' ' + (prev[p] ?? '–') + ' → ' + x[p]
                    : p,
                )
                .join(', '),
          )
      }
      if (k === 'booking') {
        if (old) release.push(x.id)
        if (active(x)) for (let night of x.nights) slots.push([x.room + '@' + night.date, x.id])
      }
    }
  let metadata = [result.reason, ...details].filter(Boolean).join(' · ').slice(0, 1000)
  let sql = [
    stmt(
      'INSERT INTO commits (revision,request,actor,action,at,target,details) VALUES (?,?,?,?,?,?,?)',
      revision + 1,
      request,
      actor,
      action,
      new Date().toISOString(),
      result.target,
      metadata,
    ),
  ]
  if (release.length)
    sql.push(
      stmt('DELETE FROM allocations WHERE record IN (SELECT value FROM json_each(?))', encode(release)),
    )
  for (let i = 0; i < changed.length; i += 45)
    sql.push(
      stmt(
        `INSERT INTO records (id,kind,data,revision,natural_key)
 SELECT value->>'id',value->>'kind',value->>'data',?,value->>'key' FROM json_each(?) WHERE true
 ON CONFLICT(id) DO UPDATE SET data=excluded.data,revision=excluded.revision,natural_key=excluded.natural_key`,
        revision + 1,
        encode(changed.slice(i, i + 45)),
      ),
    )
  for (let i = 0; i < slots.length; i += 600)
    sql.push(
      stmt(
        'INSERT INTO allocations(slot,record) SELECT value->>0,value->>1 FROM json_each(?)',
        encode(slots.slice(i, i + 600)),
      ),
    )
  return sql
}
const rawMap = (d) =>
  new Map(
    Object.values(d)
      .flat()
      .map((x) => [x.id, encode(x)]),
  )
export async function change(db, s, u, cmd, key) {
  let previous = await db.prepare('SELECT target,actor FROM commits WHERE request=?').bind(key).first()
  if (previous) {
    check(previous.actor === u.email, 'Invalid request identifier.', 409)
    return { target: previous.target, duplicate: true }
  }
  if (cmd.version != null)
    check(cmd.version === s.revision, 'Records have changed. Refresh and try again.', 409)
  let before = rawMap(s.d),
    result = apply(s.d, u, cmd)
  let description = (schema[cmd.kind]?.one || 'hotel') + ' · ' + cmd.action
  try {
    await db.batch(mutations(db, s.revision, key, u.email, description, result, before, s.d))
  } catch (e) {
    if (/UNIQUE|constraint/.test(e.message))
      fail('Another change was saved or this reference already exists. Refresh and try again.', 409)
    throw e
  }
  return result
}
export async function init(db, owner, sample = true) {
  let d = demo(owner, iso(), sample)
  for (let r of d.rooms || []) r.token = crypto.randomUUID()
  try {
    await db.batch(
      mutations(db, 0, 'bootstrap', owner.email, 'Property setup', { target: 'property' }, new Map(), d),
    )
  } catch (e) {
    if (!/UNIQUE/.test(e.message)) throw e
  }
}
export async function sign(db, actor, action) {
  await db
    .prepare('INSERT INTO access_logs (actor,at,action) VALUES (?,?,?)')
    .bind(actor, new Date().toISOString(), action)
    .run()
}
export async function throttle(db, key, max) {
  let minute = Math.floor(Date.now() / 60000)
  const { n } = await db
    .prepare(
      'INSERT INTO rate_buckets (id,n,expires) VALUES (?,1,?) ON CONFLICT(id) DO UPDATE SET n=n+1 RETURNING n',
    )
    .bind(key + minute, minute + 2)
    .first()
  check(n <= max, 'Please pause for a minute and try again.', 429)
  if (n === 1 && minute % 7 === 0)
    await db.prepare('DELETE FROM rate_buckets WHERE expires < ?').bind(minute).run()
}
export async function backup(env, s, force = false) {
  const key = 'backups/' + iso() + (force ? '-' + s.revision : '') + '.json'
  if (!force && (await env.BUCKET.head(key))) return
  const log = await env.DB.prepare('SELECT * FROM commits ORDER BY revision').all()
  const access = await env.DB.prepare('SELECT * FROM access_logs').all()
  await env.BUCKET.put(
    key,
    encode({
      version: 1,
      ...s,
      commits: log.results.filter((x) => x.revision <= s.revision),
      access: access.results,
    }),
  )
  let keep = plus(iso(), -Math.max(1, s.d.hotel[0].retention || 14))
  let expired = (await env.BUCKET.list({ prefix: 'backups/' })).objects
    .filter((o) => o.key.slice(8, 18) < keep)
    .map((o) => o.key)
  if (expired.length) await env.BUCKET.delete(expired)
  return key
}
