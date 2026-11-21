"use client";

import { useEffect, useState } from "react";
import {
  CalendarDays,
  Check,
  Circle,
  Pencil,
  Plus,
  RotateCcw,
  Target,
  Trash2,
  Trophy,
} from "lucide-react";
import { useI18n } from "@/components/providers/I18nProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { useApiErrorToast } from "@/lib/client/errors";
import { apiFetch, jsonRequest } from "@/lib/client/api";
import type { Goal, Milestone } from "@/lib/types";
import { cn, dateKey, formatDate, parseDateKey } from "@/lib/utils";
import { Modal } from "@/components/ui/Modal";
import { Button, IconButton } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { Badge } from "@/components/ui/Badge";
import { ProgressBar, ProgressRing } from "@/components/ui/Progress";
import { FormAlert } from "@/components/ui/FormAlert";

function deadlineLabel(
  goal: Goal,
  t: ReturnType<typeof useI18n>["t"],
): { text: string; tone: "normal" | "warning" | "danger" } {
  if (!goal.deadline) return { text: t("goals.noDeadline"), tone: "normal" };
  const days = Math.round(
    (parseDateKey(goal.deadline).getTime() - parseDateKey(dateKey()).getTime()) / 86_400_000,
  );
  if (days < 0) return { text: t("goals.overdue", { count: Math.abs(days) }), tone: "danger" };
  if (days === 0) return { text: t("goals.dueToday"), tone: "warning" };
  return { text: t("goals.daysLeft", { count: days }), tone: "normal" };
}

