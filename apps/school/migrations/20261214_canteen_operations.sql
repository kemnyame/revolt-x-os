-- Canteen operational extensions. Additive only.
CREATE TABLE IF NOT EXISTS canteen_vendors (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organisation_id uuid NOT NULL,
 name text NOT NULL, active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(organisation_id,id), UNIQUE(organisation_id,name)
);
ALTER TABLE canteen_menu_items ADD COLUMN IF NOT EXISTS portion_capacity integer NOT NULL DEFAULT 100 CHECK(portion_capacity>0);
ALTER TABLE canteen_menu_items ADD COLUMN IF NOT EXISTS vendor_id uuid;
ALTER TABLE canteen_menu_items ADD COLUMN IF NOT EXISTS vendor_cost_minor integer NOT NULL DEFAULT 0 CHECK(vendor_cost_minor>=0 AND vendor_cost_minor<=price_minor);
ALTER TABLE canteen_menu_items ADD CONSTRAINT canteen_menu_vendor_fk FOREIGN KEY(organisation_id,vendor_id) REFERENCES canteen_vendors(organisation_id,id);
ALTER TABLE canteen_orders ADD COLUMN IF NOT EXISTS vendor_id uuid;
ALTER TABLE canteen_orders ADD COLUMN IF NOT EXISTS vendor_cost_minor integer NOT NULL DEFAULT 0 CHECK(vendor_cost_minor>=0);
ALTER TABLE canteen_orders ADD COLUMN IF NOT EXISTS settlement_id uuid;
ALTER TABLE canteen_orders ADD COLUMN IF NOT EXISTS provider_transaction_id text;
ALTER TABLE canteen_orders ADD COLUMN IF NOT EXISTS provider_channel text;
ALTER TABLE canteen_orders ADD COLUMN IF NOT EXISTS refund_reference text UNIQUE;
ALTER TABLE canteen_orders ADD COLUMN IF NOT EXISTS refund_reason text;
ALTER TABLE canteen_orders ADD COLUMN IF NOT EXISTS refund_provider_id text;
ALTER TABLE canteen_orders ADD COLUMN IF NOT EXISTS refund_requested_at timestamptz;
ALTER TABLE canteen_orders ADD COLUMN IF NOT EXISTS refunded_at timestamptz;
ALTER TABLE canteen_orders DROP CONSTRAINT IF EXISTS canteen_orders_status_check;
ALTER TABLE canteen_orders ADD CONSTRAINT canteen_orders_status_check CHECK(status IN ('pending','paid','collected','failed','refund_pending','refunded'));
DROP INDEX IF EXISTS canteen_order_once;
CREATE UNIQUE INDEX canteen_order_once ON canteen_orders(organisation_id,student_id,menu_id) WHERE status IN ('pending','paid','collected','refund_pending');
CREATE TABLE IF NOT EXISTS canteen_fee_coverage (
 organisation_id uuid NOT NULL, fee_item_id uuid NOT NULL REFERENCES fee_items(id) ON DELETE CASCADE,
 meal_type text NOT NULL CHECK(meal_type IN ('breakfast','lunch','snack')),
 PRIMARY KEY(organisation_id,fee_item_id,meal_type)
);
CREATE TABLE IF NOT EXISTS canteen_subscriptions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organisation_id uuid NOT NULL, student_id uuid NOT NULL REFERENCES students(id),
 guardian_id uuid NOT NULL REFERENCES guardians(id), meal_type text NOT NULL CHECK(meal_type IN ('breakfast','lunch','snack')),
 starts_on date NOT NULL, ends_on date NOT NULL CHECK(ends_on>=starts_on), active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS canteen_inventory (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organisation_id uuid NOT NULL,
 name text NOT NULL, unit text NOT NULL, reorder_level numeric(12,3) NOT NULL DEFAULT 0 CHECK(reorder_level>=0),
 quantity numeric(12,3) NOT NULL DEFAULT 0 CHECK(quantity>=0), UNIQUE(organisation_id,id), UNIQUE(organisation_id,name)
);
CREATE TABLE IF NOT EXISTS canteen_stock_movements (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organisation_id uuid NOT NULL, inventory_id uuid NOT NULL,
 delta numeric(12,3) NOT NULL CHECK(delta<>0), reason text NOT NULL, actor_id uuid, created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(organisation_id,inventory_id) REFERENCES canteen_inventory(organisation_id,id)
);
CREATE TABLE IF NOT EXISTS canteen_vendor_settlements (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organisation_id uuid NOT NULL, vendor_id uuid NOT NULL,
 amount_minor bigint NOT NULL CHECK(amount_minor>0), currency text NOT NULL, payment_reference text NOT NULL,
 paid_on date NOT NULL, actor_id uuid, created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(organisation_id,payment_reference), FOREIGN KEY(organisation_id,vendor_id) REFERENCES canteen_vendors(organisation_id,id)
);
INSERT INTO school_capabilities(key,module,action,label,sort_order) VALUES
 ('canteen.finance.manage','canteen','manage','Manage canteen refunds and vendor settlements',903),
 ('canteen.inventory.manage','canteen','manage','Manage canteen inventory',904)
 ON CONFLICT(key) DO NOTHING;
