"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  ExternalLink,
  KeyRound,
  Lock,
  LockKeyhole,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  Unlock,
} from "lucide-react";
import { useI18n } from "@/components/providers/I18nProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { useApiErrorToast } from "@/lib/client/errors";
import { useApiQuery, useDebouncedValue } from "@/lib/client/hooks";
import { apiFetch, ApiClientError, jsonRequest } from "@/lib/client/api";
import type { VaultEntry } from "@/lib/types";
import { cn, relativeTime, safeHttpUrl } from "@/lib/utils";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button, IconButton } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterTabs } from "@/components/ui/FilterTabs";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { Modal } from "@/components/ui/Modal";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { FormAlert } from "@/components/ui/FormAlert";
import { VaultEntryModal } from "@/components/vault/VaultEntryModal";
import { ErrorState } from "@/components/common/ErrorState";

type VaultStatus = {
  configured: boolean;
  unlocked: boolean;
  expiresAt: string | null;
};

type VaultPayload = { entries: VaultEntry[]; status: VaultStatus };
type SecretPayload = { password: string; notes: string };

function displayHost(url: string): string {
  const safe = safeHttpUrl(url);
  if (!safe) return url;
  try {
    return new URL(safe).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function VaultSetup({ onConfigured }: { onConfigured: () => void }) {
  const { t } = useI18n();
  const toast = useToast();
  const showError = useApiErrorToast();
  const [masterPassword, setMasterPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [masterError, setMasterError] = useState("");
  const [confirmError, setConfirmError] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError("");
    setMasterError("");
    setConfirmError("");
    if (masterPassword.length < 10) {
      setMasterError(t("vault.masterPasswordHint"));
      return;
    }
    if (masterPassword !== confirmPassword) {
      setConfirmError(t("vault.masterMismatch"));
      return;
    }
    setSaving(true);
    try {
      await apiFetch("/api/vault/setup", {
        method: "POST",
        ...jsonRequest({ masterPassword }),
      });
      toast.success(t("vault.created"));
      setMasterPassword("");
      setConfirmPassword("");
      onConfigured();
    } catch (caught) {
      if (caught instanceof ApiClientError) {
        setFormError(caught.message);
        if (caught.fields?.masterPassword) setMasterError(caught.fields.masterPassword);
      } else {
        showError(caught);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={(event) => void submit(event)} className="mx-auto max-w-xl">
      <div className="panel overflow-hidden">
        <div className="border-b border-line-soft bg-gradient-to-b from-gold/[0.07] to-transparent px-6 py-7 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full border border-gold/25 bg-gold/[0.08] text-gold-light shadow-[0_0_40px_-12px_rgba(201,162,74,0.6)]">
            <ShieldCheck className="size-6" />
          </div>
          <h2 className="mt-4 font-display text-2xl text-ivory">{t("vault.setupTitle")}</h2>
          <p className="mx-auto mt-2 max-w-sm text-[11.5px] leading-relaxed text-mist">
            {t("vault.setupDesc")}
          </p>
        </div>
        <div className="space-y-4 px-6 py-6">
          {formError ? <FormAlert>{formError}</FormAlert> : null}
          <PasswordInput
            label={t("vault.masterPassword")}
            hint={t("vault.masterPasswordHint")}
            value={masterPassword}
            onChange={(event) => setMasterPassword(event.target.value)}
            error={masterError}
            autoComplete="new-password"
            maxLength={128}
            required
          />
          <PasswordInput
            label={t("vault.confirmMasterPassword")}
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            error={confirmError}
            autoComplete="new-password"
            maxLength={128}
            required
          />
          <Button type="submit" className="w-full" size="lg" loading={saving} icon={<LockKeyhole className="size-4" />}>
            {saving ? t("vault.creating") : t("vault.create")}
          </Button>
          <div className="grid gap-2 pt-1 text-[10px] text-faint sm:grid-cols-2">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="size-3 text-gold/70" aria-hidden />
              {t("vault.neverStored")}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="size-3 text-gold/70" aria-hidden />
              {t("vault.encrypted")}
            </span>
          </div>
        </div>
      </div>
    </form>
  );
}

function VaultUnlock({
  onUnlocked,
  onReset,
}: {
  onUnlocked: () => void;
  onReset: () => void;
}) {
  const { t } = useI18n();
  const toast = useToast();
  const showError = useApiErrorToast();
  const [masterPassword, setMasterPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError("");
    if (!masterPassword) {
      setFormError(t("vault.masterRequired"));
      return;
    }
    setSaving(true);
    try {
      await apiFetch("/api/vault/unlock", {
        method: "POST",
        ...jsonRequest({ masterPassword }),
      });
      setMasterPassword("");
      toast.success(t("vault.unlocked"));
      onUnlocked();
    } catch (caught) {
      if (caught instanceof ApiClientError) {
        setFormError(caught.code === "invalid_master_password" ? t("vault.incorrectMaster") : caught.message);
      } else {
        showError(caught);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={(event) => void submit(event)} className="mx-auto max-w-md">
      <div className="panel p-6 text-center sm:p-8">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full border border-gold/25 bg-gold/[0.08] text-gold-light">
          <Lock className="size-6" />
        </div>
        <h2 className="mt-4 font-display text-2xl text-ivory">{t("vault.unlockTitle")}</h2>
        <p className="mx-auto mt-2 max-w-sm text-[11.5px] leading-relaxed text-mist">
          {t("vault.unlockDesc")}
        </p>
        <div className="mt-5 space-y-3 text-start">
          {formError ? <FormAlert>{formError}</FormAlert> : null}
          <PasswordInput
            label={t("vault.masterPassword")}
            value={masterPassword}
            onChange={(event) => setMasterPassword(event.target.value)}
            autoComplete="current-password"
            maxLength={128}
            autoFocus
            required
          />
          <Button type="submit" className="w-full" size="lg" loading={saving} icon={<Unlock className="size-4" />}>
            {saving ? t("vault.unlocking") : t("vault.unlock")}
          </Button>
        </div>
        <p className="mt-4 text-[10px] text-faint">{t("vault.autoLock")}</p>
        <button
          type="button"
          onClick={onReset}
          className="mt-4 text-[10px] text-faint underline-offset-4 transition-colors hover:text-danger hover:underline"
        >
          {t("vault.reset")}
        </button>
      </div>
    </form>
  );
}

function VaultCard({
  entry,
  revealed,
  busy,
  onReveal,
  onHide,
  onCopyPassword,
  onCopyUsername,
  onEdit,
  onDelete,
  onFavorite,
  onOpenWebsite,
}: {
  entry: VaultEntry;
  revealed: SecretPayload | null;
  busy: boolean;
  onReveal: () => void;
  onHide: () => void;
  onCopyPassword: () => void;
  onCopyUsername: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onFavorite: () => void;
  onOpenWebsite: () => void;
}) {
  const { t, locale } = useI18n();
  const website = safeHttpUrl(entry.url);

  return (
    <article className="panel panel-hover animate-fade-up relative flex flex-col overflow-hidden p-5">
      <div className="flex items-start gap-3">
        <span className="icon-well size-10 shrink-0 rounded-xl text-gold-light">
          <KeyRound className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-display text-[1.2rem] leading-snug text-ivory">
            {entry.title}
          </h2>
          {entry.username ? (
            <div className="mt-1 flex items-center gap-1.5">
              <p className="truncate text-[11px] text-mist">{entry.username}</p>
              <button
                type="button"
                onClick={onCopyUsername}
                aria-label={t("vault.copyUsername")}
                title={t("vault.copyUsername")}
                className="shrink-0 text-faint transition-colors hover:text-gold-light"
              >
                <Copy className="size-3" />
              </button>
            </div>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <IconButton
            label={entry.favorite ? t("common.favoriteRemove") : t("common.favoriteAdd")}
            aria-pressed={entry.favorite}
            onClick={onFavorite}
            className={cn("size-7", entry.favorite ? "text-gold-light" : "text-faint")}
          >
            <Star className={cn("size-3.5", entry.favorite && "fill-current")} />
          </IconButton>
          {website ? (
            <IconButton
              label={t("vault.openWebsite")}
              onClick={onOpenWebsite}
              className="size-7"
            >
              <ExternalLink className="size-3.5" />
            </IconButton>
          ) : null}
        </div>
      </div>

      {website ? (
        <p className="mt-3 truncate text-[10px] text-faint">
          <span className="text-gold/60">↗</span> {displayHost(entry.url)}
        </p>
      ) : null}

      <div className="mt-4 flex items-center gap-2 rounded-xl border border-line-soft bg-black/20 px-3 py-2.5">
        <Lock className="size-3.5 shrink-0 text-faint" aria-hidden />
        <span
          className={cn(
            "min-w-0 flex-1 truncate text-xs",
            revealed ? "font-mono text-gold-light" : "tracking-[0.24em] text-mist",
          )}
        >
          {revealed ? revealed.password : "••••••••••••"}
        </span>
        {busy ? (
          <RefreshCw className="size-3.5 animate-spin text-faint" aria-hidden />
        ) : (
          <>
            <IconButton
              label={revealed ? t("vault.hide") : t("vault.reveal")}
              onClick={revealed ? onHide : onReveal}
              className="size-7"
            >
              {revealed ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
            </IconButton>
            <IconButton
              label={t("vault.copyPassword")}
              onClick={onCopyPassword}
              className="size-7"
            >
              <Copy className="size-3.5" />
            </IconButton>
          </>
        )}
      </div>

      {revealed ? (
        <div className="mt-2 rounded-xl border border-gold/15 bg-gold/[0.035] px-3 py-2.5">
          <p className="text-[9px] uppercase tracking-[0.14em] text-gold/70">{t("vault.notes")}</p>
          <p className="mt-1 whitespace-pre-wrap break-words text-[11px] leading-relaxed text-mist">
            {revealed.notes || "—"}
          </p>
          <p className="mt-1.5 text-[9px] italic text-faint">{t("vault.hideAfter")}</p>
        </div>
      ) : null}

      <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-line-soft pt-4">
        {entry.category ? <Badge variant="neutral">{entry.category}</Badge> : null}
        <span className="text-[9px] text-faint">{relativeTime(entry.updatedAt, locale)}</span>
        <div className="ms-auto flex items-center gap-1">
          <IconButton label={t("common.edit")} onClick={onEdit} className="size-7">
            <Pencil className="size-3.5" />
          </IconButton>
          <IconButton
            label={t("common.delete")}
            onClick={onDelete}
            className="size-7 text-faint hover:text-danger"
          >
            <Trash2 className="size-3.5" />
          </IconButton>
        </div>
      </div>
    </article>
  );
}

function VaultResetModal({
  open,
  onClose,
  onReset,
}: {
  open: boolean;
  onClose: () => void;
  onReset: () => void;
}) {
  const { t } = useI18n();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (!open) return;
    setSaving(false);
    setFormError("");
  }, [open]);

  const submit = async () => {
    setFormError("");
    setSaving(true);
    try {
      await apiFetch("/api/vault/reset", {
        method: "POST",
        ...jsonRequest({ confirm: true }),
      });
      toast.success(t("vault.resetDone"));
      onReset();
    } catch (caught) {
      if (caught instanceof ApiClientError) setFormError(caught.message);
      else setFormError(t("common.errorDesc"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t("vault.resetTitle")}
      size="sm"
      closeDisabled={saving}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            {t("common.cancel")}
          </Button>
          <Button variant="danger" onClick={() => void submit()} loading={saving}>
            {t("vault.resetAction")}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <FormAlert variant="info">{t("vault.resetDesc")}</FormAlert>
        <p className="text-xs leading-relaxed text-mist">{t("vault.resetConfirm")}</p>
        {formError ? <FormAlert>{formError}</FormAlert> : null}
      </div>
    </Modal>
  );
}

function VaultView() {
  const { t } = useI18n();
  const toast = useToast();
  const showError = useApiErrorToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const openId = searchParams.get("open");

  const { data, loading, error, refresh, setData } = useApiQuery<VaultPayload>(
    "/api/vault/entries",
  );
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 200);
  const [revealedId, setRevealedId] = useState<string | null>(null);
  const [revealedSecret, setRevealedSecret] = useState<SecretPayload | null>(null);
  const [secretBusyId, setSecretBusyId] = useState<string | null>(null);
  const [favoritingId, setFavoritingId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<VaultEntry | null>(null);
  const [editingSecret, setEditingSecret] = useState<SecretPayload | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<VaultEntry | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [locking, setLocking] = useState(false);
  const [pendingOpenId, setPendingOpenId] = useState<string | null>(null);

  const status = data?.status;
  const entries = data?.entries ?? [];

  useEffect(() => {
    if (!openId) return;
    setPendingOpenId(openId);
    router.replace("/vault");
  }, [openId, router]);

  const fetchSecret = async (entryId: string): Promise<SecretPayload> => {
    return apiFetch<SecretPayload>(`/api/vault/entries/${entryId}/secret`);
  };

  const beginEdit = async (entry: VaultEntry) => {
    setSecretBusyId(entry.id);
    try {
      const secret = await fetchSecret(entry.id);
      setEditing(entry);
      setEditingSecret(secret);
      setModalOpen(true);
    } catch (caught) {
      showError(caught);
      if (caught instanceof ApiClientError && caught.code === "vault_locked") refresh();
    } finally {
      setSecretBusyId(null);
    }
  };

  useEffect(() => {
    if (!pendingOpenId || !data?.status.unlocked) return;
    const entry = data.entries.find((item) => item.id === pendingOpenId);
    setPendingOpenId(null);
    if (!entry) return;
    let active = true;
    setSecretBusyId(entry.id);
    fetchSecret(entry.id)
      .then((secret) => {
        if (!active) return;
        setEditing(entry);
        setEditingSecret(secret);
        setModalOpen(true);
      })
      .catch((caught) => {
        if (active) showError(caught);
      })
      .finally(() => {
        if (active) setSecretBusyId(null);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingOpenId, data]);

  useEffect(() => {
    if (!status?.configured || !status.unlocked) return;
    const timer = window.setInterval(() => {
      apiFetch<{ status: VaultStatus }>("/api/vault/status")
        .then((response) => {
          setData((current) => (current ? { ...current, status: response.status } : current));
          if (!response.status.unlocked) {
            setRevealedId(null);
            setRevealedSecret(null);
            setModalOpen(false);
            setEditing(null);
            toast.info(t("vault.lockedNotice"));
          }
        })
        .catch(() => {
          // The next user action will surface any vault status issue.
        });
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [status?.configured, status?.unlocked, setData, t, toast]);

  const hideSecret = () => {
    setRevealedId(null);
    setRevealedSecret(null);
  };

  const reveal = async (entry: VaultEntry) => {
    setSecretBusyId(entry.id);
    try {
      const secret = await fetchSecret(entry.id);
      setRevealedId(entry.id);
      setRevealedSecret(secret);
    } catch (caught) {
      showError(caught);
      if (caught instanceof ApiClientError && caught.code === "vault_locked") refresh();
    } finally {
      setSecretBusyId(null);
    }
  };

  const copyValue = async (value: string, clearAfter = false) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(t("vault.copied"), clearAfter ? t("vault.copiedDesc") : undefined);
      if (clearAfter) {
        window.setTimeout(() => {
          void navigator.clipboard.writeText("").catch(() => undefined);
        }, 30_000);
      }
    } catch {
      toast.error(t("vault.clipboardFailed"));
    }
  };

  const copyPassword = async (entry: VaultEntry) => {
    let secret: SecretPayload;
    if (revealedId === entry.id && revealedSecret) {
      secret = revealedSecret;
    } else {
      setSecretBusyId(entry.id);
      try {
        secret = await fetchSecret(entry.id);
      } catch (caught) {
        showError(caught);
        return;
      } finally {
        setSecretBusyId(null);
      }
    }
    await copyValue(secret.password, true);
  };

  const toggleFavorite = async (entry: VaultEntry) => {
    setFavoritingId(entry.id);
    try {
      const response = await apiFetch<{ entry: VaultEntry }>(`/api/vault/entries/${entry.id}`, {
        method: "PATCH",
        ...jsonRequest({ favorite: !entry.favorite }),
      });
      setData((current) =>
        current
          ? {
              ...current,
              entries: current.entries.map((item) =>
                item.id === response.entry.id ? response.entry : item,
              ),
            }
          : current,
      );
    } catch (caught) {
      showError(caught);
    } finally {
      setFavoritingId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/vault/entries/${deleteTarget.id}`, { method: "DELETE" });
      toast.success(t("vault.deletedEntry"));
      setData((current) =>
        current
          ? { ...current, entries: current.entries.filter((entry) => entry.id !== deleteTarget.id) }
          : current,
      );
      if (revealedId === deleteTarget.id) hideSecret();
      setDeleteTarget(null);
    } catch (caught) {
      showError(caught);
    } finally {
      setDeleting(false);
    }
  };

  const lockNow = async () => {
    setLocking(true);
    try {
      const response = await apiFetch<{ status: VaultStatus }>("/api/vault/lock", {
        method: "POST",
      });
      setData((current) => (current ? { ...current, status: response.status } : current));
      hideSecret();
      setModalOpen(false);
      setEditing(null);
      setEditingSecret(null);
      toast.info(t("vault.lockedNotice"));
    } catch (caught) {
      showError(caught);
    } finally {
      setLocking(false);
    }
  };

  const filteredEntries = useMemo(() => {
    let list = entries;
    if (tab === "favorites") list = list.filter((entry) => entry.favorite);
    const term = debouncedSearch.trim().toLowerCase();
    if (term) {
      list = list.filter((entry) =>
        [entry.title, entry.username, entry.url, entry.category]
          .join(" ")
          .toLowerCase()
          .includes(term),
      );
    }
    return list;
  }, [entries, tab, debouncedSearch]);

  if (loading && !data) return <PageSkeleton rows={2} />;
  if (error && !data) return <ErrorState error={error} onRetry={refresh} />;

  const header = (
    <PageHeader
      eyebrow={t("nav.vault")}
      title={t("vault.title")}
      subtitle={t("vault.subtitle")}
      icon={<KeyRound className="size-5" />}
      actions={
        status?.unlocked ? (
          <>
            <Badge variant="success" icon={<Unlock className="size-3" />}>
              {t("vault.unlocked")}
            </Badge>
            <Button
              variant="secondary"
              onClick={() => void lockNow()}
              loading={locking}
              icon={<Lock className="size-4" />}
            >
              {t("vault.lockNow")}
            </Button>
            <Button
              onClick={() => {
                setEditing(null);
                setEditingSecret(null);
                setModalOpen(true);
              }}
              icon={<Plus className="size-4" />}
            >
              {t("vault.newEntry")}
            </Button>
          </>
        ) : undefined
      }
    />
  );

  if (!status?.configured) {
    return (
      <div className="space-y-6">
        {header}
        <VaultSetup onConfigured={refresh} />
      </div>
    );
  }

  if (!status.unlocked) {
    return (
      <div className="space-y-6">
        {header}
        <VaultUnlock onUnlocked={refresh} onReset={() => setResetOpen(true)} />
        <VaultResetModal
          open={resetOpen}
          onClose={() => setResetOpen(false)}
          onReset={() => {
            setResetOpen(false);
            refresh();
          }}
        />
      </div>
    );
  }

  const favoritesCount = entries.filter((entry) => entry.favorite).length;

  return (
    <div className="space-y-6">
      {header}

      <section className="panel flex flex-col gap-4 p-4 sm:p-5 xl:flex-row xl:items-center xl:justify-between">
        <FilterTabs
          value={tab}
          onChange={setTab}
          ariaLabel={t("vault.title")}
          options={[
            { value: "all", label: t("vault.allEntries"), count: entries.length },
            { value: "favorites", label: t("vault.favorites"), count: favoritesCount },
          ]}
        />
        <div className="relative xl:w-72">
          <Search
            className="pointer-events-none absolute inset-y-0 start-3 my-auto size-3.5 text-faint"
            aria-hidden
          />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t("vault.searchPlaceholder")}
            aria-label={t("common.search")}
            className="surface-input h-9 ps-9 pe-3 text-xs"
          />
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gold/10 bg-gold/[0.025] px-4 py-3 text-[10px] text-faint">
        <span className="inline-flex items-center gap-2">
          <ShieldCheck className="size-3.5 text-gold/70" aria-hidden />
          {t("vault.autoLock")}
        </span>
        <span className="inline-flex items-center gap-2">
          <LockKeyhole className="size-3.5 text-gold/70" aria-hidden />
          {t("vault.encrypted")} · AES-256-GCM
        </span>
      </div>

      {filteredEntries.length === 0 ? (
        <EmptyState
          icon={<KeyRound className="size-5" />}
          title={
            debouncedSearch.trim() || tab !== "all"
              ? t("vault.emptyFilteredTitle")
              : t("vault.emptyTitle")
          }
          description={
            debouncedSearch.trim() || tab !== "all"
              ? t("vault.emptyFilteredDesc")
              : t("vault.emptyDesc")
          }
          action={
            <Button
              onClick={() => {
                setEditing(null);
                setEditingSecret(null);
                setModalOpen(true);
              }}
              icon={<Plus className="size-4" />}
            >
              {t("vault.createFirst")}
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filteredEntries.map((entry) => (
            <VaultCard
              key={entry.id}
              entry={entry}
              revealed={revealedId === entry.id ? revealedSecret : null}
              busy={secretBusyId === entry.id || favoritingId === entry.id}
              onReveal={() => void reveal(entry)}
              onHide={hideSecret}
              onCopyPassword={() => void copyPassword(entry)}
              onCopyUsername={() => void copyValue(entry.username)}
              onEdit={() => void beginEdit(entry)}
              onDelete={() => setDeleteTarget(entry)}
              onFavorite={() => void toggleFavorite(entry)}
              onOpenWebsite={() => {
                const url = safeHttpUrl(entry.url);
                if (url) window.open(url, "_blank", "noopener,noreferrer");
              }}
            />
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft pt-4">
        <p className="max-w-xl text-[10px] leading-relaxed text-faint">{t("vault.securityDesc")}</p>
        <Button variant="ghost" size="sm" onClick={() => setResetOpen(true)} icon={<RefreshCw className="size-3.5" />}>
          {t("vault.reset")}
        </Button>
      </div>

      <VaultEntryModal
        open={modalOpen}
        entry={editing}
        initialSecret={editingSecret}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
          setEditingSecret(null);
        }}
        onSaved={(entry) => {
          setData((current) => {
            if (!current) return current;
            const exists = current.entries.some((item) => item.id === entry.id);
            return {
              ...current,
              entries: exists
                ? current.entries.map((item) => (item.id === entry.id ? entry : item))
                : [entry, ...current.entries],
            };
          });
          setModalOpen(false);
          setEditing(null);
          setEditingSecret(null);
        }}
      />

      <VaultResetModal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onReset={() => {
          setResetOpen(false);
          hideSecret();
          setModalOpen(false);
          setEditing(null);
          refresh();
        }}
      />

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={t("vault.deleteTitle")}
        size="sm"
        closeDisabled={deleting}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              {t("common.cancel")}
            </Button>
            <Button variant="danger" onClick={() => void confirmDelete()} loading={deleting}>
              {t("common.delete")}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-mist">{t("vault.deleteDesc")}</p>
      </Modal>
    </div>
  );
}

export default function VaultPage() {
  return (
    <Suspense fallback={<PageSkeleton rows={2} />}>
      <VaultView />
    </Suspense>
  );
}
