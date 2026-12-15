import React, { useState } from 'react'
import { useHotel, Modal, Badge } from './ui'
import { services, limits, inRange, taxPortion } from '../hotel/commerce'
import { money, round, list } from '../hotel/model'
import { CreditCard, CheckCircle2, ConciergeBell, ReceiptText, Printer } from 'lucide-react'
export function StayActions({ b, start }) {
  const { h, d, config, send, busy } = useHotel()
  const [shown, S] = useState(false),
    [amount, A] = useState(''),
    [receipt, R] = useState(null)
  const r = limits(h, b),
    selected = Number(amount),
    valid = inRange(selected, r)
  const options = services(h, b),
    pending = d.payments.find((x) => x.target === b.id && x.status === 'Pending')
  const eligible = b.balance > 0 && ['Confirmed', 'Pending', 'In house'].includes(b.status)
  const test = config.mode === 'Test'
  async function submit() {
    const z = await send(
      { id: b.id, amount: selected },
      test ? 'Choose a test outcome' : 'Opening checkout',
      'pay',
    )
    if (z) S(false)
  }
  async function finish(outcome) {
    const z = await send(
      { reference: pending.reference, outcome },
      (x) => (x.status === 'Reconciled' ? 'Payment received' : x.status),
      test ? 'simulate' : 'verify',
    )
    if (z?.status === 'Reconciled') R(z.next.data.payments.find((x) => x.reference === pending.reference))
  }
  return (
    <div className="stack">
      <div className="statement">
        <span>
          Order total<b>{money(b.gross)}</b>
        </span>
        <span>
          Tax & levy included<b>{money(b.taxTotal)}</b>
        </span>
        <span>
          Amount paid<b>{money(b.collected)}</b>
        </span>
        <span>
          Balance due<b>{money(b.balance)}</b>
        </span>
      </div>
      <div className="row wrap">
        <Badge v={b.paymentStatus} />
        {b.status === 'Pending' && (
          <small>Deposit due for confirmation · {money(Math.max(0, round(b.deposit - b.collected)))}</small>
        )}
      </div>
      {list(d, 'orders')
        .filter((x) => x.booking === b.id)
        .map((x) => (
          <div className="row wrap" key={x.id}>
            <div>
              <b>
                {x.outlet} · {x.id}
              </b>
              <p>
                {money(x.collected)} of {money(x.amount)} paid · {money(x.balance)} outstanding
              </p>
            </div>
            <Badge v={x.paymentStatus} />
          </div>
        ))}
      {pending &&
        (test ? (
          <div className="checkout-test stack">
            <h3>Test checkout · {money(pending.amount)}</h3>
            <div className="row wrap">
              <b>Test wallet · {money(config.wallet)}</b>
              <span>After payment · {money(Math.max(0, round(config.wallet - pending.amount)))}</span>
            </div>
            <p>This wallet contains simulated credit. No real funds will move.</p>
            {config.wallet < pending.amount && (
              <button
                className="secondary"
                onClick={() => send({ reference: pending.reference }, 'Test funds added', 'fund')}
                disabled={busy}
              >
                Add {money(round(pending.amount - config.wallet))} in test credit
              </button>
            )}
            <small>{pending.reference}</small>
            <div className="flex wrap">
              <button
                className="primary"
                disabled={busy || config.wallet < pending.amount}
                onClick={() => finish('approve')}
              >
                Approve test payment
              </button>
              <button className="secondary" disabled={busy} onClick={() => finish('decline')}>
                Decline
              </button>
              <button disabled={busy} onClick={() => finish('cancel')}>
                Cancel payment
              </button>
            </div>
          </div>
        ) : (
          <button className="primary" onClick={() => finish()} disabled={busy}>
            Check payment status
          </button>
        ))}
      <div className="flex wrap">
        {eligible &&
          !pending &&
          (config.gateway ? (
            <button
              className="primary"
              onClick={() => {
                A(String(r.min))
                S(true)
              }}
            >
              <CreditCard />
              {test ? 'Make a test payment' : 'Make a payment'}
            </button>
          ) : (
            <p>Contact reception to make your payment.</p>
          ))}
        {!!options.length && (
          <button className="secondary" onClick={() => start('request', { categories: [], booking: b.id })}>
            <ConciergeBell />
            Request services
          </button>
        )}
      </div>
      {d.payments
        .filter((x) => x.target === b.id && x.status !== 'Pending')
        .map((x) => (
          <div className="row wrap" key={x.id}>
            <div>
              <b>
                {x.date} · {x.provider || x.method} · {money(x.amount)}
              </b>
              <p>
                {x.status} · Tax included {money(x.taxIncluded || 0)}
              </p>
            </div>
            {['Reconciled', 'Paid', 'Refunded'].includes(x.status) && (
              <button className="secondary small" onClick={() => R(x)}>
                <ReceiptText />
                Receipt
              </button>
            )}
          </div>
        ))}
      {shown && (
        <Modal
          header={test ? 'Test payment' : 'Make a payment'}
          sub={b.id}
          close={() => S(false)}
          footer={
            <button className="primary" disabled={!valid || busy} onClick={submit}>
              Continue to checkout
            </button>
          }
        >
          <div className="stack">
            <p>
              Choose how much to pay. Enter {money(r.min)} to {money(r.max)}
              {r.full && r.max !== r.balance ? ' or pay the full balance' : ''}.
            </p>
            <div className="flex wrap">
              {[...new Set([r.min, round(b.gross * 0.5), r.max, ...(r.full ? [r.balance] : [])])]
                .filter((n) => inRange(n, r))
                .sort((a, b) => a - b)
                .map((n) => (
                  <button
                    className={selected === n ? 'primary' : 'secondary'}
                    key={n}
                    onClick={() => A(String(n))}
                  >
                    {n === r.balance
                      ? 'Full balance'
                      : n === r.min
                        ? 'Minimum'
                        : Math.round((n / b.gross) * 100) + '%'}{' '}
                    · {money(n)}
                  </button>
                ))}
            </div>
            <label>
              Payment amount (GHS)
              <input
                type="number"
                step=".01"
                value={amount}
                min={r.min}
                max={r.full ? r.balance : r.max}
                onChange={(e) => A(e.target.value)}
              />
            </label>
            {valid ? (
              <div className="callout stack">
                <div className="row">
                  <span>Tax and levy included</span>
                  <b>{money(taxPortion(b, selected))}</b>
                </div>
                <div className="row">
                  <span>Pay now</span>
                  <b>{money(selected)}</b>
                </div>
                <div className="row">
                  <span>Remaining balance</span>
                  <b>{money(round(b.balance - selected))}</b>
                </div>
              </div>
            ) : (
              <p role="alert">Choose an allowed amount.</p>
            )}
            {test && <small>This is a simulation. No card or mobile money details are needed.</small>}
          </div>
        </Modal>
      )}
      {receipt && (
        <Modal
          header="Payment receipt"
          close={() => R(null)}
          footer={
            <button className="secondary" onClick={() => window.print()}>
              <Printer />
              Print
            </button>
          }
        >
          <div className="receipt stack">
            <CheckCircle2 />
            <h3>{h.name}</h3>
            <p>{receipt.provider === 'Test' ? 'TEST PAYMENT · NO FUNDS TRANSFERRED' : receipt.method}</p>
            <p>
              {receipt.date} · {b.id}
            </p>
            <p>{receipt.reference}</p>
            {receipt.walletAfter != null && (
              <div className="row">
                Test wallet after payment<b>{money(receipt.walletAfter)}</b>
              </div>
            )}
            <div className="row">
              Amount paid<b>{money(receipt.amount)}</b>
            </div>
            <div className="row">
              Tax & levy included<b>{money(receipt.taxIncluded || 0)}</b>
            </div>
            <div className="row">
              Current balance<b>{money(b.balance)}</b>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
export function Selection({ value, onChange }) {
  const { h, d } = useHotel(),
    b = d.stays.find((x) => x.id === value.booking)
  return (
    <>
      <p>Select one or more services. Each team will receive a separate request.</p>
      <div className="servicechoices">
        {services(h, b).map((s) => {
          const selected = value.categories.includes(s.name)
          return (
            <label key={s.name} className={selected ? 'selected' : ''}>
              <input
                type="checkbox"
                checked={selected}
                onChange={() =>
                  onChange({
                    ...value,
                    categories: selected
                      ? value.categories.filter((k) => k !== s.name)
                      : [...value.categories, s.name],
                  })
                }
              />
              <span>
                {s.name}
                <small className="block">{s.department}</small>
              </span>
            </label>
          )
        })}
      </div>
      {value.categories.includes('Feedback') && (
        <label>
          Rating
          <select
            required
            value={value.rating || ''}
            onChange={(e) => onChange({ ...value, rating: e.target.value })}
          >
            <option value="">Choose a rating</option>
            {[1, 2, 3, 4, 5].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
      )}
      <label>
        Additional details
        <textarea value={value.notes || ''} onChange={(e) => onChange({ ...value, notes: e.target.value })} />
      </label>
    </>
  )
}
