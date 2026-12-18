import crypto from "node:crypto";
import fs from "node:fs";
import { Pool } from "pg";
import Redis from "ioredis";
import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

let pgPool: Pool | null = null;
let pgReady = false;
let pgSaveTimer: ReturnType<typeof setTimeout> | null = null;
let pendingSnapshotJson: string | null = null;
let pgWriteInFlight: Promise<void> | null = null;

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

export async function initPgAndLoadState(): Promise<Record<string, unknown> | null> {
  const dbUrl = process.env.DATABASE_URL?.trim();
  if (!dbUrl) {
    return null;
  }
  const needsSsl =
    !/localhost|127\.0\.0\.1/.test(dbUrl) && !/sslmode=disable/i.test(dbUrl);
  try {
    pgPool = new Pool({
      connectionString: dbUrl,
      ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 3_000,
    });
    pgPool.on("error", (err) => {
      pgReady = false;
      console.warn(`[PG] Pool error: ${err instanceof Error ? err.message : "unknown"}`);
    });
    await pgPool.query(`
      CREATE TABLE IF NOT EXISTS mindora_state (
        id TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    await pgPool.query(`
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
    `);
    await pgPool.query(`
      CREATE TABLE IF NOT EXISTS mindora_sessions (
        token TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        refresh_token TEXT,
        expires_at BIGINT NOT NULL,
        refresh_expires_at BIGINT,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    pgReady = true;
    const res = await pgPool.query<{ payload: Record<string, unknown> }>(
      "SELECT payload FROM mindora_state WHERE id = $1 LIMIT 1",
      ["primary"]
    );
    return res.rows[0]?.payload || null;
  } catch (err) {
    console.warn(
      `[PG] Connection/init failed, falling back to local JSON store: ${err instanceof Error ? err.message : "unknown"}`
    );
    if (pgPool) {
      await pgPool.end().catch(() => {});
      pgPool = null;
    }
    pgReady = false;
    return null;
  }
}

async function flushSnapshotToPg(snapshotJson: string): Promise<void> {
  if (!pgPool || !pgReady) return;
  try {
    const parsed = JSON.parse(snapshotJson) as {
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
    };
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
        for (const u of Object.values(parsed.users)) {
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
      await client.query("COMMIT");
    } catch (txErr) {
      await client.query("ROLLBACK").catch(() => {});
      throw txErr;
    } finally {
      client.release();
    }
  } catch (err) {
    console.warn(`[PG] Failed to persist state: ${err instanceof Error ? err.message : "unknown"}`);
  }
}

export function schedulePgSave(dbSnapshot: unknown): void {
  if (!pgPool || !pgReady) return;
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
