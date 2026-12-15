'use client'
import React, { useState } from 'react'
import { Grid, Stats, useHotel, display, Empty, Downloads } from './ui'
import {
  schema,
  allowed,
  round,
  days,
  plus,
  list,
  one,
  active,
  paid,
  due,
  folios,
  label,
  money,
  title,
  sum,
  ready,
  roomState,
  depreciation,
} from '../hotel/model'
import { expected } from '../hotel/domain'

const flat = (rows, key) => [...new Set(rows.map(key).filter(Boolean))].sort()
const group = (rows, key, measure = 'amount', name = 'Group') =>
  flat(rows, key).map((t) => {
    let a = rows.filter((r) => key(r) === t)
    return { [name]: t, Records: a.length, ...(measure ? { Total: sum(a, measure) } : {}) }
  })
function catalogue(d, u, f) {
  const result = {},
    h = d.hotel[0],
    day = h.day
  let within = (t) => (!f.from || t >= f.from) && (!f.to || t <= f.to)
  const accept = (x) =>
    (!f.branch || h.branch === f.branch) &&
    (!f.department || x.department === f.department) &&
    (!f.outlet || x.outlet === f.outlet) &&
    (!f.category ||
      one(d, 'types', one(d, 'rooms', x.room || one(d, 'booking', x.target)?.room || x.id)?.type)?.id ===
        f.category)
  const all = (k) => list(d, k).filter(accept),
    range = (k, t = 'date') => all(k).filter((x) => within(x[t]?.slice(0, 10)))
  function add(name, rows, k, keys) {
    result[name] = () =>
      k
        ? rows.map((x) =>
            Object.fromEntries(
              (keys ? keys.split(' ') : schema[k].columns).map((p) => [title(p), display(d, k, x, p, true)]),
            ),
          )
        : rows
  }
  const files = (k, name, keys) => add(name, range(k), k, keys)
  let b = all('booking'),
    valid = b.filter((x) => !['No-show', 'Cancelled'].includes(x.status)),
    house = b.filter((x) => x.status === 'In house'),
    r = all('rooms'),
    sell = r.filter(ready).length
  if (allowed(u, 'stays')) {
    add(
      'Arrivals',
      valid.filter((x) => within(x.arrival)),
      'booking',
      'id name room arrival arrivalTime status',
    )
    add(
      'Departures',
      valid.filter((x) => within(x.departure)),
      'booking',
      'id name room departure status',
    )
    add('In-house guests', house, 'booking', 'id name room adults children arrival departure')
    add(
      'Reservation register',
      range('booking'),
      'booking',
      'id name room source group company arrival departure total status',
    )
    add(
      'Cancellations and no-shows',
      b.filter((x) => !active(x) && x.status !== 'Checked out' && within(x.arrival)),
      'booking',
      'id name arrival original total status reason',
    )
    add(
      'Booking pace',
      group(range('booking'), (x) => x.date, 'total', 'Booked on'),
    )
    add(
      'Booking sources',
      group(range('booking'), (x) => x.source, 'total', 'Source'),
    )
    add(
      'Campaign codes',
      group(range('booking'), (x) => x.promo, 'total', 'Code'),
    )
  }
  if (allowed(u, 'board'))
    add(
      'Room status',
      r.map((x) => ({ ...x, status: roomState(d, x) })),
      'rooms',
    )
  if (allowed(u, 'money')) {
    let charges = range('charges').filter((x) => x.department !== 'Transfer'),
      payments = range('payments'),
      sales = range('events', 'end').filter((x) => x.status === 'Completed'),
      collected = payments.filter((x) => ['Paid', 'Reconciled', 'Refunded'].includes(x.status))
    let dates = flat(
      [...charges, ...sales.map((x) => ({ date: x.end.slice(0, 10) })), ...collected],
      (x) => x.date,
    )
    add(
      'Daily revenue',
      dates.map((date) => {
        let entries = charges.filter((c) => c.date === date),
          rooms = entries.filter((c) => c.nightly),
          roomRev = sum(rooms),
          venue = sum(sales.filter((e) => e.end.startsWith(date)))
        return {
          Date: date,
          Rooms: roomRev,
          Services: sum(entries) - roomRev,
          Events: venue,
          Revenue: round(sum(entries) + venue),
          Collected: sum(collected.filter((p) => p.date === date)),
          ADR: round(roomRev / (rooms.length || 1)),
          RevPAR: sell ? round(roomRev / sell) : '—',
        }
      }),
    )
    add(
      'Revenue by department',
      group(
        [...charges, ...sales.map((x) => ({ ...x, department: 'Events' }))],
        (x) => x.department,
        'amount',
        'Department',
      ),
    )
    add(
      'Payment methods',
      group(collected, (x) => x.method, 'amount', 'Method'),
    )
    files(
      'payments',
      'Reconciliation',
      'id target date method provider reference amount taxIncluded status by',
    )
    add(
      'Outstanding balances',
      folios(d)
        .filter((x) => accept(x) && due(d, x) !== 0)
        .map((x) => ({
          Account: x.name,
          Type: x.kind,
          Reference: x.id,
          Paid: paid(d, x.id),
          Balance: due(d, x),
        })),
    )
    files('adjustments', 'Refunds and discounts')
    add(
      'Cashier closures',
      range('shifts').map((s) => ({ ...s, expected: expected(d, s) })),
      'shifts',
    )
    add(
      'Taxes and service charges',
      charges.filter((x) => x.nightly || x.tax || x.levy),
      'charges',
      'date target amount tax levy service',
    )
    files('night', 'Night audit summaries')
  }
  if (allowed(u, 'ledger')) {
    const journal = range('journal').filter((x) => x.status === 'Posted')
    add(
      'Trial balance',
      list(d, 'accounts').map((x) => {
        let debit = sum(journal.filter((j) => j.debit === x.id)),
          credit = sum(journal.filter((j) => j.credit === x.id))
        return {
          Code: x.code,
          Account: x.name,
          Class: x.category,
          Debit: debit,
          Credit: credit,
          Balance: round(debit - credit),
        }
      }),
    )
    add(
      'Income and expenses',
      list(d, 'accounts')
        .filter((a) => ['Income', 'Expense'].includes(a.category))
        .map((x) => ({
          Account: x.name,
          Class: x.category,
          Contribution: sum(journal, (j) =>
            j.credit === x.id ? j.amount : j.debit === x.id ? -j.amount : 0,
          ),
        })),
    )
    files('journal', 'Journal entries')
    files('bills', 'Supplier invoices')
    files('bank', 'Bank matching')
    files('taxes', 'Tax returns')
  }
  if (allowed(u, 'assets')) {
    const items = all('assets')
    add(
      'Fixed asset register',
      items.map((x) => ({ ...x, netBook: depreciation(x, f.to || day) })),
      'assets',
      'id tag name category department location custodian acquired cost netBook condition status',
    )
    for (let key of ['location', 'department', 'custodian'])
      add(
        'Assets by ' + key,
        group(items, (x) => x[key], 'cost', title(key)),
      )
    add('Asset additions', range('assets', 'acquired'), 'assets')
    add(
      'Warranty expiry',
      items.filter((x) => x.warranty && x.warranty <= plus(day, 60)),
      'assets',
      'tag name warranty custodian status',
    )
    add(
      'Damaged and missing assets',
      items.filter((x) => !['Good', 'Fair'].includes(x.condition)),
      'assets',
    )
    files('checks', 'Physical verification')
    files('transfers', 'Transfers and disposals')
  }
  if (allowed(u, 'engineering')) {
    let work = range('work')
    add(
      'Costs and downtime',
      work.map((x) => ({ ...x, cost: sum([x.labour || 0, x.parts || 0, x.external || 0], (v) => v) })),
      'work',
      'id name asset location labour parts external cost downtime status',
    )
    add(
      'Work order backlog',
      all('work').filter((x) => x.status !== 'Completed'),
      'work',
    )
    add('Preventive maintenance', all('schedules'), 'schedules')
    add(
      'Recurring faults',
      group(work, (x) => x.name, null, 'Fault').filter((x) => x.Records > 1),
    )
    files('meters', 'Utility consumption', 'date name category unit reading refuelled usage cost status')
  }
  if (allowed(u, 'stock')) {
    let items = all('items'),
      moves = range('moves')
    add(
      'Stock valuation',
      items.map((x) => ({ ...x, value: round(x.quantity * x.cost) })),
      'items',
      'id name category location unit quantity cost value',
    )
    add(
      'Low stock',
      items.filter((x) => x.quantity <= x.reorder),
      'items',
      'name quantity reorder unit location',
    )
    add(
      'Expiry risks',
      items.filter((x) => x.expiry && x.expiry <= plus(day, 30)),
      'items',
      'name location batch expiry quantity',
    )
    files(
      'moves',
      'Stock movements',
      'date item action quantity stockBefore stockAfter department reason status',
    )
    add(
      'Stock variances and wastage',
      moves.filter((x) => ['Count', 'Adjustment', 'Wastage', 'Write-off'].includes(x.action)),
      'moves',
    )
    add(
      'Recipe consumption',
      moves.filter((x) => x.reason?.startsWith('POS-')),
      'moves',
    )
    files(
      'procurement',
      'Purchasing',
      'date id supplier item po priority quantity received cost amount status',
    )
    add(
      'Open purchase orders',
      all('procurement').filter((x) => ['Ordered', 'Part received'].includes(x.status)),
      'procurement',
    )
    add(
      'Supplier spend',
      group(
        range('procurement').filter((x) => x.received),
        (x) => label(one(d, 'suppliers', x.supplier)),
        (x) => x.received * x.cost,
        'Supplier',
      ),
    )
    add(
      'Receipt prices',
      moves.filter((x) => x.action === 'Receipt'),
      'moves',
      'date item quantity cost reason',
    )
  }
  if (allowed(u, 'cleaning')) {
    files('tasks', 'Cleaning and inspections', 'date room category assigned due completed status')
    files(
      'laundry',
      'Linen losses and turnaround',
      'date linen action quantity location returned turnaround status',
    )
    add('Linen balances', all('linen'), 'linen')
    files('lost', 'Lost and found')
  }
  if (allowed(u, 'dining')) {
    let a = range('orders').filter((o) => ['Posted', 'Paid'].includes(o.status))
    for (let key of ['outlet', 'cashier', 'method', 'shift', 'date'])
      add(
        'Sales by ' + key,
        group(a, (x) => x[key] || 'Unassigned', 'amount', title(key)),
      )
    add(
      'Sales by menu item',
      group(
        a.flatMap((x) => x.lines),
        (x) => x.name,
        'amount',
        'Menu item',
      ),
    )
    files('orders', 'Restaurant tickets')
  }
  if (allowed(u, 'people')) {
    let r = range('requests')
    add(
      'Guest service and feedback',
      r.map((x) => ({ ...x, daysOpen: days(x.date, x.completed || day) })),
      'requests',
      'category department assigned status rating daysOpen notes response',
    )
    add(
      'Repeat guests',
      group(
        valid.filter((x) => ['In house', 'Checked out'].includes(x.status)),
        (x) => x.guest,
        null,
        'Guest ID',
      ).filter((x) => x.Records > 1),
    )
    files('loyalty', 'Loyalty activity')
  }
  if (allowed(u, 'events')) {
    add(
      'Event profitability',
      range('events', 'start').map((e) => ({
        Event: e.name,
        Booked: e.start,
        Venue: label(one(d, 'venues', e.venue)),
        Revenue: e.amount,
        Costs: e.cost || 0,
        Margin: round(e.amount - (e.cost || 0)),
        Balance: due(d, e),
        Status: e.status,
      })),
    )
    add(
      'Venue hours',
      group(
        range('events', 'start').filter((e) => ['Confirmed', 'Completed'].includes(e.status)),
        (e) => label(one(d, 'venues', e.venue)),
        (e) => (Date.parse(e.end) - Date.parse(e.start)) / 3600000,
        'Venue',
      ),
    )
  }
  if (allowed(u, 'sales')) {
    add(
      'Corporate production',
      all('companies').map((c) => {
        let a = valid.filter((x) => x.company === c.id && within(x.arrival))
        return {
          Client: c.name,
          Commitment: c.commitment,
          Nights: sum(a, (x) => days(x.arrival, x.departure)),
          Booked: sum(a, 'total'),
          Balance: due(d, c),
        }
      }),
    )
    files('leads', 'Sales pipeline')
  }
  if (allowed(u, 'workforce')) {
    add('Attendance', range('attendance', 'start'), 'attendance')
    add('Rosters', range('roster', 'start'), 'roster')
    files('leave', 'Leave requests')
    files('training', 'Training and certifications')
    files(
      'payroll',
      'Payroll register',
      'employee period base allowance overtime gross pension employer relief tax deductions net status',
    )
    add(
      'Approved payroll instructions',
      range('payroll')
        .filter((x) => x.status === 'Approved')
        .map((x) => ({
          Reference: x.id,
          Period: x.period,
          Employee: label(one(d, 'staff', x.employee)),
          Beneficiary: one(d, 'staff', x.employee)?.bankRef,
          Amount: x.net,
        })),
    )
  }
  if (allowed(u, 'security')) {
    let a = range('incidents', 'occurred')
    add(
      'Incident trends',
      group(a, (x) => x.category, null, 'Category'),
    )
    add(
      'Open investigations',
      a.filter((x) => x.status !== 'Closed'),
      'incidents',
      'occurred name category severity assigned due resolution status',
    )
    files('visitors', 'Visitor log')
    files('patrols', 'Patrols and handovers')
  }
  if (allowed(u, 'approvals'))
    files(
      'approvals',
      'Approval decisions',
      'date target action by amount reason approver decisionReason status',
    )
  return result
}
export default function Reports() {
  const { d, u, h } = useHotel(),
    [f, F] = useState({ from: plus(h.day, -30), to: h.day }),
    [name, S] = useState(allowed(u, 'money') ? 'Daily revenue' : '')
  let reports = catalogue(d, u, f),
    keys = Object.keys(reports),
    key = reports[name] ? name : keys[0],
    rows = reports[key]?.() || []
  const filter = (key, val) => F({ ...f, [key]: val })
  const all = Object.values(d).flat(),
    nights = list(d, 'charges').filter(
      (x) =>
        x.nightly &&
        x.date >= f.from &&
        x.date <= f.to &&
        (!f.category || one(d, 'rooms', x.room || one(d, 'booking', x.target)?.room)?.type === f.category),
    ),
    occupied = list(d, 'booking').filter((x) => x.status === 'In house').length,
    rooms = list(d, 'rooms').filter(ready).length
  const metrics =
    allowed(u, 'money') && rooms
      ? [
          ['Live occupancy', round((occupied * 100) / rooms) + '%'],
          ['Posted room revenue', money(sum(nights))],
          ['ADR', money(round(sum(nights) / (nights.length || 1)))],
          ['RevPAR', money(round(sum(nights) / (rooms * Math.max(1, days(f.from, f.to) + 1))))],
        ]
      : []
  if (!key) return <Empty>No authorised reports</Empty>
  return (
    <div className="stack">
      <div className="card panel stack">
        <div className="reportfilter">
          <label>
            Report · {keys.length} available
            <select value={key} onChange={(e) => S(e.target.value)}>
              {keys.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          {['from', 'to'].map((k) => (
            <label key={k}>
              {title(k)}
              <input type="date" value={f[k]} required onChange={(e) => filter(k, e.target.value)} />
            </label>
          ))}
        </div>
        <div className="flex wrap">
          {Object.entries({
            branch: [h.branch],
            department: flat(all, (x) => x.department),
            outlet: flat(all, (x) => x.outlet),
            category: d.types || [],
          }).map(
            ([k, a]) =>
              a.length > 0 && (
                <select
                  key={k}
                  aria-label={k}
                  className="compact"
                  value={f[k] || ''}
                  onChange={(e) => filter(k, e.target.value)}
                >
                  <option value="">
                    All {k === 'category' ? 'room types' : k === 'branch' ? 'branches' : k + 's'}
                  </option>
                  {a.map((v) => (
                    <option key={v.id || v} value={v.id || v}>
                      {v.name || v}
                    </option>
                  ))}
                </select>
              ),
          )}
          <button className="textlink" onClick={() => F({ from: plus(h.day, -30), to: h.day })}>
            Reset
          </button>
        </div>
        <small>
          Balances and registers show the current position. Dates apply to activity reports. Financial totals
          are in GHS.
        </small>
      </div>
      {f.to < f.from ? (
        <div className="callout">Choose a valid date range.</div>
      ) : (
        <>
          {!!metrics.length && <Stats values={metrics} />}
          <h3>{key}</h3>
          <Grid key={key} rows={rows} name={key} />
        </>
      )}
    </div>
  )
}
