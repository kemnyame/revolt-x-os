import React, { useState } from 'react'
import { Badge, useHotel } from './ui'
import { Mail, MessageSquare, Phone, RefreshCw } from 'lucide-react'
const channels = ['Email', 'SMS', 'WhatsApp']
export function Preferences({ value = [], update, staff = false }) {
  return (
    <div className="stack">
      <b>{staff ? 'Guest-approved updates' : 'Send me stay updates'}</b>
      <div className="flex wrap">
        {channels.map((c) => (
          <label className="agree" key={c}>
            <input
              type="checkbox"
              checked={value.includes(c)}
              onChange={(e) => update(e.target.checked ? [...value, c] : value.filter((k) => k !== c))}
            />
            {c}
          </label>
        ))}
      </div>
      <small>Bookings, payments and service requests. The guest portal stays available.</small>
    </div>
  )
}
export default function Notifications() {
  const { config, h, u, send, busy } = useHotel()
  const s = config.delivery
  if (!s || u.role !== 'Administrator') return <p>Administrator access required.</p>
  return <Delivery {...{ s, h, send, busy }} />
}
function Delivery({ s, h, send, busy }) {
  const initial = ({ records, ...data }) => ({ ...data, token: '', resend: '', clear: false })
  const [v, V] = useState(() => initial(s)),
    [channel, C] = useState('All'),
    [term, F] = useState(''),
    [show, S] = useState(false)
  const set = (k, x) => V((w) => ({ ...w, [k]: x }))
  const field = (k, label, placeholder = '', type = 'text') => (
    <label>
      {label}
      <input
        type={type}
        autoComplete={type === 'password' ? 'new-password' : 'off'}
        placeholder={placeholder}
        value={v[k] || ''}
        onChange={(e) => set(k, e.target.value)}
      />
    </label>
  )
  const rows = s.records.filter(
    (r) =>
      (channel === 'All' || channel === r.channel) &&
      [r.subject, r.reference, r.recipient, r.status, r.body, r.audience]
        .join(' ')
        .toLowerCase()
        .includes(term.toLowerCase()),
  )
  return (
    <div className="stack management">
      <section className="card panel stack">
        <div className="row wrap">
          <h3>Notification channels</h3>
          <button className="secondary small" onClick={() => S(!show)}>
            {show ? 'Close settings' : 'Configure delivery'}
          </button>
        </div>
        {h.sample ? (
          <p className="callout">
            Training mode shows every channel as a preview. No messages leave this hotel.
          </p>
        ) : (
          <p>Guests choose their channels on booking or under Profile. Enable only approved senders.</p>
        )}
        <div className="referenceGrid">
          {channels.map((c, i) => {
            const Icon = [Mail, MessageSquare, Phone][i]
            return (
              <div className="row" key={c}>
                <b className="flex">
                  <Icon size={17} />
                  {c}
                </b>
                <Badge v={h.sample ? 'Preview' : s.enabled.includes(c) ? 'Active' : 'Off'} />
              </div>
            )
          })}
        </div>
        {show && (
          <form
            className="stack"
            autoComplete="off"
            onSubmit={async (e) => {
              e.preventDefault()
              const r = await send({ ...v, action: 'delivery' }, 'Delivery settings saved', 'manage')
              if (r) {
                V(initial(r.next.config.delivery))
                S(false)
              }
            }}
          >
            <h3>Email via Resend</h3>
            <div className="twocol">
              {field('from', 'Verified sender', 'reception@yourhotel.com', 'email')}
              {field('resend', 'API key', s.hasResend ? 'Saved · leave blank to keep' : '', 'password')}
            </div>
            <h3>SMS and WhatsApp via Twilio</h3>
            <div className="twocol">
              {field('sid', 'Account SID', 'AC…')}
              {field('token', 'Auth token', s.hasToken ? 'Saved · leave blank to keep' : '', 'password')}
              {field('sms', 'SMS number', '+233…')}
              {field('whatsapp', 'WhatsApp sender', '+233…')}
              {field('template', 'Approved Content SID', 'HX…')}
            </div>
            <p>
              Use an approved WhatsApp template with one variable for the update. Include the country code for
              each number.
            </p>
            <h3>Operations desk</h3>
            <p>
              Optional staff alerts cover requests, payments, shifts, room changes, events, approvals and
              other activity. Use hotel-controlled contacts.
            </p>
            <div className="twocol">
              {field('officeEmail', 'Desk email', '', 'email')}
              {field('officePhone', 'Desk mobile', '+233…')}
            </div>
            {!h.sample && (
              <>
                <b>Enable automatic sending</b>
                <div className="flex wrap">
                  {channels.map((c) => (
                    <label key={c} className="agree">
                      <input
                        type="checkbox"
                        checked={v.enabled.includes(c)}
                        onChange={(e) =>
                          set(
                            'enabled',
                            e.target.checked ? [...v.enabled, c] : v.enabled.filter((k) => k !== c),
                          )
                        }
                      />
                      {c}
                    </label>
                  ))}
                </div>
              </>
            )}
            {(s.hasResend || s.hasToken) && (
              <label className="agree">
                <input type="checkbox" checked={v.clear} onChange={(e) => set('clear', e.target.checked)} />
                Remove stored keys
              </label>
            )}
            <button className="primary" disabled={busy || !s.secure}>
              Save delivery settings
            </button>
          </form>
        )}
      </section>
      <section className="card panel stack">
        <div className="row wrap">
          <div>
            <h3>Delivery history</h3>
            <small>Latest 200 messages · Accepted means the provider received the request.</small>
          </div>
          <button className="secondary small" onClick={() => location.reload()}>
            <RefreshCw />
            Refresh
          </button>
        </div>
        <div className="flex wrap">
          {['All', ...channels].map((c) => (
            <button
              key={c}
              className={(channel === c ? 'primary' : 'secondary') + ' small'}
              onClick={() => C(c)}
            >
              {c}
            </button>
          ))}
        </div>
        <input
          type="search"
          placeholder="Search reference, recipient or status"
          value={term}
          onChange={(e) => F(e.target.value)}
        />
        {!rows.length && <p>No matching messages.</p>}
        {rows.map((r) => (
          <details className="more" key={r.id}>
            <summary>
              <div>
                <b>{r.subject}</b>
                <small className="block">
                  {r.channel} · {r.recipient} · {new Date(r.at).toLocaleString('en-GB')}
                </small>
              </div>
              <Badge v={r.status} />
            </summary>
            <p>{r.body}</p>
            <small>
              {r.reference} · {r.audience} {r.provider_id} {r.detail}
            </small>
            {r.status === 'Rejected' && r.attempts < 4 && (
              <button
                className="secondary small"
                disabled={busy}
                onClick={() => send({ action: 'retry', id: r.id }, 'Message queued', 'manage')}
              >
                Retry
              </button>
            )}
          </details>
        ))}
      </section>
    </div>
  )
}
