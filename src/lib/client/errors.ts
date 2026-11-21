"use client";

import { useToast } from "@/components/providers/ToastProvider";
import { useI18n } from "@/components/providers/I18nProvider";
import { ApiClientError } from "./api";

export function useApiErrorToast() {
  const toast = useToast();
  const { translateError } = useI18n();

  return (error: unknown, fallback?: string) => {
    if (error instanceof ApiClientError) {
      toast.error(translateError(error.code, error.message), fallback);
    } else {
      toast.error(translateError("network", fallback));
    }
  };
}
