-- Counter receipts and coverage are distinct from meal handover and tuition.
CREATE TABLE IF NOT EXISTS canteen_receipts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organisation_id uuid NOT NULL,
 operation_id uuid NOT NULL, reference text NOT NULL UNIQUE,
 student_id uuid NOT NULL REFERENCES students(id), student_name text NOT NULL, admission_no text NOT NULL, classroom text,
 collector_id uuid NOT NULL, collector_name text NOT NULL,
 meal text NOT NULL CHECK(meal IN ('breakfast','lunch','snack')),
 period text NOT NULL CHECK(period IN ('day','week','month')),
 amount_minor integer NOT NULL CHECK(amount_minor>0), currency text NOT NULL,
 method text NOT NULL CHECK(method IN ('cash','mobile_money','bank')),
 collected_at timestamptz NOT NULL, recorded_at timestamptz NOT NULL DEFAULT now(),
 journal_id uuid REFERENCES finance_journal_entries(id),
 reversed_at timestamptz, reversed_by uuid, reversal_reason text, reversal_id uuid REFERENCES finance_journal_entries(id),
 UNIQUE(organisation_id,operation_id), UNIQUE(organisation_id,id,student_id,meal)
);
CREATE INDEX IF NOT EXISTS canteen_receipt_date ON canteen_receipts(organisation_id,collected_at DESC,collector_id);
CREATE TABLE IF NOT EXISTS canteen_receipt_days (
 organisation_id uuid NOT NULL, receipt_id uuid NOT NULL, student_id uuid NOT NULL,
 meal text NOT NULL, service_day date NOT NULL, amount_minor integer NOT NULL CHECK(amount_minor>0),
 released boolean NOT NULL DEFAULT false, PRIMARY KEY(receipt_id,service_day),
 FOREIGN KEY(organisation_id,receipt_id,student_id,meal) REFERENCES canteen_receipts(organisation_id,id,student_id,meal)
);
CREATE UNIQUE INDEX IF NOT EXISTS canteen_covered_once ON canteen_receipt_days(organisation_id,service_day,student_id,meal) WHERE NOT released;

CREATE TABLE IF NOT EXISTS transport_buses (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organisation_id uuid NOT NULL,
 plate text NOT NULL, capacity integer NOT NULL CHECK(capacity BETWEEN 1 AND 200),
 driver text NOT NULL, phone text NOT NULL, status text NOT NULL CHECK(status IN ('active','maintenance','retired')),
 updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(organisation_id,id), UNIQUE(organisation_id,plate)
);
CREATE TABLE IF NOT EXISTS transport_routes (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organisation_id uuid NOT NULL,
 bus_id uuid NOT NULL, name text NOT NULL, stops text[] NOT NULL CHECK(cardinality(stops)>0),
 morning time NOT NULL, afternoon time NOT NULL, active boolean NOT NULL DEFAULT true,
 updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(organisation_id,id), UNIQUE(organisation_id,name),
 FOREIGN KEY(organisation_id,bus_id) REFERENCES transport_buses(organisation_id,id)
);
CREATE UNIQUE INDEX IF NOT EXISTS transport_am_slot ON transport_routes(organisation_id,bus_id,morning) WHERE active;
CREATE UNIQUE INDEX IF NOT EXISTS transport_pm_slot ON transport_routes(organisation_id,bus_id,afternoon) WHERE active;
CREATE TABLE IF NOT EXISTS transport_assignments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organisation_id uuid NOT NULL,
 route_id uuid NOT NULL, student_id uuid NOT NULL REFERENCES students(id), stop text NOT NULL,
 directions text NOT NULL CHECK(directions IN ('both','pickup','return')),
 assigned_at timestamptz NOT NULL DEFAULT now(), ended_at timestamptz,
 UNIQUE(organisation_id,id,student_id),
 FOREIGN KEY(organisation_id,route_id) REFERENCES transport_routes(organisation_id,id)
);
CREATE UNIQUE INDEX IF NOT EXISTS transport_current ON transport_assignments(organisation_id,student_id) WHERE ended_at IS NULL;
CREATE INDEX IF NOT EXISTS transport_route_students ON transport_assignments(organisation_id,route_id) WHERE ended_at IS NULL;
-- Immutable events preserve the route and vehicle used even after reassignment.
CREATE TABLE IF NOT EXISTS transport_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organisation_id uuid NOT NULL,
 operation_id uuid NOT NULL, assignment_id uuid NOT NULL, student_id uuid NOT NULL, route_id uuid NOT NULL, bus_id uuid NOT NULL,
 route_name text NOT NULL, plate text NOT NULL, stop text NOT NULL,
 service_day date NOT NULL, direction text NOT NULL CHECK(direction IN ('pickup','return')),
 status text NOT NULL CHECK(status IN ('boarded','absent','arrived')),
 actor_id uuid NOT NULL, actor_name text NOT NULL, observed_at timestamptz NOT NULL, recorded_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(organisation_id,operation_id), UNIQUE(organisation_id,service_day,direction,student_id,status),
 FOREIGN KEY(organisation_id,assignment_id,student_id) REFERENCES transport_assignments(organisation_id,id,student_id),
 FOREIGN KEY(organisation_id,route_id) REFERENCES transport_routes(organisation_id,id),
 FOREIGN KEY(organisation_id,bus_id) REFERENCES transport_buses(organisation_id,id)
);
CREATE INDEX IF NOT EXISTS transport_register ON transport_events(organisation_id,service_day,route_id,direction);
INSERT INTO school_capabilities(key,module,action,label,sort_order) VALUES
 ('canteen.fees.collect','canteen','receive','Collect canteen fees and view own receipts',910),
 ('canteen.fees.report','canteen','report','View all canteen collectors, totals and daily coverage',911),
 ('canteen.fees.reverse','canteen','reverse','Review and reverse canteen fee receipts',912),
 ('transport.view','transport','view','View bus routes, passenger lists and pickup locations',920),
 ('transport.manage','transport','manage','Manage buses, routes and student assignments',921),
 ('transport.register','transport','register','Record boarding, absence and arrival on bus trips',922)
ON CONFLICT(key) DO NOTHING;
