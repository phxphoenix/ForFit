"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCircle2,
  Droplets,
  LogOut,
  Moon,
  Sun,
  Target,
} from "lucide-react";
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
        ? "Włączono motyw Evening Moss (ciemny)."
        : "Włączono motyw Warm Stone & Eucalyptus (jasny)."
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
    <div className="flex flex-col gap-5 pb-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          Ustawienia
        </h1>
        <p className="text-sm text-muted">
          {user.displayName} ({user.email})
          {user.isDemo ? " · Konto Demo" : ""}
        </p>
      </header>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-2xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          {errorMessage}
        </div>
      ) : null}

      {statusMessage ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-sage/30 bg-sage/10 px-4 py-3 text-sm text-ink"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-sage" aria-hidden="true" />
          <span>{statusMessage}</span>
        </div>
      ) : null}

      {/* Appearance / Theme */}
      <section className="rounded-3xl border border-border-subtle bg-surface p-5 shadow-sm">
        <h2 className="text-base font-semibold text-ink">Wygląd i spokój oczu</h2>
        <p className="mt-1 text-sm text-muted">
          Wybierz paletę dopasowaną do pory dnia.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => handleThemeSwitch("light")}
            aria-pressed={theme === "light"}
            className={`flex min-h-11 items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-colors ${
              theme === "light"
                ? "border-sage bg-sage/10 text-ink"
                : "border-border-subtle bg-canvas text-muted hover:text-ink"
            }`}
          >
            <Sun className="h-5 w-5 shrink-0 text-clay" aria-hidden="true" />
            <div className="flex flex-col">
              <span className="text-sm font-medium text-ink">
                Jasny — Warm Stone &amp; Eucalyptus
              </span>
              <span className="text-xs text-muted">Ciepły kamień i szałwia</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleThemeSwitch("dark")}
            aria-pressed={theme === "dark"}
            className={`flex min-h-11 items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-colors ${
              theme === "dark"
                ? "border-sage bg-sage/15 text-ink"
                : "border-border-subtle bg-canvas text-muted hover:text-ink"
            }`}
          >
            <Moon className="h-5 w-5 shrink-0 text-sage" aria-hidden="true" />
            <div className="flex flex-col">
              <span className="text-sm font-medium text-ink">
                Ciemny — Evening Moss
              </span>
              <span className="text-xs text-muted">Wieczorny mech i ukojenie</span>
            </div>
          </button>
        </div>
      </section>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        {/* Weekly Rhythm */}
        <section className="rounded-3xl border border-border-subtle bg-surface p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-sage" aria-hidden="true" />
            <h2 className="text-base font-semibold text-ink">
              Tygodniowy rytm treningów
            </h2>
          </div>
          <p className="mt-1 text-sm text-muted">
            Wybierz cel od 1 do 6 sesji tygodniowo. Co najmniej 1 dzień zawsze
            zostaje na spokojną regenerację.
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
                  className={`min-h-11 min-w-11 rounded-2xl border text-base font-semibold tabular-nums transition-colors ${
                    active
                      ? "border-sage bg-sage text-white"
                      : "border-border-subtle bg-canvas text-ink hover:bg-subtle"
                  }`}
                >
                  {count}
                </button>
              );
            })}
          </div>
        </section>

        {/* Optional Nutrition & Hydration */}
        <section className="rounded-3xl border border-border-subtle bg-surface p-5 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-2.5">
              <Droplets
                className="mt-0.5 h-5 w-5 shrink-0 text-sage"
                aria-hidden="true"
              />
              <div>
                <h2 className="text-base font-semibold text-ink">
                  Nawodnienie i lekkie makro
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Gdy wyłączysz moduł, zniknie z ekranu Dzisiaj i nawigacji, a
                  dotychczasowe wpisy pozostaną bezpieczne.
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={nutritionEnabled}
              aria-label="Moduł żywienia i nawodnienia"
              onClick={() => setNutritionEnabled((prev) => !prev)}
              className={`inline-flex min-h-11 min-w-16 shrink-0 items-center rounded-full border px-1.5 transition-colors ${
                nutritionEnabled
                  ? "justify-end border-sage bg-sage"
                  : "justify-start border-border-subtle bg-subtle"
              }`}
            >
              <span className="h-7 w-7 rounded-full bg-surface shadow-sm" />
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
              <input
                id="settings-water-goal"
                name="waterGoalMl"
                type="number"
                inputMode="numeric"
                min={500}
                max={8000}
                step={50}
                value={waterGoalMl}
                onChange={(e) => setWaterGoalMl(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-border-subtle bg-canvas px-3.5 py-2.5 text-base tabular-nums text-ink focus:border-sage focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="settings-protein-goal"
                className="text-sm font-medium text-ink"
              >
                Cel białka (g)
              </label>
              <input
                id="settings-protein-goal"
                name="proteinGoalG"
                type="number"
                inputMode="numeric"
                min={20}
                max={400}
                step={5}
                value={proteinGoalG}
                onChange={(e) => setProteinGoalG(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-border-subtle bg-canvas px-3.5 py-2.5 text-base tabular-nums text-ink focus:border-sage focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* Quiet Hours & Timezone */}
        <section className="rounded-3xl border border-border-subtle bg-surface p-5 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-2.5">
              <Bell
                className="mt-0.5 h-5 w-5 shrink-0 text-clay"
                aria-hidden="true"
              />
              <div>
                <h2 className="text-base font-semibold text-ink">
                  Spokojne przypomnienia i cisza nocna
                </h2>
                <p className="mt-1 text-sm text-muted">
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
              className={`inline-flex min-h-11 min-w-16 shrink-0 items-center rounded-full border px-1.5 transition-colors ${
                remindersEnabled
                  ? "justify-end border-sage bg-sage"
                  : "justify-start border-border-subtle bg-subtle"
              }`}
            >
              <span className="h-7 w-7 rounded-full bg-surface shadow-sm" />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="settings-quiet-start"
                className="text-sm font-medium text-ink"
              >
                Początek ciszy nocnej
              </label>
              <input
                id="settings-quiet-start"
                name="quietHoursStart"
                type="time"
                value={quietHoursStart}
                onChange={(e) => setQuietHoursStart(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-border-subtle bg-canvas px-3.5 py-2.5 text-base tabular-nums text-ink focus:border-sage focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="settings-quiet-end"
                className="text-sm font-medium text-ink"
              >
                Koniec ciszy nocnej
              </label>
              <input
                id="settings-quiet-end"
                name="quietHoursEnd"
                type="time"
                value={quietHoursEnd}
                onChange={(e) => setQuietHoursEnd(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-border-subtle bg-canvas px-3.5 py-2.5 text-base tabular-nums text-ink focus:border-sage focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-1.5">
            <label
              htmlFor="settings-timezone"
              className="text-sm font-medium text-ink"
            >
              Strefa czasowa
            </label>
            <select
              id="settings-timezone"
              name="timezone"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-border-subtle bg-canvas px-3.5 py-2.5 text-base text-ink focus:border-sage focus:outline-none"
            >
              {TIMEZONE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
              {!timezoneKnown ? (
                <option value={timezone}>{timezone}</option>
              ) : null}
            </select>
          </div>
        </section>

        <button
          type="submit"
          disabled={isSaving || isLoggingOut}
          className="inline-flex min-h-11 w-full items-center justify-center rounded-2xl bg-sage px-5 py-3 text-base font-medium text-white transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSaving ? "Zapisywanie..." : "Zapisz ustawienia"}
        </button>
      </form>

      <div className="pt-2">
        <button
          type="button"
          onClick={handleLogout}
          disabled={isLoggingOut}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border border-border-subtle bg-surface px-5 py-3 text-base font-medium text-danger transition-colors hover:bg-danger/10 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          {isLoggingOut ? "Wylogowywanie..." : "Wyloguj się"}
        </button>
      </div>
    </div>
  );
}
