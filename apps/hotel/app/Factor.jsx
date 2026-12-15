import { apiRoot, base, logout } from './paths'
;('use client')
import React, { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { Logo } from './ui'
export default function Factor({ email, setup = false, close }) {
  const [data, D] = useState(null),
    [code, C] = useState(''),
    [error, E] = useState(''),
    [recover, R] = useState(false),
    [busy, B] = useState(false)
  async function submit(e) {
    e.preventDefault()
    B(true)
    E('')
    try {
      let step = setup && !data ? 'begin' : recover ? 'recover' : 'verify'
      let r = await fetch(apiRoot + 'factor', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() },
          body: JSON.stringify({ step, code }),
        }),
        result = await r.json()
      if (!r.ok) throw Error(result.error || 'Try another verification code.')
      if (result.secret) D(result)
      else location.reload()
    } catch (e) {
      E(e.message)
    } finally {
      B(false)
    }
  }
  return (
    <div className="splash factor">
      <form className="card panel stack" onSubmit={submit}>
        <Logo />
        <h2>{setup ? 'Set up an authenticator' : recover ? 'Use recovery code' : 'Two-step verification'}</h2>
        <small>{email}</small>
        {data ? (
          <>
            <div style={{ margin: 'auto' }}>
              <QRCodeSVG
                value={
                  'otpauth://totp/Revolt-X%20Hotel:' +
                  encodeURIComponent(email) +
                  '?secret=' +
                  data.secret +
                  '&issuer=Revolt-X%20Hotel'
                }
                size={164}
                marginSize={2}
              />
            </div>
            <p>
              Scan the code with an authenticator app. Save the single-use recovery code separately before
              continuing.
            </p>
            <div className="callout">{data.recovery}</div>
          </>
        ) : (
          setup && (
            <p>
              Protect your hotel account with a six-digit code. You will need your authenticator when you sign
              in from another device.
            </p>
          )
        )}
        {(!setup || data) && (
          <label>
            {recover ? 'Recovery code' : 'Authenticator code'}
            <input
              required
              autoComplete="one-time-code"
              value={code}
              onChange={(e) => C(e.target.value)}
              inputMode={recover ? 'text' : 'numeric'}
            />
          </label>
        )}
        {error && <p role="alert">{error}</p>}
        <button className="primary" disabled={busy}>
          {setup && !data ? 'Generate QR code' : recover ? 'Remove lost authenticator' : 'Verify code'}
        </button>
        {!setup ? (
          <button
            type="button"
            className="textlink"
            onClick={() => {
              R(!recover)
              C('')
            }}
          >
            {recover ? 'Use authenticator' : 'I lost my authenticator'}
          </button>
        ) : (
          <button type="button" className="secondary" onClick={close}>
            Cancel
          </button>
        )}
      </form>
    </div>
  )
}
