-- Canteen: separate optional meal purchases, no student fee allocation.
CREATE TABLE IF NOT EXISTS canteen_menu_items (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organisation_id uuid NOT NULL,
 name text NOT NULL, description text NOT NULL DEFAULT '', allergens text NOT NULL DEFAULT '',
 meal_type text NOT NULL CHECK(meal_type IN ('breakfast','lunch','snack')),
 serve_date date NOT NULL, price_minor integer NOT NULL CHECK(price_minor > 0),
 published boolean NOT NULL DEFAULT false, created_by uuid, created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(organisation_id,id)
);
CREATE TABLE IF NOT EXISTS canteen_orders (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organisation_id uuid NOT NULL,
 menu_id uuid NOT NULL, student_id uuid NOT NULL REFERENCES students(id), guardian_id uuid NOT NULL REFERENCES guardians(id),
 meal_name text NOT NULL, serve_date date NOT NULL, price_minor integer NOT NULL CHECK(price_minor > 0),
 currency text NOT NULL, reference text NOT NULL UNIQUE, collection_hash text NOT NULL,
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','paid','collected','failed')),
 authorization_url text, paid_at timestamptz, collected_at timestamptz, collected_by uuid,
 created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(organisation_id,menu_id) REFERENCES canteen_menu_items(organisation_id,id)
);
CREATE UNIQUE INDEX IF NOT EXISTS canteen_order_once ON canteen_orders(organisation_id,student_id,menu_id) WHERE status IN ('pending','paid','collected');
CREATE INDEX IF NOT EXISTS canteen_orders_school_date ON canteen_orders(organisation_id,serve_date,status);
CREATE INDEX IF NOT EXISTS canteen_orders_guardian ON canteen_orders(organisation_id,guardian_id,student_id);

-- Permissions are separately assignable through the existing Access Management screen.
INSERT INTO school_capabilities(key,module,action,label,sort_order) VALUES
 ('canteen.menu.manage','canteen','manage','Manage canteen menus',900),
 ('canteen.orders.view','canteen','view','View canteen orders and sales',901),
 ('canteen.orders.collect','canteen','collect','Confirm canteen meal collection',902)
 ON CONFLICT(key) DO NOTHING;
