"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Pencil,
  Plus,
  Target,
  Trash2,
} from "lucide-react";
import { useI18n } from "@/components/providers/I18nProvider";
import { useCurrentUser } from "@/components/providers/UserProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { useApiErrorToast } from "@/lib/client/errors";
import { useApiQuery } from "@/lib/client/hooks";
import { apiFetch } from "@/lib/client/api";
import type { CalendarEvent, Goal, Task } from "@/lib/types";
import {
  addDays,
  addMonths,
  cn,
  dateKey,
  endOfDay,
  endOfMonth,
  endOfWeek,
  eventColorClasses,
  formatDate,
  formatLongDate,
  formatMonthYear,
  formatTime,
  isSameDay,
  isValidDateKey,
  monthMatrix,
  parseDateKey,
  startOfDay,
  startOfMonth,
  startOfWeek,
  weekdayLabels,
} from "@/lib/utils";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button, IconButton } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { SegmentedControl } from "@/components/ui/FilterTabs";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { ConfirmDialog } from "@/components/ui/Modal";
import { EventModal } from "@/components/calendar/EventModal";
import { ErrorState } from "@/components/common/ErrorState";

type CalendarView = "month" | "week" | "day";
type EventsPayload = { events: CalendarEvent[] };
type TasksPayload = { tasks: Task[] };
type GoalsPayload = { goals: Goal[] };

function eventsForDay(events: CalendarEvent[], day: Date): CalendarEvent[] {
  return events
    .filter((event) => isSameDay(new Date(event.startsAt), day))
    .sort(
      (a, b) =>
        Number(b.allDay) - Number(a.allDay) || a.startsAt.localeCompare(b.startsAt),
    );
}

function EventPill({
  event,
  onOpen,
}: {
  event: CalendarEvent;
  onOpen: () => void;
}) {
  const colors = eventColorClasses(event.color);
  return (
    <button
      type="button"
      onClick={(clickEvent) => {
        clickEvent.stopPropagation();
        onOpen();
      }}
      title={event.title}
      className={cn(
        "flex w-full items-center gap-1 truncate rounded border px-1.5 py-0.5 text-start text-[9px] transition-opacity hover:opacity-80",
        colors.chip,
      )}
    >
      <span className={cn("size-1 shrink-0 rounded-full", colors.dot)} aria-hidden />
      <span className="truncate">{event.title}</span>
    </button>
  );
}

function EventCard({
  event,
  onOpen,
  showTime = true,
}: {
  event: CalendarEvent;
  onOpen: () => void;
  showTime?: boolean;
}) {
  const { t, locale } = useI18n();
  const colors = eventColorClasses(event.color);
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        "w-full rounded-lg border border-line-soft border-s-2 bg-black/10 p-2 text-start transition-all hover:border-gold/20 hover:bg-white/[0.035]",
        colors.border,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 flex-1 truncate text-[11px] font-medium text-ivory">{event.title}</p>
        <span className={cn("mt-1 size-1.5 shrink-0 rounded-full", colors.dot)} aria-hidden />
      </div>
      {showTime ? (
        <p className="mt-1 flex items-center gap-1 text-[9px] text-faint">
          <Clock className="size-2.5" aria-hidden />
          {event.allDay ? t("calendar.allDayEvent") : formatTime(event.startsAt, locale)}
        </p>
      ) : null}
      {event.taskTitle || event.goalTitle ? (
        <p className="mt-1 truncate text-[9px] text-faint">
          {event.taskTitle ?? event.goalTitle}
        </p>
      ) : null}
    </button>
  );
}

