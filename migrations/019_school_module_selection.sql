-- Existing customers keep the access previously bundled into Core and Staff.
-- New customers get these options only when their plan or selection includes them.
INSERT INTO saas_product_modules(product_id,module_key,name,description,dependency_keys,sort_order)
SELECT id,'school.canteen','Canteen','Menus, meal orders, plans, inventory and settlements',ARRAY['school.students'],170
FROM saas_products WHERE product_key='school'
ON CONFLICT(module_key) DO NOTHING;

INSERT INTO saas_product_modules(product_id,module_key,name,description,dependency_keys,sort_order)
SELECT id,'school.payroll','Payroll','Staff compensation, payroll runs and payslips',ARRAY['school.staff'],180
FROM saas_products WHERE product_key='school'
ON CONFLICT(module_key) DO NOTHING;

UPDATE saas_product_modules SET dependency_keys=ARRAY['school.students'],updated_at=now()
WHERE product_id=(SELECT id FROM saas_products WHERE product_key='school')
  AND module_key IN ('school.attendance','school.fees','school.academics','school.parent_portal','school.student_portal')
  AND dependency_keys=ARRAY['school.core'];

INSERT INTO saas_subscription_modules(subscription_id,module_id,enabled)
SELECT s.id,added.id,COALESCE(sm.enabled,pm.included,false)
FROM saas_subscriptions s
JOIN saas_product_modules added ON added.product_id=s.product_id AND added.module_key IN ('school.canteen','school.payroll')
JOIN saas_product_modules prev ON prev.product_id=s.product_id AND prev.module_key=
  CASE added.module_key WHEN 'school.canteen' THEN 'school.core' ELSE 'school.staff' END
LEFT JOIN saas_subscription_modules sm ON sm.subscription_id=s.id AND sm.module_id=prev.id
LEFT JOIN saas_plan_modules pm ON pm.plan_id=s.plan_id AND pm.module_id=prev.id
ON CONFLICT(subscription_id,module_id) DO NOTHING;
