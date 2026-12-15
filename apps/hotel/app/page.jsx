import { apiRoot, base, logout } from './paths'
;('use client')
import React, { useEffect, useState, useCallback, useRef } from 'react'
import {
  LayoutDashboard,
  CalendarDays,
  BedDouble,
  Users,
  Brush,
  Settings,
  Package,
  Box,
  Utensils,
  CalendarRange,
  Wallet,
  BookOpen,
  Briefcase,
  Contact,
  ShieldCheck,
  ChartColumn,
  ClipboardCheck,
  History,
  Search,
  Bell,
  ChevronDown,
  ChevronRight,
  Globe2,
  Plus,
  Menu,
  X,
  PanelLeft,
  LogOut,
  Wrench,
  Building2,
  CheckCircle2,
  AlertCircle,
  Clock3,
  RefreshCw,
  LockKeyhole,
  ArrowUpRight,
  Command,
} from 'lucide-react'
import { C, Logo, Avatar, Modal, Badge, Name, Empty } from './ui'
import { groups, areaOf, allowed, schema, one, list, money, label, plus } from '../hotel/model'
import { write } from '../hotel/domain'
import SignIn from './SignIn'
import Factor from './Factor'
import Dashboard from './Dashboard'
import Workspace from './Workspace'
import { Dialogs } from './Dialogs'
import Portal from './Portal'
const icons = [
  LayoutDashboard,
  CalendarDays,
  BedDouble,
  Users,
  Brush,
  Wrench,
  Package,
  Box,
  Utensils,
  CalendarRange,
  Wallet,
  BookOpen,
  Briefcase,
  Contact,
  ShieldCheck,
  ChartColumn,
  ClipboardCheck,
  History,
  Settings,
]
const sections = [
  ['Front office', ['overview', 'stays', 'board', 'people']],
  ['Operations', ['cleaning', 'engineering', 'dining', 'events', 'stock', 'assets']],
  [
    'Management',
    ['money', 'ledger', 'sales', 'workforce', 'security', 'reports', 'approvals', 'audit', 'settings'],
  ],
]
const Icon = ({ area }) => {
  let I = icons[Object.keys(groups).indexOf(area)] || Building2
  return <I />
}
const route = (g, tab = '', query = '') => ({ g, tab: tab || groups[g]?.[1].split(' ')[0], query })
export default function Home() {
  const [bundle, B] = useState(null),
    [error, E] = useState(''),
    [loc, L] = useState(route('overview')),
    [modal, M] = useState(null),
    [toast, T] = useState(null),
    [mobile, N] = useState(false),
    [small, Z] = useState(false),
    [busy, W] = useState(false),
    [locked, K] = useState(false),
    [query, Q] = useState(''),
    [portal, P] = useState(false)
  const [factorEmail, challenge] = useState(''),
    [signin, login] = useState(null)
  const timer = useRef(),
    last = useRef(Date.now()),
    guard = useRef(false),
    mode = useRef(false)
  const notify = (msg, bad = false) => {
    clearTimeout(timer.current)
    T({ msg, bad })
    timer.current = setTimeout(() => T(null), bad ? 6500 : 3400)
  }
  const open = (m) => {
    M(m)
    if (m?.type === 'search') Q('')
    N(false)
  }
  const go = (g, tab = '', q = '') => {
    L(route(g, tab, q))
    M(null)
    N(false)
    window.scrollTo(0, 0)
    if (g) history.replaceState(null, '', '#' + [g, tab].filter(Boolean).join('/'))
  }
  async function api(op, values, raw = false) {
    const r = await fetch(apiRoot + op, {
      method: values ? 'POST' : 'GET',
      headers: values
        ? {
            ...(!raw ? { 'Content-Type': 'application/json' } : {}),
            'Idempotency-Key': crypto.randomUUID(),
          }
        : { 'X-Active': Date.now() - last.current < 50000 ? 'yes' : 'no' },
      cache: 'no-store',
      body: values ? (raw ? values : JSON.stringify(values)) : undefined,
    })
    let obj = await r.json().catch(() => ({ error: 'The server is temporarily unavailable.' }))
    if (obj.login) {
      B(null)
      login(obj.hotel)
      throw Error('Please sign in.')
    }
    if (r.status === 423) {
      B(null)
      M(null)
    }
    if (obj.mfa) challenge(obj.email)
    if (!r.ok || obj.error) throw new Error(obj.error || 'Please sign in again.')
    return obj
  }
  async function load(first = false) {
    try {
      const b = await api(mode.current ? 'portal' : 'state')
      if (first || (!b.portal && !allowed(b.identity, loc.g))) {
        let [g, t] = window.location.hash.slice(1).split('/')
        let area =
          Object.hasOwn(groups, g) && allowed(b.identity, g)
            ? g
            : Object.keys(groups).find((a) => allowed(b.identity, a))
        if (area) L(route(area, groups[area][1].split(' ').includes(t) ? t : ''))
      }
      B(b)
      P(b.portal)
      E('')
      return b
    } catch (e) {
      E(e.message)
      if (!first) notify(e.message, true)
    }
  }
  useEffect(() => {
    const url = new URL(location.href)
    mode.current = url.searchParams.has('guest') || url.searchParams.has('room')
    const ref = url.searchParams.get('reference')
    if (ref) {
      let x = url.searchParams.get('room')
      history.replaceState(null, '', base + '?guest=1' + (x ? '&room=' + x : ''))
      api('verify', { reference: ref })
        .then((x) => notify(x.status || 'Payment status updated'))
        .catch((e) => notify(e.message, true))
        .finally(() => load(true))
    } else load(true)
    const active = () => (last.current = Date.now()),
      keyboard = (e) => {
        active()
        if ((e.ctrlKey || e.metaKey) && e.key === 'k' && !mode.current) {
          e.preventDefault()
          open({ type: 'search' })
        }
      }
    window.addEventListener('pointerdown', active)
    window.addEventListener('keydown', keyboard)
    const id = setInterval(() => {
      if (Date.now() - last.current >= 1800000) {
        K(true)
        B(null)
        M(null)
      }
    }, 15000)
    return () => {
      clearInterval(id)
      window.removeEventListener('pointerdown', active)
      window.removeEventListener('keydown', keyboard)
    }
  }, [])
  useEffect(() => {
    if (locked || busy || modal || !bundle) return
    const t = setInterval(() => {
      if (document.visibilityState === 'visible') load()
    }, 45000)
    return () => clearInterval(t)
  }, [!!bundle, locked, busy, !!modal])
  async function send(cmd, success = 'Saved successfully', op = 'command', raw = false, stay = false) {
    if (guard.current) return
    guard.current = true
    W(true)
    try {
      let result = await api(
        op,
        ['command', 'manage'].includes(op) ? { ...cmd, version: bundle.version } : cmd,
        raw,
      )
      if (result.url) {
        location.assign(result.url)
        return result
      }
      let next = await load()
      if (!stay) M(null)
      notify(typeof success === 'function' ? success(result) : success)
      return { ...result, next }
    } catch (e) {
      notify(e.message, true)
      if (e.message.includes('Refresh')) await load()
    } finally {
      W(false)
      guard.current = false
    }
  }
  if (signin) return <SignIn hotel={signin} />
  if (factorEmail || modal?.type === 'enrol')
    return <Factor email={factorEmail || bundle.identity.email} setup={!factorEmail} close={() => M(null)} />
  if (locked || !bundle)
    return (
      <div className="splash">
        <Logo />
        {locked || error ? (
          <>
            <p>{locked ? 'This workspace has locked after 30 minutes.' : error}</p>
            <a className="primary" target="_top" href={base}>
              {locked ? 'Sign in to resume' : 'Try again'}
            </a>
          </>
        ) : (
          <div className="spinner" />
        )}
      </div>
    )
  const { identity: u, data: d, config } = bundle,
    h = d.hotel[0],
    { g, tab, query: filter } = loc
  const can = (k) => write(u, k)
  const ctx = {
    u,
    d,
    h,
    config,
    open,
    close: () => M(null),
    go,
    send,
    notify,
    busy,
    can,
    reload: load,
    filter,
    tab,
    g,
    portal,
  }
  const notes = [
    ...list(d, 'requests').filter((x) => !['Resolved', 'Closed'].includes(x.status)),
    ...list(d, 'approvals').filter((x) => x.status === 'Pending'),
    ...list(d, 'work').filter((x) => x.due <= h.day && x.status !== 'Completed'),
    ...list(d, 'items').filter((x) => x.quantity <= x.reorder || (x.expiry && x.expiry <= plus(h.day, 7))),
    ...list(d, 'schedules').filter((x) => x.due <= plus(h.day, 7)),
    ...list(d, 'assets').filter((x) => x.warranty && x.warranty <= plus(h.day, 30)),
    ...list(d, 'meters').filter((x) => x.status === 'Exception'),
    ...list(d, 'booking').filter((x) => x.status === 'In house' && x.departure < h.day),
  ]
  const resultList =
    modal?.type === 'search' && query
      ? Object.entries(d)
          .filter(([k]) => schema[k] && allowed(u, areaOf(k)))
          .flatMap(([k, a]) =>
            a.filter((x) =>
              [x.id, x.name, x.tag, x.email, x.phone, x.reference, x.subject, x.notes, x.client, x.category]
                .join(' ')
                .toLowerCase()
                .includes(query.toLowerCase()),
            ),
          )
          .slice(0, 24)
      : []
  return (
    <C.Provider value={ctx}>
      {portal ? (
        <Portal />
      ) : (
        <div className={'app ' + (small ? 'narrow ' : '') + (mobile ? 'mobile-open' : '')}>
          {mobile && <div className="veil" onClick={() => N(false)} />}
          <aside>
            <a href={base} className="brand">
              <Logo />
            </a>
            <button className="property" onClick={() => open({ type: 'property' })}>
              <img alt="" src="/hotel.jpg" />
              <div>
                <b>{h.name}</b>
                <small>{h.branch}, Ghana</small>
              </div>
              <ChevronDown size={16} />
            </button>
            <nav>
              {sections.map(([title, areas]) => {
                let links = areas.filter((x) => allowed(u, x))
                if (!links.length) return null
                return (
                  <div key={title}>
                    <span>{title}</span>
                    {links.map((a) => (
                      <button
                        key={a}
                        title={groups[a][0]}
                        className={a === g ? 'selected' : ''}
                        onClick={() => go(a)}
                      >
                        <Icon area={a} />
                        <span>{groups[a][0]}</span>
                        {a === 'approvals' && d.approvals?.some((x) => x.status === 'Pending') && (
                          <em>{d.approvals.filter((x) => x.status === 'Pending').length}</em>
                        )}
                      </button>
                    ))}
                  </div>
                )
              })}
            </nav>
            <button className="profile" onClick={() => open({ type: 'profile' })}>
              <Avatar name={u.name} />
              <div>
                <b>{u.name}</b>
                <small>{u.role}</small>
              </div>
              <ChevronDown size={16} />
            </button>
          </aside>
          <div className="main">
            <header className="top row">
              <div className="flex">
                <button aria-label="Show navigation" className="icon hamburger" onClick={() => N(true)}>
                  <Menu />
                </button>
                <button aria-label="Toggle sidebar" className="icon collapse" onClick={() => Z(!small)}>
                  <PanelLeft />
                </button>
                <button className="global-search" onClick={() => open({ type: 'search' })}>
                  <Search />
                  <span>Search guests, reservations, rooms...</span>
                  <kbd>
                    <Command size={13} /> K
                  </kbd>
                </button>
              </div>
              <div className="flex header-actions">
                <a className="portal-link" href={base + '?guest=1'}>
                  <Globe2 />
                  <span>Guest portal</span>
                  <ArrowUpRight size={15} />
                </a>
                <i />
                <button
                  className="icon bell"
                  aria-label="Notifications"
                  onClick={() => open({ type: 'notes' })}
                >
                  <Bell />
                  {notes.length > 0 && <em />}
                </button>
                <button className="identity" aria-label="Profile" onClick={() => open({ type: 'profile' })}>
                  <Avatar name={u.name} />
                </button>
              </div>
            </header>
            <main key={g + tab + filter}>{g === 'overview' ? <Dashboard /> : <Workspace />}</main>
          </div>
          {modal?.type === 'search' || modal?.type === 'notes' ? (
            <Modal close={ctx.close} header={modal.type === 'notes' ? 'Notifications' : 'Search hotel'}>
              {modal.type === 'search' && (
                <div className="search big">
                  <Search />
                  <input
                    autoFocus
                    placeholder="Find a guest, room, reference or module"
                    value={query}
                    onChange={(e) => Q(e.target.value)}
                  />
                </div>
              )}
              {modal.type === 'search' &&
                Object.entries(groups)
                  .filter(([a, [t]]) => allowed(u, a) && t.toLowerCase().includes(query.toLowerCase()))
                  .map(([a, [t]]) => (
                    <button className="result row" key={a} onClick={() => go(a)}>
                      <span className="flex">
                        <Icon area={a} />
                        {t}
                      </span>
                      <ChevronRight />
                    </button>
                  ))}
              {(modal.type === 'notes' ? notes : resultList).map((x) => (
                <button className="result row" key={x.id} onClick={() => open({ type: 'detail', x })}>
                  <div>
                    <b>{x.name || x.action || x.category || x.id}</b>
                    <small className="block">
                      {schema[x.kind]?.title} · {x.id} {x.due || x.warranty || x.notes || ''}
                    </small>
                  </div>
                  <Badge v={x.status || x.condition || 'Review'} />
                </button>
              ))}
              {modal.type === 'notes' && !notes.length && <Empty>All caught up</Empty>}
            </Modal>
          ) : modal?.type === 'preview' ? (
            <Modal header="Phone preview" close={ctx.close}>
              <div className="preview">
                <iframe title="Mobile hotel" src={base + '?guest=1'} width="390" height="680" />
              </div>
            </Modal>
          ) : modal?.type === 'property' || modal?.type === 'profile' ? (
            <Modal
              header={modal.type === 'profile' ? u.name : h.name}
              sub={modal.type === 'profile' ? u.email : h.location}
              close={ctx.close}
            >
              <div className="stack">
                <div className="callout">
                  {h.sample
                    ? 'Training property with sample records. Use fictional details only.'
                    : 'Hotel workspace'}
                  <br />
                  Business date · {h.day} · GHS
                </div>
                {allowed(u, 'settings') && (
                  <button className="secondary" onClick={() => go('settings')}>
                    <Settings /> Property settings
                  </button>
                )}
                {config.factorEnabled &&
                  (config.enrolled ? (
                    <Badge v="Authenticator active" />
                  ) : (
                    <button className="secondary" onClick={() => open({ type: 'enrol' })}>
                      <LockKeyhole /> Set up two-step verification
                    </button>
                  ))}
                <button className="secondary" onClick={() => open({ type: 'preview' })}>
                  <Globe2 /> Preview guest portal on mobile
                </button>
                <button
                  className="secondary"
                  onClick={() => {
                    load()
                    ctx.close()
                  }}
                >
                  <RefreshCw /> Refresh records
                </button>
                <button className="secondary" onClick={logout}>
                  <LogOut /> Sign out
                </button>
              </div>
            </Modal>
          ) : (
            modal && <Dialogs key={modal.type + modal.kind + modal.action + modal.x?.id} m={modal} />
          )}
        </div>
      )}
      {toast && (
        <div className={'toast ' + (toast.bad ? 'bad' : '')} role="status" onClick={() => T(null)}>
          {toast.bad ? <AlertCircle /> : <CheckCircle2 />}
          {toast.msg}
        </div>
      )}
    </C.Provider>
  )
}