function CalendarViewInner() {
  const { t, locale } = useI18n();
  const { settings } = useCurrentUser();
  const toast = useToast();
  const showError = useApiErrorToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const openId = searchParams.get("open");
  const dateParam = searchParams.get("date");
  const isNew = searchParams.get("new") === "1";
  const weekStartsOn = settings.weekStartsOn ?? 1;

  const [view, setView] = useState<CalendarView>("month");
  const [cursor, setCursor] = useState<Date>(() =>
    dateParam && isValidDateKey(dateParam) ? parseDateKey(dateParam) : new Date(),
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [selected, setSelected] = useState<CalendarEvent | null>(null);
  const [defaultDate, setDefaultDate] = useState<Date | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CalendarEvent | null>(null);
  const [deleting, setDeleting] = useState(false);

  const range = useMemo(() => {
    if (view === "month") {
      return {
        from: startOfWeek(startOfMonth(cursor), weekStartsOn),
        to: endOfWeek(endOfMonth(cursor), weekStartsOn),
      };
    }
    if (view === "week") {
      return {
        from: startOfWeek(cursor, weekStartsOn),
        to: endOfWeek(cursor, weekStartsOn),
      };
    }
    return { from: startOfDay(cursor), to: endOfDay(cursor) };
  }, [view, cursor, weekStartsOn]);

  const eventsUrl = `/api/events?from=${encodeURIComponent(
    range.from.toISOString(),
  )}&to=${encodeURIComponent(range.to.toISOString())}`;
  const { data, loading, error, refresh } = useApiQuery<EventsPayload>(eventsUrl);
  const { data: tasksData } = useApiQuery<TasksPayload>("/api/tasks");
  const { data: goalsData } = useApiQuery<GoalsPayload>("/api/goals");

  const events = data?.events ?? [];
  const tasks = tasksData?.tasks ?? [];
  const goals = goalsData?.goals ?? [];
  const todayKey = dateKey();

  useEffect(() => {
    if (!data) return;
    if (openId) {
      const event = data.events.find((item) => item.id === openId);
      if (event) {
        setSelected(event);
        setDefaultDate(null);
        setCursor(new Date(event.startsAt));
        setView("day");
        setModalOpen(true);
      }
      router.replace("/calendar");
    } else if (isNew) {
      setSelected(null);
      setDefaultDate(dateParam && isValidDateKey(dateParam) ? parseDateKey(dateParam) : new Date());
      setModalOpen(true);
      router.replace("/calendar");
    }
  }, [openId, isNew, dateParam, data, router]);

  const eventsByDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const event of events) {
      const key = dateKey(new Date(event.startsAt));
      const list = map.get(key) ?? [];
      list.push(event);
      map.set(key, list);
    }
    for (const list of map.values()) {
      list.sort(
        (a, b) =>
          Number(b.allDay) - Number(a.allDay) || a.startsAt.localeCompare(b.startsAt),
      );
    }
    return map;
  }, [events]);

  const rangeLabel = useMemo(() => {
    if (view === "month") return formatMonthYear(cursor, locale);
    if (view === "day") return formatLongDate(cursor, locale);
    const from = startOfWeek(cursor, weekStartsOn);
    const to = endOfWeek(cursor, weekStartsOn);
    return `${formatDate(from, locale, { month: "short", day: "numeric" })} – ${formatDate(
      to,
      locale,
      { month: "short", day: "numeric", year: "numeric" },
    )}`;
  }, [view, cursor, locale, weekStartsOn]);

  const navigate = (direction: 1 | -1) => {
    if (view === "month") setCursor((current) => addMonths(current, direction));
    else if (view === "week") setCursor((current) => addDays(current, direction * 7));
    else setCursor((current) => addDays(current, direction));
  };

  const openNew = (date?: Date) => {
    setSelected(null);
    setDefaultDate(date ?? cursor);
    setModalOpen(true);
  };

  const openEdit = (event: CalendarEvent) => {
    setSelected(event);
    setDefaultDate(null);
    setModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/events/${deleteTarget.id}`, { method: "DELETE" });
      toast.success(t("calendar.deleted"));
      setDeleteTarget(null);
      refresh();
    } catch (caught) {
      showError(caught);
    } finally {
      setDeleting(false);
    }
  };

  if (loading && !data) return <PageSkeleton rows={2} />;
  if (error && !data) return <ErrorState error={error} onRetry={refresh} />;

  const weekDays = Array.from({ length: 7 }, (_, index) =>
    addDays(startOfWeek(cursor, weekStartsOn), index),
  );
  const monthCells = monthMatrix(cursor, weekStartsOn);
  const dayEvents = eventsForDay(events, cursor);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("nav.calendar")}
        title={t("calendar.title")}
        subtitle={t("calendar.subtitle")}
        icon={<CalendarDays className="size-5" />}
        actions={
          <Button onClick={() => openNew(cursor)} icon={<Plus className="size-4" />}>
            {t("calendar.new")}
          </Button>
        }
      />

      <section className="panel flex flex-col gap-4 p-4 sm:p-5">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <IconButton label={t("calendar.previous")} onClick={() => navigate(-1)}>
              <ChevronLeft className="size-4 rtl:-scale-x-100" />
            </IconButton>
            <Button size="sm" variant="secondary" onClick={() => setCursor(new Date())}>
              {t("calendar.today")}
            </Button>
            <IconButton label={t("calendar.next")} onClick={() => navigate(1)}>
              <ChevronRight className="size-4 rtl:-scale-x-100" />
            </IconButton>
            <h2 className="ms-1 font-display text-xl text-ivory sm:text-2xl">{rangeLabel}</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <SegmentedControl
              value={view}
              onChange={(next) => setView(next as CalendarView)}
              ariaLabel={t("calendar.title")}
              options={[
                { value: "month", label: t("calendar.month") },
                { value: "week", label: t("calendar.week") },
                { value: "day", label: t("calendar.day") },
              ]}
            />
            <Button
              size="sm"
              variant="outline"
              onClick={() => openNew(cursor)}
              icon={<Plus className="size-3.5" />}
            >
              {t("calendar.new")}
            </Button>
          </div>
        </div>
        <div className="hairline flex flex-wrap items-center justify-between gap-2 pt-3 text-[10px] text-faint">
          <span>{t("calendar.eventCount", { count: events.length })}</span>
          <span>
            {view === "month"
              ? t("calendar.monthView")
              : view === "week"
                ? t("calendar.weekView")
                : t("calendar.dayView")}
          </span>
        </div>
      </section>

      {view === "month" ? (
        <section
          className={cn(
            "panel animate-fade-up overflow-hidden transition-opacity",
            loading && "opacity-60",
          )}
        >
          <div className="grid grid-cols-7 border-b border-line-soft bg-black/20">
            {weekdayLabels(locale, weekStartsOn).map((label, index) => (
              <div
                key={`${label}-${index}`}
                className="px-2 py-2.5 text-center text-[9px] font-medium uppercase tracking-[0.14em] text-faint"
              >
                {label}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {monthCells.map((cell) => {
              const cellEvents = eventsByDay.get(cell.key) ?? [];
              const isTodayCell = cell.key === todayKey;
              const visibleEvents = cellEvents.slice(0, 2);
              return (
                <div
                  key={cell.key}
                  role="button"
                  tabIndex={0}
                  aria-label={t("calendar.createOn", {
                    date: formatDate(cell.date, locale, {
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    }),
                  })}
                  onClick={() => {
                    setCursor(cell.date);
                    openNew(cell.date);
                  }}
                  onKeyDown={(keyEvent) => {
                    if (keyEvent.target !== keyEvent.currentTarget) return;
                    if (keyEvent.key === "Enter" || keyEvent.key === " ") {
                      keyEvent.preventDefault();
                      openNew(cell.date);
                    }
                  }}
                  className={cn(
                    "group relative min-h-24 cursor-pointer border-b border-e border-line-soft p-1.5 transition-colors last:border-e-0 hover:bg-white/[0.025] focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-gold/50 sm:min-h-28 sm:p-2",
                    !cell.inMonth && "opacity-40",
                    isTodayCell && "bg-gold/[0.04]",
                  )}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={cn(
                        "flex size-5 items-center justify-center rounded-full text-[10px] tabular-nums text-mist sm:size-6 sm:text-[11px]",
                        isTodayCell && "bg-gold/20 font-semibold text-gold-light",
                      )}
                    >
                      {cell.date.getDate()}
                    </span>
                    <Plus
                      className="size-3 text-faint opacity-0 transition-opacity group-hover:opacity-100"
                      aria-hidden
                    />
                  </div>
                  <div className="mt-1 space-y-0.5">
                    {visibleEvents.map((event) => (
                      <EventPill key={event.id} event={event} onOpen={() => openEdit(event)} />
                    ))}
                    {cellEvents.length > 2 ? (
                      <button
                        type="button"
                        onClick={(clickEvent) => {
                          clickEvent.stopPropagation();
                          setCursor(cell.date);
                          setView("day");
                        }}
                        className="w-full px-1.5 text-start text-[8px] text-gold/80 hover:text-gold-light"
                      >
                        {t("calendar.moreEvents", { count: cellEvents.length - 2 })}
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {view === "week" ? (
        <section className={cn("grid gap-3 sm:grid-cols-7", loading && "opacity-60")}>
          {weekDays.map((day) => {
            const dayItems = eventsForDay(events, day);
            const isTodayDay = dateKey(day) === todayKey;
            return (
              <div
                key={dateKey(day)}
                className={cn(
                  "panel flex min-h-40 flex-col overflow-hidden",
                  isTodayDay && "border-gold/25",
                )}
              >
                <button
                  type="button"
                  onClick={() => {
                    setCursor(day);
                    setView("day");
                  }}
                  className={cn(
                    "flex items-center justify-between gap-1 border-b border-line-soft px-2.5 py-2 text-start transition-colors hover:bg-white/[0.03]",
                    isTodayDay && "bg-gold/[0.05]",
                  )}
                >
                  <span>
                    <span className="block text-[8px] uppercase tracking-[0.14em] text-faint">
                      {formatDate(day, locale, { weekday: "short" })}
                    </span>
                    <span
                      className={cn(
                        "mt-0.5 block font-display text-lg leading-none text-ivory",
                        isTodayDay && "text-gold-light",
                      )}
                    >
                      {day.getDate()}
                    </span>
                  </span>
                  <span className="flex size-6 items-center justify-center rounded-md text-faint transition-colors hover:bg-gold/10 hover:text-gold-light">
                    <Plus className="size-3" aria-hidden />
                  </span>
                </button>
                <div className="flex-1 space-y-1.5 p-2">
                  {dayItems.length === 0 ? (
                    <p className="px-1 py-3 text-center text-[9px] text-faint/70">
                      {t("calendar.noEvents")}
                    </p>
                  ) : (
                    dayItems.map((event) => (
                      <EventCard key={event.id} event={event} onOpen={() => openEdit(event)} />
                    ))
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCursor(day);
                    openNew(day);
                  }}
                  className="border-t border-line-soft px-2 py-1.5 text-[9px] text-gold/70 transition-colors hover:bg-gold/[0.04] hover:text-gold-light"
                >
                  + {t("calendar.new")}
                </button>
              </div>
            );
          })}
        </section>
      ) : null}

      {view === "day" ? (
        <section className={cn("panel animate-fade-up p-5 sm:p-6", loading && "opacity-60")}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[10px] uppercase tracking-[0.18em] text-gold/80">
                {t("calendar.selectedDay")}
              </p>
              <h2 className="mt-1 font-display text-2xl text-ivory">{rangeLabel}</h2>
              <p className="mt-1 text-[11px] text-faint">
                {t("calendar.eventCount", { count: dayEvents.length })}
              </p>
            </div>
            <Button size="sm" onClick={() => openNew(cursor)} icon={<Plus className="size-3.5" />}>
              {t("calendar.new")}
            </Button>
          </div>

          {dayEvents.length === 0 ? (
            <EmptyState
              compact
              className="mt-5"
              icon={<CalendarDays className="size-5" />}
              title={t("calendar.noEvents")}
              description={t("calendar.noEventsDesc")}
              action={
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => openNew(cursor)}
                  icon={<Plus className="size-3.5" />}
                >
                  {t("calendar.createFirst")}
                </Button>
              }
            />
          ) : (
            <div className="mt-5 space-y-2.5">
              {dayEvents.map((event) => {
                const colors = eventColorClasses(event.color);
                return (
                  <div
                    key={event.id}
                    className={cn(
                      "group flex flex-col gap-3 rounded-xl border border-line-soft border-s-2 bg-black/10 p-3.5 transition-colors hover:border-gold/20 sm:flex-row sm:items-start",
                      colors.border,
                    )}
                  >
                    <div className="flex shrink-0 items-center gap-2 sm:w-28 sm:flex-col sm:items-start">
                      <span className={cn("size-2 rounded-full", colors.dot)} aria-hidden />
                      <span className="text-[11px] font-medium text-gold-light">
                        {event.allDay ? t("calendar.allDayEvent") : formatTime(event.startsAt, locale)}
                      </span>
                      {!event.allDay ? (
                        <span className="text-[9px] text-faint">
                          – {formatTime(event.endsAt, locale)}
                        </span>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={() => openEdit(event)}
                      className="min-w-0 flex-1 text-start"
                    >
                      <p className="text-[13px] text-ivory transition-colors group-hover:text-gold-light">
                        {event.title}
                      </p>
                      {event.description ? (
                        <p className="mt-1 line-clamp-2 whitespace-pre-wrap text-[11px] leading-relaxed text-faint">
                          {event.description}
                        </p>
                      ) : null}
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        {event.taskTitle ? (
                          <Badge variant="info">{event.taskTitle}</Badge>
                        ) : null}
                        {event.goalTitle ? (
                          <Badge variant="gold" icon={<Target className="size-2.5" />}>
                            {event.goalTitle}
                          </Badge>
                        ) : null}
                        {event.reminderMinutes !== null ? (
                          <Badge variant="neutral" icon={<Clock className="size-2.5" />}>
                            {event.reminderMinutes === 0
                              ? t("calendar.atTime")
                              : t("calendar.minutesBefore", { count: event.reminderMinutes })}
                          </Badge>
                        ) : null}
                      </div>
                    </button>
                    <div className="flex shrink-0 items-center gap-1">
                      <IconButton
                        label={t("common.edit")}
                        className="size-7"
                        onClick={() => openEdit(event)}
                      >
                        <Pencil className="size-3.5" />
                      </IconButton>
                      <IconButton
                        label={t("common.delete")}
                        className="size-7 text-faint hover:text-danger"
                        onClick={() => setDeleteTarget(event)}
                      >
                        <Trash2 className="size-3.5" />
                      </IconButton>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ) : null}

      <EventModal
        open={modalOpen}
        event={selected}
        defaultDate={defaultDate}
        tasks={tasks}
        goals={goals}
        defaultReminderMinutes={settings.reminderMinutes ?? 10}
        onClose={() => {
          setModalOpen(false);
          setSelected(null);
          setDefaultDate(null);
        }}
        onSaved={() => {
          setModalOpen(false);
          setSelected(null);
          setDefaultDate(null);
          refresh();
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
        title={t("calendar.deleteTitle")}
        description={t("calendar.deleteDesc")}
        loading={deleting}
      />
    </div>
  );
}

export default function CalendarPage() {
  return (
    <Suspense fallback={<PageSkeleton rows={2} />}>
      <CalendarViewInner />
    </Suspense>
  );
}
