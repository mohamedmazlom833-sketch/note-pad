"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  BellRing,
  CalendarClock,
  CheckSquare,
  Flag,
  Target,
} from "lucide-react";
import { useI18n } from "@/components/providers/I18nProvider";
import { useApiQuery } from "@/lib/client/hooks";
import type { AppNotification, NotificationKind } from "@/lib/types";
import { cn, dateKey, formatDate, formatDateTime } from "@/lib/utils";
import { Popover } from "@/components/ui/Popover";
import type { TranslationKey } from "@/lib/i18n/dictionaries";

const KIND_META: Record<
  NotificationKind,
  { icon: React.ReactNode; labelKey: TranslationKey }
> = {
  task_overdue: {
    icon: <Flag className="size-3.5" />,
    labelKey: "notifications.taskOverdue",
  },
  task_today: {
    icon: <CheckSquare className="size-3.5" />,
    labelKey: "notifications.taskToday",
  },
  event_soon: {
    icon: <CalendarClock className="size-3.5" />,
    labelKey: "notifications.eventSoon",
  },
  goal_deadline: {
    icon: <Target className="size-3.5" />,
    labelKey: "notifications.goalDeadline",
  },
};

function NotificationDetail({
  notification,
}: {
  notification: AppNotification;
}) {
  const { t, locale } = useI18n();
  if (notification.kind === "task_today") {
    return <>{t("notifications.taskToday")}</>;
  }
  if (notification.kind === "task_overdue") {
    return <>{t("notifications.due", { date: formatDate(notification.detail, locale, { month: "short", day: "numeric" }) })}</>;
  }
  if (notification.kind === "event_soon") {
    return <>{formatDateTime(notification.detail, locale)}</>;
  }
  return <>{t("notifications.due", { date: formatDate(notification.detail, locale) })}</>;
}

export function NotificationsMenu() {
  const { t, locale } = useI18n();
  const [today] = useState(() => dateKey());
  const [nowIso] = useState(() => new Date().toISOString());
  const { data, refresh } = useApiQuery<{ notifications: AppNotification[] }>(
    `/api/notifications?today=${today}&now=${encodeURIComponent(nowIso)}`,
  );

  useEffect(() => {
    const timer = window.setInterval(refresh, 60_000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const notifications = data?.notifications ?? [];
  const urgentCount = notifications.filter((notification) => notification.urgent).length;

  return (
    <Popover
      label={t("header.notifications")}
      align="end"
      panelClassName="w-[22rem] max-w-[calc(100vw-2rem)] p-0"
      trigger={
        <span className="relative flex size-9 items-center justify-center rounded-lg border border-transparent text-mist transition-colors hover:border-line-soft hover:bg-white/[0.04] hover:text-ivory">
          {urgentCount > 0 ? <BellRing className="size-[18px]" /> : <Bell className="size-[18px]" />}
          {notifications.length > 0 ? (
            <span
              className={cn(
                "absolute -end-0.5 -top-0.5 flex min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-semibold tabular-nums",
                urgentCount > 0
                  ? "bg-danger text-[#1a0d0a]"
                  : "bg-gold text-[#1a160c]",
              )}
            >
              {notifications.length > 99 ? "99+" : notifications.length}
            </span>
          ) : null}
        </span>
      }
    >
      {(close) => (
        <div>
          <div className="flex items-center justify-between border-b border-line-soft px-4 py-3">
            <div>
              <p className="text-sm font-medium text-ivory">{t("notifications.title")}</p>
              <p className="mt-0.5 text-[10px] text-faint">
                {notifications.length > 0
                  ? `${notifications.length} ${t("notifications.title").toLowerCase()}`
                  : t("notifications.empty")}
              </p>
            </div>
            <Bell className="size-4 text-gold/60" aria-hidden />
          </div>

          {notifications.length === 0 ? (
            <div className="px-5 py-9 text-center">
              <div className="icon-well mx-auto mb-3 size-10 rounded-full">
                <Bell className="size-4" />
              </div>
              <p className="text-sm text-ivory">{t("notifications.empty")}</p>
              <p className="mt-1.5 text-[11px] text-faint">{t("notifications.emptyDesc")}</p>
            </div>
          ) : (
            <div className="muted-scroll max-h-80 overflow-y-auto">
              {notifications.map((notification) => {
                const meta = KIND_META[notification.kind];
                return (
                  <Link
                    key={notification.id}
                    href={notification.href}
                    onClick={close}
                    className="flex gap-3 border-b border-line-soft px-4 py-3 transition-colors last:border-b-0 hover:bg-gold/[0.05]"
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border",
                        notification.urgent
                          ? "border-danger/20 bg-danger/[0.08] text-danger"
                          : "border-gold/20 bg-gold/[0.06] text-gold-light",
                      )}
                    >
                      {meta.icon}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-[9px] uppercase tracking-[0.15em] text-gold/70">
                          {t(meta.labelKey)}
                        </span>
                        <span className="shrink-0 text-[9px] text-faint">
                          {formatDate(notification.at, locale, { month: "short", day: "numeric" })}
                        </span>
                      </span>
                      <span className="mt-1 block truncate text-[12.5px] text-ivory">
                        {notification.title}
                      </span>
                      <span className="mt-0.5 block truncate text-[10px] text-faint">
                        <NotificationDetail notification={notification} />
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>
          )}

          <div className="border-t border-line-soft px-4 py-2.5 text-center text-[9px] leading-relaxed text-faint">
            {t("notifications.markHint")}
          </div>
        </div>
      )}
    </Popover>
  );
}
