CREATE TABLE IF NOT EXISTS properties (
 id text primary key, organisation_id text not null, slug text unique not null, name text not null,
 license jsonb not null, document jsonb not null, version int not null default 1,
 created_at timestamptz not null default now()
);
CREATE INDEX IF NOT EXISTS hotel_provider ON properties(organisation_id);
CREATE TABLE IF NOT EXISTS accounts(
 id text primary key, tenant text not null references properties(id), email text not null, name text not null,
 kind text not null check(kind in ('staff','guest')), password_hash text, activation text, expires timestamptz,
 totp text, recovery text, enrolled boolean not null default false, last_counter bigint default 0,
 unique(tenant,email), unique(tenant,id)
);
CREATE TABLE IF NOT EXISTS sessions(
 token text primary key, tenant text not null, account text not null, verified boolean not null, created_at timestamptz default now(),
 last_used timestamptz not null default now(), foreign key (tenant,account) references accounts(tenant,id)
);
CREATE INDEX IF NOT EXISTS hotel_sessions ON sessions(tenant,account);
CREATE TABLE IF NOT EXISTS events(
 id bigserial primary key, tenant text not null references properties(id), actor text not null, action text not null,
 target text, details text, at timestamptz not null default now()
);
CREATE INDEX IF NOT EXISTS hotel_timeline ON events(tenant,id desc);
CREATE TABLE IF NOT EXISTS requests(
 tenant text references properties(id), actor text, key text, result jsonb not null, fingerprint text not null,
 created_at timestamptz not null default now(), primary key(tenant,actor,key)
);
CREATE TABLE IF NOT EXISTS attachments(tenant text references properties(id), id text, body bytea not null,primary key(tenant,id));
CREATE TABLE IF NOT EXISTS snapshots(tenant text references properties(id), day date, document jsonb not null,primary key(tenant,day));
CREATE TABLE IF NOT EXISTS grants_used (nonce text primary key, at timestamptz not null default now());
CREATE TABLE IF NOT EXISTS hotel_outbox (id bigserial primary key, organisation_id text not null, tenant text references properties(id), event_type text not null, data jsonb not null, at timestamptz not null default now());
CREATE TABLE IF NOT EXISTS transactions(tenant text references properties(id), reference text, payment text not null, booking text not null,
 mode text not null, amount numeric(16,2) not null check(amount>0), tax numeric(16,2), status text not null, updated_at timestamptz default now(),
 primary key(tenant,reference),unique(tenant,payment));

CREATE TABLE IF NOT EXISTS test_wallet_entries(
 tenant text, account text, reference text, delta numeric(16,2) not null check(delta<>0),
 at timestamptz not null default now(),primary key(tenant,reference),
 foreign key(tenant,account) references accounts(tenant,id)
);
CREATE INDEX IF NOT EXISTS test_wallet_history ON test_wallet_entries(tenant,account,at desc);

CREATE TABLE IF NOT EXISTS notification_settings(tenant text primary key references properties(id),settings jsonb not null);
CREATE TABLE IF NOT EXISTS notifications(
 id bigserial primary key,tenant text not null references properties(id),channel text not null,recipient text not null,
 subject text not null,body text not null,reference text not null,status text not null,audience text not null,
 attempts int not null default 0, provider_id text,detail text,at timestamptz default now(),changed timestamptz default now()
);
CREATE INDEX IF NOT EXISTS hotel_notification_history ON notifications(tenant,id desc);
CREATE INDEX IF NOT EXISTS hotel_notification_queue ON notifications(id) WHERE status='Queued';
UPDATE notifications SET status='Unknown',detail='Interrupted. Check provider logs.' WHERE status='Sending' AND changed < now()-interval '5 minutes';
