import { pathToFileURL } from "node:url";
import { Pool, type PoolClient, type PoolConfig } from "pg";

export type PgHostType = "local" | "internal" | "external";

export interface PgConnectionMeta {
  hostType: PgHostType;
  sslMode: "disabled" | "no-verify" | "verify";
  sslOption: false | { rejectUnauthorized: boolean };
}

export interface MigrationDefinition {
  id: string;
  description: string;
  sql: string;
}

/**
 * Ordered, idempotent PostgreSQL migrations for MINDORA.
 * `mindora_state` stores the atomic primary JSONB snapshot of MindoraDatabase.
 * Normalized mirror tables expose key entities for SQL auditing, indexing, and reporting.
 */
export const MIGRATIONS: MigrationDefinition[] = [
  {
    id: "001_core_state_users_sessions",
    description: "Create primary JSONB state table, users mirror, and sessions mirror",
    sql: `
      CREATE TABLE IF NOT EXISTS mindora_state (
        id TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS mindora_users (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'student',
        level TEXT NOT NULL DEFAULT '',
        education_system TEXT NOT NULL DEFAULT '',
        email_verified BOOLEAN NOT NULL DEFAULT FALSE,
        suspended BOOLEAN NOT NULL DEFAULT FALSE,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS mindora_sessions (
        token TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        refresh_token TEXT,
        expires_at BIGINT NOT NULL,
        refresh_expires_at BIGINT,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_mindora_users_email ON mindora_users (email);
      CREATE INDEX IF NOT EXISTS idx_mindora_users_role ON mindora_users (role);
      CREATE INDEX IF NOT EXISTS idx_mindora_sessions_user_id ON mindora_sessions (user_id);
      CREATE INDEX IF NOT EXISTS idx_mindora_sessions_expires_at ON mindora_sessions (expires_at);
    `,
  },
  {
    id: "002_domain_mirror_tables",
    description: "Create mirror tables for flashcards, mock exams, study groups, documents, payments, reviews, and audit logs",
    sql: `
      CREATE TABLE IF NOT EXISTS mindora_flashcard_decks (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        title TEXT NOT NULL,
        subject TEXT NOT NULL DEFAULT '',
        card_count INTEGER NOT NULL DEFAULT 0,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS mindora_mock_exams (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        title TEXT NOT NULL,
        subject TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'draft',
        score_percent DOUBLE PRECISION,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS mindora_study_groups (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        subject TEXT NOT NULL DEFAULT '',
        visibility TEXT NOT NULL DEFAULT 'public',
        created_by TEXT NOT NULL DEFAULT '',
        member_count INTEGER NOT NULL DEFAULT 0,
        suspended BOOLEAN NOT NULL DEFAULT FALSE,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS mindora_documents (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        title TEXT NOT NULL,
        subject TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'approved',
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS mindora_payments (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        tier TEXT NOT NULL DEFAULT '',
        amount DOUBLE PRECISION NOT NULL DEFAULT 0,
        currency TEXT NOT NULL DEFAULT 'XAF',
        status TEXT NOT NULL DEFAULT 'pending',
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS mindora_reviews (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL DEFAULT '',
        rating INTEGER NOT NULL DEFAULT 5,
        status TEXT NOT NULL DEFAULT 'pending',
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS mindora_audit_logs (
        id TEXT PRIMARY KEY,
        actor_id TEXT NOT NULL DEFAULT '',
        action TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_mindora_decks_user_id ON mindora_flashcard_decks (user_id);
      CREATE INDEX IF NOT EXISTS idx_mindora_exams_user_id ON mindora_mock_exams (user_id);
      CREATE INDEX IF NOT EXISTS idx_mindora_documents_user_id ON mindora_documents (user_id);
      CREATE INDEX IF NOT EXISTS idx_mindora_documents_status ON mindora_documents (status);
      CREATE INDEX IF NOT EXISTS idx_mindora_payments_user_id ON mindora_payments (user_id);
      CREATE INDEX IF NOT EXISTS idx_mindora_payments_status ON mindora_payments (status);
      CREATE INDEX IF NOT EXISTS idx_mindora_reviews_status ON mindora_reviews (status);
      CREATE INDEX IF NOT EXISTS idx_mindora_audit_created_at ON mindora_audit_logs (created_at DESC);
    `,
  },
];

