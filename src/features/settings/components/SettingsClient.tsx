"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Bell, Droplets, Globe, LogOut, Moon, Sun, Target } from "lucide-react";
import {
  ActionButton,
  EditorialHeader,
  EditorialInput,
  EditorialSelect,
  EditorialSurface,
  StatusBanner,
} from "@/components/ui/editorial-primitives";
import { FOCUS_RING_CLASS } from "@/components/ui/theme-constants";
import type { ThemeMode, UserSettingsDto } from "@/lib/contracts";
import {
  persistLocaleCookieClient,
  useLocale,
  type Locale,
} from "@/lib/i18n";
import { getSettingsMessages } from "@/lib/i18n/messages/settings";

type SettingsClientProps = {
  initialSettings: UserSettingsDto;
  user: {
    id: string;
    email: string;
    displayName: string;
    isDemo: boolean;
  };
};

const TIMEZONE_VALUES = [
  "Europe/Warsaw",
  "Europe/Berlin",
  "Europe/London",
  "UTC",
  "America/New_York",
] as const;

type ApiResponseShape =
  | { ok: true; data: { settings: UserSettingsDto } }
  | {
      ok: false;
      code: string;
      message: string;
      fieldErrors?: Record<string, string[]>;
    };

function syncDocumentTheme(theme: ThemeMode): void {
  if (typeof document !== "undefined") {
    document.documentElement.dataset.theme = theme;
  }
}

function syncDocumentLang(locale: Locale): void {
  if (typeof document !== "undefined") {
    document.documentElement.lang = locale;
  }
}

