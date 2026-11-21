"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BookOpen,
  CalendarDays,
  Flame,
  PenLine,
  Plus,
  Quote,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useI18n } from "@/components/providers/I18nProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { useApiErrorToast } from "@/lib/client/errors";
import { useApiQuery, useDebouncedValue } from "@/lib/client/hooks";
import { apiFetch, jsonRequest } from "@/lib/client/api";
import type { JournalEntry, JournalMood } from "@/lib/types";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import {
  cn,
  dateKey,
  excerpt,
  formatDate,
  formatLongDate,
  isValidDateKey,
  relativeTime,
  stripHtml,
} from "@/lib/utils";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button, IconButton } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { ConfirmDialog } from "@/components/ui/Modal";
import { FormAlert } from "@/components/ui/FormAlert";
import { RichTextEditor } from "@/components/editor/RichTextEditor";
import { ErrorState } from "@/components/common/ErrorState";

type JournalPayload = { entries: JournalEntry[]; streak: number };

const MOODS: { value: JournalMood; labelKey: TranslationKey; emoji: string }[] = [
  { value: "joyful", labelKey: "journal.moodJoyful", emoji: "☀️" },
  { value: "grateful", labelKey: "journal.moodGrateful", emoji: "🙏" },
  { value: "calm", labelKey: "journal.moodCalm", emoji: "🌿" },
  { value: "neutral", labelKey: "journal.moodNeutral", emoji: "🌙" },
  { value: "low", labelKey: "journal.moodLow", emoji: "🌧️" },
  { value: "stressed", labelKey: "journal.moodStressed", emoji: "⚡" },
];

const PROMPTS: TranslationKey[] = [
  "journal.prompt1",
  "journal.prompt2",
  "journal.prompt3",
  "journal.prompt4",
];

function moodMeta(mood: JournalMood | null) {
  return MOODS.find((item) => item.value === mood) ?? null;
}

