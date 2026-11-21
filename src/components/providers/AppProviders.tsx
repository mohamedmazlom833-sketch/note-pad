"use client";

import type { ReactNode } from "react";
import type { Locale } from "@/lib/types";
import { I18nProvider } from "./I18nProvider";
import { ToastProvider } from "./ToastProvider";

export function AppProviders({
  initialLocale,
  children,
}: {
  initialLocale: Locale;
  children: ReactNode;
}) {
  return (
    <I18nProvider initialLocale={initialLocale}>
      <ToastProvider>{children}</ToastProvider>
    </I18nProvider>
  );
}
