import {connectionHead,schoolConnectionForm} from './school-connection.js';

export const schoolEntryHead=connectionHead+`<style>
/* Portal design is served by the versioned shared stylesheet. */
.school-signin [hidden]{display:none!important}
</style>`;

export function signInLayout(admin:boolean){
 const self=admin?'/admin-login':'/login',peer=admin?'/login':'/admin-login';
 const brand='<span class="ws-book" aria-hidden="true"></span>Revolt School';
 const fields=admin?`<label for="email">Administrator email</label><input id="email" name="username" type="email" autocomplete="username" autocapitalize="none" spellcheck="false" required>`:
   `<label for="staffId">Staff ID</label><input id="staffId" name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="e.g. STF-000001" required>`;
 const staff=`<a ${admin?'id="otherLogin"':'id="currentLogin" aria-current="page"'} href="${admin?peer:self}">Staff</a>`;
 const administrator=`<a ${admin?'id="currentLogin" aria-current="page"':'id="otherLogin"'} href="${admin?self:peer}">Administrator</a>`;
 return `<main class="shell school-signin">
  <aside class="entry-story">
  <div class="entry-logo">${brand}</div>
  <div class="entry-message">
    <h2 class="entry-headline">Welcome back.</h2>
    <p class="entry-copy">${admin?'Manage enrolment, school accounts and staff access.':'Open your classes, record attendance and check school updates.'}</p>
  </div>
  <div class="ws-campus" aria-hidden="true"></div>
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
