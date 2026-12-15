import Receipt from './Receipt'

import { choicesFor } from '../hotel/commerce'
import { Adaptive, Booking, ServiceDesk, ShiftBox } from './Smart'
import { hasJob } from '../hotel/model'
import { apiRoot, base, logout } from './paths'
;('use client')
import React, { useState, useRef, useEffect } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import {
  Printer,
  Plus,
  ScanLine,
  Paperclip,
  Pencil,
  Check,
  ChevronRight,
  CalendarDays,
  Wallet,
  Download,
} from 'lucide-react'
import { useHotel, Fields, Modal, Stats, Grid, Name, Badge, display, Empty } from './ui'
import {
  fields,
  schema,
  areaOf,
  title,
  requestTypes,
  one,
  list,
  label,
  money,
  plus,
  days,
  active,
  match,
  quote,
  round,
  sum,
  due,
  paid,
  lines,
  folios,
  allowed,
  dateText,
  roomState,
  depreciation,
} from '../hotel/model'
import { expected, payCalc } from '../hotel/domain'
const acts = {
  refund: ['Verify refund', 'refundId*|Paystack refund ID'],
  checkIn: [
    'Check in',
    'registration*:text|ID type and masked reference,notes:long|Arrival and registration notes',
  ],
  checkOut: ['Check out', 'notes:long|Departure notes'],
  cancel: ['Cancel reservation', 'reason*'],
  noShow: ['Mark no-show', 'reason*'],
  confirm: ['Confirm booking', ''],
  transfer: ['Transfer balance', 'to*|Bill to'],
  respond: ['Respond to guest', 'assigned,response*:long,status*:Assigned/In progress/Resolved/Closed'],
  next: ['Advance status', ''],
  close: ['Close cashier shift', 'closing*:num|Counted cash,notes:long'],
  reconcile: ['Reconcile payment', ''],
  order: ['Create purchase order', ''],
  receive: ['Receive goods', 'quantity*:num,reference*|Invoice reference,batch,expiry:date'],
  adjust: ['Request adjustment', 'action*:Void/Discount/Complimentary,amount:num,reason*'],
  decide: ['Review decision', 'decision*:Approved/Rejected,reason*'],
  closeDay: ['Close business day', ''],
  settle: ['Record settlement', 'settlement*|Bank or filing confirmation'],
}
const quickDefaults = (spec, h) =>
  Object.fromEntries(
    fields(spec).map((f) => [
      f.key,
      f.choices && f.req
        ? (choicesFor({ hotel: [h] }, f) || f.choices)[0]
        : f.type === 'date' && f.req
          ? h.day
          : f.type === 'month'
            ? h.day.slice(0, 7)
            : '',
    ]),
  )
