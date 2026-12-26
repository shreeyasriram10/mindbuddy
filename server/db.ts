import pg from 'pg'

export type Query = <T = Record<string, unknown>>(sql: string, params?: unknown[]) => Promise<T[]>
export const SCHEMA = [
  `create table if not exists users (id uuid primary key default gen_random_uuid(), email text unique not null, auth_salt text not null, auth_hash text not null, created_at timestamptz not null default now())`,
  `create table if not exists sessions (token_hash text primary key, user_id uuid not null references users(id) on delete cascade, expires_at timestamptz not null)`,
  `create index if not exists sessions_user on sessions (user_id)`,
  `create table if not exists vaults (user_id uuid primary key references users(id) on delete cascade, version integer not null, box text not null, updated_at timestamptz not null default now())`,
  `create table if not exists rate_limits (key text primary key, count integer not null, resets_at timestamptz not null)`,
  `create table if not exists messages (id uuid primary key default gen_random_uuid(), name text not null, email text not null, body text not null, created_at timestamptz not null default now())`,
]
let override: Query | null = null
let pool: pg.Pool | null = null
let ready: Promise<void> | null = null

/** Tests pass an in-memory Postgres here. */
export function useDatabase(q: Query | null) { override = q; ready = null }
export const hasDatabase = () => !!override || !!process.env.DATABASE_URL

const raw: Query = async (sql, params = []) => {
  if (override) return override(sql, params)
  pool ??= new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 3, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 8_000 })
  return (await pool.query(sql, params)).rows as never
}
export const db: Query = async (sql, params) => {
  ready ??= (async () => { for (const s of SCHEMA) await raw(s) })().catch(e => { ready = null; throw e })
  await ready
  return raw(sql, params)
}
