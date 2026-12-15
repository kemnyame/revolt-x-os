import {
  createHash,
  randomBytes,
  randomInt,
  scrypt,
  timingSafeEqual,
  createPublicKey,
  verify,
} from 'node:crypto'
import { promisify } from 'node:util'
import { demo } from './seed.js'
import { check, HotelError } from './domain.js'
import { list, one, groups, roles, iso, plus, round, allowed } from './model.js'
import { sampleMessages } from './notifications.mjs'
import { training } from './training.mjs'
import { defaultConfig, optionDefaults, dropdowns, stages, reconcile } from './commerce.js'
const slow = promisify(scrypt)
export const hash = (t) => createHash('sha256').update(t).digest('hex')
export const random = () => randomBytes(32).toString('base64url')
export const string = (v, max = 120) =>
  check(
    typeof v === 'string' && v.trim().length > 0 && v.length <= max && !/[\u0000-\u001F]/.test(v) && v.trim(),
    'Enter a valid value.',
  )
export const email = (v) =>
  check(
    /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(string(v, 180)) && v.trim().toLowerCase(),
    'Enter a valid email address.',
  )
const count = (n, min = 1, max = 50000) => {
  check(Number.isInteger(n) && n >= min && n <= max, 'Check the licence limits.')
  return n
}
export async function password(v, salt = random(), short = false) {
  check(
    typeof v === 'string' && v.length >= (short ? 8 : 12) && v.length <= 160,
    'Use a password of 12 to 160 characters.',
  )
  return (
    salt + ':' + (await slow(v, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 })).toString('hex')
  )
}
export async function compare(v, stored) {
  if (typeof v !== 'string' || v.length < 8 || v.length > 160) return false
  const candidate = await password(v, stored?.split(':')[0], true)
  return !!stored && timingSafeEqual(Buffer.from(candidate), Buffer.from(stored))
}
export const audit = (q, t, by, action, target = '', details = '') =>
  q('insert into events(tenant,actor,action,target,details) values($1,$2,$3,$4,$5)', [
    t,
    by,
    action,
    target,
    String(details || '').slice(0, 1500),
  ])
export function mapped(d, a, lic) {
  const base = {
    uid: a?.id,
    email: a?.email || '',
    name: a?.name || 'Visitor',
    role: 'Guest',
    areas: '',
    readOnly: true,
    signedIn: !!a,
  }
  if (!a || a.kind !== 'staff') return base
  const m = d.members.find((m) => m.uid === a.id)
  check(m?.status === 'Active', 'Staff account disabled.', 403)
  const all = Object.keys(groups),
    enabled = lic.modules || all
  const refs = (m.roles || [m.role]).map((id) => one(d, 'roles', id)).filter(Boolean)
  const grants = refs.map((r) => {
    const view = (r.areas === '*' ? all : r.areas.split(' ')).filter((k) => enabled.includes(k))
    return {
      name: r.name,
      view,
      edit: r.mode === 'Read only' ? [] : (r.edit || view).filter((k) => view.includes(k) && k !== 'audit'),
    }
  })
  const areas = all.filter((k) => grants.some((g) => g.view.includes(k)))
  check(areas.length, 'No licensed modules assigned. Contact the hotel administrator.', 403)
  const primary =
    grants.find((r) => r.name === 'Administrator') || grants.find((r) => r.edit.length) || grants[0]
  return {
    ...base,
    name: m.name,
    member: m.id,
    role: primary.name,
    roleIds: refs.map((r) => r.id),
    areas: areas.join(' '),
    grants,
    readOnly: !grants.some((g) => g.edit.length),
  }
}
export const admin = (u) =>
  check(
    u.role === 'Administrator' && allowed(u, 'settings') && !u.readOnly,
    'Administrator permission required.',
    403,
  )
