"use client";

import { useEffect, useState } from "react";
import { Plus, X } from "lucide-react";
import { useI18n } from "@/components/providers/I18nProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { apiFetch, ApiClientError, jsonRequest } from "@/lib/client/api";
import type { Goal, GoalStatus } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input, Select, Switch, Textarea } from "@/components/ui/Field";
import { FormAlert } from "@/components/ui/FormAlert";

export function GoalModal({
  open,
  goal,
  onClose,
  onSaved,
}: {
  open: boolean;
  goal: Goal | null;
  onClose: () => void;
  onSaved: (goal: Goal) => void;
}) {
  const { t } = useI18n();
  const toast = useToast();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [deadline, setDeadline] = useState("");
  const [status, setStatus] = useState<GoalStatus>("active");
  const [category, setCategory] = useState("");
  const [favorite, setFavorite] = useState(false);
  const [progress, setProgress] = useState(0);
  const [milestoneDraft, setMilestoneDraft] = useState("");
  const [milestones, setMilestones] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [titleError, setTitleError] = useState("");

  useEffect(() => {
    if (!open) return;
    setTitle(goal?.title ?? "");
    setDescription(goal?.description ?? "");
    setDeadline(goal?.deadline ?? "");
    setStatus(goal?.status ?? "active");
    setCategory(goal?.category ?? "");
    setFavorite(goal?.favorite ?? false);
    setProgress(goal?.progress ?? 0);
    setMilestoneDraft("");
    setMilestones([]);
    setSaving(false);
    setFormError("");
    setTitleError("");
  }, [open, goal]);

  const addMilestone = () => {
    const value = milestoneDraft.trim();
    if (!value) return;
    setMilestones((current) => [...current, value.slice(0, 200)].slice(0, 50));
    setMilestoneDraft("");
  };

  const save = async () => {
    setFormError("");
    setTitleError("");
    if (!title.trim()) {
      setTitleError(t("common.required"));
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        deadline: deadline || null,
        status,
        category: category.trim(),
        favorite,
        progress: milestones.length > 0 ? 0 : progress,
      };
      const response = goal
        ? await apiFetch<{ goal: Goal }>(`/api/goals/${goal.id}`, {
            method: "PATCH",
            ...jsonRequest(payload),
          })
        : await apiFetch<{ goal: Goal }>("/api/goals", {
            method: "POST",
            ...jsonRequest({ ...payload, milestones }),
          });
      toast.success(goal ? t("goals.updated") : t("goals.created"));
      onSaved(response.goal);
    } catch (caught) {
      if (caught instanceof ApiClientError) {
        setFormError(caught.message);
        if (caught.fields?.title) setTitleError(caught.fields.title);
      } else {
        setFormError(t("common.errorDesc"));
      }
    } finally {
      setSaving(false);
    }
  };

  const showManualProgress = !goal || goal.milestones.length === 0;
  const manualProgressDisabled = milestones.length > 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={goal ? t("goals.edit") : t("goals.new")}
      size="md"
      closeDisabled={saving}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            {t("common.cancel")}
          </Button>
          <Button onClick={() => void save()} loading={saving}>
            {saving ? t("common.saving") : goal ? t("common.save") : t("common.create")}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {formError ? <FormAlert>{formError}</FormAlert> : null}
        <Input
          label={t("common.title")}
          placeholder={t("goals.formTitlePlaceholder")}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          error={titleError}
          maxLength={200}
          autoFocus
          required
        />
        <Textarea
          label={t("common.description")}
          placeholder={t("goals.descriptionPlaceholder")}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={3}
          maxLength={10_000}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label={t("goals.targetDate")}
            type="date"
            value={deadline}
            onChange={(event) => setDeadline(event.target.value)}
          />
          <Select
            label={t("goals.status")}
            value={status}
            onChange={(event) => setStatus(event.target.value as GoalStatus)}
          >
            <option value="active">{t("goals.statusActive")}</option>
            <option value="paused">{t("goals.statusPaused")}</option>
            <option value="completed">{t("goals.statusCompleted")}</option>
          </Select>
          <Input
            label={t("common.category")}
            placeholder={t("goals.categoryPlaceholder")}
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            maxLength={60}
          />
          <div className="rounded-xl border border-line-soft bg-black/15 p-3">
            <Switch checked={favorite} onChange={setFavorite} label={t("common.favorite")} />
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-mist">
              {t("goals.progress")}
            </p>
            <span className="font-display text-lg text-gold-light">{manualProgressDisabled ? 0 : progress}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={manualProgressDisabled ? 0 : progress}
            onChange={(event) => setProgress(Number(event.target.value))}
            disabled={manualProgressDisabled}
            aria-label={t("goals.progress")}
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/10 accent-[#c9a24a] disabled:cursor-not-allowed disabled:opacity-40"
          />
          <p className="mt-2 text-[10px] text-faint">
            {manualProgressDisabled ? t("goals.milestoneProgressNote") : t("goals.manualProgress")}
          </p>
        </div>

        {!goal ? (
          <div>
            <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.14em] text-mist">
              {t("goals.milestones")}
            </p>
            {milestones.length > 0 ? (
              <div className="mb-2 space-y-1.5">
                {milestones.map((milestone, index) => (
                  <div key={`${milestone}-${index}`} className="flex items-center gap-2 rounded-lg border border-line-soft bg-black/15 px-3 py-2">
                    <span className="flex size-4 items-center justify-center rounded-full border border-line-soft text-[8px] text-faint">
                      {index + 1}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-xs text-mist">{milestone}</span>
                    <button
                      type="button"
                      onClick={() => setMilestones((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                      aria-label={t("common.remove")}
                      className="text-faint transition-colors hover:text-danger"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
            <div className="flex gap-2">
              <Input
                value={milestoneDraft}
                onChange={(event) => setMilestoneDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addMilestone();
                  }
                }}
                placeholder={t("goals.milestonePlaceholder")}
                maxLength={200}
                containerClassName="flex-1"
              />
              <Button type="button" variant="secondary" onClick={addMilestone} icon={<Plus className="size-3.5" />}>
                {t("common.add")}
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </Modal>
  );
}
