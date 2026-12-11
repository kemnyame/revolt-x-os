import {connectionHead,schoolConnectionForm} from './school-connection.js';

export const schoolEntryHead=connectionHead+`<style>
body[data-portal=login]>.shell.school-signin{display:grid;grid-template-columns:minmax(300px,.95fr) minmax(380px,1.05fr);max-width:none;min-height:100dvh;background:#fff}
body[data-portal=login] .school-signin .entry-story{position:relative;isolation:isolate;overflow:hidden;display:flex;flex-direction:column;align-items:flex-start;justify-content:space-between;gap:42px;min-height:100%;padding:clamp(32px,4.5vw,72px);background:linear-gradient(145deg,#0c322b 0%,#154b3c 58%,#1b5947 100%);color:#fff}
.entry-story:before{content:"";position:absolute;z-index:-1;inset:0;background:radial-gradient(ellipse at 100% 5%,rgba(153,219,180,.17),transparent 48%);pointer-events:none}
.entry-story:after{content:"";position:absolute;z-index:-1;width:430px;height:430px;border:1px solid rgba(210,241,225,.13);border-radius:50%;right:-250px;bottom:-210px;box-shadow:0 0 0 54px rgba(210,241,225,.035),0 0 0 108px rgba(210,241,225,.025);pointer-events:none}
.entry-logo{display:inline-flex;align-items:center;gap:12px;font:650 19px/1.2 system-ui;color:inherit;letter-spacing:-.03em}
.entry-logo img{width:43px;height:43px;border-radius:10px}
.entry-story .entry-logo{color:#fff}
.entry-story .entry-message{width:100%;max-width:520px;margin:auto 0}
.entry-story .entry-kicker{display:flex;align-items:center;gap:9px;color:#c0e2ce;font-size:11px;line-height:1.5;font-weight:700;letter-spacing:.16em;text-transform:uppercase}
.entry-story .entry-kicker:before{content:"";width:20px;height:2px;background:#a8d8ba;border-radius:2px}
.entry-story .entry-headline{color:#fff;font-size:clamp(31px,3.6vw,60px);line-height:1.08;letter-spacing:-.045em;font-weight:650;margin:17px 0 18px;max-width:12ch}
.entry-story .entry-copy{color:#d2e8dc;font-size:15px;line-height:1.65;margin:0;max-width:36ch}
.entry-story .entry-preview{border:1px solid rgba(219,246,229,.2);border-radius:20px;background:rgba(255,255,255,.075);padding:19px;margin-top:32px;max-width:470px}
.entry-story .entry-preview-head{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:0 1px 15px;color:#e7f4ec;font-weight:650;font-size:12px;letter-spacing:.01em}
.entry-story .entry-preview-dots{display:flex;gap:5px}
.entry-story .entry-preview-dots i{display:block;width:5px;height:5px;border-radius:50%;background:#b1d5c0}
.entry-story .entry-preview-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
.entry-story .entry-feature{display:flex;flex-direction:column;gap:10px;align-items:flex-start;min-width:0;border:1px solid rgba(233,250,240,.13);border-radius:12px;background:rgba(5,39,30,.28);padding:13px;color:#eaf5ee;font-size:12px;font-weight:600;line-height:1.35}
.entry-story .entry-feature svg{width:22px;height:22px;color:#b5e5c8;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.entry-story .entry-foot{display:flex;align-items:center;gap:8px;color:#c5e0d0;font-size:12px;line-height:1.5}
.entry-story .entry-foot svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;flex-shrink:0}
body[data-portal=login] .school-signin .form-side{display:flex;align-items:center;justify-content:center;padding:clamp(32px,5vw,80px);background:#fcfdfb}
body[data-portal=login] .school-signin .form-wrap{max-width:425px;width:100%}
.entry-mobile-brand{display:none}
body[data-portal=login] .school-signin h1{font-size:clamp(33px,3vw,48px);line-height:1.05;letter-spacing:-.05em;color:#173a2c;margin:0 0 10px;font-weight:650}
body[data-portal=login] .school-signin .entry-intro{margin:0 0 22px;color:#53665c;font-size:15px}
body[data-portal=login] .school-signin .school-name{font-size:13px;font-weight:650;color:#205944;margin:0 0 12px}
.school-signin .entry-tabs{display:flex;border-bottom:1px solid #cbd7cf;gap:22px;margin:0 0 22px}
.school-signin .entry-tabs a{padding:10px 2px;color:#54675c;font-size:14px;text-decoration:none;font-weight:600}
.school-signin .entry-tabs a[aria-current=page]{border-bottom:3px solid #216047;color:#174934}
.school-signin .entry-related{display:flex;gap:8px 22px;flex-wrap:wrap;border-top:1px solid #d3ded6;margin-top:21px;padding-top:16px;font-size:13px}
.school-signin .entry-related a{color:#1a5940;font-weight:650;text-underline-offset:3px}
.school-signin .entry-help{margin:15px 0;font:400 13px/1.5 system-ui;color:#586a60}
.school-signin #schoolCredentials .password-visibility{margin:8px 0 0}
.school-signin #schoolCredentials input:not([type=checkbox]),.school-signin .school-connect input{border:1px solid #a6b7ac;min-height:46px;border-radius:8px}
.school-signin #signin,.school-signin .school-connect button{background:#205944;color:white;min-height:46px;border-radius:8px}
.school-signin :focus-visible,.school-recovery :focus-visible,.school-connect :focus-visible{outline:3px solid #317b96;outline-offset:3px}
.school-signin [hidden]{display:none!important}
@media(max-width:760px){body[data-portal=login]>.shell.school-signin{display:block;min-height:100dvh}.school-signin .entry-story{display:none!important}.entry-mobile-brand{display:flex;color:#205944;margin-bottom:36px}.entry-mobile-brand img{width:35px;height:35px}body[data-portal=login] .school-signin .form-side{align-items:flex-start;padding:30px 23px 40px;min-height:100dvh}.school-signin .entry-tabs{margin-bottom:18px}}
</style>`;

