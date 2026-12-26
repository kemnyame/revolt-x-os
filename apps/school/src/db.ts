import pg from 'pg';
import { fileURLToPath } from 'node:url';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { SchoolConfig } from './config.js';

export type SchoolDb = pg.Pool | pg.PoolClient;

const schoolSearchPath='revolt_x_school,public';

function normalizeDatabaseUrl(value:string){
  try{
    const url=new URL(value);
    const mode=url.searchParams.get('sslmode');
    if(mode==='prefer'||mode==='require'||mode==='verify-ca')url.searchParams.set('sslmode','verify-full');
    return url.toString();
  }catch{
    return value;
  }
}

export function createSchoolDb(config: SchoolConfig) {
  const pool=new pg.Pool({
    connectionString: normalizeDatabaseUrl(config.SCHOOL_DATABASE_URL),
    max: config.DB_POOL_MAX,
    connectionTimeoutMillis: 10_000,
    application_name: 'revolt-x-school'
  });

  // A Pool 'connect' event does not wait for an async handler. The previous listener
  // could therefore race the first application query on a newly-opened connection:
  // `/api/auth/schools` sometimes queried `school_profiles` before search_path had
  // been applied and PostgreSQL looked in the wrong schema. Initialise each physical
  // client synchronously from the caller's point of view before exposing it to any
  // School query. This also covers pool rotation and cold starts without relying on
  // unsupported PostgreSQL startup options in hosted/PgBouncer environments.
  const rawConnect=pool.connect.bind(pool);
  const initialized=new WeakMap<pg.PoolClient,Promise<void>>();

  async function prepareClient(client:pg.PoolClient){
    let pending=initialized.get(client);
    if(!pending){
      pending=client.query(`SET search_path TO ${schoolSearchPath}`).then(()=>undefined);
      initialized.set(client,pending);
    }
    try{
      await pending;
    }catch(error){
      initialized.delete(client);
      throw error;
    }
  }

  (pool as any).connect=async()=>{
    const client=await rawConnect();
    try{
      await prepareClient(client);
      return client;
    }catch(error){
      client.release(error instanceof Error ? error : new Error(String(error)));
      throw error;
    }
  };

  (pool as any).query=async(...args:any[])=>{
    const client=await pool.connect();
    try{
      return await (client.query as any)(...args);
    }finally{
      client.release();
    }
  };

  // An idle client disconnect must not terminate the Node process. pg evicts this client.
  pool.on('error',error=>console.error('Idle database connection lost', (error as any).code || 'disconnected'));
  return pool;
}

export async function ensureSchoolSchema(db: pg.Pool) {
  await db.query('CREATE SCHEMA IF NOT EXISTS revolt_x_school');
}

export async function migrateSchool(db: pg.Pool) {
  const dir=fileURLToPath(new URL('../migrations/',import.meta.url));
  const files=(await readdir(dir)).filter(f=>f.endsWith('.sql')).sort();
  if (!files.length) throw new Error('No migration files found for revolt_x_school');
  // Hold one physical connection from BEGIN to COMMIT, including the migration ledger.
  // A second instance must recheck versions after acquiring the lock.
  const client=await db.connect();
  let broken=false;
  try {
    await client.query('BEGIN');
    await client.query("SET LOCAL lock_timeout='30s'");
    await client.query("SELECT pg_advisory_xact_lock(hashtext('revolt_x_school.migrations'))");
    await client.query('SET LOCAL search_path TO revolt_x_school, public');
    await client.query('CREATE TABLE IF NOT EXISTS revolt_x_school.schema_migrations (version text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
    const applied=new Set((await client.query('SELECT version FROM revolt_x_school.schema_migrations')).rows.map(row=>row.version));
    for (const file of files) {
      if (applied.has(file)) continue;
      await client.query(await readFile(join(dir,file),'utf8'));
      await client.query('INSERT INTO revolt_x_school.schema_migrations(version) VALUES($1)',[file]);
    }
    await client.query('COMMIT');
  } catch(error) {
    try { await client.query('ROLLBACK'); } catch { broken=true; }
    throw error;
  } finally {
    client.release(broken);
  }
}

export async function one<T=any>(db:SchoolDb,text:string,params:unknown[]=[]):Promise<T>{
  const result=await db.query(text,params);
  if(result.rowCount!==1) throw new Error(`Expected one row, received ${result.rowCount??0}`);
  return result.rows[0] as T;
}

export async function maybeOne<T=any>(db:SchoolDb,text:string,params:unknown[]=[]):Promise<T|undefined>{
  const result=await db.query(text,params);
  if((result.rowCount??0)>1) throw new Error(`Expected at most one row, received ${result.rowCount}`);
  return result.rows[0] as T|undefined;
}

export async function tx<T>(db:SchoolDb,fn:(client:pg.PoolClient)=>Promise<T>):Promise<T>{
  if(!('connect' in db)) return fn(db as pg.PoolClient);
  const client=await (db as pg.Pool).connect();
  try{
    await client.query('BEGIN');
    await client.query(`SET LOCAL search_path TO ${schoolSearchPath}`);
    const value=await fn(client);
    await client.query('COMMIT');
    return value;
  }catch(error){
    await client.query('ROLLBACK');
    throw error;
  }finally{
    client.release();
  }
}
