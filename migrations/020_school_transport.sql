-- The catalogue is shared. Fleet access is selected by plan or by school.
INSERT INTO saas_product_modules(product_id,module_key,name,description,dependency_keys,sort_order)
SELECT id,'school.transport','Bus Management','Buses, routes, student pickup locations and daily trip registers',ARRAY['school.students'],190
FROM saas_products WHERE product_key='school'
ON CONFLICT(module_key) DO NOTHING;

UPDATE saas_product_modules SET description='Canteen fee collection, daily registers, collector reports, menus, orders and settlements',updated_at=now()
WHERE module_key='school.canteen' AND description='Menus, meal orders, plans, inventory and settlements';

-- One-time rollout for current, unexpired subscribers with Student 360.
-- Leave prices, defaults and later per-school selections intact.
INSERT INTO saas_subscription_modules(subscription_id,module_id,enabled)
SELECT s.id AS subscription_id,added.id AS module_id,true AS enabled
FROM saas_subscriptions s
JOIN saas_product_modules added ON added.product_id=s.product_id AND added.module_key='school.transport'
JOIN saas_product_modules students ON students.product_id=s.product_id AND students.module_key='school.students'
LEFT JOIN saas_subscription_modules sm ON sm.subscription_id=s.id AND sm.module_id=students.id
LEFT JOIN saas_plan_modules pm ON pm.plan_id=s.plan_id AND pm.module_id=students.id
WHERE s.status='active' AND (s.current_period_end IS NULL OR s.current_period_end>now())
  AND students.is_active AND (students.is_core OR coalesce(sm.enabled,pm.included,false))
  AND NOT EXISTS (SELECT 1 FROM saas_subscriptions newer WHERE newer.provider_organisation_id=s.provider_organisation_id
    AND newer.customer_organisation_id=s.customer_organisation_id AND newer.product_id=s.product_id AND newer.created_at>s.created_at)
ON CONFLICT(subscription_id,module_id) DO NOTHING;
