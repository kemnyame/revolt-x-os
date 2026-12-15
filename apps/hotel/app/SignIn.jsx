import React, { useState } from 'react'
import { Building2, ArrowRight, ArrowUpRight, KeyRound, Eye, EyeOff } from 'lucide-react'
import { slug, base } from './paths'
import { Logo } from './ui'
export default function SignIn({ hotel }) {
  const params = new URLSearchParams(location.search)
  const [mode, M] = useState(
      params.get('login') === 'activate'
        ? 'activate'
        : params.get('login') === 'register'
          ? 'register'
          : 'login',
    ),
    [property, P] = useState(slug),
    [busy, B] = useState(false),
    [err, E] = useState(''),
    [visible, S] = useState(false)
  const guest = params.has('guest'),
    creating = mode === 'register',
    activating = mode === 'activate'
  const target = '/h/' + property + '/'
  async function submit(e) {
    e.preventDefault()
    const data = Object.fromEntries(new FormData(e.currentTarget))
    E('')
    B(true)
    try {
      const r = await fetch('/api/' + property + '/v1/' + mode, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const z = await r.json()
      if (!r.ok) throw Error(z.error || 'Unable to sign in.')
      const p = new URLSearchParams(location.search)
      p.delete('login')
      if (z.role === 'Guest' || guest) p.set('guest', '1')
      location.assign(target + (p.toString() ? '?' + p : ''))
    } catch (e) {
      E(e.message)
      B(false)
    }
  }
  return (
    <div className="gate">
      <section className="welcome">
        <Logo />
        <div>
          <small>REVOLT-X &nbsp; / &nbsp; HOSPITALITY</small>
          <h1>{guest ? 'Your stay, from arrival to checkout.' : 'Hotel operations, in one place.'}</h1>
        </div>
      </section>
      <section className="entry">
        <form onSubmit={submit}>
          <div className="row">
            <span className="entrytag">
              <Building2 size={17} /> {property === slug && hotel ? hotel : 'Revolt-X Hotel'}
            </span>
            <a href={target + '?guest=1'}>
              Guest portal <ArrowUpRight size={16} />
            </a>
          </div>
          <h1>
            {creating
              ? 'Create a guest account'
              : activating
                ? 'Activate staff access'
                : guest
                  ? 'Guest sign in'
                  : 'Staff sign in'}
          </h1>
          <p>
            {creating
              ? 'Book rooms, make payments and track your requests.'
              : activating
                ? 'Enter the private code from your administrator and choose a password.'
                : 'Enter your hotel code and account details.'}
          </p>
          <label>
            Hotel code
            <input
              required
              pattern="[a-z0-9\-]{3,48}"
              value={property}
              onChange={(e) => P(e.target.value.toLowerCase().trim())}
            />
          </label>
          {creating && (
            <label>
              Full name
              <input required name="name" autoComplete="name" />
            </label>
          )}
          <label>
            Email address
            <input type="email" name="email" autoComplete="username" required />
          </label>
          {activating && (
            <label>
              Activation code
              <input type="password" name="code" autoComplete="one-time-code" required />
            </label>
          )}
          <label>
            {activating ? 'New password' : 'Password'}
            <div className="pword">
              <input
                type={visible ? 'text' : 'password'}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                minLength="12"
                maxLength="160"
                name="password"
                required
                placeholder={mode === 'login' ? '' : 'At least 12 characters'}
              />
              <button type="button" onClick={() => S(!visible)} aria-label="Show or hide password">
                {visible ? <EyeOff /> : <Eye />}
              </button>
            </div>
          </label>
          {err && (
            <div className="warnbox" role="alert">
              {err}
            </div>
          )}
          <button className="primary">
            {busy
              ? 'Please wait…'
              : creating
                ? 'Create guest account'
                : activating
                  ? 'Activate and sign in'
                  : 'Sign in'}{' '}
            <ArrowRight size={17} />
          </button>
          <div className="row wrap">
            {guest ? (
              <button
                type="button"
                onClick={() => {
                  M(creating ? 'login' : 'register')
                  E('')
                }}
              >
                {creating ? 'I have an account' : 'Create guest account'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  M(activating ? 'login' : 'activate')
                  E('')
                }}
              >
                <KeyRound size={16} />
                {activating ? 'Back to sign in' : 'Activate or reset access'}
              </button>
            )}
            <a href={target + (guest ? '' : '?guest=1&login=register')}>
              {guest ? 'Staff sign in' : 'New guest'}
            </a>
          </div>
        </form>
      </section>
    </div>
  )
}
