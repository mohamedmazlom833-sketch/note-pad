"use client";

import { cn } from "@/lib/utils";

export type FilterOption = {
  value: string;
  label: string;
  count?: number;
};

export function FilterTabs({
  options,
  value,
  onChange,
  className,
  size = "default",
  ariaLabel,
}: {
  options: FilterOption[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
  size?: "default" | "sm";
  ariaLabel?: string;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn(
        "no-scrollbar flex max-w-full items-center gap-0.5 overflow-x-auto rounded-xl border border-line-soft bg-black/25 p-1",
        className,
      )}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg font-medium transition-all duration-200",
              size === "sm" ? "h-7 px-2.5 text-[11px]" : "h-8 px-3 text-xs",
              active
                ? "bg-gold/[0.12] text-gold-light shadow-[inset_0_0_0_1px_rgba(201,162,74,0.22)]"
                : "text-faint hover:text-ivory",
            )}
          >
            {option.label}
            {typeof option.count === "number" ? (
              <span
                className={cn(
                  "min-w-4 rounded-full px-1 text-center text-[9px] tabular-nums",
                  active ? "bg-gold/15 text-gold-light" : "bg-white/[0.06] text-faint",
                )}
              >
                {option.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export function SegmentedControl({
  options,
  value,
  onChange,
  className,
  ariaLabel,
}: {
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn(
        "flex items-center gap-0.5 rounded-lg border border-line-soft bg-black/25 p-0.5",
        className,
      )}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors",
            value === option.value
              ? "bg-gold/12 text-gold-light"
              : "text-faint hover:text-ivory",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
