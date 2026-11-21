"use client";

import type { ReactNode } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function FormAlert({
  children,
  variant = "error",
}: {
  children: ReactNode;
  variant?: "error" | "success" | "info";
}) {
  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-xs leading-relaxed",
        variant === "error" && "border-danger/25 bg-danger/[0.07] text-danger",
        variant === "success" && "border-success/25 bg-success/[0.07] text-success",
        variant === "info" && "border-gold/20 bg-gold/[0.06] text-mist",
      )}
    >
      {variant === "success" ? (
        <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      ) : (
        <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      )}
      <div className="min-w-0">{children}</div>
    </div>
  );
}
