import express from 'express'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'
import pg from 'pg'
import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { apply, check, write, HotelError } from './hotel/domain.js'
import { one, list, allowed, iso, schema, round, plus } from './hotel/model.js'
import { view } from './hotel/service.js'
import { base32, seal, unseal, otp } from './hotel/mfa.js'
import {
  admin,
  email,
  hash,
  password,
  compare,
  string,
  audit,
  random,
  init,
  manage,
  commercial,
  verifyOS,
  limitsOK,
  activeLicense,
  mapped,
} from './hotel/platform.mjs'
import { bill, publicOrder, reconcile } from './hotel/commerce.js'
import { beforeChanges, configure, notificationState, recordChanges, worker } from './hotel/notifications.mjs'
import { checkout, paymentMode, testBalance } from './hotel/checkout.mjs'

export async function build(env = process.env) {
  const local = env.LOCAL_DB === 'true' && !env.RENDER
  let pool, db
  const sql = readFileSync(new URL('./db.sql', import.meta.url), 'utf8')
  if (local) {
    const { PGlite } = await import('@electric-sql/pglite')
    db = new PGlite()
    await db.exec(sql)
  } else {
    check(env.DATABASE_URL, 'DATABASE_URL required')
    pool = new pg.Pool({
      connectionString: env.DATABASE_URL,
      max: 6,
      connectionTimeoutMillis: 12000,
      idleTimeoutMillis: 20000,
    })
    pool.on('error', (e) => console.error('Database connection error', e.code))
    await pool.query(sql)
  }
  async function tx(fn) {
    if (db) return db.transaction((c) => fn((s, v = []) => c.query(s, v)))
    const c = await pool.connect()
    try {
      await c.query('begin')
      const r = await fn((s, v = []) => c.query(s, v))
      await c.query('commit')
      return r
    } catch (e) {
      await c.query('rollback')
      throw e
    } finally {
      c.release()
    }
  }
  await tx((q) => init(q, env))
  const drain = worker(tx, env)
  if (!local) void drain()
  const app = express()
  app.locals.close = () => (pool ? pool.end() : db.close())
  app.set('trust proxy', 1)
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          'img-src': ["'self'", 'data:', 'https:'],
          'frame-ancestors': ["'self'"],
          'frame-src': ["'self'"],
          'upgrade-insecure-requests': local ? null : [],
        },
      },
      referrerPolicy: { policy: 'no-referrer' },
    }),
  )
  app.get('/healthz', (_, res) => res.json({ status: 'ok', product: 'Revolt-X Hotel' }))
  app.use(express.static('dist', { index: false, redirect: false }))
  app.get(['/', '/h/:slug', '/h/:slug/'], (req, res) =>
    res.set('Cache-Control', 'no-store').sendFile('index.html', { root: 'dist' }),
  )
  const limit = (max) =>
    rateLimit({
      windowMs: 60000,
      limit: max,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: 'Too many requests. Wait a minute and try again.' },
    })
  app.use('/api', limit(250), (req, res, next) => {
    res.set('Cache-Control', 'private, no-store')
    if (
      req.method === 'POST' &&
      req.headers.origin &&
      req.headers.origin !== (local ? 'http://' : 'https://') + req.headers.host
    )
      return res.status(403).json({ error: 'Origin rejected.' })
    next()
  })
  app.post(
    '/api/v1/os',
    limit(40),
    express.text({ type: 'application/json', limit: '32kb' }),
    async (req, res) => {
      const grant = await verifyOS(req.body, req.headers['x-hotel-signature'], env)
      res.json(await tx((q) => commercial(q, grant)))
    },
  )
  app.post('/api/:slug/v1/:op', (req, res, next) =>
    ['login', 'change', 'activate', 'register', 'factor'].includes(req.params.op)
      ? authLimit(req, res, next)
      : next(),
  )
  const authLimit = limit(18)
  app.use(express.json({ limit: '400kb' }))
  app.post('/api/:slug/v1/upload', express.raw({ type: () => true, limit: 4000000 }), (req, res, next) =>
    next(),
  )
  app.all('/api/:slug/v1/:op', async (req, res) => {
    const { slug, op } = req.params,
      v = req.body || {},
      post = req.method === 'POST',
      origin = (local ? 'http://' : 'https://') + req.headers.host
    check(
      ['GET', 'POST'].includes(req.method) && (!post || req.is('application/json') || op === 'upload'),
      'Invalid request.',
      415,
    )
    const token = hash(
      (req.headers.cookie || '')
        .match(/(?:^|;\s*)rxh_([a-z0-9-]+)=([a-zA-Z0-9_-]+)/g)
        ?.find((s) =>
          s
            .trim()
            .replace(/^;\s*/, '')
            .startsWith('rxh_' + slug + '='),
        )
        ?.split('=')[1] || '',
    )
    const cookie = { path: '/', secure: !local, httpOnly: true, sameSite: 'lax', maxAge: 43200000 }
    const key = req.headers['idempotency-key']
    let queued = false
    const result = await tx(async (q) => {
      const first = async (s, args) => (await q(s, args)).rows[0]
      const p = check(
        await first('select * from properties where slug=$1' + (post ? ' for update' : ''), [slug]),
        'Hotel not found. Check your hotel code.',
        404,
      )
      const t = p.id,
        d = p.document,
        h = d.hotel[0],
        l = p.license
      if (op === 'logout' && post) {
        await q('delete from sessions where tenant=$1 and token=$2', [t, token])
        res.clearCookie('rxh_' + slug, { path: '/' })
        return { ok: true }
      }
      check(activeLicense(l), 'This hotel licence is inactive. Contact your hotel administrator.', 423)
      if (post && ['login', 'change', 'register', 'activate'].includes(op)) {
        const mail = email(v.email)
        let a = await first('select * from accounts where tenant=$1 and email=$2', [t, mail])
        if (op === 'register') {
          check(!a, 'Unable to register. Sign in or use a different email.', 409)
          a = await first(
            "insert into accounts(tenant,id,kind,name,email,password_hash) values($1,$2,'guest',$3,$4,$5) returning *",
            [t, crypto.randomUUID(), string(v.name, 80), mail, await password(v.password)],
          )
        } else if (op === 'change' || (op === 'login' && a?.activation?.startsWith('tmp:'))) {
          check(
            a?.activation?.startsWith('tmp:') &&
              new Date(a.expires) > new Date() &&
              (await compare(op === 'change' ? v.temporary : v.password, a.activation.slice(4))),
            'Incorrect or expired temporary password.',
            401,
          )
          mapped(d, a, l)
          if (op === 'login') return { mustChange: true }
          await q(
            'update accounts set password_hash=$1,activation=null,expires=null where tenant=$2 and id=$3',
            [await password(v.password), t, a.id],
          )
          await q('delete from sessions where tenant=$1 and account=$2', [t, a.id])
        } else if (op === 'activate') {
          check(
            a?.activation &&
              a.activation === hash(String(v.code || '').trim()) &&
              new Date(a.expires) > new Date(),
            'Incorrect or expired activation code.',
            403,
          )
          await q(
            'update accounts set password_hash=$1,activation=null,expires=null where tenant=$2 and id=$3',
            [await password(v.password), t, a.id],
          )
        } else check(await compare(v.password, a?.password_hash), 'Incorrect email or password.', 401)
        const u = mapped(d, a, l)
        const id = random()
        await q(
          "delete from sessions where tenant=$1 and (last_used<now()-interval '30 minutes' or created_at<now()-interval '12 hours')",
          [t],
        )
        await q('insert into sessions(token,tenant,account,verified) values($1,$2,$3,$4)', [
          hash(id),
          t,
          a.id,
          !a.enrolled,
        ])
        res.cookie('rxh_' + slug, id, cookie)
        await audit(q, t, mail, op)
        return { role: u.role, ok: true }
      }
      const a = await first(
        "select a.*,s.verified from sessions s join accounts a on s.account=a.id and s.tenant=a.tenant where s.tenant=$1 and s.token=$2 and s.last_used>now()-interval '30 minutes' and s.created_at>now()-interval '12 hours'",
        [t, token],
      )
      const machine =
        env['HOTEL_SERVICE_' + slug.toUpperCase().replaceAll('-', '_')] &&
        req.headers.authorization ===
          'Bearer ' + env['HOTEL_SERVICE_' + slug.toUpperCase().replaceAll('-', '_')] &&
        ['jobs', 'inventory', 'attendance', 'channel'].includes(op)
      const u = machine
        ? { name: 'Service', email: 'service', role: 'Service', areas: l.modules.join(' '), uid: 'service' }
        : mapped(d, a, l)
      if (a && (post || req.headers['x-active'] === 'yes'))
        await q('update sessions set last_used=now() where tenant=$1 and token=$2', [t, token])
      if (op === 'factor' && post && a) {
        check(env.MFA_KEY, 'Authenticator not configured.')
        if (v.step === 'begin') {
          check(!a.enrolled, 'Already enrolled.')
          const bytes = randomBytes(20),
            recovery = random()
          await q(
            "update accounts set totp=$1,recovery=$2,expires=now()+interval '10 minutes' where tenant=$3 and id=$4",
            [await seal(bytes, env.MFA_KEY, a.id), hash(recovery), t, a.id],
          )
          return { secret: base32(bytes), recovery }
        }
        if (v.step === 'recover') {
          check(a.enrolled && a.recovery === hash(String(v.code)), 'Incorrect recovery code.', 403)
          await q(
            'update accounts set totp=null,recovery=null,enrolled=false,last_counter=0 where tenant=$1 and id=$2',
            [t, a.id],
          )
        } else {
          check(a.totp && (a.enrolled || new Date(a.expires) > new Date()), 'Restart authenticator setup.')
          const seed = await unseal(a.totp, env.MFA_KEY, a.id),
            counter = Math.floor(Date.now() / 30000)
          let matched = 0
          for (let i of [counter - 1, counter, counter + 1])
            if (i > Number(a.last_counter) && (await otp(seed, i)) === v.code) matched = i
          check(matched, 'Invalid or reused code.', 403)
          await q('update accounts set enrolled=true,last_counter=$1 where tenant=$2 and id=$3', [
            matched,
            t,
            a.id,
          ])
        }
        await q('delete from sessions where tenant=$1 and account=$2 and token<>$3', [t, a.id, token])
        await q('update sessions set verified=true where tenant=$1 and token=$2', [t, token])
        await audit(q, t, a.email, 'Authenticator ' + v.step)
        return { ok: true }
      }
      if (a && !a.verified) return { mfa: true, email: a.email, error: 'Complete two-step verification.' }
      if (!u.uid && !['portal', 'enquire'].includes(op))
        return { login: true, hotel: p.name, slug, error: 'Please sign in.' }
      const portal = op === 'portal' || u.role === 'Guest'
      const mode = paymentMode(p, env)
      const service = !!env['HOTEL_SERVICE_' + slug.toUpperCase().replaceAll('-', '_')]
      const bridge = !!(env.HOTEL_BRIDGE_KEY && env.HOTEL_BRIDGE_URL)
      if (!post) {
        if (machine && op === 'inventory' && allowed(u, 'stays'))
          return {
            rooms: list(d, 'rooms').map(({ id, type, status }) => ({ id, type, status })),
            types: d.types,
            rates: d.rates,
            stays: list(d, 'booking')
              .filter((x) => ['Confirmed', 'In house', 'Pending'].includes(x.status))
              .map(({ room, arrival, departure }) => ({ room, arrival, departure })),
          }
        if (op === 'file') {
          const { kind, id, key } = req.query
          check(Object.hasOwn(schema, kind), 'Invalid attachment.')
          const f = one(view(d, u), kind, id)?.files?.find((x) => x.key === key)
          check(f, 'Attachment not found.', 404)
          const row = check(
            await first('select body from attachments where tenant=$1 and id=$2', [t, key]),
            'Attachment not found.',
            404,
          )
          await audit(q, t, u.email, 'Download evidence', id)
          return { binary: Buffer.from(row.body), name: f.name }
        }
        if (op === 'archive') {
          admin(u)
          await audit(q, t, u.email, 'Download backup')
          return {
            binary: Buffer.from(
              JSON.stringify({ tenant: slug, version: p.version, records: d, at: new Date() }),
            ),
            name: slug + '-records.json',
          }
        }
        check(['state', 'portal'].includes(op), 'Unknown route.', 404)
        const data = view(d, u, portal)
        let config = { gateway: mode !== 'Reception' && l.modules.includes('money'), mode }
        if (portal) {
          check(l.modules.includes('stays'), 'Guest reservations are not enabled.', 403)
          Object.assign(data.hotel[0], {
            logo: h.logo,
            services: l.modules.includes('people') ? h.services.filter((x) => x.active) : [],
            minPay: h.minPay,
            maxPay: h.maxPay,
            allowFull: h.allowFull,
            flatTax: h.flatTax,
          })
          if (mode === 'Test' && u.uid) config.wallet = await testBalance(q, t, u.uid)
          const ids = new Set(data.stays.map((x) => x.id))
          for (const b of data.stays) Object.assign(b, bill(d, one(d, 'booking', b.id)))
          data.orders = list(d, 'orders')
            .filter((x) => ids.has(x.booking))
            .map(publicOrder)
          for (const x of data.payments) {
            const r = one(d, 'payments', x.id)
            Object.assign(x, {
              receipt: r.receipt,
              taxIncluded: r.taxIncluded,
              provider: r.provider,
              walletAfter: r.walletAfter,
            })
          }
        } else {
          config.myShift = list(d, 'shifts').find((x) => x.operator === u.uid && x.status === 'Open')?.id
          if (allowed(u, 'audit'))
            data.audit = (
              await q(
                'select id::text,at,actor,action,target,details from events where tenant=$1 order by id desc limit 2000',
                [t],
              )
            ).rows.map((x) => ({ ...x, kind: 'audit' }))
          if (allowed(u, 'stays') || allowed(u, 'money'))
            for (const b of data.booking || []) Object.assign(b, bill(d, one(d, 'booking', b.id)))
          if (u.role === 'Administrator') {
            config.delivery = await notificationState(q, p, env)
            config.license = l
            config.slug = slug
            const staff = (
              await q(
                "select id,password_hash is not null as activated,enrolled,(select count(*)::int from sessions s where s.tenant=a.tenant and s.account=a.id and last_used>now()-interval '30 minutes') as sessions from accounts a where tenant=$1 and kind='staff'",
                [t],
              )
            ).rows
            data.members = data.members.map((m) => {
              let r = staff.find((r) => r.id === one(d, 'members', m.id).uid)
              return { ...m, activated: r?.activated, enrolled: r?.enrolled, sessions: r?.sessions }
            })
          }
          Object.assign(config, { service, bridge, factorEnabled: !!env.MFA_KEY, enrolled: a?.enrolled })
        }
        const { uid, ...identity } = u
        return { data, version: p.version, identity, portal, config }
      }
      check(typeof key === 'string' && /^[\w-]{12,100}$/.test(key), 'Provide an idempotency key.')
      const actor = u.uid || 'public',
        fingerprint = hash(op + JSON.stringify(v))
      const old = await first('select * from requests where tenant=$1 and actor=$2 and key=$3', [
        t,
        actor,
        key,
      ])
      if (old) {
        check(old.fingerprint === fingerprint, 'Key already used.', 409)
        return old.result
      }
      const before = beforeChanges(d)
      let result,
        act = op
      if (['command', 'manage'].includes(op)) {
        check(u.role !== 'Guest', 'Staff sign-in required.', 403)
        check(v.version === p.version, 'Records changed. Refresh before saving.', 409)
      }
      if (op === 'manage') {
        result = ['delivery', 'retry'].includes(v.action)
          ? await configure(q, p, u, v, env)
          : await manage(q, p, u, v)
        act += ' ' + v.action
      } else if (op === 'command') {
        check(
          typeof v.action === 'string' &&
            ![
              'verified',
              'startPayment',
              'refundVerified',
              'delivered',
              'attach',
              'book',
              'profile',
              'request',
              'enquire',
            ].includes(v.action) &&
            !['roles', 'members'].includes(v.kind),
          'Restricted action.',
          403,
        )
        if (v.kind === 'hotel') admin(u)
        if (['booking', 'payments', 'adjustments', 'charges'].includes(v.kind)) {
          const id = v.kind === 'booking' ? v.id : v.values?.target
          check(
            !id || !list(d, 'payments').some((x) => x.target === id && x.status === 'Pending'),
            'Resolve pending checkout before changing this account.',
          )
        }
        result = apply(d, u, { ...v, internal: false })
        check(h.deposit <= h.maxPay, 'Deposit exceeds the maximum payment. Change it under Payments & tax.')
        act = v.action + ' ' + (v.kind || '')
      } else if (op === 'request') {
        check(allowed({ areas: l.modules.join(' ') }, 'people'), 'Requests disabled.', 403)
        let selections = [...new Set(v.categories || [v.category])]
        check(selections.length && selections.length <= 30, 'Choose one or more services.')
        const batch = crypto.randomUUID()
        const ids = selections.map((category) => {
          const x = apply(d, u, {
            action: 'request',
            values: {
              ...v,
              category,
              rating: category === 'Feedback' ? v.rating : '',
              notes: v.notes?.trim() || category,
            },
          })
          one(d, 'requests', x.target).batch = batch
          return x.target
        })
        result = { target: ids[0], ids }
      } else if (['book', 'profile', 'enquire'].includes(op)) {
        check(l.modules.includes(op === 'book' ? 'stays' : 'people'), 'Module disabled.', 403)
        result = apply(d, u, { action: op, values: v })
      } else if (['pay', 'simulate', 'verify', 'refund', 'fund'].includes(op))
        result = await checkout(q, p, u, op, v, env, origin)
      else if (op === 'upload') {
        const { kind, id } = req.query
        check(
          write(u, kind) &&
            ['assets', 'work', 'incidents', 'staff', 'training', 'checks', 'bills', 'transfers'].includes(
              kind,
            ),
          'Attachment not permitted.',
          403,
        )
        const bytes = Buffer.from(v),
          sig = bytes.subarray(0, 5).toString('hex')
        const ext = sig.startsWith('ffd8ff')
          ? 'jpg'
          : sig.startsWith('89504e47')
            ? 'png'
            : sig === '255044462d'
              ? 'pdf'
              : ''
        check(ext && bytes.length > 8, 'Upload a JPEG, PNG or PDF up to 4 MB.')
        const file = {
          key: crypto.randomUUID(),
          name:
            String(req.query.name || 'file')
              .replace(/[^\w-]/g, '_')
              .slice(0, 80) +
            '.' +
            ext,
          size: bytes.length,
        }
        await q('insert into attachments values($1,$2,$3)', [t, file.key, bytes])
        result = apply(d, u, { kind, id, action: 'attach', internal: true, values: file })
      } else if (op === 'dispatch') {
        check(
          ['messages', 'channels'].includes(v.kind) && write(u, v.kind) && bridge,
          'Delivery bridge unavailable.',
          403,
        )
        const job = one(d, v.kind, v.id)
        check(job && ['Queued', 'Failed'].includes(job.status), 'Job is not queued.')
        const r = await fetch(env.HOTEL_BRIDGE_URL, {
          method: 'POST',
          headers: {
            Authorization: 'Bearer ' + env.HOTEL_BRIDGE_KEY,
            'Content-Type': 'application/json',
            'Idempotency-Key': job.id,
          },
          body: JSON.stringify({ slug, job }),
          signal: AbortSignal.timeout(9000),
        })
        result = apply(d, u, {
          kind: v.kind,
          id: v.id,
          action: 'delivered',
          internal: true,
          values: { success: r.ok, trace: 'HTTP ' + r.status },
        })
      } else if (machine)
        result = apply(
          d,
          u,
          op === 'jobs'
            ? { action: 'daily' }
            : { action: 'save', kind: op === 'channel' ? 'booking' : 'attendance', values: v.values },
        )
      else throw new HotelError('Unknown route.', 404)
      limitsOK(d, l)
      reconcile(d)
      const submitted =
        op === 'book' || op === 'profile'
          ? v
          : op === 'command' && v.action === 'save' && ['booking', 'guests'].includes(v.kind)
            ? v.values
            : null
      if (Array.isArray(submitted?.delivery)) {
        const g = one(
          d,
          'guests',
          op === 'profile' || v.kind === 'guests' ? result.target : one(d, 'booking', result.target)?.guest,
        )
        if (g && (op !== 'command' || write(u, 'guests'))) {
          g.delivery = ['Email', 'SMS', 'WhatsApp'].filter((c) => submitted.delivery.includes(c))
          g.deliveryUpdated = new Date().toISOString()
          g.channel = g.delivery[0] || 'Portal'
        }
      }
      queued = (await recordChanges(q, p, before)) > 0 || v.action === 'retry'
      const changed = await first(
        'update properties set document=$1,name=$2,version=version+1 where id=$3 returning version',
        [d, h.name, t],
      )
      await q(
        'insert into snapshots(tenant,day,document) values($1,current_date,$2) on conflict do nothing',
        [t, d],
      )
      await q('delete from snapshots where tenant=$1 and day<current_date-$2::int', [
        t,
        Math.min(90, Number(h.retention) || 14),
      ])
      await audit(
        q,
        t,
        u.email || 'visitor',
        act,
        result.target,
        result.reason || result.status || result.ids?.join(', ') || v.reason || '',
      )
      const { code, ...safe } = result
      await q('insert into requests(tenant,actor,key,result,fingerprint) values($1,$2,$3,$4,$5)', [
        t,
        actor,
        key,
        safe,
        fingerprint,
      ])
      return { ...result, version: changed.version }
    })
    if (queued && !local) void drain()
    if (result.binary) return res.attachment(result.name).send(result.binary)
    return res.json(result)
  })
  app.use((err, req, res, next) => {
    const known = err instanceof HotelError
    if (!known)
      console.error('API error', req.params?.op || '', err.code || err.name, local ? err.message : '')
    res.status(known ? err.status : err.code === '23505' ? 409 : err.status === 413 ? 413 : 500).json({
      error: known
        ? err.message
        : err.code === '23505'
          ? 'That name, email or reference is already in use.'
          : err.status === 413
            ? 'The file is too large.'
            : 'Unable to complete the request. Refresh and try again.',
    })
  })
  return app
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const app = await build()
  app.listen(Number(process.env.PORT || 3000), '0.0.0.0', () => console.log('Hotel service listening'))
}
