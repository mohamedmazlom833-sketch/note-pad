"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  MoreHorizontal,
  PauseCircle,
  Pencil,
  Plus,
  Search,
  Star,
  Target,
  Trash2,
  Trophy,
} from "lucide-react";
import { useI18n } from "@/components/providers/I18nProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { useApiErrorToast } from "@/lib/client/errors";
import { useApiQuery, useDebouncedValue } from "@/lib/client/hooks";
import { apiFetch, jsonRequest } from "@/lib/client/api";
import type { Goal } from "@/lib/types";
import { cn, dateKey, formatDate, parseDateKey } from "@/lib/utils";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button, IconButton } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterTabs } from "@/components/ui/FilterTabs";
import { ProgressBar } from "@/components/ui/Progress";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { Popover, MenuAction } from "@/components/ui/Popover";
import { ConfirmDialog } from "@/components/ui/Modal";
import { GoalModal } from "@/components/goals/GoalModal";
import { GoalDetailModal } from "@/components/goals/GoalDetailModal";
import { ErrorState } from "@/components/common/ErrorState";

type GoalsPayload = { goals: Goal[]; categories: string[] };

function GoalCard({
  goal,
  today,
  onOpen,
  onEdit,
  onDelete,
  onFavorite,
  favoriting,
}: {
  goal: Goal;
  today: string;
  onOpen: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onFavorite: () => void;
  favoriting: boolean;
}) {
  const { t, locale } = useI18n();
  const completedMilestones = goal.milestones.filter((milestone) => milestone.completed).length;
  const progress = goal.status === "completed" ? 100 : goal.progress;

  let deadlineText = t("goals.noDeadline");
  let deadlineTone = "text-faint";
  if (goal.deadline) {
    const days = Math.round(
      (parseDateKey(goal.deadline).getTime() - parseDateKey(today).getTime()) / 86_400_000,
    );
    if (goal.status !== "completed" && days < 0) {
      deadlineText = t("goals.overdue", { count: Math.abs(days) });
      deadlineTone = "text-danger";
    } else if (goal.status !== "completed" && days === 0) {
      deadlineText = t("goals.dueToday");
      deadlineTone = "text-gold-light";
    } else {
      deadlineText = formatDate(goal.deadline, locale, {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    }
  }

  return (
    <article className="panel panel-hover animate-fade-up group relative flex flex-col overflow-hidden p-5">
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute -end-10 -top-10 size-28 rounded-full blur-2xl",
          goal.status === "completed"
            ? "bg-success/10"
            : goal.status === "paused"
              ? "bg-white/[0.04]"
              : "bg-gold/10",
        )}
      />
      <div className="relative flex items-start justify-between gap-2">
        <Badge
          variant={
            goal.status === "completed"
              ? "success"
              : goal.status === "paused"
                ? "neutral"
                : "gold"
          }
          icon={
            goal.status === "completed" ? (
              <Trophy className="size-3" />
            ) : goal.status === "paused" ? (
              <PauseCircle className="size-3" />
            ) : (
              <Target className="size-3" />
            )
          }
        >
          {t(
            goal.status === "completed"
              ? "goals.statusCompleted"
              : goal.status === "paused"
                ? "goals.statusPaused"
                : "goals.statusActive",
          )}
        </Badge>
        <div className="flex items-center gap-0.5">
          <IconButton
            label={goal.favorite ? t("common.favoriteRemove") : t("common.favoriteAdd")}
            aria-pressed={goal.favorite}
            disabled={favoriting}
            onClick={onFavorite}
            className={cn("size-7", goal.favorite ? "text-gold-light" : "text-faint")}
          >
            <Star className={cn("size-3.5", goal.favorite && "fill-current")} />
          </IconButton>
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
                <MenuAction
                  icon={<Pencil className="size-3.5" />}
                  onClick={() => {
                    close();
                    onEdit();
                  }}
                >
                  {t("common.edit")}
                </MenuAction>
                <MenuAction
                  danger
                  icon={<Trash2 className="size-3.5" />}
                  onClick={() => {
                    close();
                    onDelete();
                  }}
                >
                  {t("common.delete")}
                </MenuAction>
              </div>
            )}
          </Popover>
        </div>
      </div>

      <button type="button" onClick={onOpen} className="relative mt-4 text-start">
        <h2 className="font-display text-[1.35rem] leading-snug text-ivory transition-colors group-hover:text-gold-light">
          {goal.title}
        </h2>
        {goal.description ? (
          <p className="mt-2 line-clamp-2 text-[11.5px] leading-relaxed text-faint">
            {goal.description}
          </p>
        ) : null}
      </button>

      <div className="relative mt-5">
        <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-faint">
          <span>{t("goals.progress")}</span>
          <span className="font-display text-base normal-case tracking-normal text-gold-light">
            {progress}%
          </span>
        </div>
        <ProgressBar value={progress} className="mt-2" label={goal.title} />
      </div>

      <div className="relative mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[10px] text-faint">
        {goal.milestones.length > 0 ? (
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className="size-3" aria-hidden />
            {t("goals.milestoneCount", {
              completed: completedMilestones,
              total: goal.milestones.length,
            })}
          </span>
        ) : null}
        {goal.taskCount > 0 ? (
          <span>
            {t("goals.taskProgress", {
              completed: goal.completedTaskCount,
              total: goal.taskCount,
            })}
          </span>
        ) : null}
        <span className={cn("inline-flex items-center gap-1", deadlineTone)}>
          <CalendarDays className="size-3" aria-hidden />
          {deadlineText}
        </span>
        {goal.category ? (
          <span className="rounded-full border border-line-soft px-1.5 py-0.5 text-[9px] text-mist">
            {goal.category}
          </span>
        ) : null}
      </div>

      <div className="relative mt-5 flex items-center justify-between gap-2 border-t border-line-soft pt-4">
        <button
          type="button"
          onClick={onOpen}
          className="inline-flex items-center gap-1.5 text-[11px] text-gold/80 transition-colors hover:text-gold-light"
        >
          {t("goals.viewDetails")}
          <ArrowUpRight className="size-3 rtl:-scale-x-100" />
        </button>
        <Button size="sm" variant="ghost" onClick={onEdit} icon={<Pencil className="size-3" />}>
          {t("common.edit")}
        </Button>
      </div>
    </article>
  );
}

