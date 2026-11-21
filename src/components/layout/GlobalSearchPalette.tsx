"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  CalendarDays,
  CheckSquare,
  FileText,
  KeyRound,
  Lightbulb,
  Loader2,
  Search,
  Target,
} from "lucide-react";
import { useI18n } from "@/components/providers/I18nProvider";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import { useApiQuery, useDebouncedValue } from "@/lib/client/hooks";
import type { SearchResult, SearchResultType } from "@/lib/types";
import { cn, formatDate, formatDateTime } from "@/lib/utils";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/EmptyState";

const TYPE_META: Record<
  SearchResultType,
  { icon: React.ReactNode; labelKey: TranslationKey }
> = {
  note: { icon: <FileText className="size-4" />, labelKey: "search.typeNote" },
  task: { icon: <CheckSquare className="size-4" />, labelKey: "search.typeTask" },
  journal: { icon: <BookOpen className="size-4" />, labelKey: "search.typeJournal" },
  goal: { icon: <Target className="size-4" />, labelKey: "search.typeGoal" },
  idea: { icon: <Lightbulb className="size-4" />, labelKey: "search.typeIdea" },
  event: { icon: <CalendarDays className="size-4" />, labelKey: "search.typeEvent" },
  vault: { icon: <KeyRound className="size-4" />, labelKey: "search.typeVault" },
};

const TYPE_ORDER: SearchResultType[] = [
  "note",
  "task",
  "journal",
  "goal",
  "idea",
  "event",
  "vault",
];

export function GlobalSearchPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const debounced = useDebouncedValue(query.trim(), 220);
  const active = debounced.length >= 2;
  const { data, loading } = useApiQuery<{ results: SearchResult[] }>(
    open && active ? `/api/search?q=${encodeURIComponent(debounced)}` : null,
  );

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const grouped = useMemo(() => {
    const results = data?.results ?? [];
    return TYPE_ORDER.map((type) => ({
      type,
      items: results.filter((result) => result.type === type),
    })).filter((group) => group.items.length > 0);
  }, [data]);

  const go = (href: string) => {
    onClose();
    router.push(href);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t("search.dialogTitle")}
      description={t("search.scope")}
      size="lg"
      bodyClassName="pt-4"
    >
      <div className="relative">
        <Search
          className="pointer-events-none absolute inset-y-0 start-4 my-auto size-4 text-faint"
          aria-hidden
        />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("search.placeholder")}
          aria-label={t("common.search")}
          className="surface-input h-12 ps-11 pe-4 text-sm"
          autoFocus
          spellCheck={false}
        />
        {loading ? (
          <Loader2 className="absolute inset-y-0 end-4 my-auto size-4 animate-spin text-gold/70" aria-hidden />
        ) : null}
      </div>

      <div className="mt-4 min-h-56">
        {!active ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line-soft px-6 py-12 text-center">
            <div className="icon-well mb-4 size-11 rounded-full">
              <Search className="size-4" />
            </div>
            <p className="text-sm text-mist">{t("search.prompt")}</p>
            <p className="mt-2 text-[11px] text-faint">{t("search.hint")}</p>
          </div>
        ) : loading && !data ? (
          <div className="space-y-2" aria-busy="true">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="skeleton h-14 rounded-xl" />
            ))}
          </div>
        ) : grouped.length === 0 ? (
          <EmptyState
            compact
            icon={<Search className="size-5" />}
            title={t("search.noResults", { query: debounced })}
            description={t("search.noResultsDesc")}
          />
        ) : (
          <div className="muted-scroll max-h-[48vh] space-y-5 overflow-y-auto pe-1">
            {grouped.map((group) => {
              const meta = TYPE_META[group.type];
              return (
                <section key={group.type}>
                  <p className="mb-2 flex items-center gap-2 px-1 text-[10px] font-medium uppercase tracking-[0.18em] text-gold/70">
                    {meta.icon}
                    {t(meta.labelKey)}
                  </p>
                  <div className="overflow-hidden rounded-xl border border-line-soft bg-black/15">
                    {group.items.map((item) => (
                      <button
                        key={`${item.type}:${item.id}`}
                        type="button"
                        onClick={() => go(item.href)}
                        className="flex w-full items-center gap-3 border-b border-line-soft px-3.5 py-3 text-start transition-colors last:border-b-0 hover:bg-gold/[0.05]"
                      >
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-line-soft bg-white/[0.03] text-gold/70">
                          {meta.icon}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] text-ivory">{item.title}</span>
                          {item.subtitle ? (
                            <span className="mt-0.5 block truncate text-[11px] text-faint">
                              {item.type === "event"
                                ? formatDateTime(item.subtitle, locale)
                                : item.type === "journal"
                                  ? formatDate(item.subtitle, locale, {
                                      weekday: "short",
                                      month: "short",
                                      day: "numeric",
                                    })
                                  : item.subtitle}
                            </span>
                          ) : null}
                        </span>
                        <span className="shrink-0 text-[9px] uppercase tracking-[0.14em] text-faint">
                          {t(meta.labelKey)}
                        </span>
                      </button>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>

      <div className={cn("mt-4 flex items-center justify-between border-t border-line-soft pt-3 text-[10px] text-faint")}>
        <span>{t("search.scope")}</span>
        <span className="rounded border border-line-soft px-1.5 py-0.5 font-mono">Esc</span>
      </div>
    </Modal>
  );
}
