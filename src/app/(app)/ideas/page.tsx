"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  FileText,
  Lightbulb,
  ListTodo,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import { useI18n } from "@/components/providers/I18nProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { useApiErrorToast } from "@/lib/client/errors";
import { useApiQuery, useDebouncedValue } from "@/lib/client/hooks";
import { apiFetch, jsonRequest } from "@/lib/client/api";
import type { Idea } from "@/lib/types";
import { cn, relativeTime } from "@/lib/utils";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button, IconButton } from "@/components/ui/Button";
import { TagChip } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterTabs } from "@/components/ui/FilterTabs";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { Popover, MenuAction } from "@/components/ui/Popover";
import { ConfirmDialog } from "@/components/ui/Modal";
import { IdeaModal } from "@/components/ideas/IdeaModal";
import { ErrorState } from "@/components/common/ErrorState";

type IdeasPayload = { ideas: Idea[]; categories: string[]; tags: string[] };

function IdeaCard({
  idea,
  onEdit,
  onDelete,
  onFavorite,
  onPromote,
  favoriting,
  promoting,
}: {
  idea: Idea;
  onEdit: () => void;
  onDelete: () => void;
  onFavorite: () => void;
  onPromote: (target: "task" | "note") => void;
  favoriting: boolean;
  promoting: boolean;
}) {
  const { t, locale } = useI18n();

  return (
    <article className="panel panel-hover animate-fade-up group relative flex flex-col overflow-hidden p-5">
      <span
        aria-hidden
        className="pointer-events-none absolute -end-10 -top-12 size-32 rounded-full bg-gold/[0.06] blur-2xl"
      />
      <div className="relative flex items-start justify-between gap-2">
        <span className="icon-well size-9 rounded-xl text-gold-light">
          <Lightbulb className="size-4" />
        </span>
        <div className="flex items-center gap-0.5">
          <IconButton
            label={idea.favorite ? t("common.favoriteRemove") : t("common.favoriteAdd")}
            aria-pressed={idea.favorite}
            disabled={favoriting}
            onClick={onFavorite}
            className={cn("size-7", idea.favorite ? "text-gold-light" : "text-faint")}
          >
            <Star className={cn("size-3.5", idea.favorite && "fill-current")} />
          </IconButton>
          <Popover
            label={t("a11y.moreOptions")}
            align="end"
            panelClassName="w-52"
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
                  icon={<ListTodo className="size-3.5" />}
                  onClick={() => {
                    close();
                    onPromote("task");
                  }}
                >
                  {t("ideas.promoteTask")}
                </MenuAction>
                <MenuAction
                  icon={<FileText className="size-3.5" />}
                  onClick={() => {
                    close();
                    onPromote("note");
                  }}
                >
                  {t("ideas.promoteNote")}
                </MenuAction>
                <div className="my-1 h-px bg-line-soft" />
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

      <button type="button" onClick={onEdit} className="relative mt-4 flex-1 text-start">
        <h2 className="font-display text-[1.3rem] leading-snug text-ivory transition-colors group-hover:text-gold-light">
          {idea.title}
        </h2>
        {idea.content ? (
          <p className="mt-2.5 line-clamp-5 whitespace-pre-wrap text-[12px] leading-relaxed text-mist/90">
            {idea.content}
          </p>
        ) : null}
      </button>

      {idea.tags.length > 0 ? (
        <div className="relative mt-4 flex flex-wrap gap-1.5">
          {idea.tags.map((tag) => (
            <TagChip key={tag}>{tag}</TagChip>
          ))}
        </div>
      ) : null}

      <div className="relative mt-4 flex flex-wrap items-center gap-2 border-t border-line-soft pt-3.5 text-[10px] text-faint">
        {idea.category ? (
          <span className="rounded-full border border-line-soft px-2 py-0.5 text-[9px] text-mist">
            {idea.category}
          </span>
        ) : null}
        <span className="ms-auto">{relativeTime(idea.updatedAt, locale)}</span>
        {promoting ? (
          <span className="inline-flex items-center gap-1 text-gold-light">
            <Loader2 className="size-3 animate-spin" aria-hidden />
            {t("common.loading")}
          </span>
        ) : null}
      </div>
    </article>
  );
}

