"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock,
  FileText,
  Flame,
  KeyRound,
  ListTodo,
  NotebookPen,
  PenLine,
  Plus,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import { useI18n } from "@/components/providers/I18nProvider";
import { useCurrentUser } from "@/components/providers/UserProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { useApiQuery } from "@/lib/client/hooks";
import { apiFetch, jsonRequest } from "@/lib/client/api";
import type { DashboardData, JournalMood, Task } from "@/lib/types";
import {
  cn,
  dateKey,
  eventColorClasses,
  excerpt,
  formatDate,
  formatTime,
  formatLongDate,
  priorityClasses,
} from "@/lib/utils";
import { PageHeader, SectionHeading } from "@/components/ui/PageHeader";
import { Button, IconButton } from "@/components/ui/Button";
import { ProgressBar, ProgressRing } from "@/components/ui/Progress";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/common/ErrorState";
import { Badge } from "@/components/ui/Badge";

const MOOD_LABEL: Record<JournalMood, Parameters<ReturnType<typeof useI18n>["t"]>[0]> = {
  joyful: "journal.moodJoyful",
  grateful: "journal.moodGrateful",
  calm: "journal.moodCalm",
  neutral: "journal.moodNeutral",
  low: "journal.moodLow",
  stressed: "journal.moodStressed",
};

function greetingKey(hour: number) {
  if (hour < 12) return "dashboard.greetingMorning" as const;
  if (hour < 18) return "dashboard.greetingAfternoon" as const;
  return "dashboard.greetingEvening" as const;
}

function StatCard({
  href,
  icon,
  value,
  label,
  accent,
}: {
  href: string;
  icon: React.ReactNode;
  value: number | string;
  label: string;
  accent?: string;
}) {
  return (
    <Link href={href} className="panel panel-hover group relative overflow-hidden p-4 sm:p-5">
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute -end-7 -top-7 size-24 rounded-full opacity-40 blur-2xl",
          accent || "bg-gold/15",
        )}
      />
      <div className="relative flex items-start justify-between">
        <span className="icon-well size-10">{icon}</span>
        <ArrowUpRight className="size-3.5 text-faint transition-all group-hover:-translate-y-0.5 group-hover:text-gold-light rtl:-scale-x-100" />
      </div>
      <p className="relative mt-4 font-display text-[2rem] leading-none text-ivory">{value}</p>
      <p className="relative mt-2 text-[10px] uppercase tracking-[0.16em] text-faint">{label}</p>
    </Link>
  );
}

