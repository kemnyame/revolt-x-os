import {connectionHead,schoolConnectionForm} from './school-connection.js';

export const schoolEntryHead = connectionHead + `<style>
@font-face{font-family:"DM Serif Text";src:url("/school-entry-serif.woff2") format("woff2");font-style:normal;font-weight:400;font-display:swap}
.school-entry{
  --ink:#182e27;--green:#174b3b;--muted:#52655b;--line:#d9ded6;--paper:#f5f4ed;
  display:flow-root;min-height:100vh;min-height:100dvh;background:var(--paper);color:var(--ink);
  font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;
}
.school-entry *{box-sizing:border-box}
.entry-masthead{
  position:relative;isolation:isolate;overflow:hidden;min-height:clamp(200px,29vh,270px);
  border-bottom:3px solid #beac76;background:#133f35;color:#fff;
}
.entry-masthead::before{
  content:"";position:absolute;z-index:-1;inset:0 0 0 51%;pointer-events:none;
  background:repeating-linear-gradient(126deg,transparent 0 25px,rgba(228,235,202,.1) 25px 26px);
  mask-image:linear-gradient(to right,transparent,#000 65%);
}
.entry-bar{
  max-width:1220px;margin:0 auto;padding:24px clamp(24px,5vw,70px);display:flex;
  justify-content:space-between;align-items:center;gap:16px;
}
.entry-wordmark{display:inline-flex;align-items:center;gap:11px;font-size:20px;font-weight:650;line-height:1.2;letter-spacing:-.035em}
.entry-wordmark img{width:39px;height:39px;border-radius:10px}
.school-entry .entry-mobile-link{
  display:inline-flex;align-items:center;justify-content:center;gap:11px;min-height:44px;
  padding:8px 15px;color:#f3f6ef;border:1px solid #68877a;border-radius:9px;
  font-size:13px;font-weight:650;text-decoration:none;
}
.entry-mobile-link::before{content:"";height:16px;width:10px;border:1.6px solid currentColor;border-radius:3px;box-sizing:border-box}
.school-entry .entry-mobile-link:hover{background:#285247;border-color:#acbdb1}
.entry-main{
  position:relative;width:min(100% - 40px,476px);margin:clamp(-170px,-17vh,-109px) auto 52px;
  padding:clamp(26px,3.4vw,44px);border:1px solid #dbdfd5;border-radius:17px;background:#fff;
  box-shadow:0 14px 42px -21px rgba(29,59,42,.26),0 2px 6px rgba(29,59,42,.035);
}
.entry-main .entry-school{
  margin:0 0 7px;color:var(--green);font-size:13px;line-height:1.5;font-weight:650;overflow-wrap:anywhere;
}
.entry-main .entry-school:empty{display:none}
.school-entry h1{
  margin:0;color:var(--ink);font:400 clamp(36px,3.6vw,49px)/1.12 "DM Serif Text",Georgia,serif;
  letter-spacing:-.035em;overflow-wrap:break-word;
}
.entry-tabs{
  display:grid;grid-template-columns:1fr 1fr;gap:3px;margin:23px 0 22px;padding:4px;
  border:1px solid #dce3da;border-radius:10px;background:#f1f4ee;
}
.school-entry .entry-tabs a{
  display:grid;place-items:center;min-height:40px;border:1px solid transparent;border-radius:7px;
  padding:7px 9px;font-size:14px;line-height:1.25;font-weight:600;color:#486052;text-decoration:none;
}
.school-entry .entry-tabs a:hover{background:#e4ebe1}
.school-entry .entry-tabs a[aria-current=page]{border-color:#c6d4c8;background:#fff;color:#174b3b;box-shadow:0 1px 3px #1a372815}
.entry-main label:not(.password-visibility){display:block;margin:16px 0 6px;color:var(--ink);font-size:14px;line-height:1.45;font-weight:650}
.entry-main .school-connect{margin:0;display:block}
.entry-main .school-connect label,.entry-main #schoolCredentials>label:first-of-type{margin-top:0}
.entry-main input:not([type=checkbox]):not([type=hidden]){
  display:block;width:100%;min-height:48px;margin:0;padding:11px 13px;border:1px solid #99aa9d;border-radius:8px;
  background:#fff;color:var(--ink);font-family:inherit;font-size:16px;font-weight:400;line-height:1.4;
}
.entry-main input::placeholder{color:#66776e;opacity:1}
.entry-main .school-connect #schoolAddressHint,.entry-main .school-connect .connect-feedback,.entry-main .entry-help p{
  color:var(--muted);font:400 13px/1.55 Inter,system-ui,sans-serif;
}
.entry-main .school-connect #schoolAddressHint{margin:0 0 9px}
.entry-main .school-connect .connect-feedback{margin:9px 0 0}
.entry-main .school-connect .connect-feedback:empty,.entry-main #status:empty{display:none}
.entry-main input[aria-invalid=true],.entry-main input:user-invalid{border-color:#a43a29}
.entry-main .password-visibility{display:inline-flex;align-items:center;gap:8px;min-height:32px;margin:3px 0 0;color:var(--muted);font-size:13px;font-weight:500}
.entry-main .password-visibility input{width:16px;height:16px;margin:0;accent-color:var(--green)}
.entry-main #signin,.entry-main .school-connect button{
  display:block;width:100%;min-height:48px;margin:16px 0 0;padding:11px 16px;border:1px solid var(--green);
  border-radius:8px;background:var(--green);color:#fff;font:650 15px/1.4 Inter,system-ui,sans-serif;cursor:pointer;
}
.entry-main #signin:hover,.entry-main .school-connect button:hover{background:#0e3b2d}
.entry-main #signin:disabled,.entry-main .school-connect button:disabled{opacity:.62;cursor:wait}
.entry-main .school-connection,.entry-main .entry-help{margin:11px 0 0}
.entry-main .school-connection{margin-top:20px;padding-top:10px;border-top:1px solid var(--line)}
.entry-main summary{padding:6px 0;min-height:34px;color:var(--green);font-size:13px;line-height:1.5;font-weight:650;cursor:pointer}
.entry-main summary::marker{color:#628570}
.entry-main details[open]>.school-connect{margin-top:6px}
.entry-main .entry-help{margin-top:0}
.entry-main .entry-help p{margin:3px 0 6px}
.entry-main #schoolCredentials[hidden]~.school-connection{margin:0;padding:0;border:0}
.entry-main #schoolCredentials[hidden]~.school-connection>summary{display:none}
.entry-main #schoolCredentials[hidden]~.school-connection>.school-connect{margin:0}
.entry-main #status:not(:empty),.entry-main #sessionExpired:not([hidden]){margin:15px 0;padding:10px 12px;border-radius:7px;font-size:13px;line-height:1.5}
.entry-main #retrySignIn{width:auto;min-height:40px;margin:0 0 12px;padding:6px 13px;border:1px solid #a9bcb0;border-radius:7px;background:white;color:var(--green)}
.school-entry :focus-visible{outline:3px solid #367b82;outline-offset:3px}
.entry-masthead :focus-visible{outline-color:#f1d790}
.school-entry [hidden]{display:none!important}
@media(max-width:560px){
  .entry-bar{padding:14px 17px}.entry-wordmark{gap:8px;font-size:17px}.entry-wordmark img{width:32px;height:32px}
  .school-entry .entry-mobile-link{min-height:42px;padding:7px 10px;gap:7px;font-size:12px}
  .entry-masthead{min-height:165px}.entry-main{width:min(100% - 28px,460px);margin:-78px auto 28px;padding:25px 21px;border-radius:14px}
  .entry-tabs{margin:18px 0 19px}.entry-main summary{min-height:42px}
}
@media(max-width:360px){.entry-main{padding:23px 16px}.entry-mobile-link::before{display:none}}
</style>`;

