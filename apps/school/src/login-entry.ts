import {connectionHead,schoolConnectionForm} from './school-connection.js';

export const schoolEntryHead=connectionHead+`<style>
body[data-portal=login]>.shell.school-signin{display:grid;grid-template-columns:minmax(300px,.95fr) minmax(380px,1.05fr);max-width:none;min-height:100dvh;background:#fff}
body[data-portal=login] .school-signin .entry-story{position:relative;isolation:isolate;overflow:hidden;display:flex;flex-direction:column;align-items:flex-start;justify-content:space-between;min-height:100%;padding:clamp(24px,4vw,64px);background:#174637;color:#fff}
.entry-story>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:49% 45%;z-index:-2}
.entry-story:after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(180deg,rgba(9,34,27,.56),transparent 33%,transparent 60%,rgba(8,31,24,.82))}
.entry-logo{display:inline-flex;align-items:center;gap:12px;font:650 19px/1.2 system-ui;color:inherit;letter-spacing:-.03em}
.entry-logo img{width:43px;height:43px;border-radius:10px}
.entry-caption{font:500 15px/1.5 system-ui}.entry-caption a{display:block;color:#f5f6f3;font:400 11px/1.5 system-ui;text-decoration:underline;text-underline-offset:3px}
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
  <aside class="entry-story"><img src="/school-classroom.webp" alt="Pupils writing at their desks in an English class in Accra"><div class="entry-logo">${brand}</div><div class="entry-caption">English class in Accra, Ghana<a href="https://commons.wikimedia.org/wiki/File:Ghana_school_children_(8203372110).jpg" target="_blank" rel="noopener">Photo by A. Kauffeld for USAID</a></div></aside>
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
