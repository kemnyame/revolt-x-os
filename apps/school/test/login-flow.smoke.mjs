import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import { loginFrontend, adminLoginFrontend, adminPasswordResetFrontend } from '../dist/login-ui.js';

test('staff and administrator sign-in use the school mark as their only image', () => {
  for(const html of [loginFrontend,adminLoginFrontend]){
    const {document}=parseHTML(html);
    assert.deepEqual([...document.querySelectorAll('img')].map(img=>img.getAttribute('src')),['/school-icon-192.png']);
    assert.doesNotMatch(html,/school-classroom\.webp/);
    assert.ok(document.querySelector('header #mobileSetup'));
    assert.ok(document.querySelector('main #schoolCredentials'));
  }
});

test('School staff login browser script parses', () => {
  const match=loginFrontend.match(/<script>([\s\S]*?)<\/script>/i);
  assert.ok(match?.[1]);
  assert.doesNotThrow(()=>new Function(match[1]));
});

test('School staff login uses an automatic school context, Staff ID and password', () => {
  assert.doesNotMatch(loginFrontend,/Select your school/);
  assert.match(loginFrontend,/<input id="schoolId" type="hidden"/);
  assert.doesNotMatch(loginFrontend,/\/api\/auth\/schools/);
  assert.match(loginFrontend,/Staff ID/);
  assert.match(loginFrontend,/Password/);
  assert.match(loginFrontend,/\/api\/auth\/staff-id-login/);
  assert.match(loginFrontend,/type="password"/);
  assert.match(loginFrontend,/schoolId:schoolId,staffId:staffId,password:password/);
  assert.doesNotMatch(loginFrontend,/Administrator email/);
  assert.match(loginFrontend,/<a id="otherLogin" href="\/admin-login">Administrator<\/a>/);
});

test('School Administrator has a separate email and password login', () => {
  const match=adminLoginFrontend.match(/<script>([\s\S]*?)<\/script>/i);
  assert.ok(match?.[1]);
  assert.doesNotThrow(()=>new Function(match[1]));
  assert.match(adminLoginFrontend,/<h1>Administrator sign-in<\/h1>/);
  assert.match(adminLoginFrontend,/Administrator email/);
  assert.match(adminLoginFrontend,/<input id="password" type="password" name="password" autocomplete="current-password"/);
  assert.match(adminLoginFrontend,/\/api\/auth\/admin-login/);
  assert.match(adminLoginFrontend,/schoolId:schoolId,email:email,password:password/);
  assert.doesNotMatch(adminLoginFrontend,/id="staffId"/);
  assert.match(adminLoginFrontend,/<a id="otherLogin" href="\/login">Staff<\/a>/);
});


test('School Administrator reset link opens a new-password form', () => {
  const match=adminPasswordResetFrontend.match(/<script>([\s\S]*?)<\/script>/i);
  assert.ok(match?.[1]);
  assert.doesNotThrow(()=>new Function(match[1]));
  assert.match(adminPasswordResetFrontend,/Reset your administrator password/);
  assert.match(adminPasswordResetFrontend,/New password/);
  assert.match(adminPasswordResetFrontend,/Confirm new password/);
  assert.match(adminPasswordResetFrontend,/\/api\/auth\/admin-password-reset/);
});

