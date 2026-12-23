import crypto from "node:crypto";
import fs from "node:fs";
import type { Pool } from "pg";
import Redis from "ioredis";
import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import {
  connectPgWithRetry,
  sanitizePgError,
  type PgHostType,
} from "./migrate";

let pgPool: Pool | null = null;
let pgReady = false;
let pgLastError: string | null = null;
let pgHostType: PgHostType | null = null;
let pgSslMode: "disabled" | "no-verify" | "verify" | null = null;
let pgMigrationsTotal = 0;
let pgSaveTimer: ReturnType<typeof setTimeout> | null = null;
let pendingSnapshotJson: string | null = null;
let pgWriteInFlight: Promise<void> | null = null;
let pgReconnectInFlight: Promise<boolean> | null = null;
let lastReconnectAttemptAt = 0;

const RECONNECT_COOLDOWN_MS = 15_000;

let redisClient: Redis | null = null;
let redisReady = false;

let s3Client: S3Client | null = null;

export function isPgConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function isPgActive(): boolean {
  return pgReady && Boolean(pgPool);
}

export function isRedisConfigured(): boolean {
  return Boolean(process.env.REDIS_URL?.trim());
}

export function isRedisActive(): boolean {
  return redisReady && Boolean(redisClient);
}

function getS3Config(): {
  endpoint: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  publicEndpoint?: string;
} | null {
  const endpoint = (process.env.S3_ENDPOINT || process.env.STORAGE_ENDPOINT || "").trim();
  const bucket = (
    process.env.S3_BUCKET_DOCUMENTS ||
    process.env.STORAGE_BUCKET ||
    process.env.S3_BUCKET_AVATARS ||
    ""
  ).trim();
  const accessKeyId = (process.env.S3_ACCESS_KEY || process.env.STORAGE_ACCESS_KEY || "").trim();
  const secretAccessKey = (process.env.S3_SECRET_KEY || process.env.STORAGE_SECRET_KEY || "").trim();
  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) {
    return null;
  }
  return {
    endpoint,
    region: (process.env.S3_REGION || "auto").trim(),
    bucket,
    accessKeyId,
    secretAccessKey,
    publicEndpoint: (process.env.S3_PUBLIC_ENDPOINT || "").trim() || undefined,
  };
}

export function isR2Configured(): boolean {
  return Boolean(getS3Config());
}

function getOrCreateS3Client(): { client: S3Client; bucket: string; publicEndpoint?: string } | null {
  const cfg = getS3Config();
  if (!cfg) return null;
  if (!s3Client) {
    s3Client = new S3Client({
      region: cfg.region,
      endpoint: cfg.endpoint,
      forcePathStyle: true,
      credentials: {
        accessKeyId: cfg.accessKeyId,
        secretAccessKey: cfg.secretAccessKey,
      },
    });
  }
  return { client: s3Client, bucket: cfg.bucket, publicEndpoint: cfg.publicEndpoint };
}

function isFatalPgError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err || "")).toLowerCase();
  return (
    msg.includes("connection terminated") ||
    msg.includes("econnrefused") ||
    msg.includes("enotfound") ||
    msg.includes("timeout") ||
    msg.includes("closed")
  );
}

function attachPoolHandlers(pool: Pool): void {
  pool.on("error", (err) => {
    // Idle client disconnects are common on managed Postgres (Render/Neon/Supabase).
    // Keep pgReady true so subsequent queries acquire a fresh pooled client automatically.
    const safeMsg = sanitizePgError(err);
    pgLastError = `idle_pool_error: ${safeMsg}`;
    console.warn(`[PG] Idle pool client error: ${safeMsg}`);
  });
}

