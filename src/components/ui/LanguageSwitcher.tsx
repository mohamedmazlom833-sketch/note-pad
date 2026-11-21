"use client";

import { Languages } from "lucide-react";
import { useI18n } from "@/components/providers/I18nProvider";
import type { Locale } from "@/lib/types";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({
  full = false,
  className,
}: {
  full?: boolean;
  className?: string;
}) {
  const { locale, setLocale, t } = useI18n();

  const options: { value: Locale; label: string; short: string }[] = [
    { value: "en", label: t("common.english"), short: "EN" },
    { value: "ar", label: t("common.arabic"), short: "ع" },
  ];

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full border border-line-soft bg-black/25 p-0.5",
        full ? "gap-1" : "gap-0",
        className,
      )}
      role="group"
      aria-label={t("common.toggleLanguage")}
    >
      {full ? <Languages className="ms-2 size-3.5 text-faint" aria-hidden /> : null}
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => setLocale(option.value)}
          aria-pressed={locale === option.value}
          className={cn(
            "rounded-full font-medium transition-all duration-200",
            full ? "px-3 py-1.5 text-[11px]" : "min-w-8 px-2 py-1 text-[10px] tracking-wide",
            locale === option.value
              ? "bg-gold/15 text-gold-light shadow-[inset_0_0_0_1px_rgba(201,162,74,0.2)]"
              : "text-faint hover:text-ivory",
          )}
        >
          {full ? option.label : option.short}
        </button>
      ))}
      {full ? <span className="w-1" /> : null}
    </div>
  );
}
