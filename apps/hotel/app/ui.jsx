'use client'
import React, { useState, useEffect, useContext, createContext, useRef } from 'react'
import {
  X,
  Search,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Check,
  Plus,
  Download,
  FileSpreadsheet,
  FileText,
  MoreHorizontal,
  Inbox,
  ArrowUpDown,
  Printer,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
} from 'lucide-react'
import {
  groups,
  schema,
  fields,
  one,
  list,
  allowed,
  areaOf,
  folios,
  title,
  label,
  round,
  sum,
  days,
  iso,
  money,
  dateText,
  due,
  paid,
} from '../hotel/model'
export const C = createContext(null),
  useHotel = () => useContext(C)
export const initials = (n) =>
  (n || '?')
    .split(' ')
    .filter(Boolean)
    .map((x) => x[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
export function Logo() {
  const ctx = useHotel()
  return (
    <span className="logo">
      <svg width="33" height="34" viewBox="0 0 34 34" aria-hidden>
        <g fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" strokeLinecap="round">
          <path d="M3 31V16a14 14 0 0 1 28 0v15M17 31V17M17 17Q10 15 6 22Q8 12 17 17Q24 12 28 22Q24 15 17 17M17 17Q12 10 8 12Q13 7 17 17Q21 7 26 12Q21 10 17 17M17 17Q14 11 17 6Q20 11 17 17M9 31H25" />
        </g>
      </svg>
      <span>{ctx?.h?.name?.replace(/ Hotel$/, '') || 'Revolt-X Hotel'}</span>
    </span>
  )
}
export function Avatar({ name }) {
  return <span className={'avatar av' + ((name || 'A').charCodeAt(0) % 5)}>{initials(name)}</span>
}
export function Badge({ v }) {
  return (
    <span
      className={
        'badge ' +
        (/^(Confirmed|Ready|Active|Paid|Released|Available|Completed|Good|Resolved|Reconciled|Approved|Posted|Inspected|Delivered|In service|Received|Normal|Matched|Standard)$/.test(
          v,
        )
          ? 'green'
          : /^(Pending|Dirty|Assigned|Hold|Housekeeping|Due|Preparing|Open|In progress|Queued|Inspection|Low stock|Return|Part received)$/.test(
                v,
              )
            ? 'orange'
            : /^(High|Critical|Out of order|Out of service|Rejected|Incident|Urgent|No-show|Cancelled|Missing|Damaged|Failed|Exception|Expired|Overdue)$/.test(
                  v,
                )
              ? 'red'
              : /^(In house|Occupied|VIP|Sent|Accepted|Ordered|Gold|Reserved|Cleaning)$/.test(v)
                ? 'blue'
                : '')
      }
    >
      {v || '—'}
    </span>
  )
}
export function Modal({ header, sub, children, close, wide, footer }) {
  const ref = useRef(null)
  useEffect(() => {
    let previous = document.activeElement,
      el = ref.current
    el?.focus()
    function key(e) {
      if (e.key === 'Escape') {
        e.preventDefault()
        close()
      }
      if (e.key === 'Tab') {
        let a = el?.querySelectorAll('input:not([disabled]),button:not([disabled]),select,textarea,a[href]')
        if (!a?.length) return
        if (e.shiftKey && document.activeElement === a[0]) {
          a[a.length - 1].focus()
          e.preventDefault()
        } else if (!e.shiftKey && document.activeElement === a[a.length - 1]) {
          a[0].focus()
          e.preventDefault()
        }
      }
    }
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('keydown', key)
      previous?.focus?.()
    }
  }, [header])
  return (
    <div
      className="shade"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <section
        className={'modal ' + (wide ? 'wide' : '')}
        ref={ref}
        tabIndex="-1"
        role="dialog"
        aria-modal="true"
        aria-label={header}
      >
        <div className="modal-head row">
          <div>
            <h2>{header}</h2>
            {sub && <small>{sub}</small>}
          </div>
          <button className="icon" onClick={close} aria-label="Close">
            <X />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot row end">{footer}</div>}
      </section>
    </div>
  )
}
import { choicesFor } from '../hotel/commerce.js'
export function Field({ f, v, set, options, disabled }) {
  const { d } = useHotel(),
    { key, type, req, label: name, link, choices } = f
  const listId = React.useId()
  const hints = ['assigned', 'reportedBy', 'custodian', 'host', 'officer'].includes(key)
    ? [
        ...new Set([
          ...(d.hotel?.[0]?.options?.assignee || []),
          ...list(d, 'staff')
            .filter((x) => x.status === 'Active')
            .map((x) => x.name),
          ...list(d, 'members')
            .filter((x) => x.status === 'Active')
            .map((x) => x.name),
        ]),
      ]
    : key === 'location'
      ? d.hotel?.[0]?.options?.location
      : key === 'features'
        ? d.hotel?.[0]?.options?.roomFeatures
        : null
  const val = v[key] ?? '',
    input = { name: key, required: req, disabled, value: val, onChange: (e) => set(key, e.target.value) }
  let items = options || choicesFor(d, f) || (link && (link === 'folio' ? folios(d) : list(d, link)))
  if (!options && !link && Array.isArray(items) && val && !items.includes(val)) items = [...items, val]
  const number = ['int', 'num', 'signed', 'rating', 'percent'].includes(type)
  if (type === 'areas')
    return (
      <div className="checks full">
        {Object.entries(groups).map(([k, [t]]) => (
          <label key={k}>
            <input
              type="checkbox"
              checked={val.split(' ').includes(k)}
              onChange={(e) =>
                set(
                  key,
                  (e.target.checked ? [...val.split(' '), k] : val.split(' ').filter((a) => a !== k))
                    .filter(Boolean)
                    .join(' '),
                )
              }
            />
            {t}
          </label>
        ))}
      </div>
    )
  return (
    <label className={type === 'long' ? 'full' : ''}>
      <span>
        {name}
        {req && <i> *</i>}
      </span>
      {items ? (
        <select {...input}>
          <option value="">{req ? 'Select…' : link === 'rates' ? 'Standard rate' : 'None'}</option>
          {items.map((o) => {
            let id = typeof o === 'string' ? o : o.id
            return (
              <option value={id} key={id}>
                {typeof o === 'string'
                  ? o
                  : o.option ||
                    (o.kind === 'booking' ? o.id + ' · ' : o.kind === 'rooms' ? 'Room ' : '') +
                      label(o) +
                      (o.kind === 'rooms' ? ' · ' + label(one(d, 'types', o.type)) : '') +
                      (o.kind === 'items' ? ' · ' + o.location : '') +
                      (o.kind === 'payments' ? ' · ' + o.reference + ' · ' + money(o.amount) : '')}
              </option>
            )
          })}
        </select>
      ) : type === 'long' ? (
        <textarea rows={3} {...input} />
      ) : (
        <>
          <input
            {...input}
            list={hints?.length ? listId : undefined}
            type={number ? 'number' : type}
            min={number && type !== 'signed' ? (type === 'rating' ? 1 : 0) : undefined}
            step={number ? (['int', 'rating'].includes(type) ? 1 : '0.01') : undefined}
            max={type === 'rating' ? 5 : type === 'percent' ? 100 : undefined}
            placeholder={
              key === 'reference'
                ? 'Bank or provider reference'
                : key === 'registration'
                  ? 'Passport ••1234'
                  : key === 'identity'
                    ? 'Masked reference only'
                    : undefined
            }
          />
          {!!hints?.length && (
            <datalist id={listId}>
              {hints.map((x) => (
                <option value={x} key={x} />
              ))}
            </datalist>
          )}
        </>
      )}
    </label>
  )
}
export function Fields({ spec, v, set, options = {}, disabled = [] }) {
  return (
    <div className="formgrid">
      {fields(spec).map((f) => (
        <Field
          key={f.key}
          f={f}
          v={v}
          set={set}
          options={options[f.key]}
          disabled={disabled.includes(f.key)}
        />
      ))}
    </div>
  )
}
export function Empty({ children }) {
  return (
    <div className="empty">
      <Inbox size={28} />
      <div>{children || 'No records yet'}</div>
    </div>
  )
}
export function Name({ x }) {
  return (
    <div className="flex">
      <Avatar name={x.name} />
      <div>
        <b>{x.name}</b>
        <small className="block">{x.kind === 'booking' ? x.id : x.email}</small>
      </div>
    </div>
  )
}
export const monetary =
  'amount total taxIncluded collected balance salary opening closing expected cost price gross tax pension net value netBook rate debitTotal creditTotal revenue collected deposit labour external parts employer paid profit service levy'.split(
    ' ',
  )
export function display(d, k, x, key, text = false) {
  let val = x[key],
    f = fields(schema[k]?.fields).find((field) => field.key === key)
  if (val === null || val === undefined || val === '') return '—'
  if (
    key === 'paymentStatus' ||
    key === 'status' ||
    key === 'condition' ||
    key === 'priority' ||
    key === 'severity' ||
    key === 'tier'
  )
    return text ? val : <Badge v={val} />
  if (key === 'name' && ['booking', 'guests', 'staff'].includes(k) && !text) return <Name x={x} />
  if (
    key === 'room' ||
    key === 'type' ||
    key === 'guest' ||
    key === 'item' ||
    key === 'venue' ||
    key === 'asset' ||
    key === 'table' ||
    key === 'shift' ||
    key === 'employee' ||
    f?.link
  ) {
    let kind =
      f?.link ||
      {
        room: 'rooms',
        type: 'types',
        item: 'items',
        guest: 'guests',
        venue: 'venues',
        asset: 'assets',
        table: 'tables',
        shift: 'shifts',
        employee: 'staff',
      }[key]
    let obj = kind === 'folio' ? folios(d).find((p) => p.id === val) : one(d, kind, val)
    if (obj) return label(obj) + (kind === 'folio' ? ' · ' + obj.id : '')
  }
  if (monetary.includes(key) && typeof val === 'number') return text ? val : money(val)
  if (typeof val === 'object') return JSON.stringify(val)
  if (!text && typeof val === 'string' && /^\d{4}-\d\d-\d\d/.test(val))
    return dateText(val.slice(0, 10), true) + (val.length > 10 ? ' · ' + val.slice(11, 16) : '')
  return val
}
export function Downloads({ rows, name, keys }) {
  const { notify } = useHotel()
  async function file(type) {
    try {
      const { download } = await import('./exports')
      await download(type, name, rows, keys)
    } catch (e) {
      notify(e.message, true)
    }
  }
  return (
    <div className="flex tight">
      <button className="secondary small" disabled={!rows.length} onClick={() => file('xlsx')}>
        <FileSpreadsheet /> Excel
      </button>
      <button className="secondary small" disabled={!rows.length} onClick={() => file('pdf')}>
        <FileText /> PDF
      </button>
    </div>
  )
}
export function Grid({
  rows,
  cols,
  k,
  name,
  detail,
  extra,
  exportable = true,
  limit = 12,
  initial = '',
  children,
}) {
  const { d, open } = useHotel()
  const [q, Q] = useState(initial),
    [filter, F] = useState(''),
    [sort, S] = useState(['', 1]),
    [page, P] = useState(0)
  const clean = rows.filter(
    (x) =>
      (!filter || x.status === filter) &&
      (!q ||
        Object.keys(x)
          .filter((t) => !['nights', 'files'].includes(t))
          .map((t) => display(d, k, x, t, true))
          .join(' ')
          .toLowerCase()
          .includes(q.toLowerCase())),
  )
  if (sort[0])
    clean.sort(
      (a, b) =>
        String(display(d, k, a, sort[0], true)).localeCompare(
          String(display(d, k, b, sort[0], true)),
          undefined,
          { numeric: true },
        ) * sort[1],
    )
  const p = Math.min(page, Math.max(0, Math.ceil(clean.length / limit) - 1)),
    statuses = [...new Set(rows.map((x) => x.status).filter(Boolean))]
  const columns = cols || schema[k]?.columns || Object.keys(rows[0] || {})
  const click = (x) => (detail ? detail(x) : k ? open({ type: 'detail', x }) : null)
  return (
    <div className="grid-panel card">
      <div className="row toolbar">
        <div className="flex wrap">
          <div className="search">
            <Search />
            <input
              aria-label="Search records"
              placeholder={'Search ' + (name || schema[k]?.title || 'records').toLowerCase() + '…'}
              value={q}
              onChange={(e) => {
                Q(e.target.value)
                P(0)
              }}
            />
          </div>
          {statuses.length > 0 && (
            <select
              className="compact"
              value={filter}
              onChange={(e) => {
                F(e.target.value)
                P(0)
              }}
            >
              <option value="">All statuses</option>
              {statuses.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          )}
          {children}
        </div>
        {exportable && (
          <Downloads
            rows={clean.map((x) =>
              Object.fromEntries(columns.map((t) => [title(t), display(d, k, x, t, true)])),
            )}
            name={name || schema[k]?.title}
          />
        )}
      </div>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {columns.map((key) => (
                <th key={key}>
                  <button className="sort" onClick={() => S([key, sort[0] === key ? -sort[1] : 1])}>
                    {key === 'id' ? 'Reference' : title(key)}{' '}
                    {sort[0] === key ? <span>{sort[1] === 1 ? '↑' : '↓'}</span> : <ArrowUpDown />}
                  </button>
                </th>
              ))}
              {(k || detail || extra) && <th />}
            </tr>
          </thead>
          <tbody>
            {clean.slice(p * limit, p * limit + limit).map((x, i) => (
              <tr key={x.id || i} className={k || detail ? 'clickable' : ''} onClick={() => click(x)}>
                {columns.map((key) => (
                  <td key={key}>{display(d, k, x, key)}</td>
                ))}
                {(k || detail || extra) && (
                  <td className="actions" onClick={(e) => e.stopPropagation()}>
                    <div className="flex end">
                      {extra?.(x)}
                      {(k || detail) && (
                        <button className="icon" aria-label="View details" onClick={() => click(x)}>
                          <ChevronRight />
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!clean.length ? (
        <Empty>{q || filter ? 'No matching records' : 'No records yet'}</Empty>
      ) : (
        <div className="row pager">
          <small>
            {p * limit + 1}–{Math.min(clean.length, (p + 1) * limit)} of {clean.length} records
          </small>
          <div className="flex">
            <button className="icon" aria-label="Previous page" disabled={!p} onClick={() => P(p - 1)}>
              <ChevronLeft />
            </button>
            <button
              className="icon"
              aria-label="Next page"
              disabled={(p + 1) * limit >= clean.length}
              onClick={() => P(p + 1)}
            >
              <ChevronRight />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
export function Stats({ values }) {
  return (
    <div className="stats">
      {values.map(([key, v]) => (
        <div key={key} className="card">
          <small>{key}</small>
          <strong>{v}</strong>
        </div>
      ))}
    </div>
  )
}
