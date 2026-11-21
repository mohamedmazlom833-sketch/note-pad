"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BellRing,
  Check,
  Database,
  Download,
  Globe2,
  Palette,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import { useI18n } from "@/components/providers/I18nProvider";
import { useCurrentUser } from "@/components/providers/UserProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { useApiErrorToast } from "@/lib/client/errors";
import { apiFetch, ApiClientError, downloadFile, jsonRequest } from "@/lib/client/api";
import type { Locale, Settings as SettingsType, User } from "@/lib/types";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Input, Select, Switch } from "@/components/ui/Field";
import { FormAlert } from "@/components/ui/FormAlert";

const WEEKDAYS = [
  "settings.weekdaySunday",
  "settings.weekdayMonday",
  "settings.weekdayTuesday",
  "settings.weekdayWednesday",
  "settings.weekdayThursday",
  "settings.weekdayFriday",
  "settings.weekdaySaturday",
] as const;

const REMINDER_OPTIONS = [0, 5, 10, 15, 30, 60, 120, 1440];

function SectionCard({
  icon,
  title,
  description,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="panel animate-fade-up overflow-hidden">
      <div className="border-b border-line-soft px-5 py-4 sm:px-6">
        <div className="flex items-start gap-3">
          <span className="icon-well size-9 shrink-0 rounded-xl">{icon}</span>
          <div className="min-w-0">
            <h2 className="font-display text-xl text-ivory">{title}</h2>
            {description ? (
              <p className="mt-1 text-[11px] leading-relaxed text-faint">{description}</p>
            ) : null}
          </div>
        </div>
      </div>
      <div className="px-5 py-5 sm:px-6">{children}</div>
    </section>
  );
}

type SettingsPayload = { user: User; settings: SettingsType };

