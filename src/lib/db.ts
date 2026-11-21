import "server-only";

import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { SCHEMA } from "./schema";

export type Db = DatabaseSync;

type GlobalWithDb = typeof globalThis & { __personalNotepadDb?: DatabaseSync };

const globalForDb = globalThis as GlobalWithDb;

export function getDataDir(): string {
  const configured = process.env.DATA_DIR;
  const dir = configured
    ? path.resolve(/* turbopackIgnore: true */ process.cwd(), configured)
    : path.join(process.cwd(), "data");
  fs.mkdirSync(dir, { recursive: true });
  fs.mkdirSync(path.join(dir, "uploads"), { recursive: true });
  return dir;
}

export function getUploadsDir(): string {
  const dir = path.join(getDataDir(), "uploads");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export function getDb(): Db {
  if (globalForDb.__personalNotepadDb) {
    return globalForDb.__personalNotepadDb;
  }

  const dataDir = getDataDir();
  const dbPath = path.join(dataDir, "notepad.db");
  const db = new DatabaseSync(dbPath);
  db.exec(SCHEMA);
  globalForDb.__personalNotepadDb = db;
  return db;
}

export function transaction<T>(fn: () => T): T {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // The transaction may already have rolled back.
    }
    throw error;
  }
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function toBool(value: unknown): boolean {
  return value === 1 || value === true;
}

export function parseTags(value: unknown): string[] {
  if (typeof value !== "string" || !value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed)
      ? parsed.filter((tag): tag is string => typeof tag === "string")
      : [];
  } catch {
    return [];
  }
}