export function signInLayout(admin:boolean){
  const staff = `<a ${admin?'id="otherLogin"':'id="currentLogin" aria-current="page"'} href="/login">Staff</a>`;
  const administrator = `<a ${admin?'id="currentLogin" aria-current="page"':'id="otherLogin"'} href="/admin-login">Administrator</a>`;
  const identifier = admin
    ? '<label for="email">Administrator email</label><input id="email" name="username" type="email" autocomplete="username" autocapitalize="none" spellcheck="false" required>'
    : '<label for="staffId">Staff ID</label><input id="staffId" name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="e.g. STF-000001" required>';

  return `<div class="school-entry">
    <header class="entry-masthead"><div class="entry-bar">
      <span class="entry-wordmark"><img src="/school-icon-192.png" width="39" height="39" alt="">Revolt School</span>
      <a id="mobileSetup" href="/mobile/setup" class="entry-mobile-link">Set up mobile app</a>
    </div></header>
    <main id="signinView" class="entry-main" tabindex="-1">
      <p id="schoolName" class="entry-school" aria-live="polite"></p>
      <h1>${admin?'Administrator sign-in':'Staff sign-in'}</h1>
      <nav class="entry-tabs" aria-label="Account type">${staff}${administrator}</nav>
      <p id="sessionExpired" class="help" hidden>Your session expired. Please sign in again.</p>
      <form id="schoolCredentials" method="post" hidden>
        <input id="schoolId" type="hidden">${identifier}
        <label for="password">Password</label><input id="password" type="password" name="password" autocomplete="current-password" required>
        <button id="signin" type="submit" disabled>${admin?'Sign in as administrator':'Sign in'}</button>
      </form>
      <div id="status" role="status" aria-live="polite"></div>
      <button id="retrySignIn" type="button" hidden>Retry loading sign-in</button>
      <details id="schoolConnect" class="school-connection" open><summary>Use a different school link</summary>${schoolConnectionForm(admin?'admin':'staff')}</details>
      <details class="entry-help" id="firstSignIn" hidden><summary>${admin?'Need to reset your password?':'Signing in for the first time?'}</summary>
        <p>${admin?'Contact the administrator who manages your school licence to request a password reset.':'Use the temporary password from your school. You’ll choose your own password after you sign in.'}</p>
      </details>
    </main>
  </div>`;
}
