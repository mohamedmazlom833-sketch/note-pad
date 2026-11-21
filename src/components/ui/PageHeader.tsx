import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  subtitle,
  icon,
  actions,
  eyebrow,
  className,
}: {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  actions?: ReactNode;
  eyebrow?: string;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "page-enter flex flex-col gap-5 border-b border-line-soft pb-6 sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className="flex items-start gap-4">
        {icon ? <div className="icon-well mt-0.5 hidden size-11 sm:flex">{icon}</div> : null}
        <div>
          {eyebrow ? (
            <p className="mb-2 text-[10px] font-medium uppercase tracking-[0.24em] text-gold/80">
              {eyebrow}
            </p>
          ) : null}
          <h1 className="font-display text-[2.35rem] leading-[1.05] tracking-[-0.01em] text-ivory sm:text-[2.7rem]">
            {title}
          </h1>
          {subtitle ? (
            <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-mist">{subtitle}</p>
          ) : null}
        </div>
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </header>
  );
}

export function SectionHeading({
  title,
  subtitle,
  action,
  className,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-start justify-between gap-4", className)}>
      <div>
        <h2 className="font-display text-xl text-ivory">{title}</h2>
        {subtitle ? <p className="mt-1 text-[11px] text-faint">{subtitle}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
