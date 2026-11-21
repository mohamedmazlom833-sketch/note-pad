"use client";

import { useEffect, useState } from "react";
import {
  ImagePlus,
  Loader2,
  Trash2,
} from "lucide-react";
import { useI18n } from "@/components/providers/I18nProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { useApiErrorToast } from "@/lib/client/errors";
import { apiFetch, ApiClientError, jsonRequest } from "@/lib/client/api";
import type { Attachment, Note } from "@/lib/types";
import { cn, formatBytes, stripHtml } from "@/lib/utils";
import { Modal } from "@/components/ui/Modal";
import { Button, IconButton } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { Switch } from "@/components/ui/Field";
import { TagChip } from "@/components/ui/Badge";
import { FormAlert } from "@/components/ui/FormAlert";
import { RichTextEditor } from "@/components/editor/RichTextEditor";

export function NoteModal({
  open,
  note,
  onClose,
  onSaved,
}: {
  open: boolean;
  note: Note | null;
  onClose: () => void;
  onSaved: (note: Note) => void;
}) {
  const { t } = useI18n();
  const toast = useToast();
  const showError = useApiErrorToast();

  const [title, setTitle] = useState("");
  const [contentHtml, setContentHtml] = useState("");
  const [category, setCategory] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [pinned, setPinned] = useState(false);
  const [favorite, setFavorite] = useState(false);
  const [images, setImages] = useState<Attachment[]>([]);
  const [savedNoteId, setSavedNoteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [formError, setFormError] = useState("");
  const [fieldError, setFieldError] = useState("");

  useEffect(() => {
    if (!open) return;
    setTitle(note?.title ?? "");
    setContentHtml(note?.contentHtml ?? "");
    setCategory(note?.category ?? "");
    setTags(note?.tags ?? []);
    setTagInput("");
    setPinned(note?.pinned ?? false);
    setFavorite(note?.favorite ?? false);
    setImages(note?.attachments ?? []);
    setSavedNoteId(note?.id ?? null);
    setFormError("");
    setFieldError("");
    setDirty(false);
  }, [open, note]);

  const addTag = (raw?: string) => {
    const candidate = (raw ?? tagInput).trim().replace(/^#/, "");
    if (!candidate) return;
    setTags((current) => {
      if (current.some((tag) => tag.toLowerCase() === candidate.toLowerCase())) return current;
      return [...current, candidate.slice(0, 30)].slice(0, 25);
    });
    setTagInput("");
    setDirty(true);
  };

  const handleTagKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addTag();
    } else if (event.key === "Backspace" && !tagInput && tags.length > 0) {
      setTags((current) => current.slice(0, -1));
      setDirty(true);
    }
  };

  const close = () => {
    if (dirty && !window.confirm(t("notes.unsavedConfirm"))) return;
    onClose();
  };

  const save = async () => {
    setFormError("");
    setFieldError("");
    if (!title.trim() && !stripHtml(contentHtml).trim()) {
      setFormError(t("notes.noContentWarning"));
      return;
    }
    if (!title.trim()) {
      setFieldError(t("notes.noContentWarning"));
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        contentHtml,
        category: category.trim(),
        tags,
        pinned,
        favorite,
        archived: note?.archived ?? false,
      };
      const response = savedNoteId
        ? await apiFetch<{ note: Note }>(`/api/notes/${savedNoteId}`, {
            method: "PATCH",
            ...jsonRequest(payload),
          })
        : await apiFetch<{ note: Note }>("/api/notes", {
            method: "POST",
            ...jsonRequest(payload),
          });
      toast.success(note ? t("notes.noteSaved") : t("notes.noteCreated"));
      setDirty(false);
      onSaved(response.note);
    } catch (caught) {
      if (caught instanceof ApiClientError) {
        setFormError(caught.message);
        if (caught.fields?.title) setFieldError(caught.fields.title);
      } else {
        setFormError(t("common.errorDesc"));
      }
    } finally {
      setSaving(false);
    }
  };

  const uploadImage = async (file: File): Promise<string | null> => {
    if (!savedNoteId) return null;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("noteId", savedNoteId);
      formData.append("file", file);
      const response = await apiFetch<{ attachment: Attachment }>("/api/attachments", {
        method: "POST",
        body: formData,
      });
      setImages((current) => [...current, response.attachment]);
      toast.success(t("notes.imageUploaded"));
      return response.attachment.url;
    } catch (caught) {
      showError(caught);
      return null;
    } finally {
      setUploading(false);
    }
  };

  const removeImage = async (attachment: Attachment) => {
    if (!window.confirm(t("notes.removeImage") + "?")) return;
    try {
      await apiFetch(`/api/attachments/${attachment.id}`, { method: "DELETE" });
      setImages((current) => current.filter((image) => image.id !== attachment.id));
    } catch (caught) {
      showError(caught);
    }
  };

  const uploadDisabled = !savedNoteId || uploading;

  return (
    <Modal
      open={open}
      onClose={close}
      title={note ? t("notes.edit") : t("notes.new")}
      description={t("common.private")}
      size="editor"
      closeDisabled={saving}
      footer={
        <>
          <Button variant="ghost" onClick={close} disabled={saving}>
            {t("common.cancel")}
          </Button>
          <Button onClick={() => void save()} loading={saving}>
            {saving ? t("common.saving") : note ? t("notes.saveNote") : t("notes.createNote")}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        {formError ? <FormAlert>{formError}</FormAlert> : null}

        <Input
          label={t("notes.formTitle")}
          placeholder={t("notes.formTitlePlaceholder")}
          value={title}
          onChange={(event) => {
            setTitle(event.target.value);
            setDirty(true);
          }}
          error={fieldError}
          maxLength={200}
          className="h-12 font-display text-lg"
          autoFocus
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label={t("common.category")}
            placeholder={t("notes.categoryPlaceholder")}
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);
              setDirty(true);
            }}
            maxLength={60}
          />
          <div className="space-y-3 rounded-xl border border-line-soft bg-black/15 p-3">
            <Switch
              checked={pinned}
              onChange={(value) => {
                setPinned(value);
                setDirty(true);
              }}
              label={t("notes.pinLabel")}
              description={t("notes.pinHint")}
            />
            <div className="hairline pt-3">
              <Switch
                checked={favorite}
                onChange={(value) => {
                  setFavorite(value);
                  setDirty(true);
                }}
                label={t("notes.favoriteLabel")}
              />
            </div>
          </div>
        </div>

        <div>
          <p className="mb-2 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-mist">
            {t("notes.tagsLabel")}
          </p>
          <div className="surface-input flex min-h-11 flex-wrap items-center gap-1.5 px-2.5 py-2">
            {tags.map((tag) => (
              <TagChip
                key={tag}
                onRemove={() => {
                  setTags((current) => current.filter((item) => item !== tag));
                  setDirty(true);
                }}
                removeLabel={t("common.remove")}
              >
                {tag}
              </TagChip>
            ))}
            <input
              value={tagInput}
              onChange={(event) => setTagInput(event.target.value)}
              onKeyDown={handleTagKeyDown}
              onBlur={() => addTag()}
              placeholder={tags.length === 0 ? t("notes.tagsPlaceholder") : ""}
              aria-label={t("notes.tagsLabel")}
              className="h-6 min-w-28 flex-1 bg-transparent text-xs text-ivory outline-none placeholder:text-faint/60"
              maxLength={30}
            />
          </div>
        </div>

        <div>
          <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.14em] text-mist">
            {t("notes.content")}
          </p>
          <RichTextEditor
            value={contentHtml}
            onChange={(html) => {
              setContentHtml(html);
              setDirty(true);
            }}
            placeholder={t("notes.contentPlaceholder")}
            onImageUpload={savedNoteId ? uploadImage : undefined}
            imageUploadDisabled={uploadDisabled}
            ariaLabel={t("notes.contentPlaceholder")}
          />
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-mist">
              {t("notes.attachments")}
            </p>
            <label
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-lg border border-line-soft px-2.5 text-[10px] transition-colors",
                uploadDisabled
                  ? "cursor-not-allowed text-faint/60"
                  : "cursor-pointer text-mist hover:border-gold/30 hover:text-gold-light",
              )}
            >
              {uploading ? <Loader2 className="size-3 animate-spin" /> : <ImagePlus className="size-3" />}
              {uploading ? t("notes.uploading") : t("notes.addImage")}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                disabled={uploadDisabled}
                onChange={async (event) => {
                  const file = event.target.files?.[0];
                  if (file && savedNoteId) {
                    await uploadImage(file);
                  }
                  event.target.value = "";
                }}
              />
            </label>
          </div>
          {!savedNoteId ? (
            <p className="rounded-lg border border-dashed border-line-soft px-3 py-2 text-[10px] text-faint">
              {t("notes.imageUnavailable")}
            </p>
          ) : images.length === 0 ? (
            <p className="rounded-lg border border-dashed border-line-soft px-3 py-3 text-[10px] text-faint">
              {t("notes.imageHint")}
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {images.map((image) => (
                <div key={image.id} className="group relative overflow-hidden rounded-lg border border-line-soft">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={image.url}
                    alt={image.filename}
                    className="h-24 w-full object-cover"
                    loading="lazy"
                  />
                  <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-black/70 px-2 py-1 backdrop-blur">
                    <span className="truncate text-[8px] text-mist">{formatBytes(image.sizeBytes)}</span>
                    <IconButton
                      label={t("notes.removeImage")}
                      onClick={() => void removeImage(image)}
                      className="size-6 text-danger hover:bg-danger/15"
                    >
                      <Trash2 className="size-3" />
                    </IconButton>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