function IdeasView() {
  const { t } = useI18n();
  const toast = useToast();
  const showError = useApiErrorToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const openId = searchParams.get("open");
  const isNew = searchParams.get("new") === "1";

  const { data, loading, error, refresh, setData } = useApiQuery<IdeasPayload>("/api/ideas");
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 200);
  const [category, setCategory] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Idea | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Idea | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [favoritingId, setFavoritingId] = useState<string | null>(null);
  const [promotingId, setPromotingId] = useState<string | null>(null);

  const ideas = data?.ideas ?? [];
  const categories = data?.categories ?? [];

  useEffect(() => {
    if (!data) return;
    if (openId) {
      const idea = data.ideas.find((item) => item.id === openId);
      if (idea) {
        setEditing(idea);
        setModalOpen(true);
      }
      router.replace("/ideas");
    } else if (isNew) {
      setEditing(null);
      setModalOpen(true);
      router.replace("/ideas");
    }
  }, [openId, isNew, data, router]);

  const counts = useMemo(
    () => ({
      all: ideas.length,
      favorites: ideas.filter((idea) => idea.favorite).length,
    }),
    [ideas],
  );

  const visible = useMemo(() => {
    let list = ideas;
    if (tab === "favorites") list = list.filter((idea) => idea.favorite);
    if (category) list = list.filter((idea) => idea.category === category);
    const term = debouncedSearch.trim().toLowerCase();
    if (term) {
      list = list.filter((idea) =>
        [idea.title, idea.content, idea.category, ...idea.tags].join(" ").toLowerCase().includes(term),
      );
    }
    return list;
  }, [ideas, tab, category, debouncedSearch]);

  const applyIdea = (updated: Idea) => {
    setData((current) =>
      current
        ? {
            ...current,
            ideas: current.ideas.map((idea) => (idea.id === updated.id ? updated : idea)),
          }
        : current,
    );
  };

  const toggleFavorite = async (idea: Idea) => {
    setFavoritingId(idea.id);
    try {
      const response = await apiFetch<{ idea: Idea }>(`/api/ideas/${idea.id}`, {
        method: "PATCH",
        ...jsonRequest({ favorite: !idea.favorite }),
      });
      applyIdea(response.idea);
      toast.success(
        response.idea.favorite ? t("ideas.favoriteAdded") : t("ideas.favoriteRemoved"),
      );
    } catch (caught) {
      showError(caught);
    } finally {
      setFavoritingId(null);
    }
  };

  const promote = async (idea: Idea, target: "task" | "note") => {
    setPromotingId(idea.id);
    try {
      await apiFetch(`/api/ideas/${idea.id}/promote`, {
        method: "POST",
        ...jsonRequest({ target }),
      });
      toast.success(target === "task" ? t("ideas.promotedTask") : t("ideas.promotedNote"));
    } catch (caught) {
      showError(caught);
    } finally {
      setPromotingId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/ideas/${deleteTarget.id}`, { method: "DELETE" });
      toast.success(t("ideas.deleted"));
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
        eyebrow={t("nav.ideas")}
        title={t("ideas.title")}
        subtitle={t("ideas.subtitle")}
        icon={<Lightbulb className="size-5" />}
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
            icon={<Plus className="size-4" />}
          >
            {t("ideas.new")}
          </Button>
        }
      />

      <section className="panel flex flex-col gap-4 p-4 sm:p-5 xl:flex-row xl:items-center xl:justify-between">
        <FilterTabs
          value={tab}
          onChange={setTab}
          ariaLabel={t("ideas.title")}
          options={[
            { value: "all", label: t("ideas.all"), count: counts.all },
            { value: "favorites", label: t("ideas.favorites"), count: counts.favorites },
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
              <option value="">{t("ideas.allCategories")}</option>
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
              placeholder={t("ideas.searchPlaceholder")}
              aria-label={t("common.search")}
              className="surface-input h-9 ps-9 pe-3 text-xs"
            />
          </div>
        </div>
      </section>

      {visible.length === 0 ? (
        <EmptyState
          icon={<Lightbulb className="size-5" />}
          title={filtered ? t("ideas.emptyFilteredTitle") : t("ideas.emptyTitle")}
          description={filtered ? t("ideas.emptyFilteredDesc") : t("ideas.emptyDesc")}
          action={
            <Button
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
              icon={<Plus className="size-4" />}
            >
              {t("ideas.createFirst")}
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((idea) => (
            <IdeaCard
              key={idea.id}
              idea={idea}
              favoriting={favoritingId === idea.id}
              promoting={promotingId === idea.id}
              onEdit={() => {
                setEditing(idea);
                setModalOpen(true);
              }}
              onDelete={() => setDeleteTarget(idea)}
              onFavorite={() => void toggleFavorite(idea)}
              onPromote={(target) => void promote(idea, target)}
            />
          ))}
        </div>
      )}

      <IdeaModal
        open={modalOpen}
        idea={editing}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSaved={(idea) => {
          applyIdea(idea);
          setModalOpen(false);
          setEditing(null);
          refresh();
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
        title={t("ideas.deleteTitle")}
        description={t("ideas.deleteDesc")}
        loading={deleting}
      />
    </div>
  );
}

export default function IdeasPage() {
  return (
    <Suspense fallback={<PageSkeleton rows={3} />}>
      <IdeasView />
    </Suspense>
  );
}