export function resolvePgConnectionMeta(dbUrl: string, overrideSsl?: boolean): PgConnectionMeta {
  let hostname = "";
  let sslModeParam = "";
  try {
    const parsed = new URL(dbUrl);
    hostname = parsed.hostname.toLowerCase();
    sslModeParam = (parsed.searchParams.get("sslmode") || "").toLowerCase();
  } catch {
    hostname = "";
  }

  const isLocal =
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "::1" ||
    hostname === "[::1]";
  // Render Internal URLs often use short service hostnames without dots (e.g. dpg-xxxx-a)
  const isInternal = !isLocal && Boolean(hostname) && !hostname.includes(".");
  const hostType: PgHostType = isLocal ? "local" : isInternal ? "internal" : "external";

  if (typeof overrideSsl === "boolean") {
    if (!overrideSsl) {
      return { hostType, sslMode: "disabled", sslOption: false };
    }
    const verify = process.env.PGSSL_REJECT_UNAUTHORIZED === "true";
    return {
      hostType,
      sslMode: verify ? "verify" : "no-verify",
      sslOption: { rejectUnauthorized: verify },
    };
  }

  if (sslModeParam === "disable" || isLocal || isInternal) {
    return { hostType, sslMode: "disabled", sslOption: false };
  }

  if (sslModeParam === "verify-full" || sslModeParam === "verify-ca" || process.env.PGSSL_REJECT_UNAUTHORIZED === "true") {
    return { hostType, sslMode: "verify", sslOption: { rejectUnauthorized: true } };
  }

  return { hostType, sslMode: "no-verify", sslOption: { rejectUnauthorized: false } };
}

/**
 * Strips `sslmode` from the query string only when we explicitly manage `ssl` in PoolConfig,
 * preventing `pg-connection-string` from overriding our SSL fallback option.
 */
function stripSslModeParam(dbUrl: string): string {
  try {
    const parsed = new URL(dbUrl);
    parsed.searchParams.delete("sslmode");
    parsed.searchParams.delete("ssl");
    return parsed.toString();
  } catch {
    return dbUrl;
  }
}

export function sanitizePgError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || "unknown");
  return raw
    .replace(/postgres(?:ql)?:\/\/[^\s"'`]+/gi, "postgres://[redacted]")
    .slice(0, 240);
}

export function isSslHandshakeError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err || "")).toLowerCase();
  return (
    msg.includes("does not support ssl") ||
    msg.includes("ssl required") ||
    msg.includes("ssl/tls required") ||
    msg.includes("no pg_hba.conf entry") ||
    msg.includes("self-signed certificate") ||
    msg.includes("self signed certificate") ||
    msg.includes("unable to verify") ||
    msg.includes("wrong version number") ||
    msg.includes("ssl")
  );
}

export function createPgPool(dbUrl: string, overrideSsl?: boolean): { pool: Pool; meta: PgConnectionMeta } {
  const meta = resolvePgConnectionMeta(dbUrl, overrideSsl);
  const cfg: PoolConfig = {
    connectionString: typeof overrideSsl === "boolean" ? stripSslModeParam(dbUrl) : dbUrl,
    ssl: meta.sslOption,
    max: Math.min(Math.max(Number(process.env.PG_POOL_MAX) || 10, 2), 25),
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: Math.min(Math.max(Number(process.env.PG_CONNECT_TIMEOUT_MS) || 15_000, 3_000), 60_000),
    keepAlive: true,
    keepAliveInitialDelayMillis: 10_000,
  };
  return { pool: new Pool(cfg), meta };
}

