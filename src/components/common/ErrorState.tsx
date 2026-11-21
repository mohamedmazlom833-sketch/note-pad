"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import { useI18n } from "@/components/providers/I18nProvider";
import { ApiClientError } from "@/lib/client/api";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";

export function ErrorState({
  error,
  onRetry,
  compact = false,
}: {
  error: unknown;
  onRetry?: () => void;
  compact?: boolean;
}) {
  const { t, translateError } = useI18n();
  const description =
    error instanceof ApiClientError
      ? translateError(error.code, error.message)
      : translateError("network");

  return (
    <EmptyState
      compact={compact}
      icon={<AlertTriangle className="size-5" />}
      title={t("common.error")}
      description={description || t("common.errorDesc")}
      action={
        onRetry ? (
          <Button variant="secondary" onClick={onRetry} icon={<RotateCcw className="size-4" />}>
            {t("common.retry")}
          </Button>
        ) : undefined
      }
    />
  );
}
