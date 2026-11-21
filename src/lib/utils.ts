import { clsx, type ClassValue } from "clsx";
import type { Locale } from "./types";

export function cn(...inputs: ClassValue[]): string {
  return clsx(inputs);
}

export function newId(): string {
  return crypto.randomUUID();
}

export function toBool(value: unknown): boolean {
  return value === 1 || value === true;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

const ENTITIES: Record<string, string> = {
  "&nbsp;": " ",
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&apos;": "'",
};

export function stripHtml(html: string): string {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<\/(p|div|li|h[1-6]|blockquote|tr)>/gi, " ")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(nbsp|amp|lt|gt|quot|#39|apos);/g, (entity) => ENTITIES[entity] ?? " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function excerpt(html: string, maxLength = 160): string {
  const text = stripHtml(html);
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength).trimEnd()}…`;
}

export function truncate(value: string, maxLength: number): string {
  if (value.length <= maxLength) return value;
  return `${value.slice(0, maxLength).trimEnd()}…`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** index;
  return `${value.toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

/* -------------------------------------------------------------------------- */
/*  Dates — local-safe helpers                                                 */
/* -------------------------------------------------------------------------- */

const INTL_LOCALES: Record<Locale, string> = {
  en: "en-US",
  ar: "ar-u-nu-latn",
};

export function toDate(value: string | number | Date): Date {
  return value instanceof Date ? value : new Date(value);
}

/** Local calendar date key (YYYY-MM-DD) without UTC shifts. */
export function dateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseDateKey(key: string): Date {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, (month || 1) - 1, day || 1, 12, 0, 0, 0);
}

export function isValidDateKey(key: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return false;
  const date = new Date(`${key}T12:00:00`);
  return !Number.isNaN(date.getTime()) && dateKey(date) === key;
}

export function formatDate(
  value: string | number | Date,
  locale: Locale,
  options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" },
): string {
  const date = toDate(value);
  if (Number.isNaN(date.getTime())) return "";
  try {
    return new Intl.DateTimeFormat(INTL_LOCALES[locale], options).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function formatTime(
  value: string | number | Date,
  locale: Locale,
): string {
  return formatDate(value, locale, { hour: "numeric", minute: "2-digit" });
}

export function formatDateTime(
  value: string | number | Date,
  locale: Locale,
): string {
  return formatDate(value, locale, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatLongDate(
  value: string | number | Date,
  locale: Locale,
): string {
  return formatDate(value, locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatMonthYear(
  value: string | number | Date,
  locale: Locale,
): string {
  return formatDate(value, locale, { month: "long", year: "numeric" });
}

export function relativeTime(value: string | number | Date, locale: Locale): string {
  const date = toDate(value);
  if (Number.isNaN(date.getTime())) return "";
  const deltaSeconds = (date.getTime() - Date.now()) / 1000;
  const formatter = new Intl.RelativeTimeFormat(INTL_LOCALES[locale], {
    numeric: "auto",
  });
  const abs = Math.abs(deltaSeconds);
  if (abs < 60) return formatter.format(Math.round(deltaSeconds), "second");
  if (abs < 3600) return formatter.format(Math.round(deltaSeconds / 60), "minute");
  if (abs < 86400) return formatter.format(Math.round(deltaSeconds / 3600), "hour");
  if (abs < 86400 * 30) return formatter.format(Math.round(deltaSeconds / 86400), "day");
  if (abs < 86400 * 365)
    return formatter.format(Math.round(deltaSeconds / (86400 * 30)), "month");
  return formatter.format(Math.round(deltaSeconds / (86400 * 365)), "year");
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function isToday(value: string | Date): boolean {
  const date = value instanceof Date ? value : new Date(value);
  return isSameDay(date, new Date());
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function startOfDay(date: Date): Date {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

export function endOfDay(date: Date): Date {
  const next = new Date(date);
  next.setHours(23, 59, 59, 999);
  return next;
}

export function startOfWeek(date: Date, weekStartsOn = 1): Date {
  const next = startOfDay(date);
  const diff = (next.getDay() - weekStartsOn + 7) % 7;
  return addDays(next, -diff);
}

export function endOfWeek(date: Date, weekStartsOn = 1): Date {
  return endOfDay(addDays(startOfWeek(date, weekStartsOn), 6));
}

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function endOfMonth(date: Date): Date {
  return endOfDay(new Date(date.getFullYear(), date.getMonth() + 1, 0));
}

export function addMonths(date: Date, months: number): Date {
  const next = new Date(date);
  const targetDay = next.getDate();
  next.setDate(1);
  next.setMonth(next.getMonth() + months);
  const daysInMonth = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
  next.setDate(Math.min(targetDay, daysInMonth));
  return next;
}

export function monthMatrix(
  month: Date,
  weekStartsOn = 1,
): { date: Date; inMonth: boolean; key: string }[] {
  const first = startOfWeek(startOfMonth(month), weekStartsOn);
  return Array.from({ length: 42 }, (_, index) => {
    const date = addDays(first, index);
    return {
      date,
      inMonth: date.getMonth() === month.getMonth(),
      key: dateKey(date),
    };
  });
}

export function weekdayLabels(locale: Locale, weekStartsOn = 1): string[] {
  const intlLocale = INTL_LOCALES[locale];
  const formatter = new Intl.DateTimeFormat(intlLocale, { weekday: "short" });
  const baseSunday = new Date(2024, 0, 7); // A Sunday.
  return Array.from({ length: 7 }, (_, index) => {
    const dayIndex = (index + weekStartsOn) % 7;
    return formatter.format(addDays(baseSunday, dayIndex));
  });
}

export function toLocalDateTimeInput(value: string | Date): string {
  const date = toDate(value);
  if (Number.isNaN(date.getTime())) return "";
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export function fromLocalDateTimeInput(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

/* -------------------------------------------------------------------------- */
/*  URLs & tags                                                                */
/* -------------------------------------------------------------------------- */

export function safeHttpUrl(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const candidate = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function normalizeTag(tag: string): string {
  return tag.trim().replace(/^#/, "").replace(/\s+/g, " ").slice(0, 30);
}

export function uniqueTags(tags: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of tags) {
    const tag = normalizeTag(raw);
    if (!tag) continue;
    const key = tag.toLocaleLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(tag);
  }
  return result;
}

export function priorityClasses(priority: string): string {
  switch (priority) {
    case "high":
      return "border-danger/25 bg-danger/10 text-danger";
    case "low":
      return "border-info/25 bg-info/10 text-info";
    default:
      return "border-gold/25 bg-gold/10 text-gold-light";
  }
}

export function eventColorClasses(color: string): {
  dot: string;
  chip: string;
  border: string;
} {
  switch (color) {
    case "emerald":
      return {
        dot: "bg-success",
        chip: "bg-success/10 text-success border-success/20",
        border: "border-s-success",
      };
    case "ruby":
      return {
        dot: "bg-danger",
        chip: "bg-danger/10 text-danger border-danger/20",
        border: "border-s-danger",
      };
    case "sapphire":
      return {
        dot: "bg-info",
        chip: "bg-info/10 text-info border-info/20",
        border: "border-s-info",
      };
    case "ivory":
      return {
        dot: "bg-ivory/70",
        chip: "bg-ivory/10 text-ivory border-ivory/15",
        border: "border-s-ivory/60",
      };
    default:
      return {
        dot: "bg-gold",
        chip: "bg-gold/10 text-gold-light border-gold/20",
        border: "border-s-gold",
      };
  }
}