export async function runMigrations(target: Pool | PoolClient): Promise<{
  applied: string[];
  total: number;
}> {
  const isPool = "connect" in target && typeof target.connect === "function";
  const client = isPool ? await (target as Pool).connect() : (target as PoolClient);
  const applied: string[] = [];
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS mindora_schema_migrations (
        id TEXT PRIMARY KEY,
        description TEXT NOT NULL DEFAULT '',
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    const existingRes = await client.query<{ id: string }>(
      "SELECT id FROM mindora_schema_migrations"
    );
    const existingIds = new Set(existingRes.rows.map((row) => row.id));

    for (const migration of MIGRATIONS) {
      await client.query("BEGIN");
      try {
        // Always execute idempotent DDL so missing tables are repaired even if migration history exists
        await client.query(migration.sql);
        if (!existingIds.has(migration.id)) {
          await client.query(
            `INSERT INTO mindora_schema_migrations (id, description, applied_at)
             VALUES ($1, $2, NOW())
             ON CONFLICT (id) DO NOTHING`,
            [migration.id, migration.description]
          );
          applied.push(migration.id);
        }
        await client.query("COMMIT");
      } catch (err) {
        await client.query("ROLLBACK").catch(() => {});
        throw err;
      }
    }

    return { applied, total: MIGRATIONS.length };
  } finally {
    if (isPool) {
      client.release();
    }
  }
}

export async function connectPgWithRetry(dbUrl: string): Promise<{
  pool: Pool;
  meta: PgConnectionMeta;
  migrationsApplied: string[];
  migrationsTotal: number;
}> {
  const initialMeta = resolvePgConnectionMeta(dbUrl);
  const sslCandidates: Array<boolean | undefined> =
    initialMeta.hostType === "local"
      ? [undefined]
      : [undefined, initialMeta.sslOption === false];

  const backoffsMs = [0, 1200, 2500];
  let lastError: unknown = null;

  for (let attempt = 0; attempt < backoffsMs.length; attempt++) {
    if (backoffsMs[attempt] > 0) {
      await new Promise((resolve) => setTimeout(resolve, backoffsMs[attempt]));
    }
    for (const sslOverride of sslCandidates) {
      const { pool, meta } = createPgPool(dbUrl, sslOverride);
      try {
        await pool.query("SELECT 1");
        const { applied, total } = await runMigrations(pool);
        return {
          pool,
          meta,
          migrationsApplied: applied,
          migrationsTotal: total,
        };
      } catch (err) {
        lastError = err;
        await pool.end().catch(() => {});
        // Only try alternate SSL mode if error looks SSL/TLS related
        if (sslOverride === undefined && !isSslHandshakeError(err)) {
          break;
        }
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error("PostgreSQL connection failed");
}

async function runCli(): Promise<void> {
  const requireDb = process.argv.includes("--require-db");
  const dbUrl = process.env.DATABASE_URL?.trim();

  if (!dbUrl) {
    if (requireDb) {
      console.error("[migrate] ERROR: DATABASE_URL is not set.");
      process.exit(1);
    }
    console.log(
      "[migrate] DATABASE_URL not set — local JSON fallback active, skipping PostgreSQL migrations."
    );
    return;
  }

  console.log("[migrate] Connecting to PostgreSQL and applying idempotent migrations...");
  const { pool, meta, migrationsApplied, migrationsTotal } = await connectPgWithRetry(dbUrl);
  try {
    console.log(
      `[migrate] OK — hostType=${meta.hostType}, sslMode=${meta.sslMode}, applied=${migrationsApplied.length}, total=${migrationsTotal}`
    );
    if (migrationsApplied.length > 0) {
      console.log(`[migrate] Newly recorded migrations: ${migrationsApplied.join(", ")}`);
    }
  } finally {
    await pool.end().catch(() => {});
  }
}

const isDirectExecution =
  typeof process.argv[1] === "string" &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectExecution) {
  runCli().catch((err) => {
    console.error(`[migrate] FAILED: ${sanitizePgError(err)}`);
    process.exit(1);
  });
}
