import React, { useState } from 'react'
import { Wallet, UserRoundCheck, ChevronDown } from 'lucide-react'
import { Fields, useHotel } from './ui'
import { Preferences } from './Notifications'
import { Selection } from './Billing'
import { fields, one, list, money, round, due, folios, active } from '../hotel/model'
import { expected } from '../hotel/domain'
const pick = (spec, keys) =>
  spec
    .split(',')
    .filter((s) => keys.includes(s.split(/[|*:]/)[0]))
    .join(',')
function More({ children, label = 'More details' }) {
  return (
    <details className="more">
      <summary>
        {label} <ChevronDown size={16} />
      </summary>
      {children}
    </details>
  )
}
export function ShiftSummary() {
  const { d, config, open, u } = useHotel()
  const s = one(d, 'shifts', config.myShift)
  return (
    <div className="shiftstrip row wrap">
      <div className="flex">
        <Wallet size={19} />
        <div>
          <b>{s ? s.name + ' · Shift open' : 'No open shift'}</b>
          <small className="block">
            {u.name} ·{' '}
            {s ? 'Expected cash ' + money(expected(d, s)) : 'You can open one when collecting cash.'}
          </small>
        </div>
      </div>
      <button
        className="secondary small"
        onClick={() => open(s ? { type: 'action', action: 'close', x: s } : { type: 'form', kind: 'shifts' })}
      >
        {s ? 'Close shift' : 'Open shift'}
      </button>
    </div>
  )
}
export function ShiftBox({ shift, till, T }) {
  const { can, h } = useHotel()
  return (
    <section className="callout stack">
      {shift ? (
        <b>{shift.name} · Using your open shift</b>
      ) : can('shifts') ? (
        <>
          <b>Open your cashier shift with this transaction</b>
          <Fields
            spec="name*|Till,opening*:num|Opening cash (GHS)"
            v={till}
            set={(k, v) => T({ ...till, [k]: v })}
            options={{ name: h.options.till }}
          />
        </>
      ) : (
        <p>A cashier with Finance access must take cash.</p>
      )}
    </section>
  )
}
export function ServiceDesk({ v, V }) {
  const { d } = useHotel()
  const [q, Q] = useState('')
  const rows = list(d, 'booking')
    .filter((b) => !['Cancelled', 'No-show'].includes(b.status))
    .map((b) => ({
      ...b,
      option: [b.name, 'Room ' + one(d, 'rooms', b.room)?.name, b.status, b.id].join(' · '),
    }))
    .sort((a, b) => Number(b.status === 'In house') - Number(a.status === 'In house'))
  const b = rows.find((b) => b.id === v.booking)
  return (
    <>
      {!b && rows.length > 8 && (
        <input
          type="search"
          aria-label="Find stay"
          placeholder="Search by guest, room or reservation"
          value={q}
          onChange={(e) => Q(e.target.value)}
        />
      )}
      <Fields
        spec="booking*:@booking|Guest stay"
        v={v}
        set={(_, id) => {
          Q('')
          V({ booking: id, categories: [] })
        }}
        options={{ booking: rows.filter((r) => r.option.toLowerCase().includes(q.toLowerCase())) }}
      />
      {b && <Selection value={v} onChange={V} />}
    </>
  )
}
export function Booking({ v, set, options, disabled, spec, x }) {
  const { d, u } = useHotel()
  const [existing, E] = useState(!!v.guest)
  const [other, O] = useState(!!x?.bookedBy && x.bookedBy !== x.by)
  const [search, S] = useState('')
  const delegate = ['Corporate', 'Travel agent'].includes(v.source)
  const locked = disabled.includes('guest') || x?.collected > 0
  const guest = one(d, 'guests', v.guest)
  const show = (keys) => <Fields spec={pick(spec, keys.split(' '))} {...{ v, set, options, disabled }} />
  options.guest = list(d, 'guests')
    .filter(
      (g) =>
        g.id === v.guest || [g.name, g.email, g.phone].join(' ').toLowerCase().includes(search.toLowerCase()),
    )
    .map((g) => ({ ...g, option: g.name + ' · ' + g.email }))
  options.company = list(d, 'companies').filter(
    (c) => !c.category || c.category === v.source || c.id === v.company,
  )
  return (
    <>
      <h3>Guest & booking</h3>
      {show('source ' + (delegate ? 'company' : v.source === 'Group' ? 'group' : ''))}
      {!locked && !!list(d, 'guests').length && (
        <div className="segmented">
          {[false, true].map((saved) => (
            <button
              type="button"
              key={String(saved)}
              className={saved === !!(existing || v.guest) ? 'selected' : ''}
              onClick={() => {
                E(saved)
                S('')
                set('guest', '')
              }}
            >
              {saved ? 'Existing guest' : 'New guest'}
            </button>
          ))}
        </div>
      )}
      {existing || v.guest ? (
        <>
          {!locked && !!list(d, 'guests').length && (
            <>
              {!v.guest && (
                <input
                  type="search"
                  aria-label="Find guest"
                  placeholder="Search by name, email or phone"
                  value={search}
                  onChange={(e) => S(e.target.value)}
                />
              )}
              <Fields spec="guest*:@guests|Guest account" {...{ v, set, options, disabled }} />
            </>
          )}
          {v.guest && (
            <div className="callout flex">
              <UserRoundCheck />
              <div>
                <b>{guest?.name || v.name}</b>
                <small className="block">
                  {v.email} · {v.phone}
                </small>
                {guest?.preferences}
              </div>
            </div>
          )}
        </>
      ) : (
        show('name email phone')
      )}
      <label className="agree">
        <input
          type="checkbox"
          checked={other}
          onChange={(e) => {
            O(e.target.checked)
            if (!e.target.checked) set('bookedBy', x?.by || u.name)
          }}
        />
        Someone else booked this stay
      </label>
      {other ? (
        <Fields spec="bookedBy*|Booked by" {...{ v, set }} />
      ) : (
        <small>Booked by {x?.by || u.name}</small>
      )}
      {!v.guest && (
        <More label="Contact preferences">
          <Preferences staff value={v.delivery} update={(val) => set('delivery', val)} />
        </More>
      )}
      <More label="Rates, offers & special requests">
        {show('plan promo arrivalTime requests accessibility recurring ' + (x ? 'reason' : ''))}
      </More>
    </>
  )
}
export function Adaptive({ k, a, spec, x, v, set, options, disabled, m }) {
  const { d, h } = useHotel()
  const all = spec.split(',').filter(Boolean)
  const render = (s) => <Fields spec={s} {...{ v, set, options, disabled }} />
  const key = (s) => s.split(/[|*:]/)[0]
  const exceptions = []
  const source = {
    items: 'inventoryCategory',
    types: 'roomCategory',
    menu: 'foodCategory',
    work: 'maintenanceCategory',
    assets: 'assetCategory',
  }[k]
  if (source && h.options[source])
    options.category = [...new Set([...h.options[source], v.category].filter(Boolean))]
  if (k === 'messages') {
    const g = one(d, 'guests', v.guest)
    options.channel = ['Portal', ...(g && !h.sample ? g.delivery || [] : ['Email', 'SMS', 'WhatsApp'])]
    const recipient = g && (['SMS', 'WhatsApp'].includes(v.channel) ? g.phone : g.email)
    return (
      <>
        {render('guest:@guests,channel*:Portal/Email/SMS/WhatsApp')}
        {g ? (
          <div className="callout">
            {g.name} · {recipient || 'Add a contact in the guest profile.'}
          </div>
        ) : v.channel === 'Portal' ? (
          <p>Select a guest to post to their portal.</p>
        ) : (
          <>
            {render('recipient*')}
            <label className="agree">
              <input
                type="checkbox"
                required
                checked={v.consentConfirmed || false}
                onChange={(e) => set('consentConfirmed', e.target.checked)}
              />
              Recipient agreed to this channel
            </label>
          </>
        )}
        {render('subject*,notes*:long|Message')}
      </>
    )
  }
  if (k === 'guests') {
    return (
      <>
        {render(pick(spec, ['name', 'email', 'phone', 'tier', 'segment']))}
        <Preferences staff value={v.delivery} update={(val) => set('delivery', val)} />
        <More label="Profile, consent & identity">
          {render(pick(spec, ['preferences', 'accessibility', 'identity', 'consent']))}
        </More>
      </>
    )
  }
  if ((k === 'payments' && a === 'save') || (k === 'orders' && a === 'settle')) {
    const order = k === 'orders',
      room = v.method === 'Room charge'
    const available = folios(d).filter((b) => due(d, b) > 0 || b.id === v.target)
    const target = available.find((b) => b.id === v.target)
    options.target = available.map((b) => ({ ...b, option: [b.name, b.id, money(due(d, b))].join(' · ') }))
    const total = order ? x.amount : target ? due(d, target) : 0
    return (
      <>
        {!order &&
          (!m.values?.target ? (
            render(pick(spec, ['target']))
          ) : (
            <b>
              {target?.name} · {v.target}
            </b>
          ))}
        {total > 0 && (
          <div className="row callout">
            <span>Balance due</span>
            <b>{money(total)}</b>
          </div>
        )}
        {render(pick(spec, ['amount', 'method']))}
        {room
          ? render('booking*:@booking|Charge to stay')
          : v.method !== 'Cash' && render('reference*|Transaction reference')}
        {!order && target && (
          <>
            <div className="row">
              <span>Balance after payment</span>
              <b>{money(round(total - Number(v.amount)))}</b>
            </div>
            <More label="Add payment note">{render('notes')}</More>
          </>
        )}
      </>
    )
  }
  if (k === 'shifts' && a === 'save') {
    options.name = h.options.till
    return render('name*|Till,opening*:num|Opening cash (GHS)')
  }
  if (a === 'close')
    return (
      <>
        {render(spec)}
        {v.closing !== '' && (
          <div className="callout">Difference · {money(round(v.closing - expected(d, x)))}</div>
        )}
      </>
    )
  if (k === 'requests' && a === 'save' && x)
    return (
      <>
        <b>
          {x.name} · {x.category}
        </b>
        {render(pick(spec, ['department', 'assigned', 'response', 'status']))}
      </>
    )
  if (k === 'adjustments' && v.action !== 'Refund') exceptions.push('payment')
  if (k === 'moves' && v.action !== 'Transfer') exceptions.push('to')
  if (k === 'moves' && !['Receipt', 'Return'].includes(v.action)) exceptions.push('batch', 'expiry')
  if (k === 'transfers' && v.action !== 'Replacement') exceptions.push('replacement')
  if (k === 'transfers' && ['Disposal', 'Write-off', 'Accept'].includes(v.action))
    exceptions.push('building', 'room', 'floor', 'location', 'department', 'custodian', 'due')
  if (k === 'assets' && x) exceptions.push(...disabled)
  if (k === 'rates' && v.category !== 'Corporate' && !v.company) exceptions.push('company')

  if (k === 'lost' && v.status !== 'Claimed' && !v.claimant) exceptions.push('claimant')
  if (k === 'incidents' && v.status !== 'Resolved' && !v.resolution) exceptions.push('resolution')
  if (k === 'meters' && !['Fuel', 'Generator hours'].includes(v.category)) exceptions.push('refuelled')
  if (k === 'hotel') exceptions.push('notifications')
  const visible = all.filter((s) => !exceptions.includes(key(s)))
  const essential = [
    'item',
    'guest',
    'assigned',
    'room',
    'asset',
    'type',
    'payment',
    'to',
    'category',
    'notes',
    'replacement',
    'location',
    'company',
    'package',
    'resolution',
    'claimant',
    'price',
    'description',
    'email',
    'phone',
    'response',
    'cost',
    'end',
    'photo',
    'from',
    'due',
    'recipient',
    'supplier',
    'reason',
  ]
  const extra = visible.filter((s) => !s.includes('*') && !essential.includes(key(s)))
  if (k === 'hotel')
    return (
      <>
        {render(
          pick(spec, ['name', 'branch', 'location', 'email', 'phone', 'prefix', 'checkIn', 'checkOut']),
        )}
        {Object.entries({
          'Guest information': [
            'facilities',
            'description',
            'announcement',
            'hours',
            'social',
            'policy',
            'privacy',
          ],
          'Pricing & cancellation': [
            'deposit',
            'cancelDays',
            'penalty',
            'noShow',
            'childFee',
            'tax',
            'levy',
            'service',
            'rounding',
            'loyaltyRate',
          ],
          'Approval, payroll & reminders': [
            'limit',
            'independent',
            'employeePension',
            'employerPension',
            'bands',
            'reminderDays',
            'retention',
          ],
        }).map(([name, keys]) => (
          <More label={name} key={name}>
            {render(pick(spec, keys))}
          </More>
        ))}
      </>
    )
  if (visible.length < 7 || !extra.length) return render(visible.join(','))
  return (
    <>
      {render(visible.filter((s) => !extra.includes(s)).join(','))}
      <More>{render(extra.join(','))}</More>
    </>
  )
}
