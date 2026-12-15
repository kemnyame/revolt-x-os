// Optional authenticator verification on top of the platform sign-in.
// Device tokens are random. Only a digest is persisted. TOTP seeds are sealed
// with a per-site key and bound to the stable identity via additional data.
import { check } from './domain.js'
import { throttle, sign } from './service.js'
const bytes = (t) => new TextEncoder().encode(t),
  b64 = (a) => btoa(String.fromCharCode(...new Uint8Array(a))),
  un64 = (t) => Uint8Array.from(atob(t), (x) => x.charCodeAt(0))
const digest = async (s) => b64(await crypto.subtle.digest('SHA-256', bytes(s)))
const keyFor = (k) => crypto.subtle.importKey('raw', un64(k), 'AES-GCM', false, ['encrypt', 'decrypt'])
export async function seal(raw, k, id) {
  let iv = crypto.getRandomValues(new Uint8Array(12)),
    val = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: bytes(id) },
      await keyFor(k),
      raw,
    )
  return b64(iv) + '.' + b64(val)
}
export async function unseal(data, k, id) {
  let [iv, body] = data.split('.').map(un64)
  return new Uint8Array(
    await crypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: bytes(id) }, await keyFor(k), body),
  )
}
export function base32(data) {
  let bits = Array.from(data, (x) => x.toString(2).padStart(8, '0')).join('')
  return bits
    .match(/.{1,5}/g)
    .map((group) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'[parseInt(group.padEnd(5, '0'), 2)])
    .join('')
}
export async function otp(secret, counter) {
  const k = await crypto.subtle.importKey('raw', secret, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']),
    n = new Uint8Array(8)
  new DataView(n.buffer).setBigUint64(0, BigInt(counter))
  const signed = new Uint8Array(await crypto.subtle.sign('HMAC', k, n)),
    offset = signed[19] & 15
  return String((new DataView(signed.buffer).getUint32(offset) & 0x7fffffff) % 1000000).padStart(6, '0')
}
export async function factor(env, user, req, op) {
  const db = env.DB,
    now = Date.now(),
    id = user.uid,
    run = (sql, ...args) => db.prepare(sql).bind(...args)
  const row = await run('SELECT * FROM factors WHERE id=?', id).first()
  const action = op === 'factor' && req.method === 'POST' ? (await req.clone().json()).step : null
  if (action) {
    check(env.HOTEL_MFA_KEY, 'The authenticator key is not configured.', 503)
    await throttle(db, 'authenticator:' + id, 5)
    if (action === 'begin') {
      check(!row?.active, 'Already enrolled.')
      let secret = crypto.getRandomValues(new Uint8Array(20)),
        recovery = crypto.randomUUID()
      const result = await run(
        'INSERT INTO factors(id,secret,recovery,active,counter,expires) VALUES (?,?,?,0,0,?) ON CONFLICT(id) DO UPDATE SET secret=excluded.secret,recovery=excluded.recovery,expires=excluded.expires WHERE active=0',
        id,
        await seal(secret, env.HOTEL_MFA_KEY, id),
        await digest(recovery),
        now + 600000,
      ).run()
      check(result.meta.changes, 'Already enrolled.')
      await sign(db, user.email, 'Authenticator setup started')
      return Response.json({ secret: base32(secret), recovery }, { headers: { 'Cache-Control': 'no-store' } })
    }
    const code = String((await req.clone().json()).code || '').trim()
    check(row && (row.active || row.expires > now), 'Authenticator setup expired. Restart setup.')
    if (action === 'recover' && row.active && (await digest(code)) === row.recovery) {
      await run('DELETE FROM factors WHERE id=? AND recovery=?', id, row.recovery).run()
      await sign(db, user.email, 'Authenticator recovered with recovery code')
      return Response.json({ ok: true })
    }
    check(action === 'verify', 'Invalid recovery code.')
    let n = Math.floor(now / 30000),
      seed = await unseal(row.secret, env.HOTEL_MFA_KEY, id),
      match = 0
    for (let step of [n - 1, n, n + 1]) if ((await otp(seed, step)) === code) match = step
    if (!match || match <= row.counter) {
      await sign(db, user.email, 'Authenticator denied')
      check(false, 'Invalid or used code. Enter the next six-digit code.')
    }
    const confirmed = await run(
      'UPDATE factors SET active=1,counter=? WHERE id=? AND counter<? AND secret=?',
      match,
      id,
      match,
      row.secret,
    ).run()
    check(confirmed.meta.changes, 'Please enter the next code.')
    const token = crypto.randomUUID()
    await run('INSERT INTO grants(id,account,last) VALUES (?,?,?)', await digest(token), id, now).run()
    await run('DELETE FROM grants WHERE last<?', now - 1800000).run()
    await sign(db, user.email, 'Authenticator verified')
    return Response.json(
      { ok: true },
      {
        headers: {
          'Set-Cookie':
            '__Host-hotel=' + token + '; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=43200',
          'Cache-Control': 'no-store',
        },
      },
    )
  }
  if (row?.active) {
    const token = req.headers.get('cookie')?.match(/(?:^|;\s*)__Host-hotel=([^;]+)/)?.[1] || ''
    const grant =
      token &&
      (await run(
        'UPDATE grants SET last=? WHERE id=? AND account=? AND last>=? RETURNING last',
        now,
        await digest(token),
        id,
        now - 1800000,
      ).first())
    if (!grant)
      return Response.json(
        { mfa: true, email: user.email },
        { status: 401, headers: { 'Cache-Control': 'no-store' } },
      )
  }
  return !!row?.active
}