export async function initPgAndLoadState(): Promise<Record<string, unknown> | null> {
  const dbUrl = process.env.DATABASE_URL?.trim();
  if (!dbUrl) {
    pgLastError = null;
    pgHostType = null;
    pgSslMode = null;
    pgMigrationsTotal = 0;
    return null;
  }

  try {
    const connected = await connectPgWithRetry(dbUrl);
    if (pgPool && pgPool !== connected.pool) {
      await pgPool.end().catch(() => {});
    }
    pgPool = connected.pool;
    pgHostType = connected.meta.hostType;
    pgSslMode = connected.meta.sslMode;
    pgMigrationsTotal = connected.migrationsTotal;
    pgLastError = null;
    attachPoolHandlers(pgPool);
    pgReady = true;

    const res = await pgPool.query<{ payload: Record<string, unknown> }>(
      "SELECT payload FROM mindora_state WHERE id = $1 LIMIT 1",
      ["primary"]
    );
    console.log(
      `[PG] Connected (hostType=${pgHostType}, sslMode=${pgSslMode}, migrations=${pgMigrationsTotal}, hasState=${Boolean(res.rows[0]?.payload)})`
    );
    return res.rows[0]?.payload || null;
  } catch (err) {
    const safeMsg = sanitizePgError(err);
    pgLastError = safeMsg;
    console.warn(
      `[PG] Connection/init failed, falling back to local JSON store: ${safeMsg}`
    );
    if (pgPool) {
      await pgPool.end().catch(() => {});
      pgPool = null;
    }
    pgReady = false;
    return null;
  }
}

async function tryReconnectPg(): Promise<boolean> {
  if (pgReady && pgPool) return true;
  const dbUrl = process.env.DATABASE_URL?.trim();
  if (!dbUrl) return false;

  const now = Date.now();
  if (pgReconnectInFlight) return pgReconnectInFlight;
  if (now - lastReconnectAttemptAt < RECONNECT_COOLDOWN_MS) return false;

  lastReconnectAttemptAt = now;
  pgReconnectInFlight = (async () => {
    try {
      const connected = await connectPgWithRetry(dbUrl);
      if (pgPool) {
        await pgPool.end().catch(() => {});
      }
      pgPool = connected.pool;
      pgHostType = connected.meta.hostType;
      pgSslMode = connected.meta.sslMode;
      pgMigrationsTotal = connected.migrationsTotal;
      pgLastError = null;
      attachPoolHandlers(pgPool);
      pgReady = true;
      console.log(
        `[PG] Reconnected (hostType=${pgHostType}, sslMode=${pgSslMode}, migrations=${pgMigrationsTotal})`
      );
      return true;
    } catch (err) {
      pgLastError = sanitizePgError(err);
      pgReady = false;
      return false;
    } finally {
      pgReconnectInFlight = null;
    }
  })();

  return pgReconnectInFlight;
}

interface SnapshotMirrorShape {
  users?: Record<
    string,
    {
      id: string;
      email: string;
      name: string;
      role?: string;
      level?: string;
      educationSystem?: string;
      emailVerified?: boolean;
      suspended?: boolean;
    }
  >;
  sessions?: Record<
    string,
    {
      token: string;
      userId: string;
      refreshToken?: string;
      expiresAt: number;
      refreshExpiresAt?: number;
    }
  >;
  decks?: Array<{
    id: string;
    userId: string;
    title?: string;
    subject?: string;
    cards?: unknown[];
  }>;
  mockExams?: Array<{
    id: string;
    userId: string;
    title?: string;
    subject?: string;
    status?: string;
    score?: number;
  }>;
  studyGroups?: Array<{
    id: string;
    name?: string;
    subject?: string;
    visibility?: string;
    createdBy?: string;
    memberIds?: string[];
    suspended?: boolean;
  }>;
  documents?: Array<{
    id: string;
    userId: string;
    title?: string;
    subject?: string;
    status?: string;
  }>;
  paymentTransactions?: Array<{
    id: string;
    userId?: string;
    tier?: string;
    amountXaf?: number;
    amount?: number;
    currency?: string;
    status?: string;
  }>;
  reviews?: Array<{
    id: string;
    userId?: string;
    rating?: number;
    status?: string;
  }>;
  auditLogs?: Array<{
    id: string;
    actorId?: string;
    userId?: string;
    action?: string;
    createdAt?: string;
    timestamp?: string;
  }>;
}

