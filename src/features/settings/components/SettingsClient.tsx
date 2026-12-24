"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Bell, Droplets, LogOut, Moon, Sun, Target } from "lucide-react";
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

type SettingsClientProps = {
  initialSettings: UserSettingsDto;
  user: {
    id: string;
    email: string;
    displayName: string;
    isDemo: boolean;
  };
};

const TIMEZONE_OPTIONS = [
  { value: "Europe/Warsaw", label: "Polska (Europe/Warsaw)" },
  { value: "Europe/Berlin", label: "Europa Środkowa (Europe/Berlin)" },
  { value: "Europe/London", label: "Londyn (Europe/London)" },
  { value: "UTC", label: "UTC" },
  { value: "America/New_York", label: "Nowy Jork (America/New_York)" },
];

type ApiResponseShape =
  | { ok: true; data: { settings: UserSettingsDto } }
  | {
      ok: false;
      code: string;
      message: string;
      fieldErrors?: Record<string, string[]>;
    };

export function SettingsClient({ initialSettings, user }: SettingsClientProps) {
  const router = useRouter();

  const [theme, setTheme] = useState<ThemeMode>(initialSettings.theme);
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

  async function persistSettings(
    payload: Record<string, unknown>,
    successMsg: string
  ) {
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
          firstFieldErr ?? failure.message ?? "Nie udało się zapisać ustawień."
        );
        return;
      }
      setStatusMessage(successMsg);
      router.refresh();
    } catch {
      setErrorMessage("Brak połączenia z serwerem. Spróbuj ponownie.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleThemeSwitch(nextTheme: ThemeMode) {
    setTheme(nextTheme);
    if (typeof document !== "undefined") {
      document.documentElement.dataset.theme = nextTheme;
    }
    await persistSettings(
      { theme: nextTheme },
      nextTheme === "dark"
        ? "Włączono motyw Ciemny · Nocny Skyspace."
        : "Włączono motyw Jasny · Wapienny Dzień."
    );
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSaving || isLoggingOut) return;

    const parsedWater = Number(waterGoalMl);
    const parsedProtein = Number(proteinGoalG);

    await persistSettings(
      {
        theme,
        targetSessionsPerWeek,
        nutritionEnabled,
        waterGoalMl: Number.isFinite(parsedWater) ? parsedWater : -1,
        proteinGoalG: Number.isFinite(parsedProtein) ? parsedProtein : -1,
        remindersEnabled,
        quietHoursStart,
        quietHoursEnd,
        timezone,
      },
      "Ustawienia zostały zapisane."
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
      setErrorMessage("Nie udało się wylogować. Spróbuj ponownie.");
      setIsLoggingOut(false);
    }
  }

  const timezoneKnown = TIMEZONE_OPTIONS.some((opt) => opt.value === timezone);

  return (
    <div className="flex flex-col gap-6 pb-8">
      <EditorialHeader
        eyebrow="Ustawienia Pawilonu"
        title="Ustawienia"
        lead={`${user.displayName} (${user.email})${user.isDemo ? " · Konto Demo" : ""}`}
      />

      {errorMessage ? (
        <StatusBanner tone="danger">{errorMessage}</StatusBanner>
      ) : null}

      {statusMessage ? (
        <StatusBanner tone="success">{statusMessage}</StatusBanner>
      ) : null}

      {/* Appearance / Theme */}
      <EditorialSurface variant="slab" padding="lg">
        <section aria-labelledby="settings-theme-heading">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-terracotta">
            Polaryzacja światła
          </p>
          <h2
            id="settings-theme-heading"
            className="mt-1 font-display text-xl font-bold tracking-[-0.02em] text-ink"
          >
            Wygląd i spokój oczu
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            Wybierz jasny tynk wapienny lub ciemny nocny skyspace dopasowany do
            pory dnia.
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
                  Jasny · Wapienny Dzień
                </span>
                <span className="text-xs text-muted">
                  Słoneczny tynk wapienny i błękit pruski
                </span>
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
                  Ciemny · Nocny Skyspace
                </span>
                <span className="text-xs text-muted">
                  Nocny bazalt i ciepły bursztyn
                </span>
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
                    Kolumnada tygodnia
                  </p>
                  <h2
                    id="settings-rhythm-heading"
                    className="font-display text-lg font-bold tracking-[-0.02em] text-ink"
                  >
                    Tygodniowy rytm treningów
                  </h2>
                </div>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Wybierz cel od 1 do 6 sesji tygodniowo. Co najmniej 1 dzień
                zawsze zostaje na spokojną regenerację.
              </p>
              <div
                role="group"
                aria-label="Docelowa liczba treningów w tygodniu"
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
                      Cysterna i Białko
                    </p>
                    <h2
                      id="settings-nutrition-heading"
                      className="font-display text-lg font-bold tracking-[-0.02em] text-ink"
                    >
                      Nawodnienie i lekkie makro
                    </h2>
                    <p className="mt-1 text-sm leading-relaxed text-muted">
                      Gdy wyłączysz moduł, zniknie z ekranu Dzisiaj i nawigacji,
                      a dotychczasowe wpisy pozostaną bezpieczne.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={nutritionEnabled}
                  aria-label="Moduł żywienia i nawodnienia"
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
                    Cel wody (ml)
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
                    Cel białka (g)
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
                    Cisza i strefa czasu
                  </p>
                  <h2
                    id="settings-reminders-heading"
                    className="font-display text-lg font-bold tracking-[-0.02em] text-ink"
                  >
                    Spokojne przypomnienia i cisza nocna
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-muted">
                    Nigdy nie wysyłamy powiadomień w dni odpoczynku, w ciszy
                    nocnej ani po ukończonym już treningu.
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={remindersEnabled}
                aria-label="Przypomnienia o treningu"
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
                  Początek ciszy nocnej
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
                  Koniec ciszy nocnej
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
                  Strefa czasowa
                </label>
                <EditorialSelect
                  id="settings-timezone"
                  name="timezone"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                >
                  {TIMEZONE_OPTIONS.map((opt) => (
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
            {isSaving ? "Zapisywanie..." : "Zapisz ustawienia"}
          </ActionButton>

          <ActionButton
            type="button"
            variant="danger"
            onClick={() => void handleLogout()}
            disabled={isLoggingOut}
            className="w-full sm:w-auto"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            {isLoggingOut ? "Wylogowywanie..." : "Wyloguj się"}
          </ActionButton>
        </div>
      </form>
    </div>
  );
}
