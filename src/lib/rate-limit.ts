import "server-only";

import { createHash } from "node:crypto";
import { getDb, nowIso } from "./db";

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

/**
 * Database-backed fixed-window rate limiter. Works across server restarts
 * (and across processes sharing the SQLite file).
 */
export function consumeRateLimit(
  label: string,
  limit: number,
  windowMs: number,
): RateLimitResult {
  const db = getDb();
  const bucket = createHash("sha256").update(label).digest("hex");
  const now = Date.now();
  const nowDate = new Date(now);
  const resetAt = new Date(now + windowMs);

  // Opportunistic cleanup keeps the table small.
  db.prepare("DELETE FROM rate_limits WHERE reset_at < ?").run(nowDate.toISOString());

  const row = db
    .prepare("SELECT count, reset_at FROM rate_limits WHERE bucket = ?")
    .get(bucket) as { count: number; reset_at: string } | undefined;

  if (!row || new Date(row.reset_at).getTime() <= now) {
    db.prepare(
      `INSERT INTO rate_limits (bucket, count, reset_at) VALUES (?, 1, ?)
       ON CONFLICT(bucket) DO UPDATE SET count = 1, reset_at = excluded.reset_at`,
    ).run(bucket, resetAt.toISOString());
    return { allowed: true, remaining: limit - 1, retryAfterSeconds: 0 };
  }

  if (row.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((new Date(row.reset_at).getTime() - now) / 1000)),
    };
  }

  db.prepare("UPDATE rate_limits SET count = count + 1 WHERE bucket = ?").run(bucket);
  return {
    allowed: true,
    remaining: Math.max(0, limit - row.count - 1),
    retryAfterSeconds: 0,
  };
}

export function resetRateLimit(label: string): void {
  const bucket = createHash("sha256").update(label).digest("hex");
  getDb().prepare("DELETE FROM rate_limits WHERE bucket = ?").run(bucket);
}

export function rateLimitLabel(scope: string, ...parts: string[]): string {
  return [scope, ...parts.map((part) => part.trim().toLowerCase())].join(":");
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 120);
  }
  return headers.get("x-real-ip")?.slice(0, 120) ?? "local";
}

export function timestampForLogs(): string {
  return nowIso();
}
