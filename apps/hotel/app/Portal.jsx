import { apiRoot, base, logout } from './paths'
;('use client')
import React, { useState, useEffect } from 'react'
import {
  CalendarDays,
  MapPin,
  Phone,
  Mail,
  Wifi,
  Users,
  CheckCircle2,
  ChevronLeft,
  DoorOpen,
  MessagesSquare,
  Globe2,
  ArrowUpRight,
  Star,
} from 'lucide-react'
import { useHotel, Modal, Logo, Badge, Fields, Empty } from './ui'
import {
  one,
  list,
  label,
  match,
  quote,
  days,
  plus,
  money,
  dateText,
  requestTypes,
  round,
} from '../hotel/model'
import { Preferences } from './Notifications'
import { StayActions, Selection } from './Billing'
export default function Portal() {
  const { u, d, h, send, busy, config, notify } = useHotel(),
    profile = d.guests?.[0],
    query = new URLSearchParams(location.search),
    token = query.get('room'),
    view = query.get('view')
  const [tab, T] = useState(
      token || view === 'stays' || location.search.includes('reference') ? 'stays' : 'hotel',
    ),
    [v, V] = useState({
      arrival: query.get('arrival') || h.day,
      departure: query.get('departure') || plus(h.day, 2),
      adults: query.get('adults') || 2,
      children: query.get('children') || 0,
      promo: '',
      name: profile?.name || u.name || '',
      phone: profile?.phone || '',
      delivery: profile?.delivery || [],
    }),
    [modal, M] = useState(null),
    [result, R] = useState(view === 'search'),
    [data, D] = useState({}),
    [feature, F] = useState(''),
    [review, H] = useState(false)
  const update = (k, val) =>
    V((x) => ({
      ...x,
      [k]: val,
      ...(k === 'arrival' && val && val >= x.departure ? { departure: plus(val, 1) } : {}),
    }))
  const close = () => {
    M(null)
    H(false)
  }
  const login = base + '?guest=1&login=guest' + (token ? '&room=' + encodeURIComponent(token) : '')
  const nav = (t) => {
    T(t)
    window.scrollTo(0, 0)
  }
  const start = (type, defaults = {}) => {
    D(defaults)
    M({ type })
  }
  useEffect(() => {
    if (view === 'profile' && u.signedIn)
      start('profile', profile || { name: u.name, channel: 'Portal', consent: 'Service only' })
    if (view === 'search') document.getElementById('suites')?.scrollIntoView()
  }, [])
  useEffect(() => {
    if (window.ReactNativeWebView?.postMessage)
      window.ReactNativeWebView.postMessage(
        JSON.stringify({
          type: 'guest-itinerary',
          stays: (d.stays || [])
            .map(({ id, arrival, departure, status }) => ({ id, arrival, departure, status }))
            .sort((a, b) => a.arrival.localeCompare(b.arrival)),
        }),
      )
  }, [d])
  const search = (e) => {
    e.preventDefault()
    if (!(days(v.arrival, v.departure) > 0 && days(v.arrival, v.departure) <= 366 && v.arrival >= h.day))
      return notify('Select valid dates for a stay of up to 366 nights.', true)
    R(true)
    document.getElementById('suites')?.scrollIntoView({ behavior: 'smooth' })
  }
  const options = list(d, 'types')
    .map((t) => {
      let a = d.rooms.filter(
        (r) =>
          r.type === t.id &&
          match(d, r, v) &&
          (!feature || (r.features + ' ' + t.amenities).toLowerCase().includes(feature.toLowerCase())),
      )
      return { ...t, rooms: a, price: a.length ? quote(d, { ...v, plan: '', room: a[0].id }) : null }
    })
    .filter((t) => !result || t.rooms.length)
  const submit = async (e) => {
    e.preventDefault()
    let op = modal.type
    if (op === 'book' && !review) {
      H(true)
      return
    }
    let payload =
      op === 'book' ? { ...v, type: modal.t.id, feature } : op === 'request' ? { ...data, token } : data
    let r = await send(
      payload,
      op === 'book'
        ? (x) => 'Booking received · ' + x.target
        : op === 'profile'
          ? 'Profile updated'
          : 'Request received',
      op,
    )
    if (r) {
      close()
      if (op === 'profile') V((old) => ({ ...old, ...data }))
      if (op === 'book' || op === 'request') {
        nav('stays')
        V({ ...v, promo: '', plan: '' })
      }
    }
  }
  let selected = modal?.t,
    price = selected ? quote(d, { ...v, room: selected.rooms[0]?.id }) : null

  const stays = list(d, 'stays'),
    requests = list(d, 'requests')
  return (
    <div className="portal">
      <header className="row">
        <a href={base + '?guest=1'}>
          <Logo />
        </a>
        <div className="flex">
          <button onClick={() => nav('hotel')} className={tab === 'hotel' ? 'current' : ''}>
            Stay with us
          </button>
          <button onClick={() => nav('stays')} className={tab === 'stays' ? 'current' : ''}>
            My stays
          </button>
          {u.signedIn ? (
            <button
              onClick={() =>
                start('profile', profile || { name: u.name, channel: 'Portal', consent: 'Service only' })
              }
            >
              Profile
            </button>
          ) : (
            <>
              <a href={login} target="_top">
                Sign in
              </a>
              <a
                className="secondary small"
                href={login.replace('login=guest', 'login=register')}
                target="_top"
              >
                Create account
              </a>
            </>
          )}
          {u.signedIn && u.role === 'Guest' && <button onClick={logout}>Sign out</button>}
          {u.role !== 'Guest' && (
            <a href={base} className="secondary small">
              <DoorOpen /> Staff
            </a>
          )}
        </div>
      </header>
      {h.sample && (
        <div className="demo">
          Sample hotel · For testing only. Use fictional details only. Payments are simulated.
        </div>
      )}
      {tab === 'hotel' ? (
        <>
          <section className="hero">
            <div>
              <span>
                <MapPin size={16} /> {h.branch}, Ghana
              </span>
              <h1>{h.name}</h1>
              <p>{h.description}</p>
            </div>
          </section>
          <div className="guestwrap">
            <form className="bookbar card" onSubmit={search}>
              <label>
                Check-in
                <input
                  type="date"
                  required
                  value={v.arrival}
                  min={h.day}
                  onChange={(e) => update('arrival', e.target.value)}
                />
              </label>
              <label>
                Check-out
                <input
                  type="date"
                  required
                  value={v.departure}
                  min={v.arrival ? plus(v.arrival, 1) : h.day}
                  onChange={(e) => update('departure', e.target.value)}
                />
              </label>
              {['adults', 'children'].map((k) => (
                <label key={k}>
                  {k === 'adults' ? 'Adults' : 'Children'}
                  <input
                    type="number"
                    min={k === 'adults' ? 1 : 0}
                    required
                    value={v[k]}
                    onChange={(e) => update(k, e.target.value)}
                  />
                </label>
              ))}
              <button className="primary">
                <CalendarDays />
                Check availability
              </button>
            </form>
            <section id="suites">
              <div className="row wrap">
                <div>
                  <h2>{result ? 'Available rooms' : 'Rooms & suites'}</h2>
                  <p>{h.announcement}</p>
                </div>
                <input
                  className="feature"
                  placeholder="Feature or amenity"
                  aria-label="Filter amenities"
                  value={feature}
                  onChange={(e) => {
                    F(e.target.value)
                    R(true)
                  }}
                />
              </div>
              <div className="suites">
                {options.map((t) => (
                  <article className="card" key={t.id}>
                    <img src={t.photo || '/classic.jpg'} alt={t.name} />
                    <div className="panel stack">
                      <div className="row">
                        <h3>{t.name}</h3>
                        <span className="flex">
                          <Users size={17} />
                          {t.capacity}
                        </span>
                      </div>
                      <p>{t.amenities}</p>
                      <div className="row wrap">
                        <div>
                          <b>{money(t.price?.total || t.rate)}</b>
                          <small className="block">
                            {t.price?.nights ? t.price.nights.length + ' nights incl. charges' : 'per night'}
                          </small>
                        </div>
                        {u.signedIn ? (
                          <button
                            className="primary"
                            disabled={!t.rooms.length || !!t.price?.error}
                            onClick={() => {
                              V({ ...v, plan: '', promo: '' })
                              M({ type: 'book', t })
                            }}
                          >
                            {!t.rooms.length ? 'Unavailable' : 'Reserve'}
                          </button>
                        ) : (
                          <a className="primary" href={login} target="_top">
                            Sign in to book
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
              {!options.length && <Empty>No rooms match your search. Try other dates or fewer guests.</Empty>}
            </section>
            <div className="visit">
              <div>
                <h2>Hotel information</h2>
                <p>{h.facilities}</p>
                <p>{h.hours}</p>
                <p>
                  Check-in from {h.checkIn} · Check-out by {h.checkOut}
                </p>
                <p>{h.policy}</p>
              </div>
              <div>
                <h2>Offers & rates</h2>
                {list(d, 'offers')
                  .filter((x) => x.to >= h.day)
                  .map((x) => (
                    <p key={x.id}>
                      <b>{x.name}</b> · Use {x.code} to save {x.discount}% on arrivals from {dateText(x.from)}{' '}
                      to {dateText(x.to, true)}.
                    </p>
                  ))}
                {d.rates?.map((x) => (
                  <p key={x.id}>
                    {x.name} · {money(x.price)} · {x.inclusions}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="guestwrap stays stack">
          <div className="row wrap">
            <h2>My stays</h2>
            <button className="primary" onClick={() => nav('hotel')}>
              Find a room
            </button>
          </div>
          {u.signedIn ? (
            <>
              <p>
                {u.email} · {profile?.points || 0} loyalty points
              </p>
              {!stays.length && <Empty>No stays linked to this account yet</Empty>}
              {stays.map((b) => {
                return (
                  <section key={b.id} className="card panel stack">
                    <div className="row wrap">
                      <div>
                        <h3>{label(one(d, 'types', b.type))}</h3>
                        <small>
                          {b.id} · {dateText(b.arrival, true)} – {dateText(b.departure, true)}
                        </small>
                      </div>
                      <Badge v={b.status} />
                    </div>
                    <StayActions b={b} start={start} />
                    {requests
                      .filter((x) => x.booking === b.id)
                      .map((x) => (
                        <div key={x.id} className="row">
                          <div>
                            <b>{x.category}</b>
                            {x.notes !== x.category && <p>{x.notes}</p>}
                            <p>{x.response}</p>
                          </div>
                          <Badge v={x.status} />
                        </div>
                      ))}
                  </section>
                )
              })}
              {d.messages?.length > 0 && <h3>Messages</h3>}
              {d.messages?.map((x) => (
                <section key={x.id} className="card panel">
                  <b>{x.subject}</b>
                  {x.notes !== x.category && <p>{x.notes}</p>}
                </section>
              ))}
            </>
          ) : (
            <a className="primary" target="_top" href={login}>
              Sign in to view your stays
            </a>
          )}
        </div>
      )}
      <footer>
        <div className="guestwrap stack">
          <h2>Contact reception</h2>
          <div className="flex wrap">
            <a
              href={'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(h.location)}
              target="_blank"
              rel="noreferrer"
            >
              <MapPin /> {h.location}
            </a>
            <a href={'tel:' + h.phone}>
              <Phone /> {h.phone}
            </a>
            <a href={'mailto:' + h.email}>
              <Mail /> {h.email}
            </a>
            {h.social && (
              <a target="_blank" rel="noreferrer" href={h.social}>
                Social
              </a>
            )}
            <button className="secondary small" onClick={() => start('enquire')}>
              Send enquiry
            </button>
          </div>
          <p>{h.privacy}</p>
        </div>
      </footer>
      {modal && (
        <Modal
          header={
            modal.type === 'book'
              ? review
                ? 'Review reservation'
                : selected.name
              : modal.type === 'profile'
                ? 'Guest profile'
                : modal.type === 'request'
                  ? 'Request services'
                  : 'Contact reception'
          }
          close={close}
          footer={
            <>
              {review && (
                <button className="secondary" onClick={() => H(false)}>
                  Back
                </button>
              )}
              <button
                className="primary"
                form="request"
                disabled={busy || !!price?.error || (modal.type === 'request' && !data.categories?.length)}
              >
                {modal.type === 'book'
                  ? review
                    ? 'Confirm reservation'
                    : 'Review reservation'
                  : modal.type === 'profile'
                    ? 'Save profile'
                    : 'Submit request'}
              </button>
            </>
          }
        >
          <form className="stack" id="request" onSubmit={submit}>
            {selected ? (
              <>
                <div>
                  <h3>{selected.name}</h3>
                  <p>
                    {dateText(v.arrival, true)} – {dateText(v.departure, true)} · {v.adults} adults ·{' '}
                    {v.children} children
                  </p>
                </div>
                {review ? (
                  <div>
                    <b>{v.name}</b>
                    <p>
                      {u.email} · {v.phone}
                    </p>
                    <p>{v.requests}</p>
                  </div>
                ) : (
                  <>
                    {profile?.phone ? (
                      <div className="callout">
                        <b>{profile.name}</b>
                        <p>
                          {u.email} · {profile.phone}
                        </p>
                        <small>Update these details in Profile.</small>
                      </div>
                    ) : (
                      <>
                        <b>
                          {u.name} · {u.email}
                        </b>
                        <Fields spec="phone*|Mobile number" v={v} set={update} />
                      </>
                    )}
                    <details className="more">
                      <summary>Rates, offers & special requests</summary>
                      <Fields
                        spec="plan:@rates,promo|Offer code,accessibility,requests:long|Special requests"
                        options={{ plan: d.rates.filter((p) => !p.type || p.type === selected.id) }}
                        v={v}
                        set={update}
                      />
                    </details>
                    <Preferences value={v.delivery} update={(val) => update('delivery', val)} />
                  </>
                )}
                <div className="callout">
                  {price.error || (
                    <>
                      Total {money(price.total)} · Deposit {money(price.deposit)}
                      <br />
                      Includes tax {money(price.tax)}, levy {money(price.levy)} and service{' '}
                      {money(price.service)}.
                    </>
                  )}
                </div>
                <p>
                  {h.policy} Cancel at least {h.cancelDays} days before arrival to avoid the {h.penalty}% late
                  fee. No-shows incur a {h.noShow}% charge. Refunds are subject to review.
                </p>
                {review && (
                  <label className="agree">
                    <input type="checkbox" required />I agree to these booking conditions and the privacy
                    notice.
                  </label>
                )}
              </>
            ) : modal.type === 'request' ? (
              <Selection value={data} onChange={D} />
            ) : (
              <Fields
                spec={
                  modal.type === 'profile'
                    ? 'name*,phone*,preferences:long,accessibility,consent*:Service only/Marketing allowed'
                    : modal.type === 'enquire'
                      ? 'name*,email*:email,notes*:long|Enquiry'
                      : (data.category === 'Feedback' ? 'rating*:rating|Rating (1–5),' : '') +
                        'notes*:long|Details'
                }
                v={data}
                set={(k, val) => D({ ...data, [k]: val })}
              />
            )}
            {modal.type === 'profile' && (
              <Preferences value={data.delivery} update={(val) => D({ ...data, delivery: val })} />
            )}
            {modal.type !== 'request' && <small>{h.privacy}</small>}
          </form>
        </Modal>
      )}
    </div>
  )
}