function GoalsView() {
  const { t } = useI18n();
  const toast = useToast();
  const showError = useApiErrorToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const openId = searchParams.get("open");
  const isNew = searchParams.get("new") === "1";
  const [today] = useState(() => dateKey());

  const { data, loading, error, refresh, setData } = useApiQuery<GoalsPayload>("/api/goals");
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 200);
  const [category, setCategory] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Goal | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Goal | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [favoritingId, setFavoritingId] = useState<string | null>(null);

  const goals = data?.goals ?? [];
  const categories = data?.categories ?? [];

  useEffect(() => {
    if (!data) return;
    if (openId) {
      const goal = data.goals.find((item) => item.id === openId);
      if (goal) {
        setSelectedId(goal.id);
        setDetailOpen(true);
      }
      router.replace("/goals");
    } else if (isNew) {
      setEditing(null);
      setModalOpen(true);
      router.replace("/goals");
    }
  }, [openId, isNew, data, router]);

  const counts = useMemo(
    () => ({
      all: goals.length,
      active: goals.filter((goal) => goal.status === "active").length,
      paused: goals.filter((goal) => goal.status === "paused").length,
      completed: goals.filter((goal) => goal.status === "completed").length,
    }),
    [goals],
  );

  const visible = useMemo(() => {
    let list = goals;
    if (tab !== "all") list = list.filter((goal) => goal.status === tab);
    if (category) list = list.filter((goal) => goal.category === category);
    const term = debouncedSearch.trim().toLowerCase();
    if (term) {
      list = list.filter((goal) =>
        [goal.title, goal.description, goal.category, ...goal.milestones.map((item) => item.title)]
          .join(" ")
          .toLowerCase()
          .includes(term),
      );
    }
    return list;
  }, [goals, tab, category, debouncedSearch]);

  const selectedGoal = goals.find((goal) => goal.id === selectedId) ?? null;

  const applyGoal = (updated: Goal) => {
    setData((current) =>
      current
        ? {
            ...current,
            goals: current.goals.map((goal) => (goal.id === updated.id ? updated : goal)),
          }
        : current,
    );
  };

  const toggleFavorite = async (goal: Goal) => {
    setFavoritingId(goal.id);
    try {
      const response = await apiFetch<{ goal: Goal }>(`/api/goals/${goal.id}`, {
        method: "PATCH",
        ...jsonRequest({ favorite: !goal.favorite }),
      });
      applyGoal(response.goal);
      toast.success(
        response.goal.favorite ? t("goals.favoriteAdded") : t("goals.favoriteRemoved"),
      );
    } catch (caught) {
      showError(caught);
    } finally {
      setFavoritingId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/goals/${deleteTarget.id}`, { method: "DELETE" });
      toast.success(t("goals.deleted"));
      if (selectedId === deleteTarget.id) {
        setDetailOpen(false);
        setSelectedId(null);
      }
      setDeleteTarget(null);
      refresh();
    } catch (caught) {
      showError(caught);
    } finally {
      setDeleting(false);
    }
  };

  if (loading && !data) return <PageSkeleton rows={3} />;
  if (error && !data) return <ErrorState error={error} onRetry={refresh} />;

  const filtered = Boolean(debouncedSearch.trim()) || tab !== "all" || Boolean(category);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("nav.goals")}
        title={t("goals.title")}
        subtitle={t("goals.subtitle")}
        icon={<Target className="size-5" />}
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
            icon={<Plus className="size-4" />}
          >
            {t("goals.new")}
          </Button>
        }
      />

      <section className="panel flex flex-col gap-4 p-4 sm:p-5 xl:flex-row xl:items-center xl:justify-between">
        <FilterTabs
          value={tab}
          onChange={setTab}
          ariaLabel={t("goals.title")}
          options={[
            { value: "all", label: t("goals.allStatuses"), count: counts.all },
            { value: "active", label: t("goals.statusActive"), count: counts.active },
            { value: "paused", label: t("goals.statusPaused"), count: counts.paused },
            { value: "completed", label: t("goals.statusCompleted"), count: counts.completed },
          ]}
        />
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          {categories.length > 0 ? (
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              aria-label={t("common.category")}
              className="surface-input h-9 w-full px-3 text-xs sm:w-40"
            >
              <option value="">{t("notes.allCategories")}</option>
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          ) : null}
          <div className="relative sm:w-64">
            <Search
              className="pointer-events-none absolute inset-y-0 start-3 my-auto size-3.5 text-faint"
              aria-hidden
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("common.searchPlaceholder")}
              aria-label={t("common.search")}
              className="surface-input h-9 ps-9 pe-3 text-xs"
            />
          </div>
        </div>
      </section>

      {visible.length === 0 ? (
        <EmptyState
          icon={<Target className="size-5" />}
          title={filtered ? t("common.noResults") : t("goals.emptyTitle")}
          description={filtered ? t("common.tryDifferent") : t("goals.emptyDesc")}
          action={
            <Button
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
              icon={<Plus className="size-4" />}
            >
              {t("goals.createFirst")}
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              today={today}
              favoriting={favoritingId === goal.id}
              onOpen={() => {
                setSelectedId(goal.id);
                setDetailOpen(true);
              }}
              onEdit={() => {
                setEditing(goal);
                setModalOpen(true);
              }}
              onDelete={() => setDeleteTarget(goal)}
              onFavorite={() => void toggleFavorite(goal)}
            />
          ))}
        </div>
      )}

      <GoalModal
        open={modalOpen}
        goal={editing}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSaved={(goal) => {
          applyGoal(goal);
          setModalOpen(false);
          setEditing(null);
          setSelectedId(goal.id);
          setDetailOpen(true);
          refresh();
        }}
      />

      <GoalDetailModal
        open={detailOpen && Boolean(selectedGoal)}
        goal={selectedGoal}
        onClose={() => {
          setDetailOpen(false);
          setSelectedId(null);
        }}
        onUpdated={applyGoal}
        onEdit={() => {
          if (!selectedGoal) return;
          setEditing(selectedGoal);
          setDetailOpen(false);
          setModalOpen(true);
        }}
        onDelete={() => {
          if (!selectedGoal) return;
          setDeleteTarget(selectedGoal);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
        title={t("goals.deleteTitle")}
        description={t("goals.deleteDesc")}
        loading={deleting}
      />
    </div>
  );
}

export default function GoalsPage() {
  return (
    <Suspense fallback={<PageSkeleton rows={3} />}>
      <GoalsView />
    </Suspense>
  );
}