function TaskRow({
  task,
  busy,
  onToggle,
  overdue = false,
}: {
  task: Task;
  busy: boolean;
  onToggle: (task: Task) => void;
  overdue?: boolean;
}) {
  const { t, locale } = useI18n();
  return (
    <div className="group flex items-start gap-3 rounded-xl border border-transparent px-2 py-2.5 transition-colors hover:border-line-soft hover:bg-white/[0.025]">
      <button
        type="button"
        onClick={() => onToggle(task)}
        disabled={busy}
        aria-label={task.completed ? t("tasks.markIncomplete") : t("tasks.markComplete")}
        className={cn(
          "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border transition-all",
          task.completed
            ? "border-gold/40 bg-gold/15 text-gold-light"
            : "border-line-soft text-transparent hover:border-gold/50 hover:text-gold/50",
          busy && "opacity-50",
        )}
      >
        <CheckCircle2 className="size-3.5" />
      </button>
      <div className="min-w-0 flex-1">
        <Link
          href={`/tasks?open=${task.id}`}
          className={cn(
            "block truncate text-[13px] text-ivory transition-colors hover:text-gold-light",
            task.completed && "text-faint line-through",
          )}
        >
          {task.title}
        </Link>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <span className={cn("size-1.5 rounded-full", task.priority === "high" ? "bg-danger" : task.priority === "low" ? "bg-info" : "bg-gold")} />
          <span className={cn("rounded-full border px-1.5 py-0.5 text-[8px] uppercase tracking-wide", priorityClasses(task.priority))}>
            {t(task.priority === "high" ? "tasks.priorityHigh" : task.priority === "low" ? "tasks.priorityLow" : "tasks.priorityMedium")}
          </span>
          {task.dueDate ? (
            <span className={cn("text-[10px]", overdue ? "text-danger" : "text-faint")}>
              {overdue ? t("tasks.overdue") : t("common.dueDate")}: {formatDate(task.dueDate, locale, { month: "short", day: "numeric" })}
            </span>
          ) : null}
          {task.category ? <span className="truncate text-[10px] text-faint">· {task.category}</span> : null}
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { t, locale } = useI18n();
  const { user } = useCurrentUser();
  const toast = useToast();
  const router = useRouter();
  const [today] = useState(() => dateKey());
  const [nowIso] = useState(() => new Date().toISOString());
  const [busyTask, setBusyTask] = useState<string | null>(null);
  const { data, loading, error, refresh } = useApiQuery<{ dashboard: DashboardData }>(
    `/api/dashboard?today=${today}&now=${encodeURIComponent(nowIso)}`,
  );

  const dashboard = data?.dashboard;
  const firstName = user.name.trim().split(/\s+/)[0] || user.name;

  const toggleTask = async (task: Task) => {
    setBusyTask(task.id);
    try {
      await apiFetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        ...jsonRequest({ completed: !task.completed }),
      });
      toast.success(t("tasks.toggled"));
      refresh();
    } catch (caught) {
      toast.error(t("common.error"), caught instanceof Error ? caught.message : undefined);
    } finally {
      setBusyTask(null);
    }
  };

  if (loading && !dashboard) return <PageSkeleton rows={2} />;
  if (error && !dashboard) return <ErrorState error={error} onRetry={refresh} />;
  if (!dashboard) return null;

  const stats = dashboard.stats;
  const progress = dashboard.weekProgress.total > 0
    ? Math.round((dashboard.weekProgress.completed / dashboard.weekProgress.total) * 100)
    : 0;
  const journal = dashboard.todayJournal;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={formatLongDate(new Date(), locale)}
        title={t(greetingKey(new Date().getHours()), { name: firstName })}
        subtitle={t("dashboard.subtitle")}
        actions={
          <>
            <Button
              onClick={() => router.push("/notes?new=1")}
              icon={<Plus className="size-4" />}
              size="md"
            >
              {t("dashboard.newNote")}
            </Button>
            <Button
              variant="secondary"
              onClick={() => router.push("/tasks?new=1")}
              icon={<ListTodo className="size-4" />}
              size="md"
            >
              {t("dashboard.newTask")}
            </Button>
          </>
        }
      />

      <section className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          href="/notes"
          icon={<FileText className="size-4" />}
          value={stats.notes}
          label={t("dashboard.statNotes")}
        />
        <StatCard
          href="/tasks"
          icon={<CheckCircle2 className="size-4" />}
          value={stats.activeTasks}
          label={t("dashboard.statTasks")}
          accent="bg-info/10"
        />
        <StatCard
          href="/goals"
          icon={<Target className="size-4" />}
          value={stats.activeGoals}
          label={t("dashboard.statGoals")}
          accent="bg-success/10"
        />
        <StatCard
          href="/vault"
          icon={<KeyRound className="size-4" />}
          value={stats.vaultEntries}
          label={t("dashboard.statVault")}
          accent="bg-danger/10"
        />
      </section>

      <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-12">
        <section className="panel animate-fade-up p-5 sm:p-6 xl:col-span-7">
          <SectionHeading
            title={t("dashboard.recentNotes")}
            subtitle={t("dashboard.recentNotesSubtitle")}
            action={
              <Link href="/notes" className="inline-flex items-center gap-1.5 text-[11px] text-gold/80 transition-colors hover:text-gold-light">
                {t("dashboard.viewAllNotes")}
                <ArrowUpRight className="size-3 rtl:-scale-x-100" />
              </Link>
            }
          />
          {dashboard.recentNotes.length === 0 ? (
            <EmptyState
              compact
              className="mt-4"
              icon={<NotebookPen className="size-5" />}
              title={t("dashboard.noNotes")}
              description={t("dashboard.noNotesDesc")}
              action={
                <Button size="sm" onClick={() => router.push("/notes?new=1")} icon={<Plus className="size-3.5" />}>
                  {t("dashboard.newNote")}
                </Button>
              }
            />
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {dashboard.recentNotes.map((note) => (
                <Link
                  key={note.id}
                  href={`/notes?open=${note.id}`}
                  className="group flex min-h-36 flex-col rounded-xl border border-line-soft bg-black/15 p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/30 hover:bg-gold/[0.03]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="line-clamp-1 text-[13px] font-medium text-ivory transition-colors group-hover:text-gold-light">
                      {note.title || t("common.untitled")}
                    </h3>
                    {note.pinned ? <span className="badge-dot mt-1.5 shrink-0" aria-label={t("common.pinned")} /> : null}
                  </div>
                  <p className="mt-2 line-clamp-2 flex-1 text-[11px] leading-relaxed text-faint">
                    {excerpt(note.contentHtml, 120) || t("notes.noContent")}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line-soft pt-2.5">
                    {note.category ? (
                      <span className="rounded-full border border-line-soft px-2 py-0.5 text-[9px] text-mist">{note.category}</span>
                    ) : null}
                    <span className="ms-auto text-[9px] text-faint">
                      {formatDate(note.updatedAt, locale, { month: "short", day: "numeric" })}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="panel animate-fade-up p-5 sm:p-6 xl:col-span-5">
          <SectionHeading
            title={t("dashboard.todayTasks")}
            subtitle={t("dashboard.todayTasksSubtitle")}
            action={
              <Link href="/tasks" className="inline-flex items-center gap-1.5 text-[11px] text-gold/80 transition-colors hover:text-gold-light">
                {t("dashboard.viewAllTasks")}
                <ArrowUpRight className="size-3 rtl:-scale-x-100" />
              </Link>
            }
          />
          {stats.activeTasks === 0 ? (
            <EmptyState
              compact
              className="mt-4"
              icon={<CheckCircle2 className="size-5" />}
              title={t("dashboard.allCaughtUp")}
              description={t("dashboard.noTasksDesc")}
              action={
                <Button size="sm" variant="secondary" onClick={() => router.push("/tasks?new=1")} icon={<Plus className="size-3.5" />}>
                  {t("dashboard.newTask")}
                </Button>
              }
            />
          ) : dashboard.todayTasks.length === 0 && dashboard.overdueTasks.length === 0 ? (
            <EmptyState
              compact
              className="mt-4"
              icon={<Sparkles className="size-5" />}
              title={t("dashboard.noTasks")}
              description={t("dashboard.noTasksDesc")}
              action={
                <Button size="sm" variant="secondary" onClick={() => router.push("/tasks?new=1")} icon={<Plus className="size-3.5" />}>
                  {t("dashboard.newTask")}
                </Button>
              }
            />
          ) : (
            <div className="mt-3 space-y-0.5">
              {dashboard.overdueTasks.length > 0 ? (
                <div className="mb-1.5 flex items-center justify-between px-2 pt-1">
                  <Badge variant="danger">{t("dashboard.overdueCount", { count: stats.activeTasks > 0 ? dashboard.overdueTasks.length : 0 })}</Badge>
                </div>
              ) : null}
              {dashboard.overdueTasks.map((task) => (
                <TaskRow key={task.id} task={task} busy={busyTask === task.id} onToggle={toggleTask} overdue />
              ))}
              {dashboard.todayTasks.map((task) => (
                <TaskRow key={task.id} task={task} busy={busyTask === task.id} onToggle={toggleTask} />
              ))}
              <div className="pt-3">
                <Link
                  href="/tasks"
                  className="flex items-center justify-between rounded-xl border border-dashed border-line-soft px-3 py-2.5 text-[11px] text-faint transition-colors hover:border-gold/25 hover:text-mist"
                >
                  <span>{t("dashboard.viewAllTasks")}</span>
                  <ArrowUpRight className="size-3.5 rtl:-scale-x-100" />
                </Link>
              </div>
            </div>
          )}
        </section>

        <section className="panel animate-fade-up p-5 sm:p-6 xl:col-span-5">
          <SectionHeading
            title={t("dashboard.goals")}
            subtitle={t("dashboard.goalsSubtitle")}
            action={
              <Link href="/goals" className="inline-flex items-center gap-1.5 text-[11px] text-gold/80 transition-colors hover:text-gold-light">
                {t("dashboard.viewAllGoals")}
                <ArrowUpRight className="size-3 rtl:-scale-x-100" />
              </Link>
            }
          />
          {dashboard.goals.length === 0 ? (
            <EmptyState
              compact
              className="mt-4"
              icon={<Target className="size-5" />}
              title={t("dashboard.noGoals")}
              description={t("dashboard.noGoalsDesc")}
              action={
                <Button size="sm" variant="secondary" onClick={() => router.push("/goals?new=1")} icon={<Plus className="size-3.5" />}>
                  {t("dashboard.newGoal")}
                </Button>
              }
            />
          ) : (
            <div className="mt-4 space-y-4">
              {dashboard.goals.map((goal) => {
                const completedMilestones = goal.milestones.filter((milestone) => milestone.completed).length;
                return (
                  <Link
                    key={goal.id}
                    href={`/goals?open=${goal.id}`}
                    className="group block rounded-xl border border-line-soft bg-black/10 p-4 transition-colors hover:border-gold/25 hover:bg-gold/[0.025]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-[13px] text-ivory transition-colors group-hover:text-gold-light">{goal.title}</p>
                        <p className="mt-1 text-[10px] text-faint">
                          {goal.milestones.length > 0
                            ? t("goals.milestoneCount", { completed: completedMilestones, total: goal.milestones.length })
                            : goal.category || t("goals.inProgress")}
                        </p>
                      </div>
                      <span className="font-display text-lg text-gold-light">{goal.progress}%</span>
                    </div>
                    <ProgressBar value={goal.progress} className="mt-3" label={goal.title} />
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <section className="panel animate-fade-up p-5 sm:p-6 xl:col-span-4">
          <SectionHeading
            title={t("dashboard.upcomingEvents")}
            subtitle={t("dashboard.upcomingEventsSubtitle")}
            action={
              <Link href="/calendar" className="inline-flex items-center gap-1.5 text-[11px] text-gold/80 transition-colors hover:text-gold-light">
                {t("dashboard.viewAllEvents")}
                <ArrowUpRight className="size-3 rtl:-scale-x-100" />
              </Link>
            }
          />
          {dashboard.upcomingEvents.length === 0 ? (
            <EmptyState
              compact
              className="mt-4"
              icon={<CalendarDays className="size-5" />}
              title={t("dashboard.noEvents")}
              description={t("dashboard.noEventsDesc")}
              action={
                <Button size="sm" variant="secondary" onClick={() => router.push("/calendar?new=1")} icon={<Plus className="size-3.5" />}>
                  {t("dashboard.newEvent")}
                </Button>
              }
            />
          ) : (
            <div className="mt-4 space-y-2.5">
              {dashboard.upcomingEvents.map((event) => {
                const colors = eventColorClasses(event.color);
                return (
                  <Link
                    key={event.id}
                    href={`/calendar?date=${dateKey(new Date(event.startsAt))}&open=${event.id}`}
                    className="group flex items-center gap-3 rounded-xl border border-line-soft bg-black/10 p-2.5 transition-colors hover:border-gold/25 hover:bg-gold/[0.025]"
                  >
                    <div className="flex size-11 shrink-0 flex-col items-center justify-center rounded-lg border border-line-soft bg-white/[0.025]">
                      <span className="font-display text-base leading-none text-gold-light">
                        {formatDate(event.startsAt, locale, { day: "numeric" })}
                      </span>
                      <span className="mt-0.5 text-[8px] uppercase tracking-wide text-faint">
                        {formatDate(event.startsAt, locale, { month: "short" })}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] text-ivory transition-colors group-hover:text-gold-light">{event.title}</p>
                      <p className="mt-1 flex items-center gap-1 text-[10px] text-faint">
                        <Clock className="size-2.5" aria-hidden />
                        {event.allDay ? t("common.allDay") : formatTime(event.startsAt, locale)}
                      </p>
                    </div>
                    <span className={cn("size-1.5 shrink-0 rounded-full", colors.dot)} aria-hidden />
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <section className="panel animate-fade-up flex flex-col p-5 sm:p-6 xl:col-span-3">
          <SectionHeading
            title={t("dashboard.journal")}
            action={
              <Link href="/journal" className="text-faint transition-colors hover:text-gold-light" aria-label={t("dashboard.openJournal")}>
                <ArrowUpRight className="size-4 rtl:-scale-x-100" />
              </Link>
            }
          />

          <div className="mt-4 flex items-center gap-4 rounded-xl border border-line-soft bg-black/15 p-3">
            <ProgressRing value={progress} size={60} strokeWidth={4} />
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-[0.14em] text-faint">{t("dashboard.taskProgress")}</p>
              <p className="mt-1 text-[11px] leading-snug text-mist">
                {t("dashboard.tasksProgress", {
                  completed: dashboard.weekProgress.completed,
                  total: dashboard.weekProgress.total,
                })}
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2 rounded-lg border border-gold/10 bg-gold/[0.03] px-3 py-2">
            <Flame className="size-3.5 text-gold/70" aria-hidden />
            <span className="text-[10px] text-faint">{t("dashboard.streakLabel")}</span>
            <span className="ms-auto font-display text-base text-gold-light">
              {t("dashboard.streakValue", { count: stats.journalStreak })}
            </span>
          </div>

          <div className="mt-4 flex flex-1 flex-col">
            {journal ? (
              <Link href={`/journal?date=${journal.entryDate}`} className="group flex flex-1 flex-col rounded-xl border border-line-soft bg-black/10 p-3.5 transition-colors hover:border-gold/25">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[9px] uppercase tracking-[0.16em] text-gold/70">
                    {journal.mood ? t(MOOD_LABEL[journal.mood]) : t("journal.todayLabel")}
                  </span>
                  <BookOpen className="size-3.5 text-faint" aria-hidden />
                </div>
                <p className="mt-2 line-clamp-2 text-[12px] text-ivory transition-colors group-hover:text-gold-light">
                  {journal.title || excerpt(journal.contentHtml, 80) || t("journal.untitled")}
                </p>
                <p className="mt-1.5 line-clamp-3 flex-1 text-[10.5px] leading-relaxed text-faint">
                  {excerpt(journal.contentHtml, 160)}
                </p>
                <span className="mt-3 inline-flex items-center gap-1.5 text-[10px] text-gold/75">
                  <PenLine className="size-3" aria-hidden />
                  {t("dashboard.reviewEntry")}
                </span>
              </Link>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-line-soft px-4 py-6 text-center">
                <PenLine className="mb-2.5 size-5 text-gold/50" aria-hidden />
                <p className="font-display text-lg text-ivory">{t("dashboard.noJournalTitle")}</p>
                <p className="mt-1 text-[10px] leading-relaxed text-faint">{t("dashboard.noJournalDesc")}</p>
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-3"
                  onClick={() => router.push("/journal")}
                  icon={<PenLine className="size-3" />}
                >
                  {t("dashboard.writeEntry")}
                </Button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
