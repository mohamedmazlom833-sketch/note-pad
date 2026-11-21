"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarPlus } from "lucide-react";
import { useI18n } from "@/components/providers/I18nProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { apiFetch, ApiClientError, jsonRequest } from "@/lib/client/api";
import type { CalendarEvent, EventColor, Goal, Task } from "@/lib/types";
import {
  cn,
  eventColorClasses,
  fromLocalDateTimeInput,
  toLocalDateTimeInput,
} from "@/lib/utils";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input, Select, Switch, Textarea } from "@/components/ui/Field";
import { FormAlert } from "@/components/ui/FormAlert";

const COLORS: EventColor[] = ["gold", "emerald", "ruby", "sapphire", "ivory"];

const REMINDER_OPTIONS = [0, 5, 10, 15, 30, 60, 120, 1440];

function colorLabelKey(color: EventColor) {
  switch (color) {
    case "emerald":
      return "calendar.colorEmerald" as const;
    case "ruby":
      return "calendar.colorRuby" as const;
    case "sapphire":
      return "calendar.colorSapphire" as const;
    case "ivory":
      return "calendar.colorIvory" as const;
    default:
      return "calendar.colorGold" as const;
  }
}

function startOfNextHour(base: Date): Date {
  const next = new Date(base);
  next.setMinutes(0, 0, 0);
  next.setHours(next.getHours() + 1);
  return next;
}

