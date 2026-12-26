import 'dotenv/config';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Db } from './index.js';
import { createDb, ensureOsSchema } from './index.js';
import { loadConfig } from '../config.js';

export async function migrate(db: Db) {
  const dir=fileURLToPath(new URL('../../migrations/',import.meta.url));
  const files=(await readdir(dir)).filter(f=>f.endsWith('.sql')).sort();
  if (!files.length) throw new Error('No migration files found for revolt_x_os');
  // Hold one physical connection from BEGIN to COMMIT, including the migration ledger.
  // A second instance must recheck versions after acquiring the lock.
  const client='release' in db ? db : await db.connect();
  let broken=false;
  try {
    await client.query('BEGIN');
    await client.query("SET LOCAL lock_timeout='30s'");
    await client.query("SELECT pg_advisory_xact_lock(hashtext('revolt_x_os.migrations'))");
    await client.query('SET LOCAL search_path TO revolt_x_os, public');
    await client.query('CREATE TABLE IF NOT EXISTS revolt_x_os.schema_migrations (version text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
    const applied=new Set((await client.query('SELECT version FROM revolt_x_os.schema_migrations')).rows.map(row=>row.version));
    for (const file of files) {
      if (applied.has(file)) continue;
      await client.query(await readFile(join(dir,file),'utf8'));
      await client.query('INSERT INTO revolt_x_os.schema_migrations(version) VALUES($1)',[file]);
    }
    await client.query('COMMIT');
  } catch(error) {
    try { await client.query('ROLLBACK'); } catch { broken=true; }
    throw error;
  } finally {
    if (client !== db) client.release(broken);
  }
}

if(process.argv[1] && import.meta.url===new URL(`file://${process.argv[1]}`).href){ const db=createDb(loadConfig()); await ensureOsSchema(db); await migrate(db); await db.end(); }
