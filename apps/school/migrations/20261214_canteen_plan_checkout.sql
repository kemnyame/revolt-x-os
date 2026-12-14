-- A plan purchase groups separately traceable meal orders under one verified payment.
CREATE TABLE IF NOT EXISTS canteen_plan_checkouts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organisation_id uuid NOT NULL,
 subscription_id uuid NOT NULL REFERENCES canteen_subscriptions(id),
 student_id uuid NOT NULL REFERENCES students(id), guardian_id uuid NOT NULL REFERENCES guardians(id),
 reference text NOT NULL UNIQUE, currency text NOT NULL, total_minor integer NOT NULL CHECK(total_minor>0),
 authorization_url text, status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','paid')),
 created_at timestamptz NOT NULL DEFAULT now(), paid_at timestamptz,
 UNIQUE(organisation_id,id)
);
ALTER TABLE canteen_orders ADD COLUMN IF NOT EXISTS checkout_group_id uuid;
ALTER TABLE canteen_orders ADD COLUMN IF NOT EXISTS provider_payment_reference text;
ALTER TABLE canteen_orders ADD CONSTRAINT canteen_order_checkout_fk FOREIGN KEY(organisation_id,checkout_group_id) REFERENCES canteen_plan_checkouts(organisation_id,id);
CREATE INDEX IF NOT EXISTS canteen_order_checkout_idx ON canteen_orders(checkout_group_id);
