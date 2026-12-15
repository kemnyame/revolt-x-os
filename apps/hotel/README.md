# Revolt-X Hotel

Node service, React client and PostgreSQL storage. The hotel is a separate application in the Revolt-X OS repository. Hotel operational records and passwords stay in the hotel's database. The Core OS commercial page uses signed, short-lived, single-use instructions for provisioning and licensing. No business data is written to the School application.

## Run

Use Node 22.17 or newer and run `npm ci --include=dev`, `npm test`, `npm run build`, and `npm start`. Configure DATABASE_URL for a dedicated PostgreSQL database, OS_PROVIDER for the OS provider organisation UUID and MFA_KEY as a random, persistent 32-byte base64 key. Database objects are created on first start. A LOCAL_DB=true process outside Render uses an ephemeral PGlite database for tests only.

An optional BOOTSTRAP_HASH (SHA-256 hex digest of a random secret, never the secret itself) provisions the isolated palm-court training hotel once. The owner redeems the secret on the hotel activation page within 30 days. The sample's 90-day licence is configurable in OS. Other hotels are empty and receive a unique eight-character temporary password valid for 48 hours. Sign in at the hotel URL and replace it with a password of at least twelve characters. Create, reset and suspend administrator accounts under Administrators in Revolt-X OS. Hotel administrators manage other staff in Access management. Existing legacy invitations can be redeemed using the older activation screen. Keep secrets out of Git. Authenticate separately for each tenant at /h/HOTEL-CODE/. Guest access uses ?guest=1. The staff administrator controls role mappings, service routing, dropdown lists and payment rules in Settings.

## Payment handling

The training hotel starts each signed-in account with a GHS 10,000 test wallet. Payment authorisations, debits and test refunds are simulated. A guest can add exactly the test credit needed for a larger pending payment. The internal transaction table and guest accounts show these as test records. No payment credentials are requested. Other hotels use recorded reception collections until the operator supplies a hosted checkout secret under PAYSTACK_HOTELCODE (uppercase slug with hyphens replaced by underscores). Confirm merchant identity, callbacks, refund flows and real tax treatment in a controlled environment before collecting money. The hosted provider return and explicit status check both verify the reference, amount and currency on the server. Never attempt to resolve an ambiguous settlement by collecting it a second time.

Percentages use the gross bill. A pending reservation retains its original required deposit. Its first instalment covers that amount, even if a subsequent rule is lower. A small outstanding balance can be cleared. The full-balance exception can be disabled. The fixed tax applies once to each stay. Percentage tax and levy apply to room and restaurant sales. Tax is allocated in cents across payments. Settled amounts cover the accommodation and other non-POS charges, then room-posted orders in posting order.

## Operations

Each tenant has a separate versioned hotel document. Mutations acquire a row lock, validate linked records, append an audit entry and commit within one database transaction. The daily snapshot covers hotel records on the first change of each day. Back up the entire database separately to preserve documents, credentials, transaction and licence history. The legacy SQLite recovery helper and migrations are retained only for the historical schema regression tests. Monitor database size, query latency and concurrent edits. Benchmark and review security before commercial rollout. User registration identifies an account by its internal ID, without inferring a link to existing reservations from a supplied email address.

Optional HOTEL_SERVICE_HOTELCODE credentials authorise tenant-specific jobs, inventory, attendance and channel routes under /api/HOTEL-CODE/v1/. An HTTPS bridge can be configured with HOTEL_BRIDGE_URL and HOTEL_BRIDGE_KEY for approved message delivery. Integrations, external communications, store publication and live payment settlement require separate operator configuration.


## Front desk and communications

Check-in opens the payment form if the user can collect and the balance is positive. Cash transactions can open a shift atomically. Finance shows the current operator's float and expected till total. Each posted payment has an account snapshot, available through the staff payment list and My stays. The receipt uses the property's current logo. Earlier receipts first issued on the upgrade use the available account history.

Settings → Notifications configures Resend and Twilio per property. Provider keys are encrypted using the deployment encryption key and a tenant-specific context. Set the approved WhatsApp template's first variable to the update text. Enable channels individually and collect guest consent through the booking or guest profile. An optional operations address receives record references. The training tenant can only preview messages. Sending in another tenant requires its own verified sender and active licence. The outbox is committed with the business transaction. Accepted indicates provider acceptance only. Check provider logs for unknown results. A rejected delivery can be retried in the history. The service processes queued work while awake and resumes on startup.

The data upgrade enriches the original training property once. It creates no user accounts. Training payroll bands, tax identifiers, prices and messages are fictional.