export default function SettingsPage() {
  const { t, locale, setLocale, translateError } = useI18n();
  const { user, settings, setUser, setSettings } = useCurrentUser();
  const toast = useToast();
  const showError = useApiErrorToast();

  const [name, setName] = useState(user.name);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [nameError, setNameError] = useState("");

  const [weekStartsOn, setWeekStartsOn] = useState(settings.weekStartsOn);
  const [weekSaving, setWeekSaving] = useState(false);

  const [notificationsEnabled, setNotificationsEnabled] = useState(settings.notificationsEnabled);
  const [browserNotifications, setBrowserNotifications] = useState(settings.browserNotifications);
  const [reminderMinutes, setReminderMinutes] = useState(settings.reminderMinutes);
  const [preferencesSaving, setPreferencesSaving] = useState(false);
  const [preferencesError, setPreferencesError] = useState("");
  const [browserPermission, setBrowserPermission] = useState<
    NotificationPermission | "unsupported"
  >("default");

  const [exporting, setExporting] = useState(false);
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    setName(user.name);
  }, [user.name]);

  useEffect(() => {
    setWeekStartsOn(settings.weekStartsOn);
    setNotificationsEnabled(settings.notificationsEnabled);
    setBrowserNotifications(settings.browserNotifications);
    setReminderMinutes(settings.reminderMinutes);
  }, [settings]);

  useEffect(() => {
    if (typeof Notification === "undefined") {
      setBrowserPermission("unsupported");
      return;
    }
    setBrowserPermission(Notification.permission);
  }, []);

  const reminderChoices = useMemo(() => {
    const values = new Set(REMINDER_OPTIONS);
    values.add(settings.reminderMinutes);
    values.add(reminderMinutes);
    return [...values].sort((a, b) => a - b);
  }, [settings.reminderMinutes, reminderMinutes]);

  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    setProfileError("");
    setNameError("");
    if (!name.trim()) {
      setNameError(t("common.required"));
      return;
    }
    setProfileSaving(true);
    try {
      const response = await apiFetch<SettingsPayload>("/api/settings", {
        method: "PATCH",
        ...jsonRequest({ name: name.trim() }),
      });
      setUser(response.user);
      setSettings(response.settings);
      toast.success(t("settings.profileSaved"));
    } catch (caught) {
      if (caught instanceof ApiClientError) {
        setProfileError(translateError(caught.code, caught.message));
        if (caught.fields?.name) setNameError(caught.fields.name);
      } else {
        setProfileError(t("common.errorDesc"));
      }
    } finally {
      setProfileSaving(false);
    }
  };

  const chooseLocale = (next: Locale) => {
    if (next === locale) return;
    setLocale(next);
    setSettings({ ...settings, locale: next });
    toast.success(t("settings.preferencesSaved"));
  };

  const saveWeekStart = async () => {
    setWeekSaving(true);
    try {
      const response = await apiFetch<SettingsPayload>("/api/settings", {
        method: "PATCH",
        ...jsonRequest({ weekStartsOn }),
      });
      setSettings(response.settings);
      toast.success(t("settings.preferencesSaved"));
    } catch (caught) {
      showError(caught);
    } finally {
      setWeekSaving(false);
    }
  };

  const toggleBrowserNotifications = async (checked: boolean) => {
    setPreferencesError("");
    if (!checked) {
      setBrowserNotifications(false);
      return;
    }
    if (browserPermission === "unsupported") {
      toast.error(t("settings.browserUnsupported"));
      return;
    }
    if (browserPermission === "denied") {
      toast.error(t("settings.browserBlocked"));
      return;
    }
    if (browserPermission === "default") {
      try {
        const result = await Notification.requestPermission();
        setBrowserPermission(result);
        if (result !== "granted") {
          toast.error(t("settings.browserBlocked"));
          return;
        }
      } catch {
        toast.error(t("settings.browserUnsupported"));
        return;
      }
    }
    setBrowserNotifications(true);
  };

  const savePreferences = async () => {
    setPreferencesError("");
    setPreferencesSaving(true);
    try {
      const response = await apiFetch<SettingsPayload>("/api/settings", {
        method: "PATCH",
        ...jsonRequest({
          notificationsEnabled,
          browserNotifications,
          reminderMinutes,
        }),
      });
      setSettings(response.settings);
      toast.success(t("settings.preferencesSaved"));
    } catch (caught) {
      if (caught instanceof ApiClientError) {
        setPreferencesError(translateError(caught.code, caught.message));
      } else {
        setPreferencesError(t("common.errorDesc"));
      }
    } finally {
      setPreferencesSaving(false);
    }
  };

  const exportData = async () => {
    setExporting(true);
    try {
      await downloadFile("/api/export", "personal-notepad-backup.json");
      toast.success(t("settings.exportDone"));
    } catch (caught) {
      showError(caught);
    } finally {
      setExporting(false);
    }
  };

  const loadStarter = async () => {
    setSeeding(true);
    try {
      await apiFetch("/api/demo/seed", { method: "POST" });
      toast.success(t("settings.starterDone"));
    } catch (caught) {
      showError(caught);
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("nav.settings")}
        title={t("settings.title")}
        subtitle={t("settings.subtitle")}
        icon={<ShieldCheck className="size-5" />}
      />

      <div className="grid gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          <SectionCard
            icon={<UserRound className="size-4" />}
            title={t("settings.profile")}
            description={t("settings.profileDesc")}
          >
            <form onSubmit={(event) => void saveProfile(event)} className="space-y-4">
              {profileError ? <FormAlert>{profileError}</FormAlert> : null}
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label={t("settings.name")}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  error={nameError}
                  maxLength={80}
                  required
                />
                <div className="flex flex-col justify-center rounded-xl border border-line-soft bg-black/10 px-3.5 py-2.5">
                  <p className="text-[9px] uppercase tracking-[0.14em] text-faint">
                    {t("common.private")}
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-mist">
                    {t("common.localPrivacy")}
                  </p>
                </div>
              </div>
              <div className="flex justify-end">
                <Button type="submit" loading={profileSaving}>
                  {t("settings.saveProfile")}
                </Button>
              </div>
            </form>
          </SectionCard>

          <SectionCard
            icon={<Globe2 className="size-4" />}
            title={t("settings.language")}
            description={t("settings.languageDesc")}
          >
            <div className="space-y-5">
              <div>
                <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.14em] text-mist">
                  {t("settings.interfaceLanguage")}
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {(
                    [
                      { value: "en" as const, label: t("settings.english"), dir: "LTR" },
                      { value: "ar" as const, label: t("settings.arabic"), dir: "RTL" },
                    ] as const
                  ).map((option) => {
                    const active = locale === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => chooseLocale(option.value)}
                        aria-pressed={active}
                        className={cn(
                          "flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-start transition-all",
                          active
                            ? "border-gold/40 bg-gold/[0.07]"
                            : "border-line-soft bg-black/10 hover:border-gold/25 hover:bg-white/[0.025]",
                        )}
                      >
                        <span>
                          <span
                            className={cn(
                              "block text-sm",
                              active ? "text-ivory" : "text-mist",
                            )}
                          >
                            {option.label}
                          </span>
                          <span className="mt-0.5 block text-[9px] uppercase tracking-[0.14em] text-faint">
                            {option.dir}
                          </span>
                        </span>
                        {active ? (
                          <span className="flex size-5 items-center justify-center rounded-full border border-gold/40 bg-gold/15 text-gold-light">
                            <Check className="size-3" />
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-[10px] text-faint">{t("settings.languageNote")}</p>
              </div>

              <div className="hairline pt-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                  <Select
                    label={t("settings.weekStart")}
                    value={String(weekStartsOn)}
                    onChange={(event) => setWeekStartsOn(Number(event.target.value))}
                    hint={t("settings.weekStartDesc")}
                    containerClassName="flex-1"
                  >
                    {WEEKDAYS.map((key, index) => (
                      <option key={key} value={index}>
                        {t(key)}
                      </option>
                    ))}
                  </Select>
                  <Button
                    type="button"
                    variant="secondary"
                    loading={weekSaving}
                    onClick={() => void saveWeekStart()}
                    disabled={weekStartsOn === settings.weekStartsOn}
                  >
                    {t("common.save")}
                  </Button>
                </div>
              </div>
            </div>
          </SectionCard>

          <SectionCard
            icon={<BellRing className="size-4" />}
            title={t("settings.notifications")}
            description={t("settings.notificationsDesc")}
          >
            <div className="space-y-4">
              {preferencesError ? <FormAlert>{preferencesError}</FormAlert> : null}
              <div className="space-y-4 rounded-xl border border-line-soft bg-black/10 p-4">
                <Switch
                  checked={notificationsEnabled}
                  onChange={setNotificationsEnabled}
                  label={t("settings.inAppNotifications")}
                  description={t("settings.inAppDesc")}
                />
                <div className="h-px bg-line-soft" />
                <Switch
                  checked={browserNotifications}
                  onChange={(checked) => void toggleBrowserNotifications(checked)}
                  label={t("settings.browserNotifications")}
                  description={
                    browserPermission === "denied"
                      ? t("settings.browserBlocked")
                      : browserPermission === "unsupported"
                        ? t("settings.browserUnsupported")
                        : t("settings.browserDesc")
                  }
                  disabled={
                    browserPermission === "denied" || browserPermission === "unsupported"
                  }
                />
              </div>
              <Select
                label={t("settings.defaultReminder")}
                value={String(reminderMinutes)}
                onChange={(event) => setReminderMinutes(Number(event.target.value))}
                containerClassName="sm:max-w-xs"
              >
                {reminderChoices.map((minutes) => (
                  <option key={minutes} value={minutes}>
                    {minutes === 0
                      ? t("calendar.atTime")
                      : t("settings.minutesBefore", { count: minutes })}
                  </option>
                ))}
              </Select>
              <div className="flex justify-end">
                <Button
                  type="button"
                  loading={preferencesSaving}
                  onClick={() => void savePreferences()}
                >
                  {t("settings.savePreferences")}
                </Button>
              </div>
            </div>
          </SectionCard>

          <SectionCard
            icon={<Database className="size-4" />}
            title={t("settings.data")}
            description={t("settings.dataDesc")}
          >
            <div className="space-y-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[13px] text-ivory">{t("settings.exportTitle")}</p>
                  <p className="mt-1 max-w-xl text-[10.5px] leading-relaxed text-faint">
                    {t("settings.exportDesc")}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  loading={exporting}
                  onClick={() => void exportData()}
                  icon={<Download className="size-4" />}
                >
                  {exporting ? t("settings.exporting") : t("settings.export")}
                </Button>
              </div>
              <p className="rounded-lg border border-line-soft bg-black/10 px-3 py-2 text-[10px] leading-relaxed text-faint">
                {t("settings.backupNote")}
              </p>

              <div className="hairline flex flex-col gap-3 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[13px] text-ivory">{t("settings.starterTitle")}</p>
                  <p className="mt-1 max-w-xl text-[10.5px] leading-relaxed text-faint">
                    {t("settings.starterDesc")}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  loading={seeding}
                  onClick={() => void loadStarter()}
                  icon={<Sparkles className="size-4" />}
                >
                  {seeding ? t("settings.starterLoading") : t("settings.starterLoad")}
                </Button>
              </div>
            </div>
          </SectionCard>
        </div>

        <div className="space-y-5">
          <SectionCard
            icon={<Palette className="size-4" />}
            title={t("settings.appearance")}
            description={t("settings.appearanceDesc")}
          >
            <div className="rounded-xl border border-gold/20 bg-gradient-to-br from-[#1a160d] via-[#0f0e0a] to-[#090807] p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-display text-lg text-gold-light">{t("settings.themeLocked")}</p>
                  <p className="mt-1 text-[10px] text-faint">{t("settings.themeNote")}</p>
                </div>
                <span className="flex size-9 items-center justify-center rounded-full border border-gold/30 bg-gold/10 text-gold-light">
                  <Palette className="size-4" />
                </span>
              </div>
              <div className="mt-4 flex gap-1.5">
                {["#0b0a07", "#17140d", "#2b2415", "#c9a24a", "#f0dba5", "#f2ebdd"].map(
                  (color) => (
                    <span
                      key={color}
                      className="h-6 flex-1 rounded-md border border-white/10"
                      style={{ backgroundColor: color }}
                      title={color}
                    />
                  ),
                )}
              </div>
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