export function signInLayout(admin:boolean){
 const self=admin?'/admin-login':'/login',peer=admin?'/login':'/admin-login';
 const brand='<img src="/school-icon-192.png" width="43" height="43" alt="">Revolt School';
 const fields=admin?`<label for="email">Administrator email</label><input id="email" name="username" type="email" autocomplete="username" autocapitalize="none" spellcheck="false" required>`:
   `<label for="staffId">Staff ID</label><input id="staffId" name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="e.g. STF-000001" required>`;
 const staff=`<a ${admin?'id="otherLogin"':'id="currentLogin" aria-current="page"'} href="${admin?peer:self}">Staff</a>`;
 const administrator=`<a ${admin?'id="currentLogin" aria-current="page"':'id="otherLogin"'} href="${admin?self:peer}">Administrator</a>`;
 return `<main class="shell school-signin">
  <aside class="entry-story">
  <div class="entry-logo">${brand}</div>
  <div class="entry-message">
    <div class="entry-kicker">Your school. Connected.</div>
    <h2 class="entry-headline">A smarter way to manage your school.</h2>
    <p class="entry-copy">Students, academics, school finances and parent engagement — all in one workspace.</p>
    <div class="entry-preview" aria-label="Revolt School features">
      <div class="entry-preview-head"><span>School workspace</span><span class="entry-preview-dots" aria-hidden="true"><i></i><i></i><i></i></span></div>
      <div class="entry-preview-grid">
        <div class="entry-feature"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10l9-5 9 5-9 5-9-5zM7 12v5c3 2 7 2 10 0v-5M21 10v7"/></svg><span>Student management</span></div>
        <div class="entry-feature"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg><span>Academics &amp; attendance</span></div>
        <div class="entry-feature"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18M7 15h4"/></svg><span>Finance &amp; accounts</span></div>
        <div class="entry-feature"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5 4v-4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM7 9h10M7 13h7"/></svg><span>Parent communication</span></div>
      </div>
    </div>
  </div>
  <div class="entry-foot"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></svg>School-specific sign-in &amp; role-based access</div>
  </aside>
  <section class="form-side"><div class="form-wrap"><div class="entry-logo entry-mobile-brand">${brand}</div>
  <p id="schoolName" class="school-name" aria-live="polite">Revolt School</p>
  <h1>${admin?'Administrator sign-in':'Staff sign-in'}</h1><p class="entry-intro">${admin?'Use your school administrator email and password.':'Use the Staff ID and password issued by your school.'}</p>
  <nav class="entry-tabs" aria-label="Account type">${staff}${administrator}</nav>
  <p id="sessionExpired" class="help" hidden>Your session expired. Please sign in again.</p>
  <form id="schoolCredentials" method="post" hidden><input id="schoolId" type="hidden">${fields}
  <label for="password">Password</label><input id="password" type="password" name="password" autocomplete="current-password" required>
  <button id="signin" type="submit" disabled>${admin?'Sign in as administrator':'Sign in'}</button></form>
  <div id="status" role="status" aria-live="polite"></div>
  <button id="retrySignIn" type="button" hidden>Retry loading sign-in</button>
  <details id="schoolConnect" class="school-connection" open><summary>Use a school link</summary>${schoolConnectionForm(admin?'admin':'staff')}</details>
  <p class="entry-help" id="firstSignIn" hidden>${admin?'For a password reset, contact the administrator who manages your school licence.':'On your first sign-in, use the temporary password from your school. You’ll then choose your own.'}</p>
  <div class="entry-related"><a id="mobileSetup" href="/mobile/setup">Set up mobile app</a></div>
  </div></section></main>`;
}
