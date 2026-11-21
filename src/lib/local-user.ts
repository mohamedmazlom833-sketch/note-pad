import "server-only";

import { getDb, nowIso } from "./db";
import type { Locale, User } from "./types";

/**
 * Personal Notepad runs as a single, local workspace. There are no accounts,
 * passwords or sessions. One row in `users` carries the display name and
 * locale; every content table continues to be scoped to that row's id so the
 * existing schema and repositories stay simple.
 */

const FALLBACK_ID = "local-user";
const DEFAULT_NAME = "Friend";
const DEFAULT_LOCALE: Locale = "en";

type UserRow = {
  id: string;
  name: string;
  email: string;
  locale: string;
  created_at: string;
  updated_at: string;
};

const SELECT_USER = `SELECT id, name, email, locale, created_at, updated_at FROM users`;

function rowToUser(row: UserRow): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email || "",
    locale: row.locale === "ar" ? "ar" : "en",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** Returns the id of the one local workspace row, creating it if needed. */
export function getLocalUserId(): string {
  const db = getDb();
  const existing = db
    .prepare(`${SELECT_USER} ORDER BY created_at ASC LIMIT 1`)
    .get() as UserRow | undefined;

  if (existing) return existing.id;

  const timestamp = nowIso();
  db.prepare(
    `INSERT INTO users (id, name, email, password_hash, locale, created_at, updated_at)
     VALUES (?, ?, '', '', ?, ?, ?)`,
  ).run(FALLBACK_ID, DEFAULT_NAME, DEFAULT_LOCALE, timestamp, timestamp);
  return FALLBACK_ID;
}

/** The single local user. Always resolves; there is no signed-out state. */
export async function getCurrentUser(): Promise<User> {
  const db = getDb();
  const id = getLocalUserId();
  const row = db.prepare(`${SELECT_USER} WHERE id = ?`).get(id) as UserRow | undefined;
  if (!row) throw new Error("Local workspace is missing.");
  return rowToUser(row);
}

export function findUserById(id: string): User | null {
  const row = getDb().prepare(`${SELECT_USER} WHERE id = ?`).get(id) as UserRow | undefined;
  return row ? rowToUser(row) : null;
}

export function updateUserName(userId: string, name: string): void {
  getDb()
    .prepare("UPDATE users SET name = ?, updated_at = ? WHERE id = ?")
    .run(name, nowIso(), userId);
}

export function updateUserLocale(userId: string, locale: Locale): void {
  const timestamp = nowIso();
  const db = getDb();
  db.prepare("UPDATE users SET locale = ?, updated_at = ? WHERE id = ?").run(
    locale,
    timestamp,
    userId,
  );
  db.prepare(
    `INSERT INTO user_settings (user_id, locale, created_at, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET locale = excluded.locale, updated_at = excluded.updated_at`,
  ).run(userId, locale, timestamp, timestamp);
}