export function GoalDetailModal({
  open,
  goal,
  onClose,
  onUpdated,
  onEdit,
  onDelete,
}: {
  open: boolean;
  goal: Goal | null;
  onClose: () => void;
  onUpdated: (goal: Goal) => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { t, locale } = useI18n();
  const toast = useToast();
  const showError = useApiErrorToast();

  const [milestoneDraft, setMilestoneDraft] = useState("");
  const [adding, setAdding] = useState(false);
  const [busyMilestone, setBusyMilestone] = useState<string | null>(null);
  const [statusBusy, setStatusBusy] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (!open) return;
    setMilestoneDraft("");
    setAdding(false);
    setBusyMilestone(null);
    setStatusBusy(false);
    setFormError("");
  }, [open, goal?.id]);

  if (!goal) return null;

  const completedMilestones = goal.milestones.filter((milestone) => milestone.completed).length;
  const progress = goal.status === "completed" ? 100 : goal.progress;
  const deadline = deadlineLabel(goal, t);
  const taskProgress =
    goal.taskCount > 0 ? Math.round((goal.completedTaskCount / goal.taskCount) * 100) : 0;

  const addMilestone = async () => {
    const title = milestoneDraft.trim();
    if (!title) return;
    setAdding(true);
    setFormError("");
    try {
      const response = await apiFetch<{ goal: Goal }>(`/api/goals/${goal.id}/milestones`, {
        method: "POST",
        ...jsonRequest({ title }),
      });
      onUpdated(response.goal);
      setMilestoneDraft("");
      toast.success(t("goals.milestoneAdded"));
    } catch (caught) {
      showError(caught);
    } finally {
      setAdding(false);
    }
  };

  const toggleMilestone = async (milestone: Milestone) => {
    setBusyMilestone(milestone.id);
    try {
      const response = await apiFetch<{ milestone: Milestone; goal: Goal }>(
        `/api/milestones/${milestone.id}`,
        { method: "PATCH", ...jsonRequest({ completed: !milestone.completed }) },
      );
      onUpdated(response.goal);
      toast.success(t("goals.milestoneUpdated"));
    } catch (caught) {
      showError(caught);
    } finally {
      setBusyMilestone(null);
    }
  };

  const deleteMilestone = async (milestone: Milestone) => {
    setBusyMilestone(milestone.id);
    try {
      const response = await apiFetch<{ goal: Goal }>(`/api/milestones/${milestone.id}`, {
        method: "DELETE",
      });
      onUpdated(response.goal);
      toast.success(t("goals.milestoneDeleted"));
    } catch (caught) {
      showError(caught);
    } finally {
      setBusyMilestone(null);
    }
  };

  const toggleStatus = async () => {
    setStatusBusy(true);
    setFormError("");
    try {
      const reopening = goal.status === "completed";
      const milestoneProgress =
        goal.milestones.length > 0
          ? Math.round((completedMilestones / goal.milestones.length) * 100)
          : 0;
      const response = await apiFetch<{ goal: Goal }>(`/api/goals/${goal.id}`, {
        method: "PATCH",
        ...jsonRequest(
          reopening
            ? { status: "active", progress: milestoneProgress }
            : { status: "completed" },
        ),
      });
      onUpdated(response.goal);
      toast.success(t("goals.updated"));
    } catch (caught) {
      showError(caught);
    } finally {
      setStatusBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={goal.title}
      description={goal.category || t("goals.details")}
      size="lg"
      closeDisabled={adding || statusBusy}
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <Button
            variant="danger"
            size="sm"
            onClick={onDelete}
            icon={<Trash2 className="size-3.5" />}
          >
            {t("common.delete")}
          </Button>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button
              variant="secondary"
              onClick={onEdit}
              icon={<Pencil className="size-3.5" />}
            >
              {t("common.edit")}
            </Button>
            <Button variant="ghost" onClick={onClose}>
              {t("common.close")}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-6">
        {formError ? <FormAlert>{formError}</FormAlert> : null}

        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant={
              goal.status === "completed"
                ? "success"
                : goal.status === "paused"
                  ? "neutral"
                  : "gold"
            }
            icon={<Target className="size-3" />}
          >
            {t(
              goal.status === "completed"
                ? "goals.statusCompleted"
                : goal.status === "paused"
                  ? "goals.statusPaused"
                  : "goals.statusActive",
            )}
          </Badge>
          {goal.favorite ? <Badge variant="gold">{t("common.favorite")}</Badge> : null}
          <span
            className={cn(
              "inline-flex items-center gap-1.5 text-[11px]",
              deadline.tone === "danger"
                ? "text-danger"
                : deadline.tone === "warning"
                  ? "text-gold-light"
                  : "text-faint",
            )}
          >
            <CalendarDays className="size-3.5" aria-hidden />
            {goal.deadline
              ? `${formatDate(goal.deadline, locale, {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })} · ${deadline.text}`
              : deadline.text}
          </span>
        </div>

        <div className="flex flex-col gap-5 rounded-2xl border border-line-soft bg-black/15 p-4 sm:flex-row sm:items-center sm:p-5">
          <ProgressRing value={progress} size={92} strokeWidth={5} label={t("goals.progress")} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-display text-lg text-ivory">{t("goals.progress")}</p>
              <Button
                size="sm"
                variant={goal.status === "completed" ? "secondary" : "outline"}
                loading={statusBusy}
                onClick={() => void toggleStatus()}
                icon={
                  goal.status === "completed" ? (
                    <RotateCcw className="size-3.5" />
                  ) : (
                    <Trophy className="size-3.5" />
                  )
                }
              >
                {goal.status === "completed" ? t("goals.reopen") : t("goals.markComplete")}
              </Button>
            </div>
            <p className="mt-1 text-[11px] text-faint">
              {goal.milestones.length > 0
                ? t("goals.milestoneCount", {
                    completed: completedMilestones,
                    total: goal.milestones.length,
                  })
                : t("goals.manualProgress")}
            </p>
            <ProgressBar value={progress} className="mt-3" label={t("goals.progress")} />
            {goal.taskCount > 0 ? (
              <div className="mt-4 border-t border-line-soft pt-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-faint">
                    {t("goals.linkedTasks")}
                  </p>
                  <p className="text-[10px] text-mist">
                    {t("goals.taskProgress", {
                      completed: goal.completedTaskCount,
                      total: goal.taskCount,
                    })}
                  </p>
                </div>
                <ProgressBar
                  value={taskProgress}
                  className="mt-2 h-1"
                  barClassName="from-info/70 via-info to-info/80"
                  label={t("goals.linkedTasks")}
                />
              </div>
            ) : null}
          </div>
        </div>

        {goal.description ? (
          <div>
            <p className="mb-2 text-[10px] font-medium uppercase tracking-[0.16em] text-faint">
              {t("common.description")}
            </p>
            <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-mist">
              {goal.description}
            </p>
          </div>
        ) : null}

        <div>
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-faint">
              {t("goals.milestones")}
            </p>
            <span className="text-[10px] text-faint">
              {completedMilestones}/{goal.milestones.length}
            </span>
          </div>

          {goal.milestones.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line bg-black/10 px-4 py-6 text-center">
              <FlagIcon />
              <p className="mt-2 text-xs text-faint">{t("goals.noMilestones")}</p>
            </div>
          ) : (
            <ul className="space-y-1.5">
              {goal.milestones.map((milestone) => (
                <li
                  key={milestone.id}
                  className={cn(
                    "group flex items-center gap-3 rounded-xl border border-line-soft bg-black/15 px-3 py-2.5",
                    busyMilestone === milestone.id && "pointer-events-none opacity-60",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => void toggleMilestone(milestone)}
                    aria-label={
                      milestone.completed ? t("tasks.markIncomplete") : t("tasks.markComplete")
                    }
                    aria-pressed={milestone.completed}
                    className={cn(
                      "flex size-5 shrink-0 items-center justify-center rounded-full border transition-all",
                      milestone.completed
                        ? "border-gold/45 bg-gold/15 text-gold-light"
                        : "border-line-soft text-transparent hover:border-gold/50 hover:text-gold/40",
                    )}
                  >
                    {milestone.completed ? (
                      <Check className="size-3" />
                    ) : (
                      <Circle className="size-3" />
                    )}
                  </button>
                  <span
                    className={cn(
                      "min-w-0 flex-1 text-[12.5px] text-ivory",
                      milestone.completed && "text-faint line-through",
                    )}
                  >
                    {milestone.title}
                  </span>
                  <IconButton
                    label={t("common.remove")}
                    className="size-7 text-faint hover:text-danger"
                    onClick={() => void deleteMilestone(milestone)}
                  >
                    <Trash2 className="size-3.5" />
                  </IconButton>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <Input
              value={milestoneDraft}
              onChange={(event) => setMilestoneDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  void addMilestone();
                }
              }}
              placeholder={t("goals.milestonePlaceholder")}
              maxLength={200}
              containerClassName="flex-1"
            />
            <Button
              type="button"
              variant="secondary"
              loading={adding}
              disabled={!milestoneDraft.trim()}
              onClick={() => void addMilestone()}
              icon={<Plus className="size-3.5" />}
            >
              {t("goals.addMilestone")}
            </Button>
          </div>
        </div>

        <p className="text-[10px] leading-relaxed text-faint/70">{t("common.private")}</p>
      </div>
    </Modal>
  );
}

function FlagIcon() {
  return (
    <span className="mx-auto flex size-9 items-center justify-center rounded-full border border-line-soft text-faint">
      <Target className="size-4" />
    </span>
  );
}
