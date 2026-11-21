"use client";

import { forwardRef, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useI18n } from "@/components/providers/I18nProvider";
import { Input, type InputProps } from "./Field";

export const PasswordInput = forwardRef<HTMLInputElement, InputProps>(function PasswordInput(
  { type = "password", ...props },
  ref,
) {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);

  return (
    <Input
      ref={ref}
      type={visible ? "text" : type}
      autoComplete={props.autoComplete ?? "current-password"}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? t("common.hidePassword") : t("common.showPassword")}
          title={visible ? t("common.hidePassword") : t("common.showPassword")}
          className="flex size-8 items-center justify-center rounded-md text-faint transition-colors hover:bg-white/5 hover:text-ivory"
        >
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      }
      {...props}
    />
  );
});
