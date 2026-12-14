# Revolt School canteen service

Canteen is integrated into the existing School workspace, guardian portal and
mobile parent interface. It uses existing school identity, access permissions,
Paystack, finance journals and the communication outbox.

## Access and setup
- Administrators can grant menu management, order viewing, collection,
  inventory management and finance management separately.
- Schools may map unusual fee item names to breakfast, lunch or snack coverage.
  Assigned feeding charges in the relevant academic year/term block new canteen
  payments even if those charges have not yet been paid. Unrecognised local
  fee names require explicit mapping. This is a checkout safeguard, not a
  replacement for the school's existing fee collection and feeding entitlement process.
- Set portion capacity and optional vendor cost when creating each menu.
  Inventory stock-in/out records are maintained by staff; automatic recipe
  consumption and ingredient costing are not yet implemented.
- Parents can make a date-based meal plan (up to 91 days), select eligible
  published meals and make one prepaid checkout. Each meal is individually
  traceable and collectible. Plans do not automatically renew or debit cards.
  Cancelling a plan does not cancel existing paid orders.
- Canteen sales post to income account 4205 and existing clearing accounts
  1010/1020/1030. Vendor costs accrue at confirmed collection to expense 5900
  and payable 2000. Settlement records document completed bank payments and
  post the corresponding journal; they do not initiate transfers.
- Refunds require finance permission, a reason and a verified, uncollected
  order. The provider must confirm the refund as processed before the financial
  reversal and refund notification are posted. A plan meal can be refunded
  against the original combined payment. Uncertain provider operations require
  finance reconciliation; do not create another charge or refund.
- Email and SMS are queued by the existing communication outbox and require
  configured providers and its retry worker. The parent portal also stores
  in-app alerts.

## Automated isolated acceptance test
Run `npm test` from apps/school. The canteen-operations smoke test creates a
fresh in-memory PGlite database, applies the canteen migrations, seeds fictional
students, guardians, fees, menus, vendors and inventory, and uses mocked Paystack
HTTP responses. No production connection or real contact information is used.
It exercises verified checkout, fee blocking, tenant/guardian isolation,
duplicate prevention, collection, email/SMS queueing, refund reconciliation,
stock controls, vendor journals, prepaid plan checkout and Excel download.

## Before enabling live purchases
- Apply migrations to a staging copy with the complete School schema and
  representative fee configuration, and confirm ledger account availability.
- Use real Paystack **test-mode** credentials to verify checkout callbacks,
  signed webhook replay, refunds and payment recovery. Confirm provider
  receipt, delivery and failure statuses using test email/SMS recipients.
- Verify the mobile payment return on an actual device.
- Confirm vendor bank references against independent bank evidence before
  recording settlements. Never use sample records or test payments in a live school.
- Review the pending-checkout recovery workflow for transactions whose
  initialization response was lost, particularly grouped checkouts. Reconcile
  them with the provider before cancelling or releasing reserved stock.
- Production deployment remains a separate release step after the staging
  checks, not a side effect of running the isolated tests.
