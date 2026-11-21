"use client";

import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

type FieldShellProps = {
  id: string;
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
};

function FieldShell({ id, label, hint, error, required, children, className }: FieldShellProps) {
  return (
    <div className={cn("w-full", className)}>
      {label ? (
        <label
          htmlFor={id}
          className="mb-2 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-mist"
        >
          {label}
          {required ? <span className="text-gold/70">*</span> : null}
        </label>
      ) : null}
      {children}
      {error ? (
        <p className="mt-1.5 text-[11px] leading-relaxed text-danger">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-[11px] leading-relaxed text-faint">{hint}</p>
      ) : null}
    </div>
  );
}

type CommonFieldProps = {
  label?: string;
  hint?: string;
  error?: string;
  containerClassName?: string;
  icon?: ReactNode;
};

export type InputProps = InputHTMLAttributes<HTMLInputElement> &
  CommonFieldProps & { trailing?: ReactNode };

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    label,
    hint,
    error,
    containerClassName,
    icon,
    trailing,
    className,
    id: providedId,
    required,
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const id = providedId || generatedId;
  return (
    <FieldShell
      id={id}
      label={label}
      hint={hint}
      error={error}
      required={required}
      className={containerClassName}
    >
      <div className="relative">
        {icon ? (
          <span className="pointer-events-none absolute inset-y-0 start-3.5 flex items-center text-faint">
            {icon}
          </span>
        ) : null}
        <input
          ref={ref}
          id={id}
          aria-invalid={Boolean(error)}
          required={required}
          className={cn(
            "surface-input h-11 px-3.5 text-sm",
            icon && "ps-10",
            trailing && "pe-12",
            error && "border-danger/55 focus:border-danger/70 focus:shadow-[0_0_0_3px_rgba(220,134,120,0.1)]",
            className,
          )}
          {...props}
        />
        {trailing ? (
          <span className="absolute inset-y-0 end-1.5 flex items-center">{trailing}</span>
        ) : null}
      </div>
    </FieldShell>
  );
});

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & CommonFieldProps;

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, hint, error, containerClassName, className, id: providedId, required, ...props },
  ref,
) {
  const generatedId = useId();
  const id = providedId || generatedId;
  return (
    <FieldShell
      id={id}
      label={label}
      hint={hint}
      error={error}
      required={required}
      className={containerClassName}
    >
      <textarea
        ref={ref}
        id={id}
        aria-invalid={Boolean(error)}
        required={required}
        className={cn(
          "surface-input min-h-28 resize-y px-3.5 py-3 text-sm leading-relaxed",
          error && "border-danger/55",
          className,
        )}
        {...props}
      />
    </FieldShell>
  );
});

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & CommonFieldProps;

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, hint, error, containerClassName, className, id: providedId, required, children, ...props },
  ref,
) {
  const generatedId = useId();
  const id = providedId || generatedId;
  return (
    <FieldShell
      id={id}
      label={label}
      hint={hint}
      error={error}
      required={required}
      className={containerClassName}
    >
      <div className="relative">
        <select
          ref={ref}
          id={id}
          aria-invalid={Boolean(error)}
          required={required}
          className={cn(
            "surface-input h-11 appearance-none px-3.5 pe-10 text-sm",
            error && "border-danger/55",
            className,
          )}
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          className="pointer-events-none absolute inset-y-0 end-3.5 my-auto size-4 text-faint"
          aria-hidden
        />
      </div>
    </FieldShell>
  );
});

export function Switch({
  checked,
  onChange,
  disabled,
  label,
  description,
  id: providedId,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  label: string;
  description?: string;
  id?: string;
}) {
  const generatedId = useId();
  const id = providedId || generatedId;
  return (
    <div className="flex items-start justify-between gap-5">
      <div className="min-w-0">
        <label htmlFor={id} className="block text-sm font-medium text-ivory">
          {label}
        </label>
        {description ? (
          <p className="mt-1 text-xs leading-relaxed text-faint">{description}</p>
        ) : null}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative mt-0.5 h-6 w-11 shrink-0 rounded-full border transition-colors duration-300 disabled:opacity-50",
          checked ? "border-gold/50 bg-gold/80" : "border-line-soft bg-white/10",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 size-4.5 rounded-full shadow-sm transition-all duration-300",
            checked ? "start-[1.45rem] bg-[#14120c]" : "start-0.5 bg-mist",
          )}
        />
      </button>
    </div>
  );
}
