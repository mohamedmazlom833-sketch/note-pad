import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type BadgeVariant = "gold" | "neutral" | "success" | "danger" | "info" | "outline";

const styles: Record<BadgeVariant, string> = {
  gold: "border-gold/25 bg-gold/[0.09] text-gold-light",
  neutral: "border-line-soft bg-white/[0.045] text-mist",
  success: "border-success/25 bg-success/[0.09] text-success",
  danger: "border-danger/25 bg-danger/[0.09] text-danger",
  info: "border-info/25 bg-info/[0.09] text-info",
  outline: "border-gold/30 bg-transparent text-gold-light",
};

export function Badge({
  children,
  variant = "neutral",
  className,
  icon,
}: {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
  icon?: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em]",
        styles[variant],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}

export function TagChip({
  children,
  onRemove,
  removeLabel,
  className,
}: {
  children: ReactNode;
  onRemove?: () => void;
  removeLabel?: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-line-soft bg-white/[0.035] px-2.5 py-1 text-[11px] text-mist",
        className,
      )}
    >
      <span className="text-gold/70">#</span>
      {children}
      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          aria-label={removeLabel}
          className="ms-0.5 rounded-full text-faint transition-colors hover:text-ivory"
        >
          <svg viewBox="0 0 12 12" className="size-2.5" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M2 2l8 8M10 2l-8 8" />
          </svg>
        </button>
      ) : null}
    </span>
  );
}
