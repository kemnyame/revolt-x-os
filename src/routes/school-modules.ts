import type { Db } from '../db/index.js';
import { badRequest, conflict, notFound } from '../core/errors.js';
import { z } from 'zod';

export const moduleKey = z.string().regex(/^school\.[a-z_]+$/).max(120);
export const moduleSelection = z.array(moduleKey).min(1).max(100);
type Module = {
  price_override?: string | null; limits?: unknown; id: string; module_key: string; name: string; dependency_keys: string[];
  is_core: boolean; is_active: boolean; included: boolean; override: boolean | null;
};

export async function schoolModules(db: Db, product: string, plan: string, subscription?: string) {
  return (await db.query<Module>(`
    SELECT m.id,m.module_key,m.name,m.dependency_keys,m.is_core,m.is_active,
      COALESCE(p.included,false) AS included,s.enabled AS override,s.price_override,s.limits
    FROM saas_product_modules m
    LEFT JOIN saas_plan_modules p ON p.module_id=m.id AND p.plan_id=$2
    LEFT JOIN saas_subscription_modules s ON s.module_id=m.id AND s.subscription_id=$3
    WHERE m.product_id=$1 ORDER BY m.sort_order,m.module_key`, [product, plan, subscription ?? null])).rows;
}

// Existing invalid overrides cannot grant a feature while one of its prerequisites is off.
export function effectiveModules(rows: Module[], defaults = false) {
  const enabled = new Set(rows.filter(m => m.is_active &&
    (m.is_core || (defaults ? m.included : m.override ?? m.included))).map(m => m.module_key));
  let changed: boolean;
  do {
    changed = false;
    for (const m of rows) {
      if (enabled.has(m.module_key) && m.dependency_keys.some(d => !enabled.has(d))) {
        enabled.delete(m.module_key);
        changed = true;
      }
    }
  } while (changed);
  return [...enabled];
}

export function validateSelection(rows: Module[], keys: string[]) {
  const selected = new Set(keys);
  if (selected.size !== keys.length) throw badRequest('A module was selected more than once.');
  if (!rows.some(m => m.module_key === 'school.core' && m.is_active)) throw conflict('School administration is unavailable.');
  for (const m of rows) {
    if (m.is_core && !selected.has(m.module_key)) throw badRequest(m.name + ' must remain enabled.');
  }
  for (const key of keys) {
    const m = rows.find(r => r.module_key === key && r.is_active);
    if (!m) throw badRequest('This module is unavailable: ' + key);
    for (const d of m.dependency_keys) {
      if (!selected.has(d)) throw badRequest(m.name + ' requires ' + (rows.find(r => r.module_key === d)?.name ?? d) + '.');
    }
  }
  return rows.filter(m => selected.has(m.module_key)).map(m => m.module_key);
}

export type Change = { modules: string[]; expectedModules?: string[] | undefined } |
  { moduleKey: string; enabled: boolean } | { usePlan: true; expectedModules?: string[] | undefined };

// Called on the same transaction client as provisioning or the audit insert.
export async function setSchoolModules(db: Db, provider: string, school: string, change: Change) {
  const {rows: [sub]} = await db.query(`
    SELECT s.id,s.product_id,s.plan_id FROM saas_subscriptions s
    JOIN saas_products p ON p.id=s.product_id AND p.product_key='school'
    WHERE s.provider_organisation_id=$1 AND s.customer_organisation_id=$2
    ORDER BY s.created_at DESC LIMIT 1 FOR UPDATE OF s`, [provider, school]);
  if (!sub) throw notFound('School subscription');
  const rows = await schoolModules(db, sub.product_id, sub.plan_id, sub.id);
  const before = effectiveModules(rows);
  if ('expectedModules' in change && change.expectedModules &&
    [...change.expectedModules].sort().join(',') !== [...before].sort().join(',')) {
    throw conflict('The module list has changed. Reopen this school to review the new selection.');
  }
  let keys: string[];
  if ('usePlan' in change) keys = effectiveModules(rows, true);
  else if ('modules' in change) keys = change.modules;
  else {
    if (!rows.some(m => m.module_key === change.moduleKey && m.is_active)) throw notFound('School module');
    keys = before.filter(k => k !== change.moduleKey);
    if (change.enabled) keys.push(change.moduleKey);
  }
  const after = validateSelection(rows,keys);
  if ('usePlan' in change) {
    if (rows.some(m=>m.price_override!=null || Object.keys(m.limits??{}).length)) {
      throw conflict('This school has custom pricing or limits. Review them before returning to plan defaults.');
    }
    await db.query('DELETE FROM saas_subscription_modules WHERE subscription_id=$1',[sub.id]);
  } else {
    // Pin the entire selection, including explicit exclusions. Preserve negotiated limits and prices.
    await db.query(`INSERT INTO saas_subscription_modules(subscription_id,module_id,enabled)
      SELECT $1,id,module_key=ANY($3::text[]) FROM saas_product_modules WHERE product_id=$2
      ON CONFLICT(subscription_id,module_id) DO UPDATE SET enabled=EXCLUDED.enabled,updated_at=now()`,
      [sub.id, sub.product_id, after]);
  }
  await db.query('UPDATE saas_subscriptions SET updated_at=now(),last_synced_at=NULL WHERE id=$1',[sub.id]);
  return { id: sub.id, before, after };
}

// A passed school deadline changes the displayed status, without overwriting a concurrent renewal.
// Other products keep their own lifecycle rules.
export const datedSubscriptions = `WITH dated_subscriptions AS (
  SELECT s.*,CASE
    WHEN p.product_key<>'school' THEN s.status
    WHEN s.status='trial' AND s.trial_ends_at<=now() THEN 'expired'
    WHEN s.status='active' AND s.current_period_end<=now() THEN 'expired'
    WHEN s.status='grace' AND s.grace_ends_at<=now() THEN 'expired'
    ELSE s.status END AS effective_status
  FROM saas_subscriptions s JOIN saas_products p ON p.id=s.product_id
  WHERE s.provider_organisation_id=$1
) `;
