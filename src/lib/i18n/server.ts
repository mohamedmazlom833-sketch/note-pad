import "server-only";

import { cookies } from "next/headers";
import type { Locale } from "@/lib/types";

export const LOCALE_COOKIE = "pn_locale";

export async function getServerLocale(): Promise<Locale> {
  const store = await cookies();
  const value = store.get(LOCALE_COOKIE)?.value;
  return value === "ar" ? "ar" : "en";
}

export function directionFor(locale: Locale): "ltr" | "rtl" {
  return locale === "ar" ? "rtl" : "ltr";
}
