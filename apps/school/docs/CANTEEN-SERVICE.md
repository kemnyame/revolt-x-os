# School canteen service — first release

School-operated optional meal purchases only. Keep mandatory feeding or breakfast
fees in the existing fee workflow; do not publish them as paid optional meals.
This release does not yet enforce meal-entitlement reconciliation against fees.

## Setup
- Existing School migrations create menu and order tables and three assignable
  canteen permissions. Administrators have access; grant menu management to
  managers and order view plus collection to attendants through Access Management.
- Use the existing Paystack secret, currency, public base URL and signed webhook.
- Existing communication outbox must have live email and SMS providers configured
  and the retry worker running. Menu publication creates parent in-app alerts;
  verified payment and confirmed collection queue email and SMS.
- Existing finance clearing accounts 1010/1020/1030 must be active. Canteen
  payments use a separate income account, 4205. Confirm account code availability
  and accounting policy before rollout.

## Acceptance tests (staging, test payment credentials only)
1. Create a future breakfast/lunch/snack draft; ensure another school cannot see it.
2. Publish and verify an in-app alert and the menu in a linked parent's portal.
3. Attempt ordering for an unlinked child; expect rejection. Ensure amounts are
   server-derived. Double-click or use another linked guardian; no duplicate order.
4. Use Paystack test mode. Verify correct reference/amount/currency, including
   callback and signed webhook replay. Check one balanced journal and one
   confirmation per channel. Wrong amount or signature must not mark paid.
5. Verify an unpaid meal cannot be collected; wrong code fails. Verify successful
   collection only on serving date and that duplicate collection is rejected.
6. Check parent in-app alert, email and SMS delivery statuses; provider absence must
   not be displayed as delivery success. Verify school/role isolation.
7. Check daily dashboard total and collection timestamp, and finance journal.
8. Recheck existing mandatory school fees, parent portal and mobile login.

## Before production
Run build, migration and smoke tests on an isolated database. Complete checkout
recovery for failed initialization, refunds/cancellations, automated feeding-fee
entitlement checks, native/mobile UI, advanced reports, inventory, vendor
settlements, multi-meal checkout and subscription features. This first release is
not intended to accept production money until verified. Do not use real student
records for test purchases.
