"use client";

import { useEffect, useState } from "react";
import { Lightbulb } from "lucide-react";
import { useI18n } from "@/components/providers/I18nProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { apiFetch, ApiClientError, jsonRequest } from "@/lib/client/api";
import { useApiErrorToast } from "@/lib/client/errors";
import type { Idea } from "@/lib/types";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input, Switch, Textarea } from "@/components/ui/Field";
import { TagChip } from "@/components/ui/Badge";
import { FormAlert } from "@/components/ui/FormAlert";

export function IdeaModal({
  open,
  idea,
  onClose,
  onSaved,
}: {
  open: boolean;
  idea: Idea | null;
  onClose: () => void;
  onSaved: (idea: Idea) => void;
}) {
  const { t } = useI18n();
  const toast = useToast();
  const showError = useApiErrorToast();

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [favorite, setFavorite] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [titleError, setTitleError] = useState("");
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTitle(idea?.title ?? "");
    setContent(idea?.content ?? "");
    setCategory(idea?.category ?? "");
    setTags(idea?.tags ?? []);
    setTagInput("");
    setFavorite(idea?.favorite ?? false);
    setSaving(false);
    setFormError("");
    setTitleError("");
    setDirty(false);
  }, [open, idea]);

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
    if (dirty) {
      if (!window.confirm(t("notes.unsavedConfirm"))) return;
    }
    onClose();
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
        content: content.trim(),
        category: category.trim(),
        tags,
        favorite,
      };
      const response = idea
        ? await apiFetch<{ idea: Idea }>(`/api/ideas/${idea.id}`, {
            method: "PATCH",
            ...jsonRequest(payload),
          })
        : await apiFetch<{ idea: Idea }>("/api/ideas", {
            method: "POST",
            ...jsonRequest(payload),
          });
      toast.success(idea ? t("ideas.updated") : t("ideas.created"));
      setDirty(false);
      onSaved(response.idea);
    } catch (caught) {
      if (caught instanceof ApiClientError) {
        setFormError(caught.message);
        if (caught.fields?.title) setTitleError(caught.fields.title);
      } else {
        showError(caught);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title={idea ? t("ideas.edit") : t("ideas.new")}
      description={t("ideas.subtitle")}
      size="md"
      closeDisabled={saving}
      footer={
        <>
          <Button variant="ghost" onClick={close} disabled={saving}>
            {t("common.cancel")}
          </Button>
          <Button onClick={() => void save()} loading={saving} icon={<Lightbulb className="size-4" />}>
            {saving ? t("common.saving") : idea ? t("common.save") : t("common.create")}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {formError ? <FormAlert>{formError}</FormAlert> : null}
        <Input
          label={t("common.title")}
          placeholder={t("ideas.formTitlePlaceholder")}
          value={title}
          onChange={(event) => {
            setTitle(event.target.value);
            setDirty(true);
          }}
          error={titleError}
          maxLength={200}
          autoFocus
          required
        />
        <Textarea
          label={t("notes.content")}
          placeholder={t("ideas.contentPlaceholder")}
          value={content}
          onChange={(event) => {
            setContent(event.target.value);
            setDirty(true);
          }}
          rows={5}
          maxLength={20_000}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label={t("common.category")}
            placeholder={t("ideas.categoryPlaceholder")}
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);
              setDirty(true);
            }}
            maxLength={60}
          />
          <div className="rounded-xl border border-line-soft bg-black/15 p-3.5">
            <Switch
              checked={favorite}
              onChange={(checked) => {
                setFavorite(checked);
                setDirty(true);
              }}
              label={t("common.favorite")}
            />
          </div>
        </div>

        <div>
          <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.14em] text-mist">
            {t("common.tags")}
          </p>
          {tags.length > 0 ? (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {tags.map((tag) => (
                <TagChip
                  key={tag}
                  removeLabel={t("common.remove")}
                  onRemove={() => {
                    setTags((current) => current.filter((item) => item !== tag));
                    setDirty(true);
                  }}
                >
                  {tag}
                </TagChip>
              ))}
            </div>
          ) : null}
          <Input
            value={tagInput}
            onChange={(event) => setTagInput(event.target.value)}
            onKeyDown={handleTagKeyDown}
            onBlur={() => addTag()}
            placeholder={t("notes.tagsPlaceholder")}
            maxLength={30}
          />
        </div>
      </div>
    </Modal>
  );
}
