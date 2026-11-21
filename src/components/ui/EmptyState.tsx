"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
  compact = false,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-black/10 px-6 text-center",
        compact ? "py-10" : "py-16",
        className,
      )}
    >
      <div className="icon-well mb-5 size-12 rounded-full">{icon}</div>
      <h3 className="font-display text-2xl text-ivory">{title}</h3>
      {description ? (
        <p className="mt-2 max-w-sm text-xs leading-relaxed text-faint">{description}</p>
      ) : null}
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}
