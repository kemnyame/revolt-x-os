INSERT INTO school_capabilities(key,module,action,label,description,sort_order) VALUES
('screen.reporting.view','Screen Access','view','Reports','Open the school reporting module',32),
('reports.daily.import','Reports','create','Import daily workbooks','Save daily workbook snapshots for this school with Finance posting access',156),
('reports.daily.export','Reports','view','Download daily reports','Download formatted daily, monthly and annual reports with Finance reporting access',157)
ON CONFLICT(key) DO UPDATE SET label=EXCLUDED.label,description=EXCLUDED.description;

INSERT INTO school_role_capabilities(organisation_id,role,capability_key,allowed)
SELECT organisation_id,role,'screen.reporting.view',true FROM school_role_capabilities
WHERE capability_key IN ('reports.operations','finance.reports.view') AND allowed GROUP BY organisation_id,role
ON CONFLICT(organisation_id,role,capability_key) DO NOTHING;

INSERT INTO school_role_capabilities(organisation_id,role,capability_key,allowed)
SELECT organisation_id,role,'reports.daily.export',true FROM school_role_capabilities
WHERE capability_key='finance.reports.view' AND allowed
ON CONFLICT(organisation_id,role,capability_key) DO NOTHING;

INSERT INTO school_role_capabilities(organisation_id,role,capability_key,allowed)
SELECT r.organisation_id,r.role,'reports.daily.import',true FROM school_role_capabilities r
JOIN school_role_capabilities p ON p.organisation_id=r.organisation_id AND p.role=r.role AND p.capability_key='finance.post' AND p.allowed
WHERE r.capability_key='finance.reports.view' AND r.allowed
ON CONFLICT(organisation_id,role,capability_key) DO NOTHING;