export function SettingsClient({ initialSettings, user }: SettingsClientProps) {
  const router = useRouter();
  const { setLocale } = useLocale();

  const [theme, setTheme] = useState<ThemeMode>(initialSettings.theme);
  const [selectedLocale, setSelectedLocale] = useState<Locale>(
    initialSettings.locale
  );
  const [targetSessionsPerWeek, setTargetSessionsPerWeek] = useState<number>(
    initialSettings.targetSessionsPerWeek
  );
  const [nutritionEnabled, setNutritionEnabled] = useState<boolean>(
    initialSettings.nutritionEnabled
  );
  const [waterGoalMl, setWaterGoalMl] = useState<string>(
    String(initialSettings.waterGoalMl)
  );
  const [proteinGoalG, setProteinGoalG] = useState<string>(
    String(initialSettings.proteinGoalG)
  );
  const [remindersEnabled, setRemindersEnabled] = useState<boolean>(
    initialSettings.remindersEnabled
  );
  const [quietHoursStart, setQuietHoursStart] = useState<string>(
    initialSettings.quietHoursStart
  );
  const [quietHoursEnd, setQuietHoursEnd] = useState<string>(
    initialSettings.quietHoursEnd
  );
  const [timezone, setTimezone] = useState<string>(initialSettings.timezone);

  const [isSaving, setIsSaving] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const t = getSettingsMessages(selectedLocale);

  async function persistSettings(
    payload: Record<string, unknown>,
    successMsg: string,
    fallbackLocale: Locale = selectedLocale
  ): Promise<boolean> {
    setErrorMessage(null);
    setStatusMessage(null);
    setIsSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = (await res.json()) as ApiResponseShape;
      if (!res.ok || !body.ok) {
        const failure = body as Extract<ApiResponseShape, { ok: false }>;
        const firstFieldErr = failure.fieldErrors
          ? Object.values(failure.fieldErrors)[0]?.[0]
          : undefined;
        setErrorMessage(
          firstFieldErr ??
            failure.message ??
            getSettingsMessages(fallbackLocale).status.saveFailed
        );
        return false;
      }
      setStatusMessage(successMsg);
      router.refresh();
      return true;
    } catch {
      setErrorMessage(getSettingsMessages(fallbackLocale).status.networkError);
      return false;
    } finally {
      setIsSaving(false);
    }
  }

  async function handleThemeSwitch(nextTheme: ThemeMode) {
    if (isSaving || isLoggingOut) return;
    const prevTheme = theme;
    setTheme(nextTheme);
    syncDocumentTheme(nextTheme);
    const ok = await persistSettings(
      { theme: nextTheme },
      nextTheme === "dark" ? t.theme.switchedToDark : t.theme.switchedToLight
    );
    if (!ok) {
      setTheme(prevTheme);
      syncDocumentTheme(prevTheme);
    }
  }

  async function handleLocaleSwitch(nextLocale: Locale) {
    if (nextLocale === selectedLocale || isSaving || isLoggingOut) return;
    const prevLocale = selectedLocale;
    const nextMessages = getSettingsMessages(nextLocale);

    setSelectedLocale(nextLocale);
    setLocale(nextLocale);
    persistLocaleCookieClient(nextLocale);
    syncDocumentLang(nextLocale);

    const ok = await persistSettings(
      { locale: nextLocale },
      nextLocale === "en"
        ? nextMessages.language.switchedToEn
        : nextMessages.language.switchedToPl,
      prevLocale
    );

    if (!ok) {
      setSelectedLocale(prevLocale);
      setLocale(prevLocale);
      persistLocaleCookieClient(prevLocale);
      syncDocumentLang(prevLocale);
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSaving || isLoggingOut) return;

    const parsedWater = Number(waterGoalMl);
    const parsedProtein = Number(proteinGoalG);

    await persistSettings(
      {
        theme,
        locale: selectedLocale,
        targetSessionsPerWeek,
        nutritionEnabled,
        waterGoalMl: Number.isFinite(parsedWater) ? parsedWater : -1,
        proteinGoalG: Number.isFinite(parsedProtein) ? parsedProtein : -1,
        remindersEnabled,
        quietHoursStart,
        quietHoursEnd,
        timezone,
      },
      t.status.saved
    );
  }

  async function handleLogout() {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    setErrorMessage(null);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } catch {
      setErrorMessage(t.status.logoutFailed);
      setIsLoggingOut(false);
    }
  }

  const timezoneOptions = TIMEZONE_VALUES.map((value) => ({
    value,
    label: t.reminders.timezones[value],
  }));
  const timezoneKnown = TIMEZONE_VALUES.some((val) => val === timezone);

  return (
    <div className="flex flex-col gap-6 pb-8">
      <EditorialHeader
        eyebrow={t.header.eyebrow}
        title={t.header.title}
        lead={`${user.displayName} (${user.email})${user.isDemo ? t.header.demoSuffix : ""}`}
      />

      {errorMessage ? (
        <StatusBanner tone="danger" role="alert">
          {errorMessage}
        </StatusBanner>
      ) : null}

      {statusMessage ? (
        <StatusBanner tone="success">{statusMessage}</StatusBanner>
      ) : null}

      {/* Appearance / Theme */}
      <EditorialSurface variant="slab" padding="lg">
        <section aria-labelledby="settings-theme-heading">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-terracotta">
            {t.theme.eyebrow}
          </p>
          <h2
            id="settings-theme-heading"
            className="mt-1 font-display text-xl font-bold tracking-[-0.02em] text-ink"
          >
            {t.theme.title}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            {t.theme.description}
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => void handleThemeSwitch("light")}
              aria-pressed={theme === "light"}
              className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-[var(--ui-radius-sm)] border px-4 py-3.5 text-left transition-colors ${FOCUS_RING_CLASS} ${
                theme === "light"
                  ? "border-primary border-l-4 border-l-brass bg-accent-soft text-ink"
                  : "border-border-subtle bg-canvas text-muted hover:border-primary hover:text-ink"
              }`}
            >
              <Sun
                className="h-5 w-5 shrink-0 text-terracotta"
                aria-hidden="true"
              />
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-ink">
                  {t.theme.lightLabel}
                </span>
                <span className="text-xs text-muted">{t.theme.lightSub}</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => void handleThemeSwitch("dark")}
              aria-pressed={theme === "dark"}
              className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-[var(--ui-radius-sm)] border px-4 py-3.5 text-left transition-colors ${FOCUS_RING_CLASS} ${
                theme === "dark"
                  ? "border-primary border-l-4 border-l-brass bg-accent-soft text-ink"
                  : "border-border-subtle bg-canvas text-muted hover:border-primary hover:text-ink"
              }`}
            >
              <Moon
                className="h-5 w-5 shrink-0 text-primary"
                aria-hidden="true"
              />
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-ink">
                  {t.theme.darkLabel}
                </span>
                <span className="text-xs text-muted">{t.theme.darkSub}</span>
              </div>
            </button>
          </div>
        </section>
      </EditorialSurface>

      {/* Language Switcher */}
      <EditorialSurface variant="slab" padding="lg">
        <section aria-labelledby="settings-language-heading">
          <div className="flex items-center gap-2.5">
            <Globe className="h-5 w-5 text-primary" aria-hidden="true" />
            <div>
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-terracotta">
                {t.language.eyebrow}
              </p>
              <h2
                id="settings-language-heading"
                className="font-display text-xl font-bold tracking-[-0.02em] text-ink"
              >
                {t.language.title}
              </h2>
            </div>
          </div>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            {t.language.description}
          </p>
          <div
            role="group"
            aria-label={t.language.groupAriaLabel}
            className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2"
          >
            <button
              type="button"
              onClick={() => void handleLocaleSwitch("pl")}
              aria-pressed={selectedLocale === "pl"}
              className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-[var(--ui-radius-sm)] border px-4 py-3.5 text-left transition-colors ${FOCUS_RING_CLASS} ${
                selectedLocale === "pl"
                  ? "border-primary border-l-4 border-l-brass bg-accent-soft text-ink"
                  : "border-border-subtle bg-canvas text-muted hover:border-primary hover:text-ink"
              }`}
            >
              <span
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--ui-radius-sm)] border border-border-subtle bg-surface font-mono text-xs font-semibold text-ink"
                aria-hidden="true"
              >
                PL
              </span>
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-ink">
                  {t.language.plLabel}
                </span>
                <span className="text-xs text-muted">{t.language.plSub}</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => void handleLocaleSwitch("en")}
              aria-pressed={selectedLocale === "en"}
              className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-[var(--ui-radius-sm)] border px-4 py-3.5 text-left transition-colors ${FOCUS_RING_CLASS} ${
                selectedLocale === "en"
                  ? "border-primary border-l-4 border-l-brass bg-accent-soft text-ink"
                  : "border-border-subtle bg-canvas text-muted hover:border-primary hover:text-ink"
              }`}
            >
              <span
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--ui-radius-sm)] border border-border-subtle bg-surface font-mono text-xs font-semibold text-ink"
                aria-hidden="true"
              >
                EN
              </span>
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-ink">
                  {t.language.enLabel}
                </span>
                <span className="text-xs text-muted">{t.language.enSub}</span>
              </div>
            </button>
          </div>
        </section>
      </EditorialSurface>

      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Weekly Rhythm */}
          <EditorialSurface
            variant="slab"
            padding="lg"
            className="lg:col-span-6"
          >
            <section aria-labelledby="settings-rhythm-heading">
              <div className="flex items-center gap-2.5">
                <Target className="h-5 w-5 text-primary" aria-hidden="true" />
                <div>
                  <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-terracotta">
                    {t.rhythm.eyebrow}
                  </p>
                  <h2
                    id="settings-rhythm-heading"
                    className="font-display text-lg font-bold tracking-[-0.02em] text-ink"
                  >
                    {t.rhythm.title}
                  </h2>
                </div>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {t.rhythm.description}
              </p>
              <div
                role="group"
                aria-label={t.rhythm.groupAriaLabel}
                className="mt-4 grid grid-cols-6 gap-2"
              >
                {[1, 2, 3, 4, 5, 6].map((count) => {
                  const active = targetSessionsPerWeek === count;
                  return (
                    <button
                      key={count}
                      type="button"
                      onClick={() => setTargetSessionsPerWeek(count)}
                      aria-pressed={active}
                      className={`min-h-11 min-w-11 cursor-pointer rounded-[var(--ui-radius-sm)] border font-mono text-base font-semibold tabular-nums transition-colors ${FOCUS_RING_CLASS} ${
                        active
                          ? "border-primary bg-primary text-primary-fg"
                          : "border-border-subtle bg-canvas text-ink hover:border-primary hover:bg-accent-soft"
                      }`}
                    >
                      {count}
                    </button>
                  );
                })}
              </div>
            </section>
          </EditorialSurface>

          {/* Optional Nutrition & Hydration */}
          <EditorialSurface
            variant="slab"
            padding="lg"
            className="lg:col-span-6"
          >
            <section aria-labelledby="settings-nutrition-heading">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-2.5">
                  <Droplets
                    className="mt-0.5 h-5 w-5 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-terracotta">
                      {t.nutrition.eyebrow}
                    </p>
                    <h2
                      id="settings-nutrition-heading"
                      className="font-display text-lg font-bold tracking-[-0.02em] text-ink"
                    >
                      {t.nutrition.title}
                    </h2>
                    <p className="mt-1 text-sm leading-relaxed text-muted">
                      {t.nutrition.description}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={nutritionEnabled}
                  aria-label={t.nutrition.switchAriaLabel}
                  onClick={() => setNutritionEnabled((prev) => !prev)}
                  className={`inline-flex min-h-11 min-w-16 shrink-0 cursor-pointer items-center rounded-full border px-1.5 transition-colors ${FOCUS_RING_CLASS} ${
                    nutritionEnabled
                      ? "justify-end border-primary bg-primary"
                      : "justify-start border-border-subtle bg-subtle"
                  }`}
                >
                  <span className="h-7 w-7 rounded-full bg-surface shadow-xs" />
                </button>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="settings-water-goal"
                    className="text-sm font-medium text-ink"
                  >
                    {t.nutrition.waterGoalLabel}
                  </label>
                  <EditorialInput
                    id="settings-water-goal"
                    name="waterGoalMl"
                    type="number"
                    inputMode="numeric"
                    min={500}
                    max={8000}
                    step={50}
                    value={waterGoalMl}
                    onChange={(e) => setWaterGoalMl(e.target.value)}
                    className="tabular-nums"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="settings-protein-goal"
                    className="text-sm font-medium text-ink"
                  >
                    {t.nutrition.proteinGoalLabel}
                  </label>
                  <EditorialInput
                    id="settings-protein-goal"
                    name="proteinGoalG"
                    type="number"
                    inputMode="numeric"
                    min={20}
                    max={400}
                    step={5}
                    value={proteinGoalG}
                    onChange={(e) => setProteinGoalG(e.target.value)}
                    className="tabular-nums"
                  />
                </div>
              </div>
            </section>
          </EditorialSurface>
        </div>

        {/* Quiet Hours & Timezone */}
        <EditorialSurface variant="slab" padding="lg">
          <section aria-labelledby="settings-reminders-heading">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-2.5">
                <Bell
                  className="mt-0.5 h-5 w-5 shrink-0 text-terracotta"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-terracotta">
                    {t.reminders.eyebrow}
                  </p>
                  <h2
                    id="settings-reminders-heading"
                    className="font-display text-lg font-bold tracking-[-0.02em] text-ink"
                  >
                    {t.reminders.title}
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-muted">
                    {t.reminders.description}
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={remindersEnabled}
                aria-label={t.reminders.switchAriaLabel}
                onClick={() => setRemindersEnabled((prev) => !prev)}
                className={`inline-flex min-h-11 min-w-16 shrink-0 cursor-pointer items-center rounded-full border px-1.5 transition-colors ${FOCUS_RING_CLASS} ${
                  remindersEnabled
                    ? "justify-end border-primary bg-primary"
                    : "justify-start border-border-subtle bg-subtle"
                }`}
              >
                <span className="h-7 w-7 rounded-full bg-surface shadow-xs" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="settings-quiet-start"
                  className="text-sm font-medium text-ink"
                >
                  {t.reminders.quietStartLabel}
                </label>
                <EditorialInput
                  id="settings-quiet-start"
                  name="quietHoursStart"
                  type="time"
                  value={quietHoursStart}
                  onChange={(e) => setQuietHoursStart(e.target.value)}
                  className="tabular-nums"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="settings-quiet-end"
                  className="text-sm font-medium text-ink"
                >
                  {t.reminders.quietEndLabel}
                </label>
                <EditorialInput
                  id="settings-quiet-end"
                  name="quietHoursEnd"
                  type="time"
                  value={quietHoursEnd}
                  onChange={(e) => setQuietHoursEnd(e.target.value)}
                  className="tabular-nums"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="settings-timezone"
                  className="text-sm font-medium text-ink"
                >
                  {t.reminders.timezoneLabel}
                </label>
                <EditorialSelect
                  id="settings-timezone"
                  name="timezone"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                >
                  {timezoneOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                  {!timezoneKnown ? (
                    <option value={timezone}>{timezone}</option>
                  ) : null}
                </EditorialSelect>
              </div>
            </div>
          </section>
        </EditorialSurface>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <ActionButton
            type="submit"
            variant="primary"
            disabled={isSaving || isLoggingOut}
            className="w-full sm:w-auto sm:min-w-56"
          >
            {isSaving ? t.actions.saving : t.actions.save}
          </ActionButton>

          <ActionButton
            type="button"
            variant="danger"
            onClick={() => void handleLogout()}
            disabled={isLoggingOut}
            className="w-full sm:w-auto"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            {isLoggingOut ? t.actions.loggingOut : t.actions.logout}
          </ActionButton>
        </div>
      </form>
    </div>
  );
}
