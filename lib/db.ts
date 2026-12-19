import "server-only";
import { Pool, types, type PoolClient, type QueryResultRow } from "pg";

/**
 * The website's own database (PostgreSQL, e.g. Neon from Vercel's Storage tab).
 *
 * It holds everything the site needs to remember: registered players and their logins,
 * staff accounts, membership applications, contact messages and the replies to them.
 * Nothing here depends on the PFAG App. The tables are created the first time the site
 * talks to an empty database, so there is no separate install step.
 *
 * Times are stored in UTC without a zone and dates as plain YYYY-MM-DD text, so pages
 * get plain strings.
 */
types.setTypeParser(1082, (v) => v); // date
types.setTypeParser(1114, (v) => v); // timestamp
types.setTypeParser(20, (v) => Number(v)); // bigint (COUNT)

export const dbConfigured = Boolean(process.env.DATABASE_URL || process.env.POSTGRES_URL);

export class DbError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}

const g = globalThis as unknown as { __pfagPool?: Pool; __pfagReady?: Promise<void> };

function pool(): Pool {
  if (!dbConfigured) throw new DbError("The database is not connected yet (DATABASE_URL).", 503);
  if (!g.__pfagPool) {
    const url = (process.env.DATABASE_URL || process.env.POSTGRES_URL)!;
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url) || url.includes("host=/");
    g.__pfagPool = new Pool({
      connectionString: url,
      max: 5,
      idleTimeoutMillis: 10_000,
      ssl: local || /sslmode=/.test(url) ? undefined : { rejectUnauthorized: true },
    });
  }
  return g.__pfagPool;
}

const NOW = "(now() at time zone 'utc')";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS staff (
  id SERIAL PRIMARY KEY,
  email VARCHAR(200) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  roles TEXT[] NOT NULL DEFAULT '{}',
  password_hash TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  must_change BOOLEAN NOT NULL DEFAULT TRUE,
  session_version INT NOT NULL DEFAULT 1,
  failed_logins INT NOT NULL DEFAULT 0,
  locked_until TIMESTAMP NULL,
  last_login TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT ${NOW}
);

CREATE TABLE IF NOT EXISTS players (
  id SERIAL PRIMARY KEY,
  first_name VARCHAR(100) NOT NULL,
  surname VARCHAR(100) NOT NULL,
  email VARCHAR(200) NULL,
  phone VARCHAR(40) NULL,
  phone_key VARCHAR(20) NULL,
  date_of_birth DATE NULL,
  member_type VARCHAR(60) NULL,
  club VARCHAR(200) NULL,
  position VARCHAR(40) NULL,
  country VARCHAR(100) NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  password_hash TEXT NOT NULL,
  must_change BOOLEAN NOT NULL DEFAULT FALSE,
  session_version INT NOT NULL DEFAULT 1,
  failed_logins INT NOT NULL DEFAULT 0,
  locked_until TIMESTAMP NULL,
  last_login TIMESTAMP NULL,
  notes TEXT NULL,
  application_id INT NULL,
  approved_at TIMESTAMP NULL,
  approved_by VARCHAR(120) NULL,
  source VARCHAR(20) NOT NULL DEFAULT 'website',
  created_at TIMESTAMP NOT NULL DEFAULT ${NOW},
  updated_at TIMESTAMP NOT NULL DEFAULT ${NOW}
);
CREATE UNIQUE INDEX IF NOT EXISTS players_email ON players (lower(email)) WHERE email IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS players_phone ON players (phone_key) WHERE phone_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS players_status ON players (status);

CREATE TABLE IF NOT EXISTS player_resets (
  token_hash CHAR(64) PRIMARY KEY,
  player_id INT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  expires_at TIMESTAMP NOT NULL,
  used BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS applications (
  id SERIAL PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  email VARCHAR(200) NULL,
  member_type VARCHAR(60) NULL,
  club VARCHAR(200) NULL,
  position VARCHAR(40) NULL,
  country VARCHAR(100) NULL,
  source VARCHAR(40) NULL,
  surname VARCHAR(100) NULL,
  first_name VARCHAR(100) NULL,
  date_of_birth DATE NULL,
  address VARCHAR(200) NULL,
  id_number VARCHAR(60) NULL,
  conditions_agreed BOOLEAN NOT NULL DEFAULT FALSE,
  signature VARCHAR(200) NULL,
  signed_on DATE NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'new',
  player_id INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT ${NOW}
);

CREATE TABLE IF NOT EXISTS messages (
  id SERIAL PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  phone VARCHAR(40) NULL,
  email VARCHAR(200) NULL,
  is_member BOOLEAN NOT NULL DEFAULT FALSE,
  member_found BOOLEAN NOT NULL DEFAULT FALSE,
  player_id INT NULL,
  topic VARCHAR(60) NULL,
  message TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'new',
  created_at TIMESTAMP NOT NULL DEFAULT ${NOW}
);

CREATE TABLE IF NOT EXISTS replies (
  id SERIAL PRIMARY KEY,
  item_type VARCHAR(20) NOT NULL,
  item_id INT NOT NULL,
  staff_id INT NULL,
  staff_name VARCHAR(120) NULL,
  channel VARCHAR(20) NOT NULL,
  subject VARCHAR(200) NULL,
  body TEXT NOT NULL,
  delivered BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT ${NOW}
);
CREATE INDEX IF NOT EXISTS replies_item ON replies (item_type, item_id);

CREATE TABLE IF NOT EXISTS application_files (
  id SERIAL PRIMARY KEY,
  application_id INT NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  kind VARCHAR(20) NOT NULL,
  filename VARCHAR(200) NOT NULL,
  mime VARCHAR(60) NOT NULL,
  size INT NOT NULL,
  data BYTEA NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT ${NOW}
);
CREATE INDEX IF NOT EXISTS application_files_app ON application_files (application_id);

CREATE TABLE IF NOT EXISTS upload_chunks (
  upload CHAR(32) NOT NULL,
  idx INT NOT NULL,
  data BYTEA NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT ${NOW},
  PRIMARY KEY (upload, idx)
);
`;

async function ready(): Promise<void> {
  if (!g.__pfagReady) {
    g.__pfagReady = (async () => {
      const c = await pool().connect();
      try {
        // One instance at a time creates the tables.
        await c.query("SELECT pg_advisory_lock(424242)");
        await c.query(SCHEMA);
        await c.query("SELECT pg_advisory_unlock(424242)");
      } finally {
        c.release();
      }
    })().catch((e) => {
      g.__pfagReady = undefined;
      throw e;
    });
  }
  return g.__pfagReady;
}

export async function q<T extends QueryResultRow = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  await ready();
  return (await pool().query<T>(sql, params)).rows;
}

export async function one<T extends QueryResultRow = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T | null> {
  return (await q<T>(sql, params))[0] ?? null;
}

export async function tx<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
  await ready();
  const c = await pool().connect();
  try {
    await c.query("BEGIN");
    const out = await fn(c);
    await c.query("COMMIT");
    return out;
  } catch (e) {
    await c.query("ROLLBACK").catch(() => undefined);
    throw e;
  } finally {
    c.release();
  }
}

/** Last nine digits of a phone number, so 024 123 4567 and +233 24 123 4567 match. */
export function phoneKey(phone: string): string {
  const d = phone.replace(/\D/g, "");
  return d.length >= 9 ? d.slice(-9) : d;
}

export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
export const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);
