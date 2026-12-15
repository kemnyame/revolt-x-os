import { apiRoot, base, logout } from './paths'
;('use client')
import Notifications from './Notifications'
import { Brand } from './Management'
import { ShiftSummary } from './Smart'
import React, { useState, useEffect } from 'react'
import {
  Plus,
  ScanLine,
  BedDouble,
  Search,
  ClipboardCheck,
  CalendarDays,
  Users,
  Hourglass,
  Printer,
  FileDown,
  Upload,
  FileCheck,
  ArrowRight,
  Minus,
  Utensils,
  RefreshCw,
  Settings,
  TriangleAlert,
  ShoppingBag,
  Check,
  Trash2,
} from 'lucide-react'
import { useHotel, Name, Stats, Grid, Badge, Empty, Fields, Field } from './ui'
import {
  groups,
  departments,
  schema,
  areaOf,
  one,
  list,
  fields,
  allowed,
  round,
  sum,
  plus,
  days,
  active,
  match,
  ready,
  roomState,
  title,
  label,
  money,
  dateText,
  paid,
  due,
  folios,
  depreciation,
} from '../hotel/model'
import { expected, auditDay } from '../hotel/domain'
import { states, colors } from './Dashboard'
import Reports from './Reports'
import Management from './Management'
const names = {
  access: 'Access management',
  catalog: 'Services & dropdowns',
  checkout: 'Payments & tax',
  delivery: 'Notifications',
  rooms: 'Live board',
  calendar: 'Calendar',
  pos: 'New order',
  kitchen: 'Kitchen',
  folio: 'Folios',
  imports: 'Data import',
}
const desc = {
  stays: 'Manage arrivals, room assignments and guest stays.',
  board: 'Room availability, cleaning status and occupancy.',
  people: 'Guest profiles, preferences and service history.',
  cleaning: 'Coordinate cleaning, inspections and linen movements.',
  engineering: 'Manage repairs, recurring services and utility readings.',
  dining: 'Take orders and track service from kitchen to table.',
  stock: 'Track supplies, movement and purchasing.',
  assets: 'Register equipment and track custody, condition and value.',
  events: 'Manage venues, quotations, catering and event setup.',
  money: 'Guest accounts, cashiers and daily closing.',
  ledger: 'Transactions, supplier balances and bank reconciliation.',
  workforce: 'Employee records, shifts and payroll.',
  security: 'Incidents, investigations and shift logs.',
  sales: 'Business accounts, negotiated stays and offers.',
  reports: 'Filter hotel activity and download reports.',
  approvals: 'Review controlled transactions and set approval limits.',
  audit: 'Record changes, approvals and authenticated activity.',
  settings: 'Property information, staff access and system connections.',
}
function Board({ calendar = false }) {
  let { d, h, open, can, filter } = useHotel(),
    [state, F] = useState(filter),
    [floor, G] = useState(''),
    [type, T] = useState(''),
    [date, D] = useState(h.day)
  let rooms = list(d, 'rooms').sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })),
    floors = [...new Set(rooms.map((r) => r.floor))],
    dates = Array.from({ length: 10 }, (_, i) => plus(date, i)),
    byRoom = rooms.filter((x) => (!floor || x.floor === floor) && (!type || x.type === type)),
    rows = byRoom.filter((r) => !state || roomState(d, r) === state)
  const detail = (x) => open({ type: 'detail', x })
  return (
    <div className="stack">
      <div className="flex wrap">
        {calendar && (
          <input type="date" className="compact" value={date} onChange={(e) => D(e.target.value || h.day)} />
        )}
        <select className="compact" value={floor} onChange={(e) => G(e.target.value)}>
          <option value="">All floors</option>
          {floors.map((f) => (
            <option key={f} value={f}>
              Floor {f}
            </option>
          ))}
        </select>
        <select className="compact" value={type} onChange={(e) => T(e.target.value)}>
          <option value="">All room types</option>
          {d.types?.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </div>
      {calendar ? (
        <div className="scroll card calendar">
          <table>
            <thead>
              <tr>
                <th>Room</th>
                {dates.map((t) => (
                  <th key={t}>{dateText(t)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>
                    <b>{r.name}</b>
                    <small className="block">{one(d, 'types', r.type)?.name}</small>
                  </td>
                  {dates.map((t) => {
                    let b = list(d, 'booking').find(
                      (x) =>
                        x.room === r.id &&
                        x.arrival <= t &&
                        x.departure > t &&
                        (active(x) || x.status === 'Checked out'),
                    )
                    return (
                      <td key={t}>
                        <button
                          className={b ? 'taken' : 'free'}
                          disabled={!b && (!ready(r) || t < h.day || !can('booking'))}
                          onClick={() =>
                            b
                              ? detail(b)
                              : open({
                                  type: 'form',
                                  kind: 'booking',
                                  values: { room: r.id, arrival: t, departure: plus(t, 1) },
                                })
                          }
                        >
                          {b ? b.name : ready(r) ? '+' : 'Blocked'}
                        </button>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <>
          <div className="flex wrap">
            {['', ...states].map((s, i) => (
              <button key={s} className={'chip ' + (s === state ? 'active' : '')} onClick={() => F(s)}>
                {s && <i style={{ background: colors[i - 1] }} />}
                {s || 'All'} · {byRoom.filter((r) => !s || roomState(d, r) === s).length}
              </button>
            ))}
          </div>
          {floors.map((f) => {
            let a = rows.filter((r) => r.floor === f)
            return a.length ? (
              <section key={f}>
                <h3 className="section-title">Floor {f}</h3>
                <div className="tiles">
                  {a.map((r) => {
                    let status = roomState(d, r),
                      b = list(d, 'booking').find((x) => x.room === r.id && active(x) && x.arrival <= h.day)
                    return (
                      <button key={r.id} className="card tile" onClick={() => detail(r)}>
                        <div className="row">
                          <strong>{r.name}</strong>
                          <BedDouble color={colors[states.indexOf(status)]} />
                        </div>
                        <small>{label(one(d, 'types', r.type))}</small>
                        <Badge v={status} />
                        {b && <small>{b.name}</small>}
                      </button>
                    )
                  })}
                </div>
              </section>
            ) : null
          })}
          {!rows.length && <Empty>No rooms match these filters</Empty>}
        </>
      )}
    </div>
  )
}
function POS() {
  let { d, open, busy, send, can, go } = useHotel()
  let old = one(d, 'orders', typeof window !== 'undefined' ? sessionStorage.getItem('editTicket') : '')
  const [q, Q] = useState(''),
    [cart, A] = useState(old?.lines || []),
    [v, V] = useState(old || { service: 'Dine-in' }),
    [outlet, O] = useState('')
  useEffect(() => {
    sessionStorage.removeItem('editTicket')
  }, [])
  const change = (id, n = 0, notes) => {
    let exists = cart.find((x) => x.id === id)
    A(
      exists
        ? cart
            .map((l) => (l.id === id ? { ...l, qty: l.qty + n, notes: notes ?? l.notes } : l))
            .filter((l) => l.qty > 0)
        : [...cart, { id, qty: 1, notes: '' }],
    )
  }
  const menu = list(d, 'menu').filter((x) => x.status === 'Available'),
    items = menu.filter(
      (x) =>
        (!outlet || x.outlet === outlet) &&
        (x.name + ' ' + x.category).toLowerCase().includes(q.toLowerCase()),
    )
  const subtotal = sum(cart, (l) => l.qty * one(d, 'menu', l.id).price),
    tax = round((subtotal * d.hotel[0].tax) / 100) + round((subtotal * d.hotel[0].levy) / 100)
  async function order() {
    let result = await send(
      { action: 'order', id: v.id, values: { ...v, lines: cart } },
      'Order sent to kitchen',
    )
    if (result) {
      A([])
      V({ service: 'Dine-in' })
      go('dining', 'kitchen')
    }
  }
  return (
    <div className="pos">
      <div className="stack">
        <div className="flex wrap">
          <div className="search">
            <Search />
            <input placeholder="Find a menu item" value={q} onChange={(e) => Q(e.target.value)} />
          </div>
          <select className="compact" value={outlet} onChange={(e) => O(e.target.value)}>
            <option value="">All outlets</option>
            {[...new Set(menu.map((m) => m.outlet))].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </div>
        <div className="tiles">
          {items.map((x) => (
            <button
              key={x.id}
              className="tile card"
              disabled={!can('orders')}
              onClick={() => change(x.id, 1)}
            >
              <div className="row">
                <small>{x.category}</small>
                <Plus size={18} />
              </div>
              <b>{x.name}</b>
              <span className="textlink">{money(x.price)}</span>
              <small>
                {x.outlet} · {x.period}
              </small>
            </button>
          ))}
        </div>
        {!items.length && <Empty>No menu items available</Empty>}
      </div>
      <div className="card panel stack">
        <div className="row">
          <h3>{v.id || 'Current order'}</h3>
          <ShoppingBag size={20} />
        </div>
        <Fields
          spec={
            'service*:Dine-in/Takeaway/Bar/Room service' + (v.service === 'Dine-in' ? ',table*:@tables' : '')
          }
          v={v}
          set={(key, val) => V({ ...v, [key]: val })}
        />
        {cart.map((x) => {
          let m = one(d, 'menu', x.id)
          return (
            <div key={x.id} className="cartline">
              <div className="row">
                <b>{m.name}</b>
                <div className="flex">
                  <button className="icon" onClick={() => change(x.id, -1)}>
                    <Minus />
                  </button>
                  {x.qty}
                  <button className="icon" onClick={() => change(x.id, 1)}>
                    <Plus />
                  </button>
                </div>
              </div>
              <input
                aria-label="Modifiers"
                placeholder={m.modifiers || 'Modifiers or preparation notes'}
                value={x.notes || ''}
                onChange={(e) => change(x.id, 0, e.target.value)}
              />
            </div>
          )
        })}
        {!cart.length && <Empty>Choose an item to start an order</Empty>}
        <div className="row">
          <div>
            <b>Total</b>
            <p>Tax & levy {money(tax)}</p>
          </div>
          <h3>{money(subtotal + tax)}</h3>
        </div>
        <button className="primary" disabled={!cart.length || busy || !can('orders')} onClick={order}>
          Send to kitchen
        </button>
      </div>
    </div>
  )
}
function Kitchen() {
  let { d, open, can, busy, send } = useHotel()
  return (
    <div className="kitchen">
      {['Sent', 'Preparing', 'Ready'].map((status) => {
        let a = list(d, 'orders').filter((x) => x.status === status)
        return (
          <section className="stack" key={status}>
            <h3>
              {status} · {a.length}
            </h3>
            {a.map((x) => (
              <div className="card panel stack" key={x.id}>
                <button className="row" onClick={() => open({ type: 'detail', x })}>
                  <b>{x.table ? label(one(d, 'tables', x.table)) : x.service}</b>
                  <small>{x.created.slice(11, 16)}</small>
                </button>
                {x.lines.map((l) => (
                  <div key={l.id}>
                    {l.qty} × {l.name}
                    <small className="block">{l.notes}</small>
                  </div>
                ))}
                <div className="flex wrap">
                  <button className="secondary small" onClick={() => open({ type: 'detail', x })}>
                    Ticket
                  </button>
                  {can('orders') && (
                    <button
                      className="primary small"
                      disabled={busy}
                      onClick={() =>
                        status === 'Ready'
                          ? open({ type: 'action', action: 'settle', x })
                          : send({ kind: 'orders', id: x.id, action: 'next' })
                      }
                    >
                      {status === 'Sent' ? 'Start' : status === 'Ready' ? 'Settle' : 'Mark ready'}
                    </button>
                  )}
                </div>
              </div>
            ))}
            {!a.length && <Empty>No orders</Empty>}
          </section>
        )
      })}
    </div>
  )
}
function ImportData() {
  const { send, busy } = useHotel(),
    [k, K] = useState('guests'),
    [rows, R] = useState([]),
    [err, E] = useState('')
  const attrs = fields(schema[k].fields).map((f) => f.key)
  async function parse(file) {
    try {
      if (!file) return
      if (file.size > 350000) throw Error('Use a file smaller than 350 KB.')
      let data = await file.text(),
        a = [],
        line = [],
        s = '',
        quote = false
      for (let i = 0; i <= data.length; i++) {
        let c = data[i] ?? '\n'
        if (c === '"') {
          if (quote && data[i + 1] === '"') {
            s += '"'
            i++
          } else quote = !quote
        } else if (!quote && [',', '\n'].includes(c)) {
          line.push(s.trim())
          s = ''
          if (c === '\n') {
            if (line.some(Boolean)) a.push(line)
            line = []
          }
        } else s += c
      }
      let head = a.shift()
      if (
        !head ||
        quote ||
        head.some((x) => !attrs.includes(x)) ||
        a.length > 100 ||
        a.some((r) => r.length !== head.length)
      )
        throw Error('Check column names, quoting and row count against the template.')
      R(a.map((row) => Object.fromEntries(head.map((c, i) => [c, row[i]]))))
      E('')
    } catch (e) {
      R([])
      E(e.message)
    }
  }
  return (
    <div className="stack">
      <div className="card panel stack">
        <h3>Import from CSV</h3>
        <p>
          Use the column headers in the template. Linked records use IDs. Each batch of up to 100 records is
          validated together.
        </p>
        <div className="flex wrap">
          <select
            className="compact"
            value={k}
            onChange={(e) => {
              K(e.target.value)
              R([])
            }}
          >
            {[
              'guests',
              'rooms',
              'types',
              'items',
              'staff',
              'assets',
              'suppliers',
              'attendance',
              'bank',
              'booking',
            ].map((t) => (
              <option key={t} value={t}>
                {schema[t].title}
              </option>
            ))}
          </select>
          <a
            className="secondary"
            download={k + '.csv'}
            href={'data:text/csv;charset=utf-8,' + encodeURIComponent(attrs.join(',') + '\r\n')}
          >
            <FileDown /> Template
          </a>
        </div>
        <input key={k} type="file" accept=".csv" onChange={(e) => parse(e.target.files[0])} />
        {err && <p>{err}</p>}
        <button
          className="primary"
          disabled={busy || !rows.length}
          onClick={async () => {
            if (await send({ action: 'import', kind: k, values: { rows } }, 'Import completed')) R([])
          }}
        >
          Import {rows.length} records
        </button>
      </div>
      {rows.length > 0 && <Grid rows={rows} name="Import preview" exportable={false} />}
    </div>
  )
}
function Night() {
  const { d, h, can, send, open } = useHotel(),
    info = auditDay(d)
  return (
    <div className="stack">
      <div className="card panel stack">
        <div className="row wrap">
          <h3>Business date · {dateText(h.day, true)}</h3>
          <Badge v={info.problems.length ? 'Pending' : 'Ready'} />
        </div>
        <p>
          {info.occupied} rooms in house · {money(info.scheduled)} in scheduled charges
        </p>
        <div className="callout">{[...info.problems, ...info.warnings].join('\n')}</div>
        <div className="flex wrap">
          {can('night') && (
            <>
              <button
                className="secondary"
                onClick={() => send({ action: 'daily' }, 'Maintenance and reminders updated')}
              >
                Run daily tasks
              </button>
              <button
                className="primary"
                disabled={!!info.problems.length}
                onClick={() => open({ type: 'action', action: 'closeDay', x: { kind: 'night' } })}
              >
                Close business day
              </button>
            </>
          )}
        </div>
      </div>
      <Grid k="night" rows={list(d, 'night')} />
    </div>
  )
}
function Hotel() {
  const { h, d, u, open, can, config } = useHotel()
  return (
    <div className="stack">
      <div className="card panel stack">
        <div className="row wrap">
          <h2>{h.name}</h2>
          {can('hotel') && (
            <button className="primary" onClick={() => open({ type: 'form', kind: 'hotel', x: h })}>
              Edit property
            </button>
          )}
        </div>
        <p>
          {h.location} · {h.phone} · {h.email}
        </p>
        {h.sample && (
          <div className="callout">
            Training property with sample data. Replace demonstration content and configure approved policies
            before use with real guests.
          </div>
        )}
        <details className="more">
          <summary>Property policies & defaults</summary>
          <div className="facts">
            {fields(schema.hotel.fields)
              .filter((f) => h[f.key] !== '' && h[f.key] != null && f.key !== 'notifications')
              .map((f) => (
                <div key={f.key}>
                  <small>{f.label}</small>
                  <b>{String(h[f.key] ?? '') || 'Not set'}</b>
                </div>
              ))}
          </div>
        </details>
      </div>
      {u.role === 'Administrator' && <Brand />}
      <div className="card panel stack">
        <h3>Hosting & connections</h3>
        {[
          ['Payment checkout', config.gateway],
          ['External delivery bridge', config.bridge],
          ['Scheduled service access', config.service],
        ].map(([t, ok]) => (
          <div className="row" key={t}>
            <span>{t}</span>
            <Badge v={ok ? 'Configured' : 'Not connected'} />
          </div>
        ))}
        <p>
          {config.backupError
            ? 'Backup failed. Review storage access.'
            : 'Snapshots are created on the first record change each day.'}
        </p>
        {u.role === 'Administrator' && (
          <div className="flex wrap">
            <a className="secondary" download href={apiRoot + 'archive'}>
              <FileDown /> Download backup
            </a>
          </div>
        )}
      </div>
    </div>
  )
}
export default function Workspace() {
  const { g, tab: k, h, d, u, filter, go, open, can, send, busy, config } = useHotel(),
    [scope, S] = useState(filter || '')
  let tabs = groups[g][1]
      .split(' ')
      .filter(
        (k) =>
          !['members', 'roles'].includes(k) &&
          (u.role === 'Administrator' || !['access', 'catalog', 'checkout', 'delivery'].includes(k)),
      ),
    def = schema[k]
  if (departments(u).length > 0 && ['cleaning', 'dining', 'engineering'].includes(g)) tabs.push('requests')
  if (g === 'reports' && !allowed(u, 'settings') && u.role !== 'Manager') tabs = ['reports']
  const add = (kind, values = {}) => open({ type: 'form', kind, values })
  let rows = list(d, k),
    metrics = [],
    extra = null
  if (k === 'booking') {
    let arr = rows.filter((x) => x.arrival === h.day && active(x) && x.status !== 'In house'),
      dep = rows.filter((x) => x.departure === h.day && x.status === 'In house'),
      house = rows.filter((x) => x.status === 'In house')
    metrics = [
      ['Due to arrive', arr.length],
      ['Due to depart', dep.length],
      ['In house', house.length],
      ['Future stays', rows.filter((x) => x.arrival > h.day && active(x)).length],
    ]
    rows = { Arrivals: arr, Departures: dep, 'In house': house }[scope] || rows
    extra = (x) =>
      can(k) && x.status === 'Confirmed' && x.arrival <= h.day ? (
        <button className="secondary small" onClick={() => open({ type: 'action', x, action: 'checkIn' })}>
          Check in
        </button>
      ) : null
  }
  if (k === 'folio') {
    rows = folios(d).map((x) => ({ ...x, paid: paid(d, x.id), balance: due(d, x) }))
    metrics = [
      ['Outstanding', money(sum(rows, (x) => Math.max(0, x.balance)))],
      ['Credit balances', money(-sum(rows, (x) => Math.min(0, x.balance)))],
      [
        'Collections today',
        money(
          sum(
            list(d, 'payments').filter(
              (p) => p.date === h.day && ['Paid', 'Reconciled', 'Refunded'].includes(p.status),
            ),
          ),
        ),
      ],
    ]
  }
  if (k === 'assets')
    metrics = [
      ['Registered', rows.length],
      ['Acquisition cost', money(sum(rows, 'cost'))],
      ['Net book value', money(sum(rows, (x) => depreciation(x, h.day)))],
      ['Due for review', rows.filter((x) => x.condition !== 'Good').length],
    ]
  if (k === 'items') {
    rows = rows.map((x) => ({
      ...x,
      value: round(x.cost * x.quantity),
      status: x.expiry && x.expiry < h.day ? 'Expired' : x.quantity <= x.reorder ? 'Low stock' : 'Available',
    }))
    metrics = [
      ['Stock value', money(sum(rows, 'value'))],
      ['Low stock', rows.filter((x) => x.status === 'Low stock').length],
      ['Expired', rows.filter((x) => x.status === 'Expired').length],
    ]
  }
  if (k === 'events' || k === 'companies') rows = rows.map((x) => ({ ...x, balance: due(d, x) }))
  if (k === 'accounts')
    rows = rows.map((x) => ({
      ...x,
      balance: sum(
        list(d, 'journal').filter((y) => y.status === 'Posted'),
        (y) => (y.debit === x.id ? y.amount : y.credit === x.id ? -y.amount : 0),
      ),
    }))
  if (k === 'shifts') rows = rows.map((x) => ({ ...x, expected: expected(d, x) }))
  if (
    [
      'tasks',
      'work',
      'approvals',
      'requests',
      'orders',
      'payments',
      'incidents',
      'procurement',
      'leave',
      'payroll',
    ].includes(k)
  ) {
    let statuses = [...new Set(rows.map((x) => x.status))]
    metrics = [
      ['Total records', rows.length],
      ...statuses.slice(0, 3).map((t) => [t, rows.filter((x) => x.status === t).length]),
    ]
  }
  if (k === 'guests')
    metrics = [
      ['Guests', rows.length],
      ['VIP guests', rows.filter((x) => x.tier === 'VIP').length],
      [
        'Repeat guests',
        rows.filter(
          (x) =>
            list(d, 'booking').filter(
              (y) => y.guest === x.id && ['In house', 'Checked out'].includes(y.status),
            ).length > 1,
        ).length,
      ],
    ]
  if (k === 'tasks')
    extra = (x) =>
      can(k) && x.status !== 'Released' ? (
        <button className="secondary small" onClick={() => send({ kind: k, id: x.id, action: 'next' })}>
          {x.status === 'Inspection'
            ? 'Inspect & release'
            : x.status === 'Cleaning'
              ? 'Finish cleaning'
              : 'Start cleaning'}
        </button>
      ) : null
  if (k === 'approvals')
    extra = (x) =>
      can(k) && x.status === 'Pending' ? (
        <button className="secondary small" onClick={() => open({ type: 'detail', x })}>
          Review
        </button>
      ) : null
  let custom = {
    rooms: <Board />,
    calendar: <Board calendar />,
    pos: <POS />,
    kitchen: <Kitchen />,
    imports: <ImportData />,
    hotel: <Hotel />,
    access: <Management />,
    catalog: <Management />,
    checkout: <Management />,
    delivery: <Notifications />,
    members: <Management />,
    roles: <Management />,
    reports: <Reports />,
    night: <Night />,
  }[k]
  return (
    <>
      <div className="heading row">
        <div>
          <h1>{groups[g][0]}</h1>
          <p>{desc[g]}</p>
        </div>
        <div className="flex wrap">
          {k === 'tasks' && can(k) && (
            <button
              className="secondary"
              disabled={busy}
              onClick={() => send({ action: 'generate' }, 'Daily tasks generated')}
            >
              <ClipboardCheck /> Generate today’s tasks
            </button>
          )}
          {['assets', 'checks'].includes(k) && can('checks') && (
            <button className="secondary" onClick={() => open({ type: 'scan' })}>
              <ScanLine /> Scan tag
            </button>
          )}
          {k === 'folio' && can('payments') && (
            <button className="primary" onClick={() => add('payments')}>
              <Plus /> Record payment
            </button>
          )}
          {k === 'orders' && can(k) && (
            <button className="primary" onClick={() => go('dining', 'pos')}>
              <Plus /> New order
            </button>
          )}
          {['rooms', 'calendar'].includes(k) && can('booking') && (
            <button className="secondary" onClick={() => add('booking')}>
              <Plus /> New reservation
            </button>
          )}
          {def && k !== 'shifts' && !['none', 'config'].includes(def.mode) && can(k) && (
            <button className="primary" onClick={() => add(k)}>
              <Plus />{' '}
              {k === 'booking'
                ? 'New reservation'
                : k === 'requests'
                  ? 'Request services'
                  : k === 'payments'
                    ? 'Collect payment'
                    : 'Add ' + def.one}
            </button>
          )}
        </div>
      </div>
      {tabs.length > 1 && (
        <div className="tabs">
          {tabs.map((t) => (
            <button key={t} className={t === k ? 'chosen' : ''} onClick={() => go(g, t)}>
              {names[t] || schema[t]?.title || title(t)}
            </button>
          ))}
        </div>
      )}
      {g === 'money' && can('shifts') && <ShiftSummary />}
      {custom || (
        <>
          {metrics.length > 0 && <Stats values={metrics} />}
          <Grid
            rows={rows}
            k={k === 'folio' ? null : k}
            name={k === 'folio' ? 'Folios' : def?.title}
            detail={k === 'folio' ? (x) => open({ type: 'detail', x }) : undefined}
            cols={k === 'folio' ? ['name', 'id', 'kind', 'status', 'paid', 'balance'] : undefined}
            extra={extra}
          >
            {k === 'booking' && (
              <select className="compact" value={scope} onChange={(e) => S(e.target.value)}>
                <option value="">All stays</option>
                {['Arrivals', 'Departures', 'In house'].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            )}
          </Grid>
        </>
      )}
    </>
  )
}
