'use client'
import React, { useState } from 'react'
import {
  BedDouble,
  LogIn,
  LogOut,
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  ArrowRight,
  ChevronRight,
  Ellipsis,
  CalendarDays,
  DoorOpen,
  Users,
  TrendingUp,
  TrendingDown,
  ChartNoAxesCombined,
} from 'lucide-react'
import { useHotel, Badge, Name, Empty } from './ui'
import {
  one,
  list,
  dateText,
  days,
  plus,
  iso,
  roomState,
  active,
  ready,
  paid,
  due,
  round,
  sum,
  money,
  allowed,
} from '../hotel/model'
import { write } from '../hotel/domain'
function curve(v, w, h, max, offset = 0) {
  let p = v.map((n, i) => [(w * i) / (v.length - 1), offset + h - (h * n) / max]),
    t = p.map(([x, y], i) =>
      i === 0
        ? p[1][1] - y
        : i === p.length - 1
          ? y - p[i - 1][1]
          : (y - p[i - 1][1]) * (p[i + 1][1] - y) < 0
            ? 0
            : (p[i + 1][1] - p[i - 1][1]) * 0.5,
    )
  return p.reduce(
    (s, [x, y], i) =>
      i
        ? s +
          ' C ' +
          (p[i - 1][0] + (x - p[i - 1][0]) * 0.4) +
          ',' +
          (p[i - 1][1] + t[i - 1] * 0.4) +
          ' ' +
          (x - (x - p[i - 1][0]) * 0.4) +
          ',' +
          (y - t[i] * 0.4) +
          ' ' +
          x +
          ',' +
          y
        : 'M' + x + ',' + y,
    '',
  )
}
function Spark({ items, color, id }) {
  const min = Math.min(...items),
    b = items.map((x) => x - min + 1),
    line = curve(b, 96, 28, Math.max(...b), 3)
  return (
    <svg className="spark" viewBox="0 0 96 40" preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor={color} stopOpacity=".2" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={line + ' L96 40 H0Z'} fill={'url(#' + id + ')'} />
      <path d={line} strokeWidth="2.2" stroke={color} fill="none" strokeLinecap="round" />
    </svg>
  )
}
function Change({ n, unit = '%', base = '' }) {
  return (
    <span className="change">
      <span className={n >= 0 ? 'up' : 'down'}>
        {n >= 0 ? <TrendingUp /> : <TrendingDown />}
        {Math.abs(n)}
        {unit}
      </span>
      {base}
    </span>
  )
}
export const colors = ['#127863', '#75b7f7', '#edb556', '#ac91df', '#d7dfe2']
export const states = ['Occupied', 'Available', 'Reserved', 'Housekeeping', 'Out of service']
function RoomChart() {
  const { d, go } = useHotel(),
    r = list(d, 'rooms'),
    total = r.length,
    counts = states.map((s) => r.filter((x) => roomState(d, x) === s).length)
  let acc = 0
  return (
    <section className="card panel roompanel">
      <div className="row">
        <h3>Room status</h3>
        <button className="textlink" onClick={() => go('board')}>
          View board <ChevronRight />
        </button>
      </div>
      <div className="roomgraph">
        <div className="ring">
          <svg viewBox="0 0 160 160" role="img" aria-label="Room status distribution">
            {counts.map((n, i) => {
              let length = (n / Math.max(1, total)) * 100,
                start = acc
              acc += length
              return n ? (
                <circle
                  key={i}
                  cx="80"
                  cy="80"
                  r="68"
                  pathLength="100"
                  stroke={colors[i]}
                  strokeWidth="18"
                  fill="none"
                  strokeDasharray={Math.max(0.2, length - 0.65) + ' 100'}
                  strokeDashoffset={-start}
                  transform="rotate(-90 80 80)"
                />
              ) : null
            })}
          </svg>
          <div>
            <strong>{total}</strong>
            <small>Total rooms</small>
          </div>
        </div>
        <div className="legend">
          {states.map((s, i) => (
            <button key={s} className="row" onClick={() => go('board', 'rooms', s)}>
              <span>
                <i style={{ background: colors[i] }} />
                {s}
              </span>
              <b>{counts[i]}</b>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
export function Revenue() {
  let { d } = useHotel(),
    [period, set] = useState(7),
    [hover, H] = useState(null),
    day = d.hotel[0].day
  const revenue = (date) =>
    list(d, 'night').find((x) => x.date === date)?.revenue ??
    sum(list(d, 'charges').filter((x) => x.date === date && x.department !== 'Transfer')) +
      sum(
        list(d, 'events').filter((e) => e.status === 'Completed' && e.end.slice(0, 10) === date),
        'amount',
      )
  let dates = Array.from({ length: period }, (_, i) => plus(day, i - period)),
    cur = dates.map(revenue),
    prev = dates.map((v) => revenue(plus(v, -period))),
    a = sum(cur, (x) => x),
    b = sum(prev, (x) => x),
    max = Math.max(4, Math.ceil(Math.max(...cur, ...prev) / 10000) * 10000),
    ticks = 4
  return (
    <section className="card panel revenue">
      <div className="row">
        <h3>Revenue overview</h3>
        <select
          className="compact"
          aria-label="Revenue period"
          value={period}
          onChange={(e) => {
            set(+e.target.value)
            H(null)
          }}
        >
          {[7, 14, 30].map((n) => (
            <option value={n} key={n}>
              Last {n} days
            </option>
          ))}
        </select>
      </div>
      <div className="total flex">
        <strong>{money(a)}</strong>
        {b > 0 && <Change n={Number(((100 * (a - b)) / b).toFixed(1))} />}
      </div>
      <div className="plot">
        {Array.from({ length: ticks + 1 }, (_, i) => (
          <div className="axis" key={i} style={{ top: (i * 100) / ticks + '%' }}>
            <span>
              {i === ticks
                ? '0'
                : max < 1000
                  ? max * (1 - i / ticks)
                  : round((max * (1 - i / ticks)) / 1000) + 'k'}
            </span>
          </div>
        ))}
        <svg
          preserveAspectRatio="none"
          viewBox="0 0 560 154"
          className="chartsvg"
          role="img"
          aria-label="Daily revenue comparison"
        >
          <defs>
            <linearGradient id="revfill" x1="0" x2="0" y1="0" y2="1">
              <stop stopColor="#42bfa0" stopOpacity=".28" />
              <stop offset="1" stopColor="#42bfa0" stopOpacity=".02" />
            </linearGradient>
          </defs>
          <path d={curve(cur, 560, 154, max) + ' L560 154 H0Z'} fill="url(#revfill)" />
          <path
            d={curve(prev, 560, 154, max)}
            strokeWidth="2.1"
            strokeDasharray="5 6"
            stroke="#a7b7c6"
            vectorEffect="non-scaling-stroke"
            fill="none"
          />
          <path
            d={curve(cur, 560, 154, max)}
            strokeWidth="2.75"
            stroke="#11816a"
            vectorEffect="non-scaling-stroke"
            fill="none"
            strokeLinecap="round"
          />
        </svg>
        {dates.map((date, i) => (
          <div
            key={i}
            className="hit"
            style={{ left: (i * 100) / (period - 1) + '%', width: 100 / (period - 1) + '%' }}
            onMouseEnter={() => H(i)}
            onMouseLeave={() => H(null)}
            onClick={() => H(hover === i ? null : i)}
          >
            {(period === 7 || i % Math.ceil(period / 6) === 0) && <small>{dateText(date)}</small>}
            {hover === i && (
              <>
                <div className="guide" />
                <span className="marker" style={{ top: 100 - (100 * cur[i]) / max + '%' }} />
                <div
                  className="tip"
                  style={{
                    left: i > period * 0.6 ? 'auto' : '50%',
                    right: i > period * 0.6 ? '50%' : 'auto',
                  }}
                >
                  {dateText(date)}
                  <br />
                  {money(cur[i])}
                </div>
              </>
            )}
          </div>
        ))}
      </div>
      <div className="flex chartkey">
        <span>This period</span>
        <span>Previous period</span>
      </div>
    </section>
  )
}
export function Activity() {
  let { d, go, open, u, h } = useHotel(),
    [tab, set] = useState(0),
    b = list(d, 'booking'),
    sets = [
      b.filter((x) => x.arrival === h.day && active(x) && x.status !== 'In house'),
      b.filter((x) => x.departure === h.day && x.status === 'In house'),
      b.filter((x) => x.status === 'In house'),
    ],
    rows = sets[tab]
  return (
    <div className="card activity">
      <div className="row">
        <h3>Today’s activity</h3>
        <button
          className="textlink"
          onClick={() => go('stays', 'booking', ['Arrivals', 'Departures', 'In house'][tab])}
        >
          View all <ChevronRight />
        </button>
      </div>
      <div className="tabs">
        {['Arrivals', 'Departures', 'In-house'].map((t, i) => (
          <button key={t} className={tab === i ? 'chosen' : ''} onClick={() => set(i)}>
            {t}
            <span>{sets[i].length}</span>
          </button>
        ))}
      </div>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {['Guest', 'Room', 'Check-in', 'Check-out', 'Payment', 'Status', ''].map((t) => (
                <th key={t}>{t}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 6).map((x) => {
              let r = one(d, 'rooms', x.room)
              return (
                <tr className="clickable" key={x.id} onClick={() => open({ type: 'detail', x })}>
                  <td>
                    <Name x={x} />
                  </td>
                  <td>
                    <b>{r?.name}</b>
                    <small className="block">{one(d, 'types', r?.type)?.name}</small>
                  </td>
                  <td>{dateText(x.arrival)}</td>
                  <td>{dateText(x.departure)}</td>
                  <td>
                    {allowed(u, 'money')
                      ? due(d, x) <= 0
                        ? 'Paid'
                        : paid(d, x.id)
                          ? 'Deposit paid'
                          : 'Unpaid'
                      : '—'}
                  </td>
                  <td>
                    <Badge v={x.status} />
                  </td>
                  <td className="actions">
                    {write(u, 'booking') && tab !== 2 && x.status !== 'Pending' ? (
                      <button
                        className="secondary small"
                        onClick={(e) => {
                          e.stopPropagation()
                          open({ type: 'action', action: tab ? 'checkOut' : 'checkIn', x })
                        }}
                      >
                        Check {tab ? 'out' : 'in'}
                      </button>
                    ) : (
                      <ChevronRight size={18} />
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {!rows.length && <Empty>No {['arrivals', 'departures', 'in-house stays'][tab]} today</Empty>}
    </div>
  )
}
export default function Dashboard() {
  const { d, u, h, open, go } = useHotel(),
    day = h.day,
    rooms = list(d, 'rooms'),
    b = list(d, 'booking'),
    house = b.filter((x) => x.status === 'In house'),
    sell = rooms.filter(ready).length
  let dates = Array.from({ length: 12 }, (_, i) => plus(day, i - 11))
  let occupied = dates.map((t) =>
    t === day
      ? house.length
      : b.filter((x) => !['Cancelled', 'No-show'].includes(x.status) && x.arrival <= t && x.departure > t)
          .length,
  )
  let arr = dates.map(
      (t) => b.filter((x) => x.arrival === t && !['Cancelled', 'No-show'].includes(x.status)).length,
    ),
    dep = dates.map(
      (t) => b.filter((x) => x.departure === t && !['Cancelled', 'No-show'].includes(x.status)).length,
    ),
    rev = dates.map((t) =>
      sum(list(d, 'charges').filter((x) => x.date === plus(t, -1) && x.department !== 'Transfer')),
    )
  const history = dates.map((t) => list(d, 'night').find((x) => x.date === t))
  history.forEach((item, i) => {
    if (item) {
      occupied[i] = item.occupied
      arr[i] = item.arrivals ?? arr[i]
      dep[i] = item.departures ?? dep[i]
    }
  })
  let stats = [
    [
      'Occupancy',
      BedDouble,
      round((100 * house.length) / (sell || 1)).toFixed(1) + '%',
      occupied,
      '#15836d',
      '#dff4ed',
      () => go('board'),
    ],
    ['Arrivals', LogIn, arr.at(-1), arr, '#4b8ce5', '#e5f0ff', () => go('stays', 'booking', 'Arrivals')],
    ['Departures', LogOut, dep.at(-1), dep, '#e49b37', '#fff1dc', () => go('stays', 'booking', 'Departures')],
    [
      'Room guests',
      Users,
      sum(house, (x) => Number(x.adults) + Number(x.children || 0)),
      dates.map((t) =>
        sum(
          b.filter((y) => y.arrival <= t && y.departure > t),
          (x) => Number(x.adults) + Number(x.children || 0),
        ),
      ),
      '#9368dc',
      '#f1eaff',
      () => go('stays', 'booking', 'In house'),
    ],
  ]
  stats[3][0] = 'In-house guests'
  history.forEach((item, i) => {
    if (item?.guests) stats[3][3][i] = item.guests
  })
  stats[3][3][11] = stats[3][2]
  return (
    <>
      <div className="heading row">
        <div>
          <h1>Hotel overview</h1>
          <p>
            {new Date(day + 'T12:00Z').toLocaleDateString('en-GB', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
              timeZone: 'UTC',
            })}
          </p>
        </div>
        <div className="flex">
          {allowed(u, 'board') && (
            <button className="secondary" onClick={() => go('board')}>
              <BedDouble /> Room board
            </button>
          )}
          {write(u, 'booking') && (
            <button className="primary" onClick={() => open({ type: 'form', kind: 'booking' })}>
              <span className="plus">+</span>New reservation
            </button>
          )}
        </div>
      </div>
      {allowed(u, 'stays') && (
        <div className="kpis">
          {stats.map(([label, Icon, n, trend, color, tint, click], i) => {
            let diff = trend.at(-1) - trend.at(-2)
            return (
              <button key={label} className="card kpi" onClick={click}>
                <div className="flex">
                  <span className="kpiicon" style={{ background: tint, color }}>
                    <Icon />
                  </span>
                  {label}
                </div>
                <strong>{n}</strong>
                <Spark items={trend} color={color} id={'spark' + i} />
                <Change
                  n={i === 0 ? Number(((diff * 100) / (sell || 1)).toFixed(1)) : diff}
                  unit={i === 0 ? ' pp' : ''}
                  base="vs yesterday"
                />
              </button>
            )
          })}
        </div>
      )}
      <div className="chartrow">
        {allowed(u, 'money') && <Revenue />}
        {allowed(u, 'board') && <RoomChart />}
      </div>
      {allowed(u, 'stays') && <Activity />}
    </>
  )
}
