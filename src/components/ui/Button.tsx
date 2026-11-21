"use client";

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "outline";
type Size = "sm" | "md" | "lg" | "icon";

const variants: Record<Variant, string> = {
  primary:
    "border border-gold/40 bg-gradient-to-b from-[#e2c47d] via-[#d1ab58] to-[#b58b37] text-[#0b0a06] shadow-[0_8px_28px_-12px_rgba(201,162,74,0.7)] hover:brightness-[1.04] hover:shadow-[0_10px_36px_-12px_rgba(201,162,74,0.8)] active:brightness-95",
  secondary:
    "border border-line bg-white/[0.035] text-ivory hover:border-gold/35 hover:bg-white/[0.055]",
  ghost:
    "border border-transparent text-mist hover:bg-white/[0.055] hover:text-ivory",
  danger:
    "border border-danger/25 bg-danger/[0.09] text-danger hover:border-danger/40 hover:bg-danger/[0.14]",
  outline:
    "border border-gold/30 bg-transparent text-gold-light hover:border-gold/55 hover:bg-gold/[0.07]",
};

const sizes: Record<Size, string> = {
  sm: "h-9 gap-1.5 rounded-lg px-3 text-xs",
  md: "h-11 gap-2 rounded-xl px-4 text-[13px]",
  lg: "h-12 gap-2.5 rounded-xl px-6 text-sm",
  icon: "size-9 rounded-lg",
};

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = "primary", size = "md", loading, icon, children, disabled, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        "inline-flex select-none items-center justify-center whitespace-nowrap font-medium tracking-[0.01em] transition-all duration-200 disabled:pointer-events-none disabled:opacity-50",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
});

export const IconButton = forwardRef<
  HTMLButtonElement,
  Omit<ButtonProps, "size" | "variant"> & { variant?: Variant; label: string }
>(function IconButton({ label, className, variant = "ghost", ...props }, ref) {
  return (
    <Button
      ref={ref}
      aria-label={label}
      title={label}
      variant={variant}
      size="icon"
      className={cn("shrink-0", className)}
      {...props}
    />
  );
});