async function flushSnapshotToPg(snapshotJson: string): Promise<void> {
  if (!pgPool || !pgReady) {
    const ok = await tryReconnectPg();
    if (!ok || !pgPool || !pgReady) return;
  }

  try {
    const parsed = JSON.parse(snapshotJson) as SnapshotMirrorShape;
    const client = await pgPool.connect();
    try {
      await client.query("BEGIN");
      await client.query(
        `INSERT INTO mindora_state (id, payload, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
        ["primary", snapshotJson]
      );

      if (parsed.users) {
        const usersList = Object.values(parsed.users);
        const userIds = usersList.map((u) => u.id);
        if (userIds.length === 0) {
          await client.query("DELETE FROM mindora_users");
        } else {
          await client.query(
            "DELETE FROM mindora_users WHERE NOT (id = ANY($1::text[]))",
            [userIds]
          );
          for (const u of usersList) {
            await client.query(
              `INSERT INTO mindora_users (id, email, name, role, level, education_system, email_verified, suspended, updated_at)
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
               ON CONFLICT (id) DO UPDATE SET
                 email = EXCLUDED.email,
                 name = EXCLUDED.name,
                 role = EXCLUDED.role,
                 level = EXCLUDED.level,
                 education_system = EXCLUDED.education_system,
                 email_verified = EXCLUDED.email_verified,
                 suspended = EXCLUDED.suspended,
                 updated_at = NOW()`,
              [
                u.id,
                u.email,
                u.name,
                u.role || "student",
                u.level || "",
                u.educationSystem || "",
                Boolean(u.emailVerified),
                Boolean(u.suspended),
              ]
            );
          }
        }
      }

      if (parsed.sessions) {
        const activeTokens = Object.keys(parsed.sessions);
        if (activeTokens.length === 0) {
          await client.query("DELETE FROM mindora_sessions");
        } else {
          await client.query(
            "DELETE FROM mindora_sessions WHERE NOT (token = ANY($1::text[]))",
            [activeTokens]
          );
          for (const s of Object.values(parsed.sessions)) {
            await client.query(
              `INSERT INTO mindora_sessions (token, user_id, refresh_token, expires_at, refresh_expires_at, updated_at)
               VALUES ($1, $2, $3, $4, $5, NOW())
               ON CONFLICT (token) DO UPDATE SET
                 user_id = EXCLUDED.user_id,
                 refresh_token = EXCLUDED.refresh_token,
                 expires_at = EXCLUDED.expires_at,
                 refresh_expires_at = EXCLUDED.refresh_expires_at,
                 updated_at = NOW()`,
              [
                s.token,
                s.userId,
                s.refreshToken || null,
                s.expiresAt,
                s.refreshExpiresAt || null,
              ]
            );
          }
        }
      }

      if (Array.isArray(parsed.decks)) {
        const ids = parsed.decks.map((d) => d.id).filter(Boolean);
        if (ids.length === 0) {
          await client.query("DELETE FROM mindora_flashcard_decks");
        } else {
          await client.query("DELETE FROM mindora_flashcard_decks WHERE NOT (id = ANY($1::text[]))", [ids]);
          for (const d of parsed.decks) {
            await client.query(
              `INSERT INTO mindora_flashcard_decks (id, user_id, title, subject, card_count, updated_at)
               VALUES ($1, $2, $3, $4, $5, NOW())
               ON CONFLICT (id) DO UPDATE SET
                 user_id = EXCLUDED.user_id,
                 title = EXCLUDED.title,
                 subject = EXCLUDED.subject,
                 card_count = EXCLUDED.card_count,
                 updated_at = NOW()`,
              [
                d.id,
                d.userId || "",
                d.title || "Untitled",
                d.subject || "",
                Array.isArray(d.cards) ? d.cards.length : 0,
              ]
            );
          }
        }
      }

      if (Array.isArray(parsed.mockExams)) {
        const ids = parsed.mockExams.map((e) => e.id).filter(Boolean);
        if (ids.length === 0) {
          await client.query("DELETE FROM mindora_mock_exams");
        } else {
          await client.query("DELETE FROM mindora_mock_exams WHERE NOT (id = ANY($1::text[]))", [ids]);
          for (const e of parsed.mockExams) {
            await client.query(
              `INSERT INTO mindora_mock_exams (id, user_id, title, subject, status, score_percent, updated_at)
               VALUES ($1, $2, $3, $4, $5, $6, NOW())
               ON CONFLICT (id) DO UPDATE SET
                 user_id = EXCLUDED.user_id,
                 title = EXCLUDED.title,
                 subject = EXCLUDED.subject,
                 status = EXCLUDED.status,
                 score_percent = EXCLUDED.score_percent,
                 updated_at = NOW()`,
              [
                e.id,
                e.userId || "",
                e.title || "Mock Exam",
                e.subject || "",
                e.status || "draft",
                typeof e.score === "number" ? e.score : null,
              ]
            );
          }
        }
      }

      if (Array.isArray(parsed.studyGroups)) {
        const ids = parsed.studyGroups.map((g) => g.id).filter(Boolean);
        if (ids.length === 0) {
          await client.query("DELETE FROM mindora_study_groups");
        } else {
          await client.query("DELETE FROM mindora_study_groups WHERE NOT (id = ANY($1::text[]))", [ids]);
          for (const g of parsed.studyGroups) {
            await client.query(
              `INSERT INTO mindora_study_groups (id, name, subject, visibility, created_by, member_count, suspended, updated_at)
               VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
               ON CONFLICT (id) DO UPDATE SET
                 name = EXCLUDED.name,
                 subject = EXCLUDED.subject,
                 visibility = EXCLUDED.visibility,
                 created_by = EXCLUDED.created_by,
                 member_count = EXCLUDED.member_count,
                 suspended = EXCLUDED.suspended,
                 updated_at = NOW()`,
              [
                g.id,
                g.name || "Study Group",
                g.subject || "",
                g.visibility || "public",
                g.createdBy || "",
                Array.isArray(g.memberIds) ? g.memberIds.length : 0,
                Boolean(g.suspended),
              ]
            );
          }
        }
      }

      if (Array.isArray(parsed.documents)) {
        const ids = parsed.documents.map((d) => d.id).filter(Boolean);
        if (ids.length === 0) {
          await client.query("DELETE FROM mindora_documents");
        } else {
          await client.query("DELETE FROM mindora_documents WHERE NOT (id = ANY($1::text[]))", [ids]);
          for (const d of parsed.documents) {
            await client.query(
              `INSERT INTO mindora_documents (id, user_id, title, subject, status, updated_at)
               VALUES ($1, $2, $3, $4, $5, NOW())
               ON CONFLICT (id) DO UPDATE SET
                 user_id = EXCLUDED.user_id,
                 title = EXCLUDED.title,
                 subject = EXCLUDED.subject,
                 status = EXCLUDED.status,
                 updated_at = NOW()`,
              [d.id, d.userId || "", d.title || "Document", d.subject || "", d.status || "approved"]
            );
          }
        }
      }

      if (Array.isArray(parsed.paymentTransactions)) {
        const ids = parsed.paymentTransactions.map((p) => p.id).filter(Boolean);
        if (ids.length === 0) {
          await client.query("DELETE FROM mindora_payments");
        } else {
          await client.query("DELETE FROM mindora_payments WHERE NOT (id = ANY($1::text[]))", [ids]);
          for (const p of parsed.paymentTransactions) {
            const amount = typeof p.amountXaf === "number" ? p.amountXaf : typeof p.amount === "number" ? p.amount : 0;
            await client.query(
              `INSERT INTO mindora_payments (id, user_id, tier, amount, currency, status, updated_at)
               VALUES ($1, $2, $3, $4, $5, $6, NOW())
               ON CONFLICT (id) DO UPDATE SET
                 user_id = EXCLUDED.user_id,
                 tier = EXCLUDED.tier,
                 amount = EXCLUDED.amount,
                 currency = EXCLUDED.currency,
                 status = EXCLUDED.status,
                 updated_at = NOW()`,
              [p.id, p.userId || "", p.tier || "", amount, p.currency || "XAF", p.status || "pending"]
            );
          }
        }
      }

      if (Array.isArray(parsed.reviews)) {
        const ids = parsed.reviews.map((r) => r.id).filter(Boolean);
        if (ids.length === 0) {
          await client.query("DELETE FROM mindora_reviews");
        } else {
          await client.query("DELETE FROM mindora_reviews WHERE NOT (id = ANY($1::text[]))", [ids]);
          for (const r of parsed.reviews) {
            await client.query(
              `INSERT INTO mindora_reviews (id, user_id, rating, status, updated_at)
               VALUES ($1, $2, $3, $4, NOW())
               ON CONFLICT (id) DO UPDATE SET
                 user_id = EXCLUDED.user_id,
                 rating = EXCLUDED.rating,
                 status = EXCLUDED.status,
                 updated_at = NOW()`,
              [r.id, r.userId || "", typeof r.rating === "number" ? r.rating : 5, r.status || "pending"]
            );
          }
        }
      }

      if (Array.isArray(parsed.auditLogs)) {
        for (const a of parsed.auditLogs.slice(-200)) {
          await client.query(
            `INSERT INTO mindora_audit_logs (id, actor_id, action, created_at)
             VALUES ($1, $2, $3, $4::timestamptz)
             ON CONFLICT (id) DO NOTHING`,
            [
              a.id,
              a.actorId || a.userId || "",
              a.action || "event",
              a.createdAt || a.timestamp || new Date().toISOString(),
            ]
          );
        }
      }

      await client.query("COMMIT");
      pgLastError = null;
    } catch (txErr) {
      await client.query("ROLLBACK").catch(() => {});
      throw txErr;
    } finally {
      client.release();
    }
  } catch (err) {
    const safeMsg = sanitizePgError(err);
    pgLastError = safeMsg;
    if (isFatalPgError(err)) {
      pgReady = false;
    }
    console.warn(`[PG] Failed to persist state: ${safeMsg}`);
  }
}

export async function saveSnapshotNowToPg(dbSnapshot: unknown): Promise<void> {
  if (!isPgConfigured()) return;
  const payload = JSON.stringify(dbSnapshot);
  if (pgWriteInFlight) {
    await pgWriteInFlight.catch(() => {});
  }
  await flushSnapshotToPg(payload);
}

export function schedulePgSave(dbSnapshot: unknown): void {
  if (!isPgConfigured()) return;
  pendingSnapshotJson = JSON.stringify(dbSnapshot);
  if (pgSaveTimer) return;
  pgSaveTimer = setTimeout(() => {
    pgSaveTimer = null;
    const payload = pendingSnapshotJson;
    pendingSnapshotJson = null;
    if (!payload) return;
    const run = async () => {
      if (pgWriteInFlight) {
        await pgWriteInFlight.catch(() => {});
      }
      await flushSnapshotToPg(payload);
    };
    pgWriteInFlight = run().finally(() => {
      pgWriteInFlight = null;
    });
  }, 120);
}

export async function flushPendingPgSave(): Promise<void> {
  if (pgSaveTimer) {
    clearTimeout(pgSaveTimer);
    pgSaveTimer = null;
  }
  if (pgWriteInFlight) {
    await pgWriteInFlight.catch(() => {});
  }
  if (pendingSnapshotJson) {
    const payload = pendingSnapshotJson;
    pendingSnapshotJson = null;
    await flushSnapshotToPg(payload);
  }
}

export async function closePgPool(): Promise<void> {
  if (pgPool) {
    const pool = pgPool;
    pgPool = null;
    pgReady = false;
    await pool.end().catch(() => {});
  }
}

export async function initRedis(): Promise<void> {
  const url = process.env.REDIS_URL?.trim();
  if (!url) return;
  try {
    redisClient = new Redis(url, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      connectTimeout: 2500,
      enableOfflineQueue: false,
      retryStrategy: () => null,
    });
    redisClient.on("error", (err) => {
      redisReady = false;
      console.warn(`[REDIS] Error: ${err.message}`);
    });
    redisClient.on("ready", () => {
      redisReady = true;
    });
    await redisClient.connect();
    await redisClient.ping();
    redisReady = true;
  } catch (err) {
    console.warn(
      `[REDIS] Connect failed, using DB OTP fallback: ${err instanceof Error ? err.message : "unknown"}`
    );
    if (redisClient) {
      redisClient.disconnect();
      redisClient = null;
    }
    redisReady = false;
  }
}

export interface StoredOtpValue {
  key: string;
  userId: string;
  email: string;
  purpose: "verify_email" | "change_email" | "reset_password";
  codeHash: string;
  salt: string;
  expiresAt: number;
  lastSentAt: number;
  attempts: number;
}

export async function getOtpChallenge(
  key: string,
  fallbackMap: Record<string, StoredOtpValue>
): Promise<StoredOtpValue | null> {
  if (redisClient && redisReady) {
    try {
      const raw = await redisClient.get(`mindora:otp:${key}`);
      if (raw) return JSON.parse(raw) as StoredOtpValue;
    } catch {
      // Fallback below
    }
  }
  return fallbackMap[key] || null;
}

export async function setOtpChallenge(
  key: string,
  record: StoredOtpValue,
  ttlSeconds: number,
  fallbackMap: Record<string, StoredOtpValue>
): Promise<void> {
  fallbackMap[key] = record;
  if (redisClient && redisReady) {
    try {
      await redisClient.set(`mindora:otp:${key}`, JSON.stringify(record), "EX", ttlSeconds);
    } catch {
      // Non-fatal fallback
    }
  }
}

export async function deleteOtpChallenge(
  key: string,
  fallbackMap: Record<string, StoredOtpValue>
): Promise<void> {
  delete fallbackMap[key];
  if (redisClient && redisReady) {
    try {
      await redisClient.del(`mindora:otp:${key}`);
    } catch {
      // Non-fatal
    }
  }
}

export async function uploadToR2IfConfigured(params: {
  key: string;
  buffer: Buffer;
  contentType: string;
}): Promise<{ storedInR2: boolean; publicUrl?: string }> {
  const s3 = getOrCreateS3Client();
  if (!s3) return { storedInR2: false };
  try {
    await s3.client.send(
      new PutObjectCommand({
        Bucket: s3.bucket,
        Key: params.key,
        Body: params.buffer,
        ContentType: params.contentType,
      })
    );
    return {
      storedInR2: true,
      publicUrl: s3.publicEndpoint ? `${s3.publicEndpoint.replace(/\/+$/, "")}/${params.key}` : undefined,
    };
  } catch (err) {
    console.warn(`[R2] Upload failed: ${err instanceof Error ? err.message : "unknown"}`);
    return { storedInR2: false };
  }
}

export async function fetchFromR2IfConfigured(
  key: string
): Promise<{ buffer: Buffer; contentType?: string } | null> {
  const s3 = getOrCreateS3Client();
  if (!s3) return null;
  try {
    const out = await s3.client.send(
      new GetObjectCommand({
        Bucket: s3.bucket,
        Key: key,
      })
    );
    if (!out.Body) return null;
    const chunks: Uint8Array[] = [];
    for await (const chunk of out.Body as AsyncIterable<Uint8Array>) {
      chunks.push(chunk);
    }
    return {
      buffer: Buffer.concat(chunks),
      contentType: out.ContentType,
    };
  } catch {
    return null;
  }
}

export function getStorageStatusSummary() {
  return {
    postgresConfigured: isPgConfigured(),
    postgresActive: isPgActive(),
    postgresHostType: pgHostType,
    postgresSslMode: pgSslMode,
    postgresMigrationsTotal: pgMigrationsTotal,
    postgresLastError: pgLastError,
    redisConfigured: isRedisConfigured(),
    redisActive: isRedisActive(),
    r2Configured: isR2Configured(),
  };
}

export function safeTimingTokenCompare(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

export function readServiceAccountJson(): {
  project_id?: string;
  client_email?: string;
  private_key?: string;
} | null {
  const inlineRaw = process.env.FCM_SERVICE_ACCOUNT_JSON?.trim();
  if (inlineRaw) {
    try {
      const jsonStr = inlineRaw.startsWith("{")
        ? inlineRaw
        : Buffer.from(inlineRaw, "base64").toString("utf8");
      return JSON.parse(jsonStr);
    } catch {
      return null;
    }
  }
  const saPath = process.env.FCM_SERVICE_ACCOUNT_PATH?.trim();
  if (saPath && fs.existsSync(saPath)) {
    try {
      return JSON.parse(fs.readFileSync(saPath, "utf8"));
    } catch {
      return null;
    }
  }
  return null;
}
