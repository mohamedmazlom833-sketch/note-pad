"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  dictionaries,
  type TranslationKey,
} from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/types";

export type TranslateVars = Record<string, string | number>;

type I18nContextValue = {
  locale: Locale;
  dir: "ltr" | "rtl";
  isRtl: boolean;
  setLocale: (locale: Locale) => void;
  t: (key: TranslationKey, vars?: TranslateVars) => string;
  translateError: (code: string | undefined, fallback?: string) => string;
};

const I18nContext = createContext<I18nContextValue | null>(null);

export function isTranslationKey(key: string): key is TranslationKey {
  return Object.prototype.hasOwnProperty.call(dictionaries.en, key);
}

export function translate(
  locale: Locale,
  key: TranslationKey,
  vars?: TranslateVars,
): string {
  let value: string = dictionaries[locale][key] ?? dictionaries.en[key] ?? key;
  if (vars) {
    for (const [name, replacement] of Object.entries(vars)) {
      value = value.split(`{${name}}`).join(String(replacement));
    }
  }
  return value;
}

function applyDocumentLanguage(locale: Locale): void {
  if (typeof document === "undefined") return;
  const dir = locale === "ar" ? "rtl" : "ltr";
  document.documentElement.lang = locale;
  document.documentElement.dir = dir;
}

export function I18nProvider({
  initialLocale,
  children,
}: {
  initialLocale: Locale;
  children: ReactNode;
}) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);
  const dir: "ltr" | "rtl" = locale === "ar" ? "rtl" : "ltr";

  useEffect(() => {
    applyDocumentLanguage(locale);
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    applyDocumentLanguage(next);
    try {
      window.localStorage.setItem("pn_locale", next);
    } catch {
      // Storage can be unavailable in private browsing.
    }
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `pn_locale=${next}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
    void fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ locale: next }),
    }).catch(() => {
      // Language is still saved locally if the server is unavailable.
    });
  }, []);

  const t = useCallback(
    (key: TranslationKey, vars?: TranslateVars) => translate(locale, key, vars),
    [locale],
  );

  const translateError = useCallback(
    (code: string | undefined, fallback?: string) => {
      if (code) {
        const key = `errors.${code}`;
        if (isTranslationKey(key)) return translate(locale, key);
      }
      return fallback || translate(locale, "common.error");
    },
    [locale],
  );

  const value = useMemo<I18nContextValue>(
    () => ({ locale, dir, isRtl: locale === "ar", setLocale, t, translateError }),
    [locale, dir, setLocale, t, translateError],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext);
  if (!context) throw new Error("useI18n must be used inside I18nProvider");
  return context;
}
