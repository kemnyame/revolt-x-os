import React, { useState } from 'react'
import { useHotel, Modal, Badge } from './ui'
import { groups, roles, one, title, money, schema, areaOf, list } from '../hotel/model'
import { dropdowns, stages } from '../hotel/commerce'
import { base } from './paths'
import {
  Users,
  Plus,
  Trash2,
  KeyRound,
  ShieldCheck,
  Copy,
  SlidersHorizontal,
  Settings2,
  Lock,
  LogOut,
  Check,
} from 'lucide-react'
const input = (name, value, onChange, extra = {}) => (
  <label>
    {name}
    <input required value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...extra} />
  </label>
)
function choice(name, value, entries, onChange) {
  return (
    <label>
      {name}
      <select required value={value} onChange={(e) => onChange(e.target.value)}>
        {entries.map((x) => (
          <option key={x} value={x}>
            {name === 'List' ? title(x) : x}
          </option>
        ))}
      </select>
    </label>
  )
}
function rights(r, k) {
  if (!r || (r.areas !== '*' && !r.areas.split(' ').includes(k))) return ''
  return k === 'audit' || r.mode === 'Read only' || (r.edit && !r.edit.includes(k)) ? 'view' : 'edit'
}
function Access() {
  const {
      config: { license: l },
      d,
      h,
      u,
      busy,
      send,
      notify,
    } = useHotel(),
    [v, V] = useState(null),
    [tab, T] = useState('Staff'),
    [code, C] = useState(null),
    [term, F] = useState('')
  const available = d.roles.filter((x) => x.name !== 'Guest'),
    role = v?.action === 'role',
    builtin = role && v.id && Object.hasOwn(roles, v.name)
  const edit = (r) =>
    V({
      action: 'role',
      id: r?.id,
      name: r?.name || '',
      rights: Object.fromEntries(Object.keys(groups).map((k) => [k, rights(r, k)])),
    })
  const member = (m) =>
    V({
      action: 'member',
      id: m?.id,
      name: m?.name || '',
      email: m?.email || '',
      roles: m?.roles || [m?.role || 'Reception'],
      department: m?.department || h.options.department[0],
      active: !m || m.status === 'Active',
    })
  const save = async (x) => {
    const response = await send(x, 'Access updated', 'manage')
    if (response) {
      V(null)
      if (response.code) C(response)
      if (x.action === 'role' && !x.id) {
        T('Staff')
        V({
          action: 'member',
          name: '',
          email: '',
          department: h.options.department[0],
          active: true,
          roles: [response.target],
        })
      }
    }
  }
  function reset(m, action) {
    if (
      confirm(
        (action === 'reset'
          ? 'Invalidate the password and issue a new temporary password for '
          : 'End all sessions for ') +
          m.name +
          '?',
      )
    )
      save({ action, id: m.id })
  }
  return (
    <div className="stack management">
      <div className="card panel stack">
        <div className="row wrap">
          <div>
            <h3>{l.plan} licence</h3>
            <p>Valid through {l.end} · Managed in Revolt-X OS</p>
          </div>
          <Badge v={l.status} />
        </div>
        <div className="statement">
          <span>
            Hotel code<b>{base.split('/')[2]}</b>
          </span>
          <span>
            Active staff
            <b>
              {d.members.filter((x) => x.status === 'Active').length} / {l.seats}
            </b>
          </span>
          <span>
            Rooms
            <b>
              {d.rooms?.length || 0} / {l.rooms}
            </b>
          </span>
          <span>
            Modules<b>{l.modules.length}</b>
          </span>
        </div>
      </div>
      <section className="card panel stack">
        <div className="row wrap">
          <div className="flex wrap">
            {['Staff', 'Role mappings'].map((k) => (
              <button
                key={k}
                className={tab === k ? 'primary small' : 'secondary small'}
                onClick={() => {
                  T(k)
                  F('')
                }}
              >
                {k}
              </button>
            ))}
          </div>
          <button className="primary" onClick={() => (tab === 'Staff' ? member() : edit())}>
            <Plus />
            {tab === 'Staff' ? 'Add staff account' : 'Create custom role'}
          </button>
        </div>
        <input
          type="search"
          placeholder={tab === 'Staff' ? 'Find staff by name or email' : 'Find a role'}
          value={term}
          onChange={(e) => F(e.target.value)}
        />
        {tab === 'Staff'
          ? d.members
              .filter((m) => (m.name + ' ' + m.email).toLowerCase().includes(term.toLowerCase()))
              .map((m) => (
                <article key={m.id} className="row wrap record">
                  <div>
                    <b>{m.name}</b>
                    <p>
                      {m.email} · {m.department}
                    </p>
                    <small>
                      {(m.roles || [m.role]).map((id) => one(d, 'roles', id)?.name).join(' + ')} ·{' '}
                      {m.sessions || 0} sessions · {m.enrolled ? 'Two-step verification' : 'Password'}
                    </small>
                  </div>
                  <div className="flex wrap">
                    {(m.roles || [m.role]).includes('Administrator') && (
                      <a
                        className="secondary small"
                        target="_blank"
                        rel="noopener noreferrer"
                        href="https://revolt-x-os.onrender.com/#hotels"
                      >
                        Manage in OS
                      </a>
                    )}
                    <Badge v={m.status === 'Active' && !m.activated ? 'Invited' : m.status} />
                    {!(m.roles || [m.role]).includes('Administrator') && m.id !== u.member && (
                      <>
                        <button className="secondary small" onClick={() => member(m)}>
                          Edit roles
                        </button>
                        <button className="secondary small" disabled={busy} onClick={() => reset(m, 'reset')}>
                          <KeyRound />
                          Reset
                        </button>
                        <button
                          className="secondary small"
                          disabled={busy}
                          onClick={() => reset(m, 'revoke')}
                        >
                          <LogOut />
                          End sessions
                        </button>
                      </>
                    )}
                  </div>
                </article>
              ))
          : available
              .filter((r) => r.name.toLowerCase().includes(term.toLowerCase()))
              .map((r) => (
                <article className="row wrap record" key={r.id}>
                  <div>
                    <b>{r.name}</b>
                    <p>
                      {r.areas === '*'
                        ? 'All licensed modules'
                        : r.areas
                            .split(' ')
                            .map((k) => groups[k][0])
                            .join(' · ')}
                    </p>
                  </div>
                  <div className="flex wrap">
                    {r.name !== 'Administrator' && (
                      <button
                        onClick={() => {
                          T('Staff')
                          member({ role: r.id, status: 'Active' })
                        }}
                        className="primary small"
                      >
                        Add staff
                      </button>
                    )}
                    <button onClick={() => edit(r)} className="secondary small">
                      {Object.hasOwn(roles, r.name) ? 'View permissions' : 'Edit permissions'}
                    </button>
                  </div>
                </article>
              ))}
      </section>
      {v && (
        <Modal
          header={role ? 'Role permissions' : v.id ? 'Edit staff access' : 'Add staff account'}
          close={() => V(null)}
          footer={
            <button className="primary" disabled={busy} form="access">
              {builtin ? 'Copy to custom role' : 'Save access'}
            </button>
          }
        >
          <form
            className="stack"
            id="access"
            onSubmit={(e) => {
              e.preventDefault()
              if (builtin) {
                V({ ...v, name: v.name + ' copy', id: undefined })
                return
              }
              save(v)
            }}
          >
            {input(role ? 'Role name' : 'Full name', v.name, (x) => V({ ...v, name: x }), {
              disabled: !!(role && v.id),
            })}
            {role ? (
              <>
                <p>
                  View lets staff read records. Edit also allows changes through that module’s workflows.
                  Built-in roles retain their job-specific restrictions.
                </p>
                {Object.entries(groups)
                  .filter(([k]) => l.modules.includes(k) && (k !== 'settings' || builtin))
                  .map(([k, [name]]) => (
                    <div className="row accessline" key={k}>
                      <b>{name}</b>
                      <select
                        aria-label={name}
                        disabled={!!builtin}
                        value={v.rights[k] || ''}
                        onChange={(e) => V({ ...v, rights: { ...v.rights, [k]: e.target.value } })}
                      >
                        <option value="">No access</option>
                        <option value="view">View</option>
                        {k !== 'audit' && <option value="edit">Edit</option>}
                      </select>
                    </div>
                  ))}
              </>
            ) : (
              <>
                {input('Email', v.email, (x) => V({ ...v, email: x }), { type: 'email', disabled: !!v.id })}
                {choice('Department', v.department, h.options.department, (x) => V({ ...v, department: x }))}
                <b>Assign one or more roles</b>
                <p>
                  Administrator accounts are managed in Revolt OS.{' '}
                  {!v.id && 'An eight-character temporary password will be generated.'}
                </p>
                <div className="servicechoices">
                  {available
                    .filter((r) => r.name !== 'Administrator')
                    .map((r) => (
                      <label key={r.id}>
                        <input
                          type="checkbox"
                          checked={v.roles.includes(r.id)}
                          onChange={(e) =>
                            V({
                              ...v,
                              roles: e.target.checked
                                ? [...v.roles, r.id]
                                : v.roles.filter((k) => k !== r.id),
                            })
                          }
                        />
                        {r.name}
                      </label>
                    ))}
                </div>
                <label className="tick">
                  <input
                    type="checkbox"
                    checked={v.active}
                    onChange={(e) => V({ ...v, active: e.target.checked })}
                  />
                  Account active
                </label>
                {v.id && <small>Saving changes signs this person out of existing sessions.</small>}
              </>
            )}
          </form>
        </Modal>
      )}
      {code && (
        <Modal header="Staff sign-in details" close={() => C(null)}>
          <div className="stack">
            <p>
              Share these details privately. The temporary password expires in 48 hours. Staff must change it
              at first sign-in.
            </p>
            <div className="callout secret">
              {location.origin + base}
              <br />
              {code.email}
              <br />
              {code.code}
            </div>
            <button
              className="primary"
              onClick={async () => {
                await navigator.clipboard.writeText(
                  [location.origin + base, code.email, code.code].join('\n'),
                )
                notify('Copied')
              }}
            >
              <Copy />
              Copy details
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
function Catalog() {
  const { h, d, go, can, open, send, busy } = useHotel(),
    [data, D] = useState(() => ({ services: h.services, options: h.options })),
    [pick, P] = useState('department'),
    [term, F] = useState(''),
    [entry, E] = useState(null)
  const { options, services } = data
  const change = (services) => D({ ...data, services })
  const values = options[pick],
    update = (values) => D({ ...data, options: { ...options, [pick]: values } })
  return (
    <div className="stack management">
      <section className="card panel stack">
        <div className="row wrap">
          <div>
            <h3>Guest services</h3>
            <p>Choose when a service appears and who receives the request.</p>
          </div>
          <button
            className="secondary"
            onClick={() => E({ name: '', stage: stages[3], department: options.department[0], active: true })}
          >
            <Plus />
            Add service
          </button>
        </div>
        {services.map((s, i) => (
          <div key={i} className="row wrap record">
            <div>
              <b>{s.name}</b>
              <p>
                {s.stage} · {s.department}
              </p>
            </div>
            <div className="flex">
              <Badge v={s.active ? 'Active' : 'Hidden'} />
              <button className="secondary small" onClick={() => E({ ...s, index: i })}>
                Edit
              </button>
              <button
                onClick={() => change(services.map((r, j) => (i === j ? { ...r, active: !r.active } : r)))}
              >
                {s.active ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>
        ))}
      </section>
      <section className="card panel stack">
        <h3>Dropdown lists</h3>
        <p>Manage choices in staff forms. Earlier records keep their original values.</p>
        <div className="twocol">
          {choice('List', pick, Object.keys(dropdowns).sort(), (x) => {
            P(x)
            F('')
          })}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (term.trim() && !values.includes(term.trim())) {
                update([...values, term.trim()])
                F('')
              }
            }}
            className="flex"
          >
            {input('New option', term, F, { maxLength: 80 })}
            <button className="secondary">
              <Plus />
              Add
            </button>
          </form>
        </div>
        <div className="flex wrap">
          {values.map((x) => (
            <button
              key={x}
              title={'Remove ' + x}
              className="secondary small"
              disabled={
                values.length < 2 ||
                (pick === 'department' && services.some((s) => s.department === x)) ||
                (pick === 'source' && x === 'Website')
              }
              onClick={() => update(values.filter((a) => a !== x))}
            >
              {x} <Trash2 />
            </button>
          ))}
        </div>
      </section>
      <section className="card panel stack">
        <h3>Linked records</h3>
        <p>These choices come from hotel records. Save any list changes first.</p>
        <div className="referenceGrid">
          {[
            'types',
            'rooms',
            'rates',
            'companies',
            'offers',
            'guests',
            'staff',
            'suppliers',
            'items',
            'assets',
            'linen',
            'menu',
            'tables',
            'venues',
            'packages',
            'accounts',
            'roles',
            'members',
          ]
            .filter(can)
            .map((k) => (
              <div key={k} className="row">
                <button
                  type="button"
                  onClick={() => go(areaOf(k), ['members', 'roles'].includes(k) ? 'access' : k)}
                >
                  {schema[k].title} · {list(d, k).length}
                </button>
                <button
                  type="button"
                  className="secondary small"
                  aria-label={'Manage ' + schema[k].title}
                  onClick={() =>
                    ['members', 'roles'].includes(k)
                      ? go('settings', 'access')
                      : open({ type: 'form', kind: k })
                  }
                >
                  <Plus size={15} />
                  Add
                </button>
              </div>
            ))}
        </div>
        <small>Statuses, payment methods and approval actions follow their respective workflows.</small>
      </section>
      <div className="row actionbar">
        <small>Changes apply after saving.</small>
        <button
          className="primary"
          disabled={busy}
          onClick={() => send({ ...data, action: 'catalog' }, 'Services and lists saved', 'manage')}
        >
          Save services & lists
        </button>
      </div>
      {entry && (
        <Modal
          header={entry.index == null ? 'Add service' : 'Edit service'}
          close={() => E(null)}
          footer={
            <button className="primary" form="svc">
              Apply
            </button>
          }
        >
          <form
            id="svc"
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              let { index, ...item } = entry
              change(index == null ? [...services, item] : services.map((s, i) => (i === index ? item : s)))
              E(null)
            }}
          >
            {input('Service name', entry.name, (x) => E({ ...entry, name: x }), { maxLength: 65 })}
            {choice('Department', entry.department, options.department, (x) =>
              E({ ...entry, department: x }),
            )}
            {choice('Available for', entry.stage, stages, (x) => E({ ...entry, stage: x }))}
            <p>Save the catalogue after applying your changes.</p>
          </form>
        </Modal>
      )}
    </div>
  )
}
export function Brand() {
  const { h, send, busy, notify } = useHotel()
  const [logo, L] = useState(h.logo || ''),
    [taxId, I] = useState(h.taxId || '')
  return (
    <section className="card panel stack">
      <div className="row wrap">
        <h3>Receipt branding</h3>
        {logo && (
          <button className="secondary small" onClick={() => L('')}>
            Use default logo
          </button>
        )}
      </div>
      <div className="flex wrap">
        {logo && (
          <img height="58" width="80" style={{ objectFit: 'contain' }} src={logo} alt="Receipt logo" />
        )}
        <label>
          Logo · JPEG or PNG under 200 KB
          <input
            type="file"
            accept="image/jpeg,image/png"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (!f) return
              if (f.size > 204800 || !['image/png', 'image/jpeg'].includes(f.type))
                return notify('Choose a JPEG or PNG under 200 KB.', true)
              const r = new FileReader()
              r.onload = () => {
                const img = new Image()
                img.onload = () =>
                  img.width * img.height > 5000000 ? notify('Choose a smaller logo.', true) : L(r.result)
                img.onerror = () => notify('Invalid image.', true)
                img.src = r.result
              }
              r.readAsDataURL(f)
            }}
          />
        </label>
        <label>
          Tax ID (optional)
          <input maxLength={55} value={taxId} onChange={(e) => I(e.target.value)} />
        </label>
        <button
          className="primary"
          disabled={busy}
          onClick={() => send({ action: 'brand', logo, taxId }, 'Receipt branding saved', 'manage')}
        >
          Save branding
        </button>
      </div>
    </section>
  )
}
function Policy() {
  const { h, config, send, busy } = useHotel()
  const labels = {
    minPay: 'Minimum payment (%)',
    maxPay: 'Maximum payment (%)',
    deposit: 'Confirmation deposit (%)',
    tax: 'Tax (%)',
    flatTax: 'Fixed tax per stay (GHS)',
    levy: 'Levy (%)',
    service: 'Room service charge (%)',
  }
  const [v, V] = useState(() =>
    Object.fromEntries([...Object.keys(labels), 'allowFull'].map((k) => [k, h[k]])),
  )
  const field = (k) =>
    input(labels[k], v[k], (x) => V({ ...v, [k]: x }), {
      type: 'number',
      min: 0,
      max: k === 'flatTax' ? 1000000 : 100,
      step: '.01',
    })
  return (
    <form
      className="stack management"
      onSubmit={(e) => {
        e.preventDefault()
        send(
          {
            action: 'policy',
            allowFull: v.allowFull,
            ...Object.fromEntries(Object.keys(labels).map((k) => [k, Number(v[k])])),
          },
          'Checkout rules saved',
          'manage',
        )
      }}
    >
      <section className="card panel stack">
        <div className="row wrap">
          <h3>Guest payments</h3>
          <Badge v={config.mode === 'Test' ? 'Test checkout' : config.mode} />
        </div>
        <p>
          Payment percentages use the total bill. The guest can always clear a final balance below the
          minimum. An existing reservation keeps its original deposit requirement.
        </p>
        <div className="twocol">
          {field('minPay')}
          {field('maxPay')}
          {field('deposit')}
        </div>
        <label className="tick">
          <input
            type="checkbox"
            checked={v.allowFull}
            onChange={(e) => V({ ...v, allowFull: e.target.checked })}
          />
          Allow full settlement even above the maximum
        </label>
        <div className="callout">
          For a GHS 1,000 booking, the first payment is {money(10 * Math.max(v.minPay, v.deposit))} to{' '}
          {money(10 * v.maxPay)}
          {v.allowFull && v.maxPay < 100 ? ' or the full balance' : ''}.
        </div>
      </section>
      <section className="card panel stack">
        <h3>Taxes and charges</h3>
        <p>
          New room bookings and restaurant orders include percentage tax and levy. The fixed amount applies
          once per stay. Each payment shows its share of tax.
        </p>
        <div className="twocol">
          {field('tax')}
          {field('flatTax')}
          {field('levy')}
          {field('service')}
        </div>
        <div className="callout">
          A GHS 1,000 room charge comes to{' '}
          {money(1000 + 10 * (Number(v.tax) + Number(v.levy) + Number(v.service)) + Number(v.flatTax))}{' '}
          including charges.
        </div>
        {h.sample && (
          <small>
            Training amounts are examples. Use your approved hotel rates before accepting live payments.
          </small>
        )}
      </section>
      <div className="row end">
        <button className="primary" disabled={busy}>
          Save payment settings
        </button>
      </div>
    </form>
  )
}
export default function Management() {
  const { u, tab } = useHotel()
  if (u.role !== 'Administrator') return <div className="callout">Administrator access required.</div>
  return tab === 'catalog' ? <Catalog /> : tab === 'checkout' ? <Policy /> : <Access />
}