export function EventModal({
  open,
  event,
  defaultDate,
  tasks,
  goals,
  defaultReminderMinutes,
  onClose,
  onSaved,
}: {
  open: boolean;
  event: CalendarEvent | null;
  defaultDate: Date | null;
  tasks: Task[];
  goals: Goal[];
  defaultReminderMinutes: number;
  onClose: () => void;
  onSaved: (event: CalendarEvent) => void;
}) {
  const { t } = useI18n();
  const toast = useToast();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [allDay, setAllDay] = useState(false);
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [color, setColor] = useState<EventColor>("gold");
  const [reminder, setReminder] = useState("");
  const [taskId, setTaskId] = useState("");
  const [goalId, setGoalId] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [titleError, setTitleError] = useState("");
  const [rangeError, setRangeError] = useState("");
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!open) return;
    const base = defaultDate ?? new Date();
    const start = event
      ? new Date(event.startsAt)
      : (() => {
          const next = startOfNextHour(base);
          next.setSeconds(0, 0);
          return next;
        })();
    const end = event ? new Date(event.endsAt) : new Date(start.getTime() + 60 * 60 * 1000);

    setTitle(event?.title ?? "");
    setDescription(event?.description ?? "");
    setAllDay(event?.allDay ?? false);
    setStartsAt(toLocalDateTimeInput(start));
    setEndsAt(toLocalDateTimeInput(end));
    setColor(event?.color ?? "gold");
    setReminder(
      event
        ? event.reminderMinutes === null
          ? ""
          : String(event.reminderMinutes)
        : defaultReminderMinutes > 0
          ? String(defaultReminderMinutes)
          : "",
    );
    setTaskId(event?.taskId ?? "");
    setGoalId(event?.goalId ?? "");
    setSaving(false);
    setFormError("");
    setTitleError("");
    setRangeError("");
    setDirty(false);
  }, [open, event, defaultDate, defaultReminderMinutes]);

  const reminderChoices = useMemo(() => {
    const values = new Set(REMINDER_OPTIONS);
    if (event?.reminderMinutes != null) values.add(event.reminderMinutes);
    return [...values].sort((a, b) => a - b);
  }, [event?.reminderMinutes]);

  const close = () => {
    if (dirty && !window.confirm(t("notes.unsavedConfirm"))) return;
    onClose();
  };

  const toggleAllDay = (checked: boolean) => {
    setAllDay(checked);
    setDirty(true);
    if (checked) {
      const startDate = startsAt.slice(0, 10) || toLocalDateTimeInput(new Date()).slice(0, 10);
      const endDate = endsAt.slice(0, 10) || startDate;
      setStartsAt(`${startDate}T00:00`);
      setEndsAt(`${endDate}T23:59`);
    }
  };

  const save = async () => {
    setFormError("");
    setTitleError("");
    setRangeError("");
    if (!title.trim()) {
      setTitleError(t("common.required"));
      return;
    }
    const startIso = fromLocalDateTimeInput(startsAt);
    const endIso = fromLocalDateTimeInput(endsAt);
    if (!startIso || !endIso) {
      setRangeError(t("calendar.invalidRange"));
      return;
    }
    if (new Date(endIso).getTime() < new Date(startIso).getTime()) {
      setRangeError(t("calendar.invalidRange"));
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        startsAt: startIso,
        endsAt: endIso,
        allDay,
        color,
        reminderMinutes: reminder === "" ? null : Number(reminder),
        taskId: taskId || null,
        goalId: goalId || null,
      };
      const response = event
        ? await apiFetch<{ event: CalendarEvent }>(`/api/events/${event.id}`, {
            method: "PATCH",
            ...jsonRequest(payload),
          })
        : await apiFetch<{ event: CalendarEvent }>("/api/events", {
            method: "POST",
            ...jsonRequest(payload),
          });
      toast.success(event ? t("calendar.updated") : t("calendar.created"));
      setDirty(false);
      onSaved(response.event);
    } catch (caught) {
      if (caught instanceof ApiClientError) {
        setFormError(caught.message);
        if (caught.fields?.title) setTitleError(caught.fields.title);
        if (caught.fields?.endsAt) setRangeError(t("calendar.invalidRange"));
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
      onClose={close}
      title={event ? t("calendar.edit") : t("calendar.new")}
      description={t("calendar.timeRange")}
      size="md"
      closeDisabled={saving}
      footer={
        <>
          <Button variant="ghost" onClick={close} disabled={saving}>
            {t("common.cancel")}
          </Button>
          <Button
            onClick={() => void save()}
            loading={saving}
            icon={<CalendarPlus className="size-4" />}
          >
            {saving ? t("common.saving") : event ? t("common.save") : t("common.create")}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {formError ? <FormAlert>{formError}</FormAlert> : null}
        <Input
          label={t("calendar.eventTitle")}
          placeholder={t("calendar.eventTitlePlaceholder")}
          value={title}
          onChange={(changeEvent) => {
            setTitle(changeEvent.target.value);
            setDirty(true);
          }}
          error={titleError}
          maxLength={200}
          autoFocus
          required
        />
        <Textarea
          label={t("common.description")}
          placeholder={t("calendar.descriptionPlaceholder")}
          value={description}
          onChange={(changeEvent) => {
            setDescription(changeEvent.target.value);
            setDirty(true);
          }}
          rows={3}
          maxLength={10_000}
        />

        <div className="rounded-xl border border-line-soft bg-black/15 p-3.5">
          <Switch
            checked={allDay}
            onChange={toggleAllDay}
            label={t("calendar.allDay")}
            description={t("common.allDay")}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label={t("calendar.starts")}
            type={allDay ? "date" : "datetime-local"}
            value={allDay ? startsAt.slice(0, 10) : startsAt}
            onChange={(changeEvent) => {
              const value = changeEvent.target.value;
              setStartsAt(allDay ? `${value || startsAt.slice(0, 10)}T00:00` : value);
              setDirty(true);
            }}
            error={rangeError}
            required
          />
          <Input
            label={t("calendar.ends")}
            type={allDay ? "date" : "datetime-local"}
            value={allDay ? endsAt.slice(0, 10) : endsAt}
            onChange={(changeEvent) => {
              const value = changeEvent.target.value;
              setEndsAt(allDay ? `${value || endsAt.slice(0, 10)}T23:59` : value);
              setDirty(true);
            }}
            required
          />
        </div>

        <div>
          <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.14em] text-mist">
            {t("calendar.color")}
          </p>
          <div className="flex flex-wrap gap-2">
            {COLORS.map((option) => {
              const colors = eventColorClasses(option);
              const active = color === option;
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setColor(option);
                    setDirty(true);
                  }}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] transition-all",
                    active
                      ? "border-gold/40 bg-gold/[0.08] text-ivory"
                      : "border-line-soft text-faint hover:border-gold/25 hover:text-mist",
                  )}
                >
                  <span className={cn("size-2 rounded-full", colors.dot)} aria-hidden />
                  {t(colorLabelKey(option))}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label={t("calendar.reminder")}
            value={reminder}
            onChange={(changeEvent) => {
              setReminder(changeEvent.target.value);
              setDirty(true);
            }}
          >
            <option value="">{t("calendar.noReminder")}</option>
            {reminderChoices.map((minutes) => (
              <option key={minutes} value={String(minutes)}>
                {minutes === 0
                  ? t("calendar.atTime")
                  : t("calendar.minutesBefore", { count: minutes })}
              </option>
            ))}
          </Select>
          <Select
            label={t("calendar.linkTask")}
            value={taskId}
            onChange={(changeEvent) => {
              setTaskId(changeEvent.target.value);
              setDirty(true);
            }}
          >
            <option value="">{t("calendar.noLink")}</option>
            {tasks.map((task) => (
              <option key={task.id} value={task.id}>
                {task.title}
              </option>
            ))}
          </Select>
          <Select
            label={t("calendar.linkGoal")}
            value={goalId}
            onChange={(changeEvent) => {
              setGoalId(changeEvent.target.value);
              setDirty(true);
            }}
            containerClassName="sm:col-span-2"
          >
            <option value="">{t("calendar.noLink")}</option>
            {goals.map((goal) => (
              <option key={goal.id} value={goal.id}>
                {goal.title}
              </option>
            ))}
          </Select>
        </div>

      </div>
    </Modal>
  );
}
