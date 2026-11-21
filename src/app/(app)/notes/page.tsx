"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Archive,
  ArchiveRestore,
  FileText,
  Image as ImageIcon,
  MoreHorizontal,
  NotebookPen,
  Pencil,
  Pin,
  PinOff,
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
import type { Note } from "@/lib/types";
import {
  cn,
  excerpt,
  formatDate,
  relativeTime,
  stripHtml,
} from "@/lib/utils";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button, IconButton } from "@/components/ui/Button";
import { Badge, TagChip } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterTabs } from "@/components/ui/FilterTabs";
import { Select } from "@/components/ui/Field";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { Popover, MenuAction } from "@/components/ui/Popover";
import { ConfirmDialog } from "@/components/ui/Modal";
import { NoteModal } from "@/components/notes/NoteModal";
import { ErrorState } from "@/components/common/ErrorState";

type NotesPayload = { notes: Note[]; categories: string[] };

function NoteCard({
  note,
  onEdit,
  onTogglePin,
  onToggleFavorite,
  onToggleArchive,
  onDelete,
  busy,
}: {
  note: Note;
  onEdit: () => void;
  onTogglePin: () => void;
  onToggleFavorite: () => void;
  onToggleArchive: () => void;
  onDelete: () => void;
  busy: boolean;
}) {
  const { t, locale } = useI18n();

  return (
    <article
      className={cn(
        "panel panel-hover group flex h-full flex-col p-4 sm:p-5",
        note.archived && "opacity-80",
        busy && "pointer-events-none opacity-60",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          {note.category ? <Badge variant="neutral">{note.category}</Badge> : null}
          {note.archived ? <Badge variant="outline">{t("common.archived")}</Badge> : null}
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          {note.pinned ? (
            <span className="flex size-7 items-center justify-center text-gold/80" title={t("common.pinned")}>
              <Pin className="size-3.5 fill-gold/30" />
            </span>
          ) : null}
          {note.favorite ? (
            <span className="flex size-7 items-center justify-center text-gold/80" title={t("common.favorite")}>
              <Star className="size-3.5 fill-gold/30" />
            </span>
          ) : null}
          <Popover
            label={t("common.more")}
            align="end"
            trigger={
              <span className="flex size-7 items-center justify-center rounded-md text-faint transition-colors hover:bg-white/[0.06] hover:text-ivory">
                <MoreHorizontal className="size-4" />
              </span>
            }
            panelClassName="w-44"
          >
            {(close) => (
              <div>
                <MenuAction icon={<Pencil className="size-3.5" />} onClick={() => { close(); onEdit(); }}>
                  {t("common.edit")}
                </MenuAction>
                <MenuAction
                  icon={note.pinned ? <PinOff className="size-3.5" /> : <Pin className="size-3.5" />}
                  onClick={() => { close(); onTogglePin(); }}
                >
                  {note.pinned ? t("common.remove") : t("notes.pinLabel")}
                </MenuAction>
                <MenuAction
                  icon={<Star className="size-3.5" />}
                  onClick={() => { close(); onToggleFavorite(); }}
                >
                  {note.favorite ? t("common.favoriteRemove") : t("common.favoriteAdd")}
                </MenuAction>
                <MenuAction
                  icon={note.archived ? <ArchiveRestore className="size-3.5" /> : <Archive className="size-3.5" />}
                  onClick={() => { close(); onToggleArchive(); }}
                >
                  {note.archived ? t("notes.unarchiveSuccess") : t("notes.archiveLabel")}
                </MenuAction>
                <div className="my-1 border-t border-line-soft" />
                <MenuAction
                  danger
                  icon={<Trash2 className="size-3.5" />}
                  onClick={() => { close(); onDelete(); }}
                >
                  {t("common.delete")}
                </MenuAction>
              </div>
            )}
          </Popover>
        </div>
      </div>

      <button type="button" onClick={onEdit} className="mt-3 block text-start">
        <h3 className="line-clamp-2 font-display text-xl leading-snug text-ivory transition-colors group-hover:text-gold-light">
          {note.title || t("common.untitled")}
        </h3>
      </button>
      <p className="mt-2 line-clamp-3 flex-1 text-[11.5px] leading-relaxed text-faint">
        {excerpt(note.contentHtml, 180) || t("notes.noContent")}
      </p>

      {note.tags.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {note.tags.slice(0, 3).map((tag) => (
            <TagChip key={tag}>{tag}</TagChip>
          ))}
          {note.tags.length > 3 ? (
            <span className="self-center text-[9px] text-faint">+{note.tags.length - 3}</span>
          ) : null}
        </div>
      ) : null}

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-line-soft pt-3 text-[9px] text-faint">
        <span>{t("notes.lastEdited", { time: relativeTime(note.updatedAt, locale) })}</span>
        {note.attachments.length > 0 ? (
          <span className="flex items-center gap-1">
            <ImageIcon className="size-3" aria-hidden />
            {note.attachments.length}
          </span>
        ) : null}
      </div>
    </article>
  );
}

function NotesView() {
  const { t } = useI18n();
  const toast = useToast();
  const showError = useApiErrorToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const openId = searchParams.get("open");
  const isNew = searchParams.get("new") === "1";

  const { data, loading, error, refresh } = useApiQuery<NotesPayload>("/api/notes");
  const [modalOpen, setModalOpen] = useState(false);
  const [selected, setSelected] = useState<Note | null>(null);
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 200);
  const [category, setCategory] = useState("all");
  const [tag, setTag] = useState("all");
  const [sort, setSort] = useState("updated");
  const [deleteTarget, setDeleteTarget] = useState<Note | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const notes = data?.notes ?? [];

  useEffect(() => {
    if (!data) return;
    if (openId) {
      const note = data.notes.find((item) => item.id === openId);
      if (note) {
        setSelected(note);
        setModalOpen(true);
      }
      router.replace("/notes");
    } else if (isNew) {
      setSelected(null);
      setModalOpen(true);
      router.replace("/notes");
    }
  }, [openId, isNew, data, router]);

  const categories = useMemo(() => {
    const values = new Set<string>(data?.categories ?? []);
    for (const note of notes) if (note.category) values.add(note.category);
    return [...values].sort((a, b) => a.localeCompare(b));
  }, [data?.categories, notes]);

  const tags = useMemo(() => {
    const values = new Set<string>();
    for (const note of notes) for (const item of note.tags) values.add(item);
    return [...values].sort((a, b) => a.localeCompare(b));
  }, [notes]);

  const counts = useMemo(() => {
    const active = notes.filter((note) => !note.archived);
    return {
      all: active.length,
      favorites: active.filter((note) => note.favorite).length,
      pinned: active.filter((note) => note.pinned).length,
      archived: notes.filter((note) => note.archived).length,
    };
  }, [notes]);

  const visible = useMemo(() => {
    let list = notes.filter((note) => (tab === "archived" ? note.archived : !note.archived));
    if (tab === "favorites") list = list.filter((note) => note.favorite);
    if (tab === "pinned") list = list.filter((note) => note.pinned);
    if (category !== "all") list = list.filter((note) => note.category === category);
    if (tag !== "all") list = list.filter((note) => note.tags.includes(tag));
    if (debouncedSearch.trim()) {
      const term = debouncedSearch.trim().toLowerCase();
      list = list.filter((note) =>
        [note.title, note.category, stripHtml(note.contentHtml), ...note.tags]
          .join(" ")
          .toLowerCase()
          .includes(term),
      );
    }
    return [...list].sort((a, b) => {
      const pinCompare = Number(b.pinned) - Number(a.pinned);
      if (pinCompare !== 0) return pinCompare;
      if (sort === "title") return a.title.localeCompare(b.title);
      if (sort === "created") return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [notes, tab, category, tag, debouncedSearch, sort]);

  const closeModal = () => {
    setModalOpen(false);
    setSelected(null);
  };

  const patchNote = async (note: Note, payload: Record<string, unknown>, message: string) => {
    setBusyId(note.id);
    try {
      await apiFetch(`/api/notes/${note.id}`, { method: "PATCH", ...jsonRequest(payload) });
      toast.success(message);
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
      await apiFetch(`/api/notes/${deleteTarget.id}`, { method: "DELETE" });
      toast.success(t("notes.noteDeleted"));
      setDeleteTarget(null);
      refresh();
    } catch (caught) {
      showError(caught);
    } finally {
      setDeleting(false);
    }
  };

  const clearFilters = () => {
    setSearch("");
    setCategory("all");
    setTag("all");
    setTab("all");
  };

  if (loading && !data) return <PageSkeleton rows={3} />;
  if (error && !data) return <ErrorState error={error} onRetry={refresh} />;

  const filtered = search.trim() || category !== "all" || tag !== "all" || tab === "favorites" || tab === "pinned";
  const emptyTitle =
    tab === "archived"
      ? t("notes.emptyArchivedTitle")
      : filtered
        ? t("notes.emptyFilteredTitle")
        : t("notes.emptyTitle");
  const emptyDesc =
    tab === "archived"
      ? t("notes.emptyArchivedDesc")
      : filtered
        ? t("notes.emptyFilteredDesc")
        : t("notes.emptyDesc");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("nav.notes")}
        title={t("notes.title")}
        subtitle={t("notes.subtitle")}
        icon={<NotebookPen className="size-5" />}
        actions={
          <Button
            onClick={() => {
              setSelected(null);
              setModalOpen(true);
            }}
            icon={<Plus className="size-4" />}
          >
            {t("notes.new")}
          </Button>
        }
      />

      <section className="panel space-y-4 p-4 sm:p-5">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <FilterTabs
            value={tab}
            onChange={setTab}
            ariaLabel={t("notes.title")}
            options={[
              { value: "all", label: t("notes.all"), count: counts.all },
              { value: "favorites", label: t("notes.favorites"), count: counts.favorites },
              { value: "pinned", label: t("notes.pinned"), count: counts.pinned },
              { value: "archived", label: t("notes.archived"), count: counts.archived },
            ]}
          />
          <div className="grid gap-2 sm:grid-cols-3 xl:w-auto">
            <div className="relative sm:col-span-3 xl:w-64">
              <Search className="pointer-events-none absolute inset-y-0 start-3 my-auto size-3.5 text-faint" aria-hidden />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t("notes.searchPlaceholder")}
                aria-label={t("common.search")}
                className="surface-input h-9 ps-9 pe-3 text-xs"
              />
            </div>
            <Select
              aria-label={t("common.category")}
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="h-9 text-xs"
            >
              <option value="all">{t("notes.allCategories")}</option>
              {categories.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </Select>
            <Select
              aria-label={t("common.tags")}
              value={tag}
              onChange={(event) => setTag(event.target.value)}
              className="h-9 text-xs"
            >
              <option value="all">{t("notes.allTags")}</option>
              {tags.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </Select>
            <Select
              aria-label={t("notes.sortBy")}
              value={sort}
              onChange={(event) => setSort(event.target.value)}
              className="h-9 text-xs"
            >
              <option value="updated">{t("notes.sortUpdated")}</option>
              <option value="created">{t("notes.sortCreated")}</option>
              <option value="title">{t("notes.sortTitle")}</option>
            </Select>
          </div>
        </div>
      </section>

      {visible.length === 0 ? (
        <EmptyState
          icon={<FileText className="size-5" />}
          title={emptyTitle}
          description={emptyDesc}
          action={
            filtered ? (
              <Button variant="secondary" onClick={clearFilters}>{t("common.clear")}</Button>
            ) : (
              <Button
                onClick={() => {
                  setSelected(null);
                  setModalOpen(true);
                }}
                icon={<Plus className="size-4" />}
              >
                {t("notes.createFirst")}
              </Button>
            )
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              busy={busyId === note.id}
              onEdit={() => {
                setSelected(note);
                setModalOpen(true);
              }}
              onTogglePin={() =>
                void patchNote(
                  note,
                  { pinned: !note.pinned },
                  note.pinned ? t("notes.unpinSuccess") : t("notes.pinSuccess"),
                )
              }
              onToggleFavorite={() =>
                void patchNote(
                  note,
                  { favorite: !note.favorite },
                  note.favorite ? t("notes.favoriteRemoved") : t("notes.favoriteAdded"),
                )
              }
              onToggleArchive={() =>
                void patchNote(
                  note,
                  { archived: !note.archived },
                  note.archived ? t("notes.unarchiveSuccess") : t("notes.archiveSuccess"),
                )
              }
              onDelete={() => setDeleteTarget(note)}
            />
          ))}
        </div>
      )}

      <NoteModal
        open={modalOpen}
        note={selected}
        onClose={closeModal}
        onSaved={() => {
          closeModal();
          refresh();
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
        title={t("notes.deleteTitle")}
        description={t("notes.deleteDesc")}
        loading={deleting}
      />
    </div>
  );
}

export default function NotesPage() {
  return (
    <Suspense fallback={<PageSkeleton rows={3} />}>
      <NotesView />
    </Suspense>
  );
}