export const activeLicense = (l) => l.status === 'Active' && l.start <= iso() && l.end >= iso()
export function limitsOK(d, l) {
  check(
    d.members.filter((m) => m.status === 'Active').length <= l.seats,
    'Active staff exceed the seat limit.',
  )
  check(list(d, 'rooms').length <= l.rooms, 'The room limit would be exceeded.')
}
export async function activate(q, t, uid, digest, days = 2) {
  await q(
    "update accounts set password_hash=null,activation=$1,expires=now()+$2::int*interval '1 day' where tenant=$3 and id=$4",
    [digest, days, t, uid],
  )
  await q('delete from sessions where tenant=$1 and account=$2', [t, uid])
}
const isAdmin = (m) => (m.roles || [m.role]).includes('Administrator')
async function temporary(q, t, id) {
  const symbols = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@$%'
  const code = Array.from({ length: 8 }, () => symbols[randomInt(symbols.length)]).join('')
  await activate(q, t, id, 'tmp:' + (await password(code, random(), true)))
  return code
}
export async function provision(q, org, v, bootstrap) {
  const slug = string(v.slug, 48).toLowerCase(),
    name = string(v.name, 90),
    adminName = string(v.adminName, 80),
    mail = email(v.email)
  check(/^[a-z0-9][a-z0-9-]{2,47}$/.test(slug), 'Hotel code must be 3–48 letters, numbers or hyphens.')
  const t = crypto.randomUUID(),
    id = crypto.randomUUID(),
    sample = !!bootstrap
  const d = demo({ name: adminName, email: mail, uid: id }, iso(), sample)
  if (!sample)
    Object.assign(d.hotel[0], {
      branch: name,
      location: 'Update property address',
      email: mail,
      phone: 'Update at reception',
      description: '',
      facilities: '',
      hours: '',
      announcement: '',
      privacy: 'Contact the hotel for its privacy policy.',
      prefix: slug.slice(0, 3).toUpperCase(),
    })
  d.hotel[0].name = name
  for (const room of list(d, 'rooms')) room.token = random()
  defaultConfig(d, sample)
  if (sample) training(d)
  d.hotel[0].release = '3.1'
  reconcile(d)
  const l = license(v)
  limitsOK(d, l)
  await q('insert into properties(id,organisation_id,slug,name,license,document) values($1,$2,$3,$4,$5,$6)', [
    t,
    org,
    slug,
    name,
    l,
    d,
  ])
  await q("insert into accounts(id,tenant,email,name,kind) values($1,$2,$3,$4,'staff')", [
    id,
    t,
    mail,
    adminName,
  ])
  if (sample) await sampleMessages(q, { id: t, document: d })
  if (bootstrap) await activate(q, t, id, bootstrap, 30)
  const code = bootstrap ? undefined : await temporary(q, t, id)
  return { id: t, slug, email: mail, code }
}
export async function init(q, env) {
  await q('select pg_advisory_xact_lock(875211)')
  const upgrades = await q(
    "select id,slug,document from properties where coalesce(document->'hotel'->0->>'release','')<>'3.1' for update",
  )
  for (const p of upgrades.rows) {
    const d = p.document
    optionDefaults(d)
    const fresh = !d.hotel[0].trainingRevision
    const demo = p.slug === 'palm-court' && training(d)
    reconcile(d)
    d.hotel[0].release = '3.1'
    await q('update properties set document=$1,version=version+1 where id=$2', [d, p.id])
    if (demo) await sampleMessages(q, p, !fresh)
    await audit(q, p.id, 'Platform', demo ? 'Training modules populated' : 'Hotel workflows updated')
  }
  if (!env.BOOTSTRAP_HASH) return
  check(env.OS_PROVIDER && /^[a-f0-9]{64}$/.test(env.BOOTSTRAP_HASH), 'Invalid deployment configuration.')
  if (!(await q("select id from properties where slug='palm-court'")).rows.length) {
    const r = await provision(
      q,
      env.OS_PROVIDER,
      {
        slug: 'palm-court',
        name: 'Palm Court Hotel',
        adminName: 'Hotel administrator',
        email: 'admin@palmcourt.example',
        plan: 'Enterprise',
        seats: 50,
        rooms: 100,
        start: iso(),
        end: plus(iso(), 90),
        status: 'Active',
      },
      env.BOOTSTRAP_HASH,
    )
    await audit(q, r.id, 'Platform', 'Training hotel created')
  }
}
function license(v) {
  check(
    ['Starter', 'Business', 'Enterprise'].includes(v.plan) &&
      ['Active', 'Suspended', 'Revoked'].includes(v.status),
    'Select a valid plan and status.',
  )
  for (const s of [v.start, v.end])
    check(
      /^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)) && iso(s) === s,
      'Enter valid licence dates.',
    )
  check(v.end >= v.start, 'Licence expiry must follow the start date.')
  let modules = Object.keys(groups).filter((k) => !v.modules || v.modules.includes(k) || k === 'settings')
  check(modules.length > 1, 'Select at least one operational module.')
  return {
    plan: v.plan,
    status: v.status,
    start: v.start,
    end: v.end,
    seats: count(v.seats),
    rooms: count(v.rooms),
    modules,
  }
}
export async function verifyOS(raw, sig, env) {
  const host = 'https://revolt-x-os.onrender.com'
  const body = JSON.parse(raw)
  check(
    typeof sig === 'string' &&
      body.aud === 'revolt-x-hotel' &&
      body.org === env.OS_PROVIDER &&
      Number.isSafeInteger(body.time) &&
      Math.abs(Date.now() - body.time) < 120000,
    'Invalid OS grant.',
    403,
  )
  const pem =
    env.LOCAL_OS_KEY ||
    (await fetch(host + '/v1/hotels/key', { redirect: 'error', signal: AbortSignal.timeout(18000) }).then(
      (r) => (r.ok ? r.text() : ''),
    ))
  check(
    pem && verify(null, Buffer.from(raw), createPublicKey(pem), Buffer.from(sig, 'base64url')),
    'Invalid OS signature.',
    403,
  )
  check(
    body.permission === 'commercial.manage' ||
      (body.permission === 'commercial.read' && body.command.action === 'list'),
    'Commercial management permission required.',
    403,
  )
  return body
}
export async function commercial(q, { org, actor, command: v, nonce }) {
  await q('insert into grants_used(nonce) values($1)', [nonce])
  await q("delete from grants_used where at<now()-interval '1 day'")
  let result = {}
  if (v.action !== 'list') {
    if (v.action === 'create') {
      result = await provision(q, org, v)
    } else {
      const p = check(
        (await q('select * from properties where id=$1 and organisation_id=$2 for update', [v.id, org]))
          .rows[0],
        'Hotel not found.',
        404,
      )
      result.id = p.id
      result.slug = p.slug
      if (['admin', 'reset', 'adminStatus'].includes(v.action)) {
        const d = p.document
        let m = one(d, 'members', v.member || 'owner')
        if (v.action === 'admin') {
          m = {
            kind: 'members',
            id: crypto.randomUUID(),
            uid: crypto.randomUUID(),
            name: string(v.adminName, 80),
            email: email(v.email),
            department: 'Management',
            role: 'Administrator',
            roles: ['Administrator'],
            status: 'Active',
            by: 'Revolt OS',
            created: new Date().toISOString(),
            date: iso(),
          }
          d.members.push(m)
          await q("insert into accounts(id,tenant,email,name,kind) values($1,$2,$3,$4,'staff')", [
            m.uid,
            p.id,
            m.email,
            m.name,
          ])
        }
        check(m && isAdmin(m), 'Administrator not found.')
        if (v.action === 'adminStatus') {
          check(m.id !== 'owner' && typeof v.active === 'boolean', 'The primary administrator is protected.')
          m.status = v.active ? 'Active' : 'Disabled'
          await q('delete from sessions where tenant=$1 and account=$2', [p.id, m.uid])
        } else {
          check(m.status === 'Active', 'Enable this account first.')
          result.code = await temporary(q, p.id, m.uid)
        }
        result.email = m.email
        limitsOK(d, p.license)
        await q('update properties set document=$1,version=version+1 where id=$2', [d, p.id])
      } else {
        check(
          v.action === 'license' && v.version === p.version,
          'Refresh the licence information before changing it.',
          409,
        )
        const l = license(v)
        limitsOK(p.document, l)
        await q('update properties set license=$1,version=version+1 where id=$2', [l, p.id])
        if (!activeLicense(l)) await q('delete from sessions where tenant=$1', [p.id])
      }
    }
    await audit(
      q,
      result.id,
      actor,
      'OS ' + v.action,
      result.slug,
      result.email || JSON.stringify(license(v)),
    )
    await q('insert into hotel_outbox(organisation_id,tenant,event_type,data) values($1,$2,$3,$4)', [
      org,
      result.id,
      'hotel.' + v.action,
      { actor, slug: result.slug },
    ])
  }
  const all = await q(
    "select id,slug,name,license,version,document->'hotel'->0->>'sample' as sample,document->'members' as members,jsonb_array_length(coalesce(document->'rooms','[]'::jsonb)) as rooms from properties where organisation_id=$1 order by name",
    [org],
  )
  return {
    ...result,
    modules: Object.fromEntries(Object.entries(groups).map(([k, [name]]) => [k, name])),
    hotels: all.rows.map(({ members, sample, ...r }) => ({
      ...r,
      training: sample === 'true',
      administrators: members
        .filter(isAdmin)
        .map(({ id, name, email, status }) => ({ id, name, email, status })),
      owner: members.find((m) => m.id === 'owner')?.email,
      seats: members.filter((m) => m.status === 'Active').length,
      access: activeLicense(r.license)
        ? 'Active'
        : r.license.status === 'Active'
          ? r.license.end < iso()
            ? 'Expired'
            : 'Scheduled'
          : r.license.status,
    })),
  }
}
export async function manage(q, p, u, v) {
  admin(u)
  const t = p.id,
    d = p.document,
    h = d.hotel[0],
    action = v.action
  if (action === 'brand') {
    const logo = v.logo || ''
    check(
      typeof logo === 'string' &&
        logo.length < 275000 &&
        (!logo || /^data:image\/(png;base64,iVBORw0KGgo|jpeg;base64,\/9j\/)[A-Za-z0-9+/]+=*$/.test(logo)),
      'Choose a PNG or JPEG under 200 KB.',
    )
    h.logo = logo
    h.taxId = v.taxId ? string(v.taxId, 55) : ''
  } else if (action === 'policy') {
    for (const k of ['minPay', 'maxPay', 'deposit', 'tax', 'flatTax', 'levy', 'service']) {
      check(
        Number.isFinite(v[k]) && v[k] >= 0 && v[k] <= (k === 'flatTax' ? 1000000 : 100),
        'Enter a valid amount for ' + k + '.',
      )
      h[k] = round(v[k])
    }
    check(
      h.minPay > 0 && h.maxPay >= h.minPay && h.deposit <= h.maxPay,
      'Check your minimum, maximum and deposit percentages.',
    )
    h.allowFull = !!v.allowFull
  } else if (action === 'catalog') {
    check(
      Array.isArray(v.services) && v.services.length <= 150 && v.options && typeof v.options === 'object',
      'Invalid catalogue.',
    )
    for (const key of Object.keys(dropdowns)) {
      const entries = v.options[key]
      check(
        Array.isArray(entries) && entries.length > 0 && entries.length <= 220,
        'Add at least one option to ' + key + '.',
      )
      h.options[key] = [...new Set(entries.map((a) => string(a, 90)))]
    }
    check(h.options.source.includes('Website'), 'Keep Website for online bookings.')
    const names = new Set()
    h.services = v.services.map((s) => {
      const name = string(s.name, 65)
      check(
        !names.has(name.toLowerCase()) &&
          stages.includes(s.stage) &&
          h.options.department.includes(s.department),
        'Check duplicate names, departments and availability.',
      )
      names.add(name.toLowerCase())
      return { name, stage: s.stage, department: s.department, active: !!s.active }
    })
  } else if (action === 'role') {
    const name = string(v.name, 48),
      existing = one(d, 'roles', v.id)
    check(!v.id || existing, 'Role not found.')
    check(
      existing
        ? existing.name === name && !Object.hasOwn(roles, name)
        : !d.roles.some((r) => r.name.toLowerCase() === name.toLowerCase()),
      'Built-in roles are protected. Create a custom role.',
    )
    check(
      !['constructor', '__proto__', 'prototype'].includes(name) && /^[\p{L}0-9][\p{L}0-9 &_-]*$/u.test(name),
      'Invalid role name.',
    )
    const areas = Object.keys(groups).filter(
      (k) => ['view', 'edit'].includes(v.rights?.[k]) && p.license.modules.includes(k) && k !== 'settings',
    )
    check(areas.length, 'Choose at least one module.')
    const edit = areas.filter((k) => v.rights[k] === 'edit' && k !== 'audit')
    const r = {
      id: existing?.id || 'role-' + crypto.randomUUID(),
      kind: 'roles',
      name,
      areas: areas.join(' '),
      edit,
      mode: edit.length ? 'Edit' : 'Read only',
    }
    if (existing) Object.assign(existing, r)
    else d.roles.push(r)
    for (const m of d.members.filter((m) => (m.roles || [m.role]).includes(r.id)))
      await q('delete from sessions where tenant=$1 and account=$2', [t, m.uid])
    return { target: r.id }
  } else {
    let m = one(d, 'members', v.id)
    check(!v.id || m, 'Staff account not found.')
    check(!m || (m.id !== u.member && !isAdmin(m)), 'Administrator accounts are managed in Revolt OS.', 403)
    if (action === 'member') {
      const name = string(v.name, 80),
        department = string(v.department, 90),
        mail = email(v.email)
      check(
        Array.isArray(v.roles) &&
          v.roles.length &&
          v.roles.every(
            (id) => one(d, 'roles', id) && !['Administrator', 'Guest'].includes(one(d, 'roles', id).name),
          ),
        'Choose at least one staff role.',
      )
      const roleIds = [...new Set(v.roles)]
      if (!m) {
        const uid = crypto.randomUUID()
        m = { kind: 'members', id: crypto.randomUUID(), uid, email: mail }
        await q("insert into accounts(id,tenant,email,name,kind) values($1,$2,$3,$4,'staff')", [
          uid,
          t,
          mail,
          name,
        ])
        d.members.push(m)
      }
      check(m.email === mail, 'Staff login email cannot change.')
      Object.assign(m, {
        name,
        department,
        role: roleIds[0],
        roles: roleIds,
        status: v.active ? 'Active' : 'Disabled',
      })
      limitsOK(d, p.license)
      if (v.id) await q('update accounts set name=$1 where tenant=$2 and id=$3', [name, t, m.uid])
    } else check(m && ['revoke', 'reset'].includes(action), 'Unknown account action.')
    await q('delete from sessions where tenant=$1 and account=$2', [t, m.uid])
    if (action === 'reset' || !v.id) {
      const code = await temporary(q, t, m.uid)
      return { code, email: m.email, target: m.id }
    }
    return { target: m.id }
  }
  return { target: h.id }
}
