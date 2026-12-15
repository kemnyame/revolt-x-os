import { bill, limits, inRange, taxPortion } from './commerce.js'
import { active, one, list, round } from './model.js'
import { apply, check, write } from './domain.js'
export async function gateway(key, path, body) {
  check(key, 'Payment provider is not configured.', 503)
  const r = await fetch('https://api.paystack.co/' + path, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(12000),
  })
  const z = await r.json()
  check(r.ok && z.status, 'Provider unavailable. Check status again before retrying.', 502)
  return z.data
}
export function paymentMode(p, env) {
  if (p.document.hotel[0].sample) return 'Test'
  return env['PAYSTACK_' + p.slug.toUpperCase().replaceAll('-', '_')] ? 'Paystack' : 'Reception'
}
export async function checkout(q, p, u, op, v, env, origin) {
  const d = p.document,
    h = d.hotel[0],
    mode = paymentMode(p, env),
    key = env['PAYSTACK_' + p.slug.toUpperCase().replaceAll('-', '_')]
  check(p.license.modules.includes('money') && mode !== 'Reception', 'Online payments are not enabled.', 403)
  const insert = async (x) =>
    q(
      'insert into transactions(tenant,reference,payment,booking,mode,amount,tax,status) values($1,$2,$3,$4,$5,$6,$7,$8) on conflict(tenant,reference) do update set status=excluded.status,tax=excluded.tax,updated_at=now()',
      [p.id, x.reference, x.id, x.target, x.provider, x.amount, x.taxIncluded || 0, x.status],
    )
  if (op === 'refund') {
    check(
      write(u, 'adjustments') && ['Administrator', 'Manager', 'Finance'].includes(u.role),
      'Finance required.',
      403,
    )
    const adj = one(d, 'adjustments', v.id),
      orig = one(d, 'payments', adj?.payment)
    check(adj?.status === 'Awaiting provider' && orig?.providerId, 'An approved online refund is required.')
    if (mode !== 'Test') {
      check(/^\d+$/.test(v.refundId), 'Enter a gateway refund ID.')
      const r = await gateway(key, 'refund/' + v.refundId)
      check(
        r.status === 'processed' &&
          Number(r.transaction) === Number(orig.providerId) &&
          r.currency === 'GHS' &&
          Number(r.amount) === Math.round(adj.amount * 100),
        'Refund does not match.',
      )
    }
    return apply(d, u, {
      action: 'refundVerified',
      internal: true,
      kind: 'adjustments',
      id: adj.id,
      values: { reference: mode === 'Test' ? 'TEST-REFUND-' + adj.id : 'REFUND-' + v.refundId },
    })
  }
  const intent = list(d, 'payments').find((x) => x.method === 'Online' && x.reference === v.reference)
  const b = one(d, 'booking', op === 'pay' ? v.id : intent?.target)
  check(
    b && u.uid && (one(d, 'guests', b.guest)?.uid === u.uid || (op === 'verify' && write(u, 'payments'))),
    'Stay not found.',
    403,
  )
  const state = { ...b, ...bill(d, b) }
  if (op === 'pay') {
    check(
      active(b) && inRange(v.amount, limits(h, state)),
      'Choose an amount in the hotel’s current payment range. Refresh and try again.',
    )
    const reference = 'RXH-' + crypto.randomUUID()
    const r = apply(d, u, {
      kind: 'booking',
      id: b.id,
      action: 'startPayment',
      internal: true,
      values: { amount: v.amount, reference },
    })
    const x = one(d, 'payments', r.target)
    x.provider = mode
    x.taxIncluded = taxPortion(state, x.amount)
    if (mode === 'Paystack') {
      const z = await gateway(key, 'transaction/initialize', {
        email: u.email,
        reference,
        currency: 'GHS',
        amount: Math.round(x.amount * 100),
        channels: ['card', 'mobile_money'],
        callback_url: origin + '/h/' + p.slug + '/?guest=1&view=stays',
      })
      check(/^https:\/\/checkout\.paystack\.com\//.test(z.authorization_url), 'Invalid checkout link.')
      r.url = z.authorization_url
    }
    await insert(x)
    return { ...r, reference, status: 'Pending' }
  }
  check(intent && intent.provider === mode, 'Payment not found.')
  const x = intent
  if (x.status !== 'Pending') return { target: x.id, status: x.status }
  let success = false,
    providerId = '',
    outcome = v.outcome
  if (mode === 'Test') {
    check(
      op === 'simulate' && h.sample && ['approve', 'decline', 'cancel'].includes(outcome),
      'Select a test payment outcome.',
    )
    success = outcome === 'approve'
    providerId = 'TEST-' + crypto.randomUUID()
  } else {
    check(op === 'verify', 'Test processing is disabled.', 403)
    const r = await gateway(key, 'transaction/verify/' + encodeURIComponent(x.reference))
    check(
      r.currency === 'GHS' && r.reference === x.reference && Number(r.amount) === Math.round(x.amount * 100),
      'Provider details do not match.',
    )
    if (!['success', 'failed', 'abandoned'].includes(r.status)) return { target: x.id, status: 'Pending' }
    success = r.status === 'success'
    providerId = String(r.id)
  }
  if (success)
    check(active(b) && x.amount <= state.balance, 'Payment requires review. Contact reception.', 409)
  if (success) x.taxIncluded = taxPortion(state, x.amount)
  apply(d, u, {
    action: 'verified',
    kind: 'payments',
    id: x.id,
    internal: true,
    values: { success, providerId },
  })
  if (!success) {
    x.taxIncluded = 0
    if (mode === 'Test') x.status = outcome === 'cancel' ? 'Cancelled' : 'Declined'
  }
  x.completedAt = new Date().toISOString()
  await insert(x)
  return { target: x.id, status: x.status, reference: x.reference }
}
