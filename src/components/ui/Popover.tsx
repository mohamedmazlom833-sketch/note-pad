"use client";

import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

export function Popover({
  trigger,
  children,
  align = "end",
  label,
  triggerClassName,
  panelClassName,
  panelRole = "menu",
}: {
  trigger: ReactNode;
  children: ReactNode | ((close: () => void) => ReactNode);
  align?: "start" | "end";
  label: string;
  triggerClassName?: string;
  panelClassName?: string;
  panelRole?: "menu" | "dialog";
}) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointer = (event: MouseEvent | TouchEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("touchstart", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("touchstart", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-haspopup={panelRole}
        onClick={() => setOpen((current) => !current)}
        className={cn("transition-colors", triggerClassName)}
      >
        {trigger}
      </button>
      {open ? (
        <div
          role={panelRole}
          className={cn(
            "panel animate-scale-in absolute z-[60] mt-2 min-w-48 overflow-hidden p-1.5 shadow-2xl",
            align === "end" ? "end-0" : "start-0",
            panelClassName,
          )}
        >
          {typeof children === "function" ? children(() => setOpen(false)) : children}
        </div>
      ) : null}
    </div>
  );
}

export function MenuAction({
  children,
  icon,
  onClick,
  danger = false,
  className,
}: {
  children: ReactNode;
  icon?: ReactNode;
  onClick: () => void;
  danger?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-start text-xs transition-colors",
        danger ? "text-danger hover:bg-danger/10" : "text-mist hover:bg-white/[0.05] hover:text-ivory",
        className,
      )}
    >
      {icon ? <span className="shrink-0 opacity-80">{icon}</span> : null}
      <span className="min-w-0 flex-1">{children}</span>
    </button>
  );
}