function JournalView() {
  const { t, locale } = useI18n();
  const toast = useToast();
  const showError = useApiErrorToast();
  const router = useRouter();
  const searchParams = useSearchParams();

  const { data, loading, error, refresh } = useApiQuery<JournalPayload>("/api/journal");
  const [selectedDate, setSelectedDate] = useState(() => dateKey());
  const [title, setTitle] = useState("");
  const [contentHtml, setContentHtml] = useState("");
  const [mood, setMood] = useState<JournalMood | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 200);

  const entries = data?.entries ?? [];
  const streak = data?.streak ?? 0;
  const currentEntry = entries.find((entry) => entry.entryDate === selectedDate) ?? null;

  useEffect(() => {
    const requested = searchParams.get("date");
    if (requested && isValidDateKey(requested)) {
      setSelectedDate(requested);
      router.replace("/journal");
    }
  }, [searchParams, router]);

  useEffect(() => {
    const entry = entries.find((item) => item.entryDate === selectedDate);
    setTitle(entry?.title ?? "");
    setContentHtml(entry?.contentHtml ?? "");
    setMood(entry?.mood ?? null);
    setFormError("");
  }, [selectedDate, data]); // eslint-disable-line react-hooks/exhaustive-deps

  const filteredEntries = useMemo(() => {
    if (!debouncedSearch.trim()) return entries;
    const term = debouncedSearch.trim().toLowerCase();
    return entries.filter((entry) =>
      [entry.title, entry.entryDate, stripHtml(entry.contentHtml), entry.mood ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(term),
    );
  }, [entries, debouncedSearch]);

  const words = stripHtml(contentHtml).split(/\s+/).filter(Boolean).length;
  const prompt = t(PROMPTS[new Date(selectedDate + "T12:00:00").getDate() % PROMPTS.length]);

  const save = async () => {
    setFormError("");
    if (!stripHtml(contentHtml).trim() && !title.trim()) {
      setFormError(t("journal.contentRequired"));
      return;
    }
    setSaving(true);
    try {
      await apiFetch<{ entry: JournalEntry; streak: number }>("/api/journal", {
        method: "POST",
        ...jsonRequest({ entryDate: selectedDate, title: title.trim(), contentHtml, mood }),
      });
      toast.success(t("journal.saved"));
      refresh();
    } catch (caught) {
      if (caught instanceof Error) setFormError(caught.message);
      showError(caught);
    } finally {
      setSaving(false);
    }
  };

  const removeEntry = async () => {
    if (!currentEntry) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/journal/${currentEntry.id}`, { method: "DELETE" });
      toast.success(t("journal.deleted"));
      setDeleteOpen(false);
      refresh();
    } catch (caught) {
      showError(caught);
    } finally {
      setDeleting(false);
    }
  };

  const usePrompt = () => {
    setContentHtml((current) => `${current || ""}<blockquote><p>${prompt}</p></blockquote>`);
  };

  if (loading && !data) return <PageSkeleton rows={3} />;
  if (error && !data) return <ErrorState error={error} onRetry={refresh} />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("nav.journal")}
        title={t("journal.title")}
        subtitle={t("journal.subtitle")}
        icon={<BookOpen className="size-5" />}
        actions={
          <>
            <div className="hidden items-center gap-2 rounded-full border border-gold/15 bg-gold/[0.04] px-3 py-1.5 sm:flex">
              <Flame className="size-3.5 text-gold/70" aria-hidden />
              <span className="text-[10px] text-faint">{t("journal.streak")}</span>
              <span className="text-[12px] font-medium text-gold-light">
                {t("journal.streakDays", { count: streak })}
              </span>
            </div>
            <Button
              onClick={() => setSelectedDate(dateKey())}
              icon={<Plus className="size-4" />}
            >
              {t("journal.new")}
            </Button>
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-12">
        <section className="panel order-1 overflow-hidden p-5 lg:order-2 lg:col-span-8 sm:p-6">
          <div className="flex flex-col gap-4 border-b border-line-soft pb-5 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-gold/75">
                {selectedDate === dateKey() ? t("journal.todayLabel") : t("journal.todayTitle")}
              </p>
              <p className="mt-1.5 font-display text-2xl text-ivory">
                {formatLongDate(new Date(selectedDate + "T12:00:00"), locale)}
              </p>
              <p className="mt-1 text-[10px] text-faint">
                {currentEntry
                  ? t("journal.lastSaved", { time: relativeTime(currentEntry.updatedAt, locale) })
                  : t("journal.notSaved")}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <label className="relative">
                <span className="sr-only">{t("journal.pickDate")}</span>
                <CalendarDays className="pointer-events-none absolute inset-y-0 start-2.5 my-auto size-3.5 text-faint" aria-hidden />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(event) => {
                    if (isValidDateKey(event.target.value)) setSelectedDate(event.target.value);
                  }}
                  className="surface-input h-9 ps-8 pe-2 text-xs"
                  aria-label={t("journal.selectDate")}
                />
              </label>
              {currentEntry ? (
                <IconButton
                  label={t("common.delete")}
                  onClick={() => setDeleteOpen(true)}
                  className="text-danger hover:bg-danger/10 hover:text-danger"
                >
                  <Trash2 className="size-4" />
                </IconButton>
              ) : null}
            </div>
          </div>

          <div className="mt-5 space-y-5">
            {formError ? <FormAlert>{formError}</FormAlert> : null}

            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={t("journal.titlePlaceholder")}
              maxLength={200}
              aria-label={t("common.title")}
              className="w-full border-0 bg-transparent font-display text-[2rem] leading-tight text-ivory outline-none placeholder:text-faint/35"
            />

            <div>
              <p className="mb-2.5 text-[11px] font-medium uppercase tracking-[0.14em] text-mist">
                {t("journal.moodQuestion")}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {MOODS.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setMood((current) => (current === item.value ? null : item.value))}
                    aria-pressed={mood === item.value}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] transition-all",
                      mood === item.value
                        ? "border-gold/40 bg-gold/[0.12] text-gold-light shadow-[0_0_20px_-8px_rgba(201,162,74,0.5)]"
                        : "border-line-soft bg-black/10 text-mist hover:border-gold/25 hover:text-ivory",
                    )}
                  >
                    <span aria-hidden>{item.emoji}</span>
                    {t(item.labelKey)}
                  </button>
                ))}
              </div>
            </div>

            <RichTextEditor
              value={contentHtml}
              onChange={setContentHtml}
              placeholder={t("journal.contentPlaceholder")}
              minHeightClassName="min-h-64"
              ariaLabel={t("journal.contentPlaceholder")}
            />

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft pt-4">
              <div className="flex items-center gap-3 text-[10px] text-faint">
                <span>{t("journal.words", { count: words })}</span>
                <span className="text-gold/40">·</span>
                <span className="inline-flex items-center gap-1">
                  <Sparkles className="size-3 text-gold/50" aria-hidden />
                  {t("journal.private")}
                </span>
              </div>
              <Button onClick={() => void save()} loading={saving}>
                {saving ? t("common.saving") : t("journal.save")}
              </Button>
            </div>
          </div>
        </section>

        <aside className="order-2 space-y-4 lg:order-1 lg:col-span-4">
          <section className="panel p-5">
            <div className="flex items-center gap-3">
              <div className="icon-well size-11">
                <Flame className="size-5" />
              </div>
              <div>
                <p className="font-display text-2xl text-ivory">{streak}</p>
                <p className="text-[10px] uppercase tracking-[0.16em] text-faint">{t("journal.streak")}</p>
              </div>
              <span className="ms-auto text-[10px] text-gold/70">
                {t("journal.totalEntries", { count: entries.length })}
              </span>
            </div>
          </section>

          <section className="panel p-5">
            <div className="flex items-center gap-2 text-gold/70">
              <Quote className="size-4" aria-hidden />
              <p className="text-[10px] font-medium uppercase tracking-[0.16em]">{t("journal.promptTitle")}</p>
            </div>
            <p className="mt-3 font-display text-xl leading-snug text-ivory">{prompt}</p>
            <Button size="sm" variant="outline" className="mt-4" onClick={usePrompt}>
              {t("journal.usePrompt")}
            </Button>
          </section>

          <section className="panel overflow-hidden">
            <div className="border-b border-line-soft p-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg text-ivory">{t("journal.entries")}</h2>
                <span className="text-[10px] text-faint">{entries.length}</span>
              </div>
              <div className="relative mt-3">
                <Search className="pointer-events-none absolute inset-y-0 start-3 my-auto size-3.5 text-faint" aria-hidden />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={t("journal.searchPlaceholder")}
                  aria-label={t("common.search")}
                  className="surface-input h-9 ps-9 pe-3 text-xs"
                />
              </div>
            </div>
            {filteredEntries.length === 0 ? (
              <EmptyState
                compact
                icon={<PenLine className="size-5" />}
                title={t("journal.noEntries")}
                description={t("journal.emptyDesc")}
                action={
                  <Button size="sm" variant="outline" onClick={() => setSelectedDate(dateKey())}>
                    {t("journal.startWriting")}
                  </Button>
                }
              />
            ) : (
              <div className="muted-scroll max-h-[34rem] overflow-y-auto">
                {filteredEntries.map((entry) => {
                  const meta = moodMeta(entry.mood);
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => setSelectedDate(entry.entryDate)}
                      className={cn(
                        "flex w-full items-start gap-3 border-b border-line-soft px-4 py-3 text-start transition-colors last:border-b-0 hover:bg-gold/[0.04]",
                        selectedDate === entry.entryDate && "bg-gold/[0.06]",
                      )}
                    >
                      <span className="mt-0.5 flex size-9 shrink-0 flex-col items-center justify-center rounded-lg border border-line-soft bg-white/[0.025]">
                        <span className="font-display text-sm leading-none text-gold-light">
                          {formatDate(entry.entryDate, locale, { day: "numeric" })}
                        </span>
                        <span className="mt-0.5 text-[8px] uppercase tracking-wide text-faint">
                          {formatDate(entry.entryDate, locale, { month: "short" })}
                        </span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="truncate text-[12.5px] text-ivory">
                            {entry.title || t("journal.untitled")}
                          </span>
                          {meta ? <span className="shrink-0 text-sm" aria-hidden>{meta.emoji}</span> : null}
                        </span>
                        <span className="mt-1 line-clamp-1 block text-[10px] text-faint">
                          {excerpt(entry.contentHtml, 70) || t("journal.emptyDateDesc")}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </aside>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => void removeEntry()}
        title={t("journal.deleteTitle")}
        description={t("journal.deleteDesc")}
        loading={deleting}
      />
    </div>
  );
}

export default function JournalPage() {
  return (
    <Suspense fallback={<PageSkeleton rows={3} />}>
      <JournalView />
    </Suspense>
  );
}
