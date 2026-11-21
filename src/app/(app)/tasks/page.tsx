"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CalendarDays,
  CheckCircle2,
  Circle,
  ListTodo,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Target,
  Trash2,
} from "lucide-react";
import { useI18n } from "@/components/providers/I18nProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { useApiErrorToast } from "@/lib/client/errors";
import { useApiQuery, useDebouncedValue } from "@/lib/client/hooks";
import { apiFetch, jsonRequest } from "@/lib/client/api";
import type { Goal, Task } from "@/lib/types";
import {
  cn,
  dateKey,
  formatDate,
  priorityClasses,
} from "@/lib/utils";
import { PageHeader, SectionHeading } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterTabs } from "@/components/ui/FilterTabs";
import { ProgressBar } from "@/components/ui/Progress";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { Popover, MenuAction } from "@/components/ui/Popover";
import { ConfirmDialog } from "@/components/ui/Modal";
import { TaskModal } from "@/components/tasks/TaskModal";
import { ErrorState } from "@/components/common/ErrorState";

type TasksPayload = { tasks: Task[]; categories: string[] };

function TaskItem({
  task,
  today,
  onEdit,
  onToggle,
  onDelete,
  busy,
}: {
  task: Task;
  today: string;
  onEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
  busy: boolean;
}) {
  const { t, locale } = useI18n();
  const overdue = !task.completed && task.dueDate !== null && task.dueDate < today;
  const dueToday = !task.completed && task.dueDate === today;

  return (
    <div
      className={cn(
        "group flex items-start gap-3 border-b border-line-soft px-4 py-3.5 transition-colors last:border-b-0 hover:bg-white/[0.02]",
        busy && "pointer-events-none opacity-60",
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-label={task.completed ? t("tasks.markIncomplete") : t("tasks.markComplete")}
        className={cn(
          "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border transition-all",
          task.completed
            ? "border-gold/40 bg-gold/15 text-gold-light"
            : "border-line-soft text-transparent hover:border-gold/50 hover:text-gold/40",
        )}
      >
        {task.completed ? <CheckCircle2 className="size-3.5" /> : <Circle className="size-3.5" />}
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <button type="button" onClick={onEdit} className="min-w-0 text-start">
            <p
              className={cn(
                "truncate text-[13.5px] text-ivory transition-colors hover:text-gold-light",
                task.completed && "text-faint line-through",
              )}
            >
              {task.title}
            </p>
            {task.description ? (
              <p className="mt-1 line-clamp-1 text-[11px] leading-relaxed text-faint">{task.description}</p>
            ) : null}
          </button>
          <div className="flex shrink-0 items-center gap-1.5">
            {task.dueDate ? (
              <span
                className={cn(
                  "hidden items-center gap-1 text-[10px] sm:flex",
                  overdue ? "text-danger" : dueToday ? "text-gold-light" : "text-faint",
                )}
              >
                <CalendarDays className="size-3" aria-hidden />
                {overdue
                  ? t("tasks.overdue")
                  : dueToday
                    ? t("tasks.dueToday")
                    : formatDate(task.dueDate, locale, { month: "short", day: "numeric" })}
              </span>
            ) : null}
            <Popover
              label={t("common.more")}
              align="end"
              panelClassName="w-40"
              trigger={
                <span className="flex size-7 items-center justify-center rounded-md text-faint transition-colors hover:bg-white/[0.06] hover:text-ivory">
                  <MoreHorizontal className="size-4" />
                </span>
              }
            >
              {(close) => (
                <div>
                  <MenuAction icon={<Pencil className="size-3.5" />} onClick={() => { close(); onEdit(); }}>
                    {t("common.edit")}
                  </MenuAction>
                  <MenuAction danger icon={<Trash2 className="size-3.5" />} onClick={() => { close(); onDelete(); }}>
                    {t("common.delete")}
                  </MenuAction>
                </div>
              )}
            </Popover>
          </div>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className={cn("rounded-full border px-1.5 py-0.5 text-[8px] uppercase tracking-[0.1em]", priorityClasses(task.priority))}>
            {t(task.priority === "high" ? "tasks.priorityHigh" : task.priority === "low" ? "tasks.priorityLow" : "tasks.priorityMedium")}
          </span>
          {task.category ? (
            <span className="rounded-full border border-line-soft px-1.5 py-0.5 text-[9px] text-mist">{task.category}</span>
          ) : null}
          {task.goalId && task.goalTitle ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-info/20 bg-info/[0.06] px-1.5 py-0.5 text-[9px] text-info">
              <Target className="size-2.5" aria-hidden />
              {task.goalTitle}
            </span>
          ) : null}
          {task.completed && task.completedAt ? (
            <span className="text-[9px] text-faint">
              {t("common.completed")} · {formatDate(task.completedAt, locale, { month: "short", day: "numeric" })}
            </span>
          ) : null}
          {task.dueDate ? (
            <span className={cn("ms-auto text-[9px] sm:hidden", overdue ? "text-danger" : "text-faint")}>
              {formatDate(task.dueDate, locale, { month: "short", day: "numeric" })}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function TasksView() {
  const { t } = useI18n();
  const toast = useToast();
  const showError = useApiErrorToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const openId = searchParams.get("open");
  const isNew = searchParams.get("new") === "1";
  const [today] = useState(() => dateKey());

  const { data, loading, error, refresh } = useApiQuery<TasksPayload>("/api/tasks");
  const { data: goalsData } = useApiQuery<{ goals: Goal[] }>("/api/goals");
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 200);
  const [modalOpen, setModalOpen] = useState(false);
  const [selected, setSelected] = useState<Task | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [clearOpen, setClearOpen] = useState(false);
  const [clearing, setClearing] = useState(false);

  const tasks = data?.tasks ?? [];
  const goals = goalsData?.goals ?? [];

  useEffect(() => {
    if (!data) return;
    if (openId) {
      const task = data.tasks.find((item) => item.id === openId);
      if (task) {
        setSelected(task);
        setModalOpen(true);
      }
      router.replace("/tasks");
    } else if (isNew) {
      setSelected(null);
      setModalOpen(true);
      router.replace("/tasks");
    }
  }, [openId, isNew, data, router]);

  const counts = useMemo(() => {
    const active = tasks.filter((task) => !task.completed);
    return {
      all: active.length,
      today: active.filter((task) => task.dueDate !== null && task.dueDate <= today).length,
      upcoming: active.filter((task) => task.dueDate !== null && task.dueDate > today).length,
      completed: tasks.filter((task) => task.completed).length,
    };
  }, [tasks, today]);

  const total = tasks.length;
  const completed = counts.completed;
  const progress = total > 0 ? Math.round((completed / total) * 100) : 0;

  const visible = useMemo(() => {
    let list = tasks;
    if (tab === "completed") list = list.filter((task) => task.completed);
    else if (tab === "today") list = list.filter((task) => !task.completed && task.dueDate !== null && task.dueDate <= today);
    else if (tab === "upcoming") list = list.filter((task) => !task.completed && task.dueDate !== null && task.dueDate > today);
    else list = list.filter((task) => !task.completed);

    if (debouncedSearch.trim()) {
      const term = debouncedSearch.trim().toLowerCase();
      list = list.filter((task) =>
        [task.title, task.description, task.category, task.goalTitle ?? ""]
          .join(" ")
          .toLowerCase()
          .includes(term),
      );
    }
    return [...list].sort((a, b) => {
      if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate);
      if (a.dueDate && !b.dueDate) return -1;
      if (!a.dueDate && b.dueDate) return 1;
      const weights = { high: 0, medium: 1, low: 2 };
      return weights[a.priority] - weights[b.priority];
    });
  }, [tasks, tab, today, debouncedSearch]);

  const groups = useMemo(() => {
    if (tab === "completed") {
      return [{ key: "completed", title: t("tasks.groupCompleted"), items: visible }];
    }
    const overdue = visible.filter((task) => task.dueDate !== null && task.dueDate < today);
    const dueToday = visible.filter((task) => task.dueDate === today);
    const upcoming = visible.filter((task) => task.dueDate !== null && task.dueDate > today);
    const noDate = visible.filter((task) => task.dueDate === null);
    return [
      { key: "overdue", title: t("tasks.groupOverdue"), items: overdue },
      { key: "today", title: t("tasks.groupToday"), items: dueToday },
      { key: "upcoming", title: t("tasks.groupUpcoming"), items: upcoming },
      { key: "noDate", title: t("tasks.groupNoDate"), items: noDate },
    ].filter((group) => group.items.length > 0);
  }, [visible, tab, today, t]);

  const toggle = async (task: Task) => {
    setBusyId(task.id);
    try {
      await apiFetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        ...jsonRequest({ completed: !task.completed }),
      });
      toast.success(t("tasks.toggled"));
      refresh();
    } catch (caught) {
      showError(caught);
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/tasks/${deleteTarget.id}`, { method: "DELETE" });
      toast.success(t("tasks.deleted"));
      setDeleteTarget(null);
      refresh();
    } catch (caught) {
      showError(caught);
    } finally {
      setDeleting(false);
    }
  };

  const clearCompleted = async () => {
    setClearing(true);
    try {
      const response = await apiFetch<{ removed: number }>("/api/tasks/clear-completed", { method: "POST" });
      toast.success(t("tasks.clearCompletedSuccess", { count: response.removed }));
      setClearOpen(false);
      refresh();
    } catch (caught) {
      showError(caught);
    } finally {
      setClearing(false);
    }
  };

  if (loading && !data) return <PageSkeleton rows={3} />;
  if (error && !data) return <ErrorState error={error} onRetry={refresh} />;

  const filtered = Boolean(debouncedSearch.trim()) || tab !== "all";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("nav.tasks")}
        title={t("tasks.title")}
        subtitle={t("tasks.subtitle")}
        icon={<ListTodo className="size-5" />}
        actions={
          <Button
            onClick={() => {
              setSelected(null);
              setModalOpen(true);
            }}
            icon={<Plus className="size-4" />}
          >
            {t("tasks.new")}
          </Button>
        }
      />

      <section className="panel p-4 sm:p-5">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-[0.18em] text-faint">{t("tasks.progress")}</p>
              <p className="mt-1 text-[12px] text-mist">
                {t("tasks.progressSummary", { completed, total })}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-display text-2xl text-gold-light">{progress}%</span>
              <Button
                size="sm"
                variant="ghost"
                disabled={counts.completed === 0}
                onClick={() => setClearOpen(true)}
                icon={<Trash2 className="size-3.5" />}
              >
                {t("tasks.clearCompleted")}
              </Button>
            </div>
          </div>
          <ProgressBar value={progress} label={t("tasks.progress")} />
          <div className="hairline flex flex-col gap-3 pt-4 xl:flex-row xl:items-center xl:justify-between">
            <FilterTabs
              value={tab}
              onChange={setTab}
              ariaLabel={t("tasks.title")}
              options={[
                { value: "all", label: t("tasks.all"), count: counts.all },
                { value: "today", label: t("tasks.today"), count: counts.today },
                { value: "upcoming", label: t("tasks.upcoming"), count: counts.upcoming },
                { value: "completed", label: t("tasks.completed"), count: counts.completed },
              ]}
            />
            <div className="relative xl:w-72">
              <Search className="pointer-events-none absolute inset-y-0 start-3 my-auto size-3.5 text-faint" aria-hidden />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t("tasks.searchPlaceholder")}
                aria-label={t("common.search")}
                className="surface-input h-9 ps-9 pe-3 text-xs"
              />
            </div>
          </div>
        </div>
      </section>

      {visible.length === 0 ? (
        <EmptyState
          icon={<ListTodo className="size-5" />}
          title={filtered ? t("tasks.emptyFilteredTitle") : t("tasks.emptyTitle")}
          description={filtered ? t("tasks.emptyFilteredDesc") : t("tasks.emptyDesc")}
          action={
            <Button
              onClick={() => {
                setSelected(null);
                setModalOpen(true);
              }}
              icon={<Plus className="size-4" />}
            >
              {t("tasks.createFirst")}
            </Button>
          }
        />
      ) : (
        <div className="space-y-5">
          {groups.map((group) => (
            <section key={group.key} className="animate-fade-up">
              <div className="mb-2.5 flex items-center gap-2 px-1">
                <h2
                  className={cn(
                    "font-display text-lg",
                    group.key === "overdue" ? "text-danger" : group.key === "today" ? "text-gold-light" : "text-ivory",
                  )}
                >
                  {group.title}
                </h2>
                <span className="rounded-full border border-line-soft px-1.5 py-0.5 text-[9px] text-faint">
                  {group.items.length}
                </span>
              </div>
              <div className="panel overflow-hidden">
                {group.items.map((task) => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    today={today}
                    busy={busyId === task.id}
                    onEdit={() => {
                      setSelected(task);
                      setModalOpen(true);
                    }}
                    onToggle={() => void toggle(task)}
                    onDelete={() => setDeleteTarget(task)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <TaskModal
        open={modalOpen}
        task={selected}
        goals={goals}
        onClose={() => {
          setModalOpen(false);
          setSelected(null);
        }}
        onSaved={() => {
          setModalOpen(false);
          setSelected(null);
          refresh();
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
        title={t("tasks.deleteTitle")}
        description={t("tasks.deleteDesc")}
        loading={deleting}
      />

      <ConfirmDialog
        open={clearOpen}
        onClose={() => setClearOpen(false)}
        onConfirm={() => void clearCompleted()}
        title={t("tasks.clearCompletedTitle")}
        description={t("tasks.clearCompletedDesc")}
        loading={clearing}
      />
    </div>
  );
}

export default function TasksPage() {
  return (
    <Suspense fallback={<PageSkeleton rows={3} />}>
      <TasksView />
    </Suspense>
  );
}
