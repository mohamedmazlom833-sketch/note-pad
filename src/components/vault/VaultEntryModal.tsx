"use client";

import { useEffect, useState } from "react";
import { Dices, KeyRound } from "lucide-react";
import { useI18n } from "@/components/providers/I18nProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { apiFetch, ApiClientError, jsonRequest } from "@/lib/client/api";
import type { VaultEntry } from "@/lib/types";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input, Textarea, Switch } from "@/components/ui/Field";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { FormAlert } from "@/components/ui/FormAlert";

const LOWERCASE = "abcdefghijkmnopqrstuvwxyz";
const UPPERCASE = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const DIGITS = "23456789";
const SYMBOLS = "!@#$%^&*()-_=+[]{};:,.?/";

function generatePassword(length = 20): string {
  const sets = [LOWERCASE, UPPERCASE, DIGITS, SYMBOLS];
  const all = sets.join("");
  const characters: string[] = [];
  const buffer = new Uint32Array(length);
  crypto.getRandomValues(buffer);
  sets.forEach((set, index) => {
    characters.push(set[buffer[index] % set.length]);
  });
  for (let index = sets.length; index < length; index += 1) {
    characters.push(all[buffer[index] % all.length]);
  }
  for (let index = characters.length - 1; index > 0; index -= 1) {
    const swap = buffer[index] % (index + 1);
    [characters[index], characters[swap]] = [characters[swap], characters[index]];
  }
  return characters.join("");
}

export function VaultEntryModal({
  open,
  entry,
  initialSecret,
  onClose,
  onSaved,
}: {
  open: boolean;
  entry: VaultEntry | null;
  initialSecret: { password: string; notes: string } | null;
  onClose: () => void;
  onSaved: (entry: VaultEntry) => void;
}) {
  const { t } = useI18n();
  const toast = useToast();

  const [title, setTitle] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [url, setUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [category, setCategory] = useState("");
  const [favorite, setFavorite] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [titleError, setTitleError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTitle(entry?.title ?? "");
    setUsername(entry?.username ?? "");
    setPassword(initialSecret?.password ?? "");
    setUrl(entry?.url ?? "");
    setNotes(initialSecret?.notes ?? "");
    setCategory(entry?.category ?? "");
    setFavorite(entry?.favorite ?? false);
    setSaving(false);
    setFormError("");
    setTitleError("");
    setPasswordError("");
    setDirty(false);
  }, [open, entry, initialSecret]);

  const close = () => {
    if (dirty && !window.confirm(t("notes.unsavedConfirm"))) return;
    onClose();
  };

  const save = async () => {
    setFormError("");
    setTitleError("");
    setPasswordError("");
    if (!title.trim()) {
      setTitleError(t("common.required"));
      return;
    }
    if (!password) {
      setPasswordError(t("common.required"));
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        username: username.trim(),
        password,
        url: url.trim(),
        notes,
        category: category.trim(),
        favorite,
      };
      const response = entry
        ? await apiFetch<{ entry: VaultEntry }>(`/api/vault/entries/${entry.id}`, {
            method: "PATCH",
            ...jsonRequest(payload),
          })
        : await apiFetch<{ entry: VaultEntry }>("/api/vault/entries", {
            method: "POST",
            ...jsonRequest(payload),
          });
      toast.success(entry ? t("vault.updatedEntry") : t("vault.createdEntry"));
      setDirty(false);
      setPassword("");
      setNotes("");
      onSaved(response.entry);
    } catch (caught) {
      if (caught instanceof ApiClientError) {
        setFormError(caught.message);
        if (caught.fields?.title) setTitleError(caught.fields.title);
        if (caught.fields?.password) setPasswordError(caught.fields.password);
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
      title={entry ? t("vault.editEntry") : t("vault.newEntry")}
      description={t("vault.securityDesc")}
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
            icon={<KeyRound className="size-4" />}
          >
            {saving ? t("common.saving") : t("vault.saveEntry")}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {formError ? <FormAlert>{formError}</FormAlert> : null}
        <Input
          label={t("vault.entryTitle")}
          placeholder={t("vault.entryTitlePlaceholder")}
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
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label={t("vault.username")}
            value={username}
            onChange={(event) => {
              setUsername(event.target.value);
              setDirty(true);
            }}
            maxLength={320}
            autoComplete="off"
          />
          <Input
            label={t("vault.website")}
            placeholder={t("vault.websitePlaceholder")}
            value={url}
            onChange={(event) => {
              setUrl(event.target.value);
              setDirty(true);
            }}
            maxLength={2000}
            autoComplete="off"
            inputMode="url"
          />
        </div>

        <div>
          <PasswordInput
            label={t("vault.password")}
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              setDirty(true);
            }}
            error={passwordError}
            maxLength={2000}
            autoComplete="new-password"
            required
            hint={t("vault.masterRequired")}
          />
          <div className="mt-2 flex justify-end">
            <Button
              type="button"
              size="sm"
              variant="outline"
              icon={<Dices className="size-3.5" />}
              onClick={() => {
                setPassword(generatePassword());
                setDirty(true);
              }}
            >
              {t("vault.generate")}
            </Button>
          </div>
        </div>

        <Textarea
          label={t("vault.notes")}
          placeholder={t("vault.notesPlaceholder")}
          value={notes}
          onChange={(event) => {
            setNotes(event.target.value);
            setDirty(true);
          }}
          rows={3}
          maxLength={20_000}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label={t("common.category")}
            placeholder={t("vault.categoryPlaceholder")}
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
      </div>
    </Modal>
  );
}
