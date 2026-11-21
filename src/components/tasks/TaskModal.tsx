"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { apiFetch, ApiClientError, jsonRequest } from "@/lib/client/api";
import type { Goal, Task, TaskPriority } from "@/lib/types";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input, Select, Switch, Textarea } from "@/components/ui/Field";
import { FormAlert } from "@/components/ui/FormAlert";

export function TaskModal({
  open,
  task,
  goals,
  onClose,
  onSaved,
}: {
  open: boolean;
  task: Task | null;
  goals: Goal[];
  onClose: () => void;
  onSaved: (task: Task) => void;
}) {
  const { t } = useI18n();
  const toast = useToast();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [dueDate, setDueDate] = useState("");
  const [category, setCategory] = useState("");
  const [goalId, setGoalId] = useState("");
  const [completed, setCompleted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [titleError, setTitleError] = useState("");

  useEffect(() => {
    if (!open) return;
    setTitle(task?.title ?? "");
    setDescription(task?.description ?? "");
    setPriority(task?.priority ?? "medium");
    setDueDate(task?.dueDate ?? "");
    setCategory(task?.category ?? "");
    setGoalId(task?.goalId ?? "");
    setCompleted(task?.completed ?? false);
    setFormError("");
    setTitleError("");
    setSaving(false);
  }, [open, task]);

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
        priority,
        dueDate: dueDate || null,
        category: category.trim(),
        goalId: goalId || null,
        completed,
      };
      const response = task
        ? await apiFetch<{ task: Task }>(`/api/tasks/${task.id}`, {
            method: "PATCH",
            ...jsonRequest(payload),
          })
        : await apiFetch<{ task: Task }>("/api/tasks", {
            method: "POST",
            ...jsonRequest(payload),
          });
      toast.success(task ? t("tasks.updated") : t("tasks.created"));
      onSaved(response.task);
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

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={task ? t("tasks.edit") : t("tasks.new")}
      size="md"
      closeDisabled={saving}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            {t("common.cancel")}
          </Button>
          <Button onClick={() => void save()} loading={saving}>
            {saving ? t("common.saving") : task ? t("common.save") : t("common.create")}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {formError ? <FormAlert>{formError}</FormAlert> : null}
        <Input
          label={t("common.title")}
          placeholder={t("tasks.formTitlePlaceholder")}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          error={titleError}
          maxLength={200}
          autoFocus
          required
        />
        <Textarea
          label={t("common.description")}
          placeholder={t("tasks.descriptionPlaceholder")}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={3}
          maxLength={10_000}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label={t("tasks.priority")}
            value={priority}
            onChange={(event) => setPriority(event.target.value as TaskPriority)}
          >
            <option value="low">{t("tasks.priorityLow")}</option>
            <option value="medium">{t("tasks.priorityMedium")}</option>
            <option value="high">{t("tasks.priorityHigh")}</option>
          </Select>
          <Input
            label={t("tasks.dueDate")}
            type="date"
            value={dueDate}
            onChange={(event) => setDueDate(event.target.value)}
          />
          <Input
            label={t("tasks.category")}
            placeholder={t("tasks.categoryPlaceholder")}
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            maxLength={60}
          />
          <Select
            label={t("tasks.goal")}
            value={goalId}
            onChange={(event) => setGoalId(event.target.value)}
          >
            <option value="">{t("tasks.noGoal")}</option>
            {goals.map((goal) => (
              <option key={goal.id} value={goal.id}>{goal.title}</option>
            ))}
          </Select>
        </div>
        {task ? (
          <div className="rounded-xl border border-line-soft bg-black/15 p-3.5">
            <Switch checked={completed} onChange={setCompleted} label={t("common.completed")} />
          </div>
        ) : null}
      </div>
    </Modal>
  );
}