function Form({ m }) {
  const { d, h, u, busy, close, send, open, notify, config, can } = useHotel(),
    x = m.x,
    k = m.kind || x?.kind,
    def = schema[k],
    a = m.action || 'save',
    booking = k === 'booking' && a === 'save'
  let [header, spec] = a === 'save' ? [(x ? 'Edit ' : 'New ') + def.one, def.fields] : acts[a]
  if (k === 'orders' && a === 'settle') {
    header = 'Settle order'
    spec = 'method*:Cash/Card/Mobile money/Bank transfer/Room charge,booking:@booking,reference'
  }
  if (a === 'refund' && config.mode === 'Test') {
    spec = ''
    header = 'Post approved test refund'
  }
  if (k === 'taxes' && a === 'settle') header = 'Record filing'
  if (k === 'tasks' && a === 'next')
    header = { Cleaning: 'Finish cleaning', Inspection: 'Inspect and release' }[x.status] || 'Start cleaning'
  const [v, V] = useState(() => ({
    ...quickDefaults(spec, h),
    ...(a === 'checkIn' ? { registration: one(d, 'guests', x.guest)?.identity || '' } : {}),
    ...(k === 'shifts' ? { name: h.options.till?.[0] || 'Reception', opening: 0 } : {}),
    ...(k === 'requests' ? { categories: [] } : {}),
    ...(k === 'guests' ? { channel: 'Portal' } : {}),
    ...(k === 'messages' && m.values?.guest ? { recipient: one(d, 'guests', m.values.guest)?.email } : {}),
    ...(booking ? { arrival: h.day, departure: plus(h.day, 1), adults: 1, children: 0 } : {}),
    ...(k === 'members' ? { role: 'Reception' } : {}),
    ...(k === 'rules' ? { independent: 'Yes' } : {}),
    ...(a === 'receive' ? { quantity: round(x.quantity - x.received) } : {}),
    ...(a === 'save' ? x : {}),
    ...m.values,
  }))
  const set = (key, val) =>
    V((old) => {
      let next = { ...old, [key]: val }
      if (key === 'method') {
        next.reference = ''
        next.booking = ''
      }
      if (key === 'action') {
        next.payment = ''
        next.to = ''
        next.replacement = ''
      }
      if (key === 'target') next.payment = ''
      if (k === 'messages' && (key === 'guest' || key === 'channel')) {
        const guest = one(d, 'guests', next.guest)
        next.consentConfirmed = false
        if (key === 'guest' && guest && !h.sample && !guest.delivery?.includes(next.channel))
          next.channel = 'Portal'
        if (guest) next.recipient = ['WhatsApp', 'SMS'].includes(next.channel) ? guest.phone : guest.email
        else if (key === 'guest') next.recipient = ''
      }
      if (key === 'item' && ['moves', 'procurement'].includes(k)) {
        const t = one(d, 'items', val)
        next.cost = t?.cost ?? ''
        next.supplier = t?.supplier || ''
      }
      if (key === 'asset' && ['work', 'checks', 'schedules', 'transfers'].includes(k)) {
        const t = one(d, 'assets', val)
        if (t)
          for (const key of ['location', 'building', 'room', 'floor', 'department', 'custodian'])
            if (key in old) next[key] = t[key] || ''
      }
      if (key === 'room' && ['tasks', 'work'].includes(k) && val)
        next.location = 'Room ' + one(d, 'rooms', val)?.name
      if (key === 'venue' && k === 'events') next.layout = one(d, 'venues', val)?.layout || ''
      if (key === 'company' && k === 'leads') next.contact = one(d, 'companies', val)?.contact || ''
      if (booking) {
        if (key === 'source') {
          next.group = ''
          next.company = ''
          next.plan = ''
          const selected = list(d, 'companies').filter((c) => c.category === val)
          if (selected.length === 1) next.company = selected[0].id
        }
        if (key === 'company') next.plan = ''
        if (key === 'email' && !old.guest) {
          const found = list(d, 'guests').filter((g) => g.email?.toLowerCase() === val.trim().toLowerCase())
          if (found.length === 1)
            Object.assign(next, {
              guest: found[0].id,
              name: found[0].name,
              delivery: undefined,
              phone: found[0].phone,
              email: found[0].email,
            })
        }
        if (key === 'arrival' && val >= old.departure && val) next.departure = plus(val, 1)
        if (key === 'guest') {
          const g = one(d, 'guests', val)
          next.name = g?.name || ''
          next.email = g?.email || ''
          next.phone = g?.phone || ''
          next.delivery = undefined
        }
        if (
          ['arrival', 'departure', 'adults', 'children'].includes(key) &&
          old.room &&
          !match(d, one(d, 'rooms', old.room), next)
        )
          next.room = ''
        if (key === 'room') next.plan = ''
      }
      if (k === 'rates' && key === 'category' && val !== 'Corporate') next.company = ''
      if (k === 'incidents' && key === 'status' && val !== 'Resolved') next.resolution = ''
      if (k === 'lost' && key === 'status' && val !== 'Claimed') next.claimant = ''
      if (k === 'payments' && key === 'target') {
        let t = folios(d).find((x) => x.id === val)
        if (t) next.amount = Math.max(0, due(d, t))
      }
      return next
    })
  let options = {},
    disabled = [],
    q = null
  if (booking) {
    options.room = list(d, 'rooms').filter((r) => match(d, r, v))
    options.plan = list(d, 'rates').filter(
      (p) =>
        p.status === 'Active' &&
        (!p.company || v.company === p.company) &&
        (!p.type || p.type === one(d, 'rooms', v.room)?.type),
    )
    q = quote(d, v)
    if (!x && u.role !== 'Administrator' && !allowed(u, 'people')) options.guest = []
    if (v.guest) disabled.push('name', 'email', 'phone')
    if (x?.status === 'In house') disabled.push('arrival', 'guest')
  }
  if (k === 'recurring')
    options.name = [
      'Daily revenue',
      'Arrivals',
      'Departures',
      'Stock valuation',
      'Work order backlog',
      'Reconciliation',
      'Asset additions',
      'Shift logs',
      'Guest service and feedback',
      'Open purchase orders',
      'Trial balance',
      'In-house guests',
      'Booking pace',
    ]
  if (k === 'assets' && x) disabled = ['department', 'building', 'floor', 'room', 'location', 'custodian']
  if (['items', 'linen'].includes(k) && x) disabled = ['initial', 'cost']
  if (k === 'roles' && x) disabled = ['name']
  if (k === 'orders' && a === 'settle')
    options.booking = list(d, 'booking').filter((b) => b.status === 'In house')
  if (a === 'transfer')
    options.to = [
      ...list(d, 'companies'),
      ...(k === 'events' ? list(d, 'booking').filter((b) => b.status === 'In house') : []),
    ]
  if (k === 'adjustments')
    options.payment = list(d, 'payments').filter((p) => p.target === v.target && p.amount > 0)
  if (k === 'members')
    options.role = list(d, 'roles').filter((r) => !['Guest', 'Administrator'].includes(r.name))
  let amount = k === 'booking' || k === 'events' ? due(d, x || { kind: 'booking', total: 0 }) : 0
  let payroll
  if (k === 'payroll' && v.employee)
    try {
      payroll = payCalc(d, v)
    } catch (e) {
      payroll = { error: e.message }
    }
  const [till, T] = useState({ name: h.options.till?.[0] || 'Reception', opening: 0 })
  const shift = one(d, 'shifts', config.myShift)
  const adj =
    k === 'approvals' && a === 'decide' && v.decision === 'Approved' && x.entity === 'adjustments'
      ? one(d, 'adjustments', x.target)
      : null
  const collecting = (k === 'payments' && a === 'save') || (k === 'orders' && a === 'settle')
  const cash =
    (collecting && v.method === 'Cash') ||
    (k === 'cash' && a === 'save') ||
    (adj?.action === 'Refund' && one(d, 'payments', adj.payment)?.method === 'Cash')
  const opening = cash && !shift
  const request = k === 'requests' && a === 'save' && !x
  if (k === 'shifts' && a === 'save') header = 'Open cashier shift'
  if (collecting && k === 'payments') header = m.arrived ? 'Checked in · Collect payment' : 'Collect payment'
  if (request) header = 'Request services'
  const submit = async (e) => {
    e.preventDefault()
    if (booking && !v.guest && (!v.name || !v.email)) {
      notify('Select an existing guest or enter a name and email.', true)
      return
    }
    if (a === 'refund') {
      await send({ id: x.id, refundId: v.refundId }, 'Refund verified and posted', 'refund')
      return
    }
    const result = await send(
      {
        kind: k,
        action: request ? 'services' : a,
        id: x?.id,
        values: v,
        ...(opening ? { openShift: till } : {}),
      },
      (r) =>
        booking
          ? 'Reservation saved · ' + r.target
          : a === 'closeDay'
            ? 'Business day closed'
            : 'Saved successfully',
    )
    if (result?.next && collecting) {
      const p = list(result.next.data, 'payments').find((y) =>
        k === 'payments' ? y.id === result.target : y.target === x.id,
      )
      if (p?.receipt) open({ type: 'detail', x: p })
    }
    if (result?.next && (booking || ['checkIn', 'receive', 'checkOut'].includes(a))) {
      let item = one(result.next.data, k, result.target)
      if (item && a === 'checkIn' && item.balance > 0 && can('payments')) {
        const pending = list(result.next.data, 'payments').find(
          (p) => p.target === item.id && p.status === 'Pending',
        )
        if (pending) open({ type: 'detail', x: pending })
        else
          open({
            type: 'form',
            kind: 'payments',
            arrived: true,
            values: { target: item.id, amount: item.balance, method: 'Cash' },
          })
      } else if (item) open({ type: 'detail', x: item })
    }
  }
  let submitText = opening
    ? collecting
      ? 'Open shift & collect'
      : 'Open shift & continue'
    : collecting
      ? v.method === 'Room charge'
        ? 'Post to room'
        : 'Record payment'
      : request
        ? 'Send requests'
        : k === 'shifts' && a === 'save'
          ? 'Open shift'
          : booking
            ? x
              ? 'Save changes'
              : 'Create reservation'
            : a === 'save'
              ? 'Save ' + def.one
              : header
  return (
    <Modal
      close={close}
      wide={!request && fields(spec).length >= 9}
      header={header}
      sub={x?.id ? x.id + (x.name ? ' · ' + x.name : '') : undefined}
      footer={
        <>
          <button className="secondary" onClick={close}>
            {m.arrived ? 'Collect later' : 'Cancel'}
          </button>
          <button
            form="editor"
            className={['cancel', 'noShow'].includes(a) ? 'danger' : 'primary'}
            disabled={
              busy ||
              (request && !v.categories.length) ||
              (opening && !can('shifts')) ||
              (booking && !!q.error) ||
              (a === 'checkOut' && amount !== 0)
            }
          >
            {busy ? 'Saving…' : submitText}
          </button>
        </>
      }
    >
      <form className="stack" id="editor" onSubmit={submit}>
        {request ? (
          <ServiceDesk {...{ v, V }} />
        ) : booking ? (
          <>
            <h3>Stay details</h3>
            <Fields spec={spec.split(',').slice(0, 5).join(',')} {...{ v, set, options, disabled }} />
            {!options.room.length && <p>No rooms match these dates and occupancy.</p>}
            {v.room && (
              <div className="callout">
                {q.error || (
                  <>
                    <div className="row">
                      <b>
                        {q.nights.length} nights · {money(q.total)}
                      </b>
                      <span>Deposit {money(q.deposit)}</span>
                    </div>
                    Tax & levy {money(q.tax + q.levy)} · Service {money(q.service)}
                  </>
                )}
              </div>
            )}
            <Booking {...{ v, set, options, disabled, spec, x }} />
          </>
        ) : (
          <>
            {a === 'save' && k === 'hotel' && (
              <p>
                All charges are in GHS. Enter approved monthly tax bands as upper limit = percentage, in
                ascending order. Leave bands empty to block payroll.
              </p>
            )}
            {a === 'save' && k === 'rules' && (
              <p>
                Use the exact action from a pending approval, such as Refund, requisition or Write-off. Leave
                department blank to apply across departments.
              </p>
            )}
            {k === 'menu' && (
              <details>
                <summary>Ingredient IDs</summary>
                {list(d, 'items').map((i) => (
                  <p key={i.id}>
                    {i.id} · {i.name} · {i.unit}
                  </p>
                ))}
              </details>
            )}
            {k === 'assets' && x && <p>Use Lifecycle to transfer an asset or change its custodian.</p>}
            {k === 'payments' && a === 'save' && (
              <p>
                {v.method === 'Cash'
                  ? 'Confirm the amount received before saving.'
                  : 'Enter the transaction reference only. Never enter card details.'}
              </p>
            )}
            {k === 'payroll' && payroll && (
              <div className="callout">
                {payroll.error ||
                  'Gross ' +
                    money(payroll.gross) +
                    ' · Tax ' +
                    money(payroll.tax) +
                    ' · Pension ' +
                    money(payroll.pension) +
                    ' · Net ' +
                    money(payroll.net)}
              </div>
            )}
            {a === 'closeDay' && (
              <p>
                Post outstanding accommodation for {h.day}, preserve the daily summary and advance to{' '}
                {plus(h.day, 1)}. This cannot be undone here.
              </p>
            )}
            {a === 'close' && <div className="callout">Expected cash · {money(expected(d, x))}</div>}
            {a === 'checkIn' && (
              <p>
                Room {one(d, 'rooms', x.room)?.name} · {dateText(x.arrival)} – {dateText(x.departure)}.
                Confirm identity and record only the document type and last four digits.
              </p>
            )}
            {a === 'checkOut' && (
              <div className="callout">
                {amount
                  ? 'Settle the balance of ' + money(amount) + ' first.'
                  : 'Balance settled. Checkout will post any remaining nights and assign the room to housekeeping.'}
              </div>
            )}
            {a === 'cancel' && (
              <p>
                The late cancellation charge is {h.penalty}% within {h.cancelDays} days of arrival. Any refund
                needs separate approval.
              </p>
            )}
            {a === 'noShow' && <p>The no-show fee is {h.noShow}% of the stay total.</p>}
            {a === 'decide' && (
              <div className="callout">
                {x.action} · {x.target} · {money(x.amount)}
                <br />
                {x.by} · {x.reason}
              </div>
            )}
            {a === 'settle' && k === 'orders' && (
              <p>
                Collect {money(x.amount)} or post it to an in-house guest. This also issues recipe
                ingredients.
              </p>
            )}
            {a === 'settle' && k !== 'orders' && (
              <p>
                Enter the confirmation from the bank or filing authority after completing the transaction
                externally.
              </p>
            )}
            {!spec && a !== 'closeDay' && <p>Apply this action to {x.id}?</p>}
            <Adaptive {...{ spec, v, set, options, disabled, k, a, x, m }} />
            {cash && <ShiftBox {...{ shift, till, T }} />}
          </>
        )}
      </form>
    </Modal>
  )
}
function Scan() {
  const { d, close, open, notify } = useHotel(),
    [code, S] = useState(''),
    [camera, C] = useState(false),
    video = useRef()
  const lookup = (q) => {
    let a = list(d, 'assets').find((x) =>
      [x.id, x.tag, x.serial].filter(Boolean).some((t) => t.toLowerCase() === q.trim().toLowerCase()),
    )
    if (a) open({ type: 'form', kind: 'checks', values: { asset: a.id, location: a.location } })
    else notify('Asset not found', true)
  }
  useEffect(() => {
    if (!camera) return
    let ctrl,
      cancel = false
    import('@zxing/browser')
      .then(async (m) => {
        if (cancel) return
        ctrl = await new m.BrowserMultiFormatReader().decodeFromVideoDevice(
          undefined,
          video.current,
          (result, err, c) => {
            if (result && !cancel) {
              c.stop()
              C(false)
              lookup(result.getText())
            }
          },
        )
        if (cancel) ctrl.stop()
      })
      .catch(() => {
        C(false)
        notify('Camera unavailable. Enter the tag instead.', true)
      })
    return () => {
      cancel = true
      ctrl?.stop()
    }
  }, [camera])
  return (
    <Modal header="Verify asset" close={close}>
      <div className="stack">
        {camera && <video autoPlay muted playsInline ref={video} style={{ width: '100%' }} />}
        <button className="secondary" onClick={() => C(!camera)}>
          <ScanLine /> {camera ? 'Stop camera' : 'Use camera'}
        </button>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            lookup(code)
          }}
          className="flex"
        >
          <input placeholder="Tag, serial or ID" value={code} onChange={(e) => S(e.target.value)} required />
          <button className="primary">Find asset</button>
        </form>
      </div>
    </Modal>
  )
}
function Folio({ x }) {
  const { d, h, open, can } = useHotel()
  const charges = lines(d, 'charges', x.id),
    payments = lines(d, 'payments', x.id),
    pending = x.kind === 'booking' ? round(x.total - sum(charges.filter((c) => c.nightly))) : x.amount || 0
  return (
    <section className="stack">
      <div className="row wrap">
        <h3>
          {x.kind === 'events' && x.status === 'Quotation' ? 'Quotation' : 'Invoice'} ·{' '}
          {h.prefix + '-INV-' + x.id.replace(h.prefix + '-', '')}
        </h3>
        <b>Balance {money(due(d, x))}</b>
      </div>
      <div className="listlines">
        {!!pending && (
          <div className="row">
            <span>
              {x.kind === 'booking'
                ? ['Cancelled', 'No-show'].includes(x.status)
                  ? x.status + ' fee'
                  : 'Accommodation · unposted'
                : 'Venue & services'}
            </span>
            <b>{money(pending)}</b>
          </div>
        )}
        {charges.map((c) => (
          <div className="row" key={c.id}>
            <span>
              {c.description} <small>{dateText(c.date)}</small>
            </span>
            <b>{money(c.amount)}</b>
          </div>
        ))}
        {payments.map((p) => (
          <button className="row" key={p.id} onClick={() => open({ type: 'detail', x: p })}>
            <span>
              {p.provider || p.method} · {p.reference} <small>{p.status}</small>
            </span>
            <b>{money(-p.amount)}</b>
          </button>
        ))}
      </div>
      {x.kind === 'booking' && (
        <small>
          Included tax {money(x.tax)} · Levy {money(x.levy)} · Service {money(x.service)}
        </small>
      )}
      <div className="flex wrap no-print">
        {['payments', 'charges', 'adjustments'].filter(can).map((k, i) => (
          <button
            key={k}
            className="secondary small"
            onClick={() =>
              open({
                type: 'form',
                kind: k,
                values: { target: x.id, ...(k === 'payments' ? { amount: Math.max(0, due(d, x)) } : {}) },
              })
            }
          >
            <Plus />
            {title(schema[k].one)}
          </button>
        ))}
      </div>
    </section>
  )
}
function Detail({ x: original }) {
  const { d, h, u, open, close, send, can, go, busy, config } = useHotel(),
    k = original.kind,
    x = one(d, k, original.id) || original,
    def = schema[k],
    s = x.status
  const [qr, Q] = useState(false)
  const actionable = can(k),
    act = (a, name) =>
      actionable && (
        <button className="primary small" key={a} onClick={() => open({ type: 'action', action: a, x })}>
          {name || acts[a][0]}
        </button>
      )
  const create = (kind, values, txt) =>
    can(kind) && (
      <button key={kind} className="secondary small" onClick={() => open({ type: 'form', kind, values })}>
        {txt}
      </button>
    )
  const invoice = ['booking', 'events', 'companies'].includes(k) && allowed(u, 'money'),
    files = ['assets', 'work', 'incidents', 'staff', 'training', 'checks', 'bills', 'transfers'].includes(k)
  const related =
    {
      guests: ['booking', 'loyalty', 'messages'],
      rooms: ['booking', 'tasks', 'work'],
      assets: ['checks', 'transfers', 'work', 'schedules'],
      staff: ['roster', 'attendance', 'training', 'leave', 'payroll'],
      suppliers: ['procurement', 'bills'],
      items: ['moves', 'procurement'],
      events: ['setups'],
      companies: ['booking', 'leads'],
      booking: ['requests'],
      approvals: [x.entity],
    }[k] || []
  let edit =
    actionable &&
    ['edit', 'flow'].includes(def?.mode) &&
    !(k === 'booking' && !active(x)) &&
    x.id !== 'owner' &&
    !['Administrator', 'Guest'].includes(x.id)
  let details = Object.keys(x).filter(
    (t) =>
      ![
        'logo',
        'kind',
        'uid',
        'id',
        'token',
        'operator',
        'requester',
        'nights',
        'files',
        'origin',
        'lines',
        'requested',
        'created',
        'previous',
        'paid',
        'balance',
      ].includes(t) &&
      x[t] !== '' &&
      x[t] != null &&
      typeof x[t] !== 'object',
  )
  let name =
    k === 'rooms'
      ? 'Room ' + x.name
      : k === 'payments'
        ? 'Receipt · ' + x.id
        : k === 'orders'
          ? 'Kitchen ticket · ' + x.id
          : x.name || x.description || title(def?.one)
  let qrValue = k === 'rooms' ? location.origin + base + '?room=' + x.token : x.tag
  return (
    <Modal
      header={name}
      sub={x.id + ' · ' + def?.title}
      close={close}
      wide={invoice || details.length > 12}
      footer={
        <>
          <button className="secondary" onClick={() => window.print()}>
            <Printer /> Print
          </button>
          {edit && (
            <button className="secondary" onClick={() => open({ type: 'form', kind: k, x })}>
              <Pencil /> {k === 'booking' ? 'Amend / move' : 'Edit'}
            </button>
          )}
          <button className="primary" onClick={close}>
            Done
          </button>
        </>
      }
    >
      <div className="stack">
        <div className="print-only">
          <h2>{h.name}</h2>
          {h.location} · {h.email}
        </div>
        <div className="flex wrap no-print">
          {k === 'booking' && (
            <>
              {s === 'Pending' && act('confirm')}
              {s === 'Confirmed' && act('checkIn')}
              {s === 'In house' && act('checkOut')}
              {['Pending', 'Confirmed'].includes(s) && (
                <>
                  {act('cancel')}
                  {x.arrival <= h.day && act('noShow')}
                </>
              )}
              {s === 'In house' && act('transfer')}
              {create(
                'requests',
                { booking: x.id, name: x.name, room: x.room, department: 'Reception' },
                'Service request',
              )}
            </>
          )}
          {k === 'events' && ['Confirmed', 'Completed'].includes(s) && !x.posted && act('transfer')}
          {k === 'rooms' && (
            <>
              {create('booking', { room: x.id }, 'Reserve room')}
              {create('tasks', { room: x.id }, 'Cleaning task')}
            </>
          )}
          {['rooms', 'tasks', 'assets'].includes(k) &&
            create(
              'work',
              {
                room: k === 'rooms' ? x.id : x.room,
                asset: k === 'assets' ? x.id : '',
                location: x.location || 'Room ' + (k === 'rooms' ? x.name : one(d, 'rooms', x.room)?.name),
                department: k === 'tasks' ? 'Housekeeping' : 'Facilities',
              },
              'Report fault',
            )}
          {k === 'assets' && (
            <>
              {create('checks', { asset: x.id, location: x.location }, 'Verify asset')}
              {create('transfers', { asset: x.id }, 'Lifecycle action')}
            </>
          )}
          {['assets', 'rooms'].includes(k) && (
            <button className="secondary small" onClick={() => Q(!qr)}>
              <ScanLine /> {qr ? 'Hide label' : 'QR label'}
            </button>
          )}
          {k === 'guests' &&
            create(
              'booking',
              { guest: x.id, name: x.name, email: x.email, phone: x.phone },
              'New reservation',
            )}
          {k === 'items' && (
            <>
              {create('moves', { item: x.id }, 'Stock movement')}
              {create('procurement', { item: x.id, supplier: x.supplier, cost: x.cost }, 'Reorder')}
            </>
          )}
          {k === 'adjustments' && s === 'Awaiting provider' && act('refund')}
          {k === 'shifts' && s === 'Open' && config.myShift === x.id && act('close')}
          {k === 'payments' &&
            s === 'Paid' &&
            hasJob(u, 'Manager', 'Finance', 'Administrator') &&
            act('reconcile')}
          {k === 'payments' && s === 'Pending' && x.method === 'Online' && (
            <button
              className="secondary small"
              onClick={() =>
                config.mode === 'Test'
                  ? confirm('Cancel this pending test payment?') &&
                    send({ reference: x.reference, outcome: 'cancel' }, 'Test payment cancelled', 'verify')
                  : send({ reference: x.reference }, 'Verification completed', 'verify')
              }
            >
              {config.mode === 'Test' ? 'Cancel test checkout' : 'Verify online payment'}
            </button>
          )}
          {k === 'requests' && !u.readOnly && (
            <button className="primary small" onClick={() => open({ type: 'action', x, action: 'respond' })}>
              Respond
            </button>
          )}
          {k === 'tasks' &&
            s !== 'Released' &&
            act(
              'next',
              s === 'Cleaning'
                ? 'Finish cleaning'
                : s === 'Inspection'
                  ? 'Inspect & release'
                  : 'Start cleaning',
            )}
          {k === 'approvals' && s === 'Pending' && act('decide')}
          {k === 'procurement' &&
            (s === 'Approved' ? act('order') : ['Ordered', 'Part received'].includes(s) && act('receive'))}
          {k === 'orders' && ['Sent', 'Preparing', 'Ready'].includes(s) && (
            <>
              {s === 'Sent' && can('orders') && (
                <button
                  className="secondary small"
                  onClick={() => {
                    sessionStorage.setItem('editTicket', x.id)
                    go('dining', 'pos')
                  }}
                >
                  Amend order
                </button>
              )}
              {s !== 'Ready' && act('next', s === 'Sent' ? 'Start preparing' : 'Ready for service')}
              {act('settle', 'Settle order')}
              {act('adjust')}
            </>
          )}
          {['taxes', 'payroll', 'bills'].includes(k) &&
            ['Approved', 'Matched'].includes(s) &&
            act('settle', k === 'taxes' ? 'Record filing' : 'Record payment')}
          {['channels', 'messages'].includes(k) && can(k) && ['Queued', 'Failed'].includes(s) && (
            <button
              className="secondary small"
              disabled={!config.bridge || busy}
              onClick={() => send({ kind: k, id: x.id }, 'Delivery status updated', 'dispatch')}
            >
              {config.bridge ? 'Send through provider' : 'Delivery service not connected'}
            </button>
          )}
        </div>
        {qr && (
          <div className="qr">
            <QRCodeSVG value={qrValue} size={178} marginSize={3} />
            <h3>{x.tag || 'Room ' + x.name}</h3>
            {k === 'rooms' && <p>Scan for guest services</p>}
          </div>
        )}
        {k === 'orders' && (
          <div className="listlines">
            {x.lines.map((l, i) => (
              <div key={i} className="row">
                <div>
                  <b>
                    {l.qty} × {l.name}
                  </b>
                  <small className="block">{l.notes}</small>
                </div>
                {money(l.amount)}
              </div>
            ))}
          </div>
        )}
        {invoice && <Folio x={x} />}
        {k === 'assets' && <div className="callout">Net book value · {money(depreciation(x, h.day))}</div>}
        {k === 'payments' && x.receipt ? (
          <Receipt payment={x} />
        ) : (
          <div className="facts">
            {details.map((t) => (
              <div key={t}>
                <small>{fields(def?.fields).find((f) => f.key === t)?.label || title(t)}</small>
                <b>{display(d, k, x, t)}</b>
              </div>
            ))}
          </div>
        )}
        {files && (
          <section className="stack no-print">
            <h3>Evidence</h3>
            {x.files?.map((f) => (
              <a
                key={f.key}
                href={apiRoot + 'file?kind=' + k + '&id=' + x.id + '&key=' + encodeURIComponent(f.key)}
                download
              >
                {f.name}
              </a>
            ))}
            {can(k) && (
              <label>
                Attach PDF, JPG or PNG up to 4 MB
                <input
                  type="file"
                  accept="application/pdf,image/jpeg,image/png"
                  onChange={(e) => {
                    let f = e.target.files[0]
                    if (f)
                      send(
                        f,
                        'Attachment saved',
                        'upload?kind=' + k + '&id=' + x.id + '&name=' + encodeURIComponent(f.name),
                        true,
                      )
                  }}
                />
              </label>
            )}
          </section>
        )}
        {related.map((t) => {
          let rows = list(d, t).filter((y) =>
            k === 'approvals' ? y.id === x.target : Object.values(y).includes(x.id),
          )
          return rows.length ? (
            <section className="no-print" key={t}>
              <h3>{schema[t].title}</h3>
              {rows.slice(0, 30).map((y) => (
                <button key={y.id} className="result row" onClick={() => open({ type: 'detail', x: y })}>
                  <span>
                    {y.name || y.subject || y.action || y.id} · {y.date}
                  </span>
                  <Badge v={y.status || y.condition || y.category || 'View'} />
                </button>
              ))}
            </section>
          ) : null
        })}
      </div>
    </Modal>
  )
}
export function Dialogs({ m }) {
  return m.type === 'scan' ? <Scan /> : m.type === 'detail' ? <Detail x={m.x} /> : <Form m={m} />
}
