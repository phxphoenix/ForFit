"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Droplets,
  Flame,
  Info,
  Plus,
  Settings,
  Utensils,
} from "lucide-react";
import type { DailyNutritionSummaryDto } from "@/features/nutrition/contracts";

type NutritionClientProps = {
  initialSummary: DailyNutritionSummaryDto;
};

type ApiResponseShape =
  | { ok: true; data: DailyNutritionSummaryDto }
  | {
      ok: false;
      code: string;
      message: string;
      fieldErrors?: Record<string, string[]>;
    };

function formatTimePl(isoTimestamp: string): string {
  try {
    return new Intl.DateTimeFormat("pl-PL", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(isoTimestamp));
  } catch {
    return "";
  }
}

function formatDatePl(isoDate: string): string {
  try {
    const parts = isoDate.split("-").map(Number);
    const dt = new Date(
      Date.UTC(parts[0] ?? 2026, (parts[1] ?? 1) - 1, parts[2] ?? 1)
    );
    return new Intl.DateTimeFormat("pl-PL", {
      weekday: "long",
      day: "numeric",
      month: "long",
      timeZone: "UTC",
    }).format(dt);
  } catch {
    return isoDate;
  }
}

function parseOptionalInt(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const parsed = Number(trimmed.replace(",", "."));
  if (!Number.isFinite(parsed)) return Number.NaN;
  return Math.round(parsed);
}

function parseOptionalFloat(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const parsed = Number(trimmed.replace(",", "."));
  if (!Number.isFinite(parsed)) return Number.NaN;
  return parsed;
}

export function NutritionClient({ initialSummary }: NutritionClientProps) {
  const [summary, setSummary] =
    useState<DailyNutritionSummaryDto>(initialSummary);
  const [kcalInput, setKcalInput] = useState("");
  const [proteinInput, setProteinInput] = useState("");
  const [carbsInput, setCarbsInput] = useState("");
  const [fatInput, setFatInput] = useState("");
  const [noteInput, setNoteInput] = useState("");

  const [isSubmittingWater, setIsSubmittingWater] = useState(false);
  const [isSubmittingMacros, setIsSubmittingMacros] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!summary.nutritionEnabled) {
    return (
      <div className="flex flex-col gap-5 pb-6">
        <header className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Żywienie i nawodnienie
          </h1>
          <p className="text-sm text-muted">
            Opcjonalny dziennik wody i makroskładników.
          </p>
        </header>

        <section
          aria-labelledby="nutrition-disabled-heading"
          className="flex flex-col gap-4 rounded-2xl border border-border-subtle bg-surface p-5 shadow-xs"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-subtle text-sage">
              <Info className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1">
              <h2
                id="nutrition-disabled-heading"
                className="text-base font-semibold text-ink"
              >
                Moduł żywienia i nawodnienia jest wyłączony w ustawieniach
              </h2>
              <p className="text-sm leading-relaxed text-muted">
                Twoje wcześniejsze wpisy są bezpiecznie zachowane w historii.
                Możesz włączyć ten moduł ponownie w dowolnym momencie bez utraty
                danych.
              </p>
            </div>
          </div>

          <Link
            href="/ustawienia"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-sage px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-95"
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
            Przejdź do ustawień
          </Link>
        </section>
      </div>
    );
  }

  const waterPercent = Math.min(
    100,
    Math.round(
      (summary.totals.waterMl / Math.max(1, summary.waterGoalMl)) * 100
    )
  );
  const proteinPercent = Math.min(
    100,
    Math.round(
      (summary.totals.proteinG / Math.max(1, summary.proteinGoalG)) * 100
    )
  );

  async function submitNutritionPayload(
    payload: Record<string, unknown>,
    successMsg: string,
    kind: "water" | "macros"
  ): Promise<boolean> {
    setErrorMessage(null);
    setStatusMessage(null);
    if (kind === "water") {
      setIsSubmittingWater(true);
    } else {
      setIsSubmittingMacros(true);
    }

    try {
      const res = await fetch("/api/nutrition", {
        method: "POST",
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
          firstFieldErr ?? failure.message ?? "Nie udało się zapisać wpisu."
        );
        return false;
      }

      setSummary(body.data);
      setStatusMessage(successMsg);
      return true;
    } catch {
      setErrorMessage("Brak połączenia z serwerem. Spróbuj ponownie.");
      return false;
    } finally {
      if (kind === "water") {
        setIsSubmittingWater(false);
      } else {
        setIsSubmittingMacros(false);
      }
    }
  }

  async function handleQuickWater(amountMl: number) {
    if (isSubmittingWater) return;
    await submitNutritionPayload(
      { logDate: summary.logDate, waterMl: amountMl },
      `Dodano +${amountMl} ml wody.`,
      "water"
    );
  }

  async function handleMacroSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSubmittingMacros) return;

    const kcal = parseOptionalInt(kcalInput);
    const proteinG = parseOptionalFloat(proteinInput);
    const carbsG = parseOptionalFloat(carbsInput);
    const fatG = parseOptionalFloat(fatInput);
    const notePl = noteInput.trim();

    if (
      Number.isNaN(kcal) ||
      Number.isNaN(proteinG) ||
      Number.isNaN(carbsG) ||
      Number.isNaN(fatG)
    ) {
      setErrorMessage("Wpisz poprawne wartości liczbowe.");
      return;
    }

    if (
      (kcal ?? 0) <= 0 &&
      (proteinG ?? 0) <= 0 &&
      (carbsG ?? 0) <= 0 &&
      (fatG ?? 0) <= 0
    ) {
      setErrorMessage(
        "Podaj co najmniej jedną wartość kalorii lub makroskładnika większą od 0."
      );
      return;
    }

    const ok = await submitNutritionPayload(
      {
        logDate: summary.logDate,
        ...(kcal !== undefined ? { kcal } : {}),
        ...(proteinG !== undefined ? { proteinG } : {}),
        ...(carbsG !== undefined ? { carbsG } : {}),
        ...(fatG !== undefined ? { fatG } : {}),
        ...(notePl ? { notePl } : {}),
      },
      "Zapisano wpis żywieniowy.",
      "macros"
    );

    if (ok) {
      setKcalInput("");
      setProteinInput("");
      setCarbsInput("");
      setFatInput("");
      setNoteInput("");
    }
  }

  return (
    <div className="flex flex-col gap-5 pb-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          Żywienie i nawodnienie
        </h1>
        <p className="text-sm capitalize text-muted">
          {formatDatePl(summary.logDate)}
        </p>
      </header>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          {errorMessage}
        </div>
      ) : null}

      {statusMessage ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-sage/30 bg-sage/10 px-4 py-3 text-sm text-sage"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{statusMessage}</span>
        </div>
      ) : null}

      {/* Hydration quick-add card */}
      <section
        aria-labelledby="hydration-section-heading"
        className="flex flex-col gap-4 rounded-2xl border border-border-subtle bg-surface p-5 shadow-xs"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-subtle text-sage">
              <Droplets className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="hydration-section-heading"
                className="text-base font-semibold text-ink"
              >
                Nawodnienie
              </h2>
              <p className="text-xs text-muted">Szybkie uzupełnianie wody</p>
            </div>
          </div>
          <div className="text-right tabular-nums">
            <p className="text-lg font-semibold text-ink">
              {summary.totals.waterMl} / {summary.waterGoalMl} ml
            </p>
            <p className="text-xs text-muted">{waterPercent}% celu</p>
          </div>
        </div>

        <div
          role="progressbar"
          aria-label="Postęp nawodnienia"
          aria-valuemin={0}
          aria-valuemax={summary.waterGoalMl}
          aria-valuenow={Math.min(summary.totals.waterMl, summary.waterGoalMl)}
          className="h-2.5 w-full overflow-hidden rounded-full bg-subtle"
        >
          <div
            className="h-full rounded-full bg-sage transition-all"
            style={{ width: `${waterPercent}%` }}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={isSubmittingWater}
            onClick={() => void handleQuickWater(250)}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border-subtle bg-subtle px-4 py-2.5 text-sm font-semibold text-ink tabular-nums transition-colors hover:border-sage/50 disabled:opacity-60"
          >
            <Plus className="h-4 w-4 text-sage" aria-hidden="true" />
            +250 ml
          </button>
          <button
            type="button"
            disabled={isSubmittingWater}
            onClick={() => void handleQuickWater(500)}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-sage px-4 py-2.5 text-sm font-semibold text-white tabular-nums transition-opacity hover:opacity-95 disabled:opacity-60"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            +500 ml
          </button>
        </div>
      </section>

      {/* Protein goal & quick macro log */}
      <section
        aria-labelledby="macro-section-heading"
        className="flex flex-col gap-4 rounded-2xl border border-border-subtle bg-surface p-5 shadow-xs"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-subtle text-clay">
              <Utensils className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="macro-section-heading"
                className="text-base font-semibold text-ink"
              >
                Cel białka i makro
              </h2>
              <p className="text-xs text-muted">
                Lekki zapis bez katalogu produktów
              </p>
            </div>
          </div>
          <div className="text-right tabular-nums">
            <p className="text-lg font-semibold text-ink">
              {summary.totals.proteinG} / {summary.proteinGoalG} g
            </p>
            <p className="text-xs text-muted">{proteinPercent}% białka</p>
          </div>
        </div>

        <div
          role="progressbar"
          aria-label="Postęp dziennego celu białka"
          aria-valuemin={0}
          aria-valuemax={summary.proteinGoalG}
          aria-valuenow={Math.min(
            summary.totals.proteinG,
            summary.proteinGoalG
          )}
          className="h-2.5 w-full overflow-hidden rounded-full bg-subtle"
        >
          <div
            className="h-full rounded-full bg-clay transition-all"
            style={{ width: `${proteinPercent}%` }}
          />
        </div>

        <div className="grid grid-cols-4 gap-2 text-center tabular-nums">
          <div className="rounded-xl bg-subtle px-2 py-2">
            <p className="text-[11px] text-muted">Kalorie</p>
            <p className="text-sm font-semibold text-ink">
              {summary.totals.kcal}
            </p>
          </div>
          <div className="rounded-xl bg-subtle px-2 py-2">
            <p className="text-[11px] text-muted">Białko</p>
            <p className="text-sm font-semibold text-ink">
              {summary.totals.proteinG} g
            </p>
          </div>
          <div className="rounded-xl bg-subtle px-2 py-2">
            <p className="text-[11px] text-muted">Węgle</p>
            <p className="text-sm font-semibold text-ink">
              {summary.totals.carbsG} g
            </p>
          </div>
          <div className="rounded-xl bg-subtle px-2 py-2">
            <p className="text-[11px] text-muted">Tłuszcze</p>
            <p className="text-sm font-semibold text-ink">
              {summary.totals.fatG} g
            </p>
          </div>
        </div>

        <form onSubmit={handleMacroSubmit} className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="nutrition-kcal"
                className="text-xs font-medium text-muted"
              >
                Kalorie (kcal)
              </label>
              <input
                id="nutrition-kcal"
                type="text"
                inputMode="numeric"
                value={kcalInput}
                onChange={(e) => setKcalInput(e.target.value)}
                placeholder="np. 450"
                className="min-h-11 w-full rounded-xl border border-border-subtle bg-subtle px-3 text-base text-ink tabular-nums placeholder:text-muted/70 focus:border-sage focus:outline-none"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label
                htmlFor="nutrition-protein"
                className="text-xs font-medium text-muted"
              >
                Białko (g)
              </label>
              <input
                id="nutrition-protein"
                type="text"
                inputMode="decimal"
                value={proteinInput}
                onChange={(e) => setProteinInput(e.target.value)}
                placeholder="np. 32"
                className="min-h-11 w-full rounded-xl border border-border-subtle bg-subtle px-3 text-base text-ink tabular-nums placeholder:text-muted/70 focus:border-sage focus:outline-none"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label
                htmlFor="nutrition-carbs"
                className="text-xs font-medium text-muted"
              >
                Węglowodany (g)
              </label>
              <input
                id="nutrition-carbs"
                type="text"
                inputMode="decimal"
                value={carbsInput}
                onChange={(e) => setCarbsInput(e.target.value)}
                placeholder="np. 45"
                className="min-h-11 w-full rounded-xl border border-border-subtle bg-subtle px-3 text-base text-ink tabular-nums placeholder:text-muted/70 focus:border-sage focus:outline-none"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label
                htmlFor="nutrition-fat"
                className="text-xs font-medium text-muted"
              >
                Tłuszcze (g)
              </label>
              <input
                id="nutrition-fat"
                type="text"
                inputMode="decimal"
                value={fatInput}
                onChange={(e) => setFatInput(e.target.value)}
                placeholder="np. 15"
                className="min-h-11 w-full rounded-xl border border-border-subtle bg-subtle px-3 text-base text-ink tabular-nums placeholder:text-muted/70 focus:border-sage focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="nutrition-note"
              className="text-xs font-medium text-muted"
            >
              Notatka (opcjonalnie)
            </label>
            <input
              id="nutrition-note"
              type="text"
              maxLength={200}
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="np. Koktajl białkowy lub obiad"
              className="min-h-11 w-full rounded-xl border border-border-subtle bg-subtle px-3 text-base text-ink placeholder:text-muted/70 focus:border-sage focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmittingMacros}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-sage px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-60"
          >
            <Flame className="h-4 w-4" aria-hidden="true" />
            {isSubmittingMacros ? "Zapisywanie..." : "Zapisz wpis"}
          </button>
        </form>
      </section>

      {/* Today's entry history */}
      <section
        aria-labelledby="history-section-heading"
        className="flex flex-col gap-3 rounded-2xl border border-border-subtle bg-surface p-5 shadow-xs"
      >
        <h2
          id="history-section-heading"
          className="text-base font-semibold text-ink"
        >
          Dzisiejsze wpisy
        </h2>

        {summary.hydrationEntries.length === 0 &&
        summary.nutritionEntries.length === 0 ? (
          <p className="text-sm text-muted">
            Brak dzisiejszych wpisów. Dodaj szklankę wody lub szybki posiłek
            powyżej.
          </p>
        ) : (
          <div className="flex flex-col gap-4">
            {summary.nutritionEntries.length > 0 ? (
              <div className="flex flex-col gap-2">
                <h3 className="text-xs font-medium uppercase tracking-wide text-muted">
                  Posiłki i makroskładniki
                </h3>
                <ul className="flex flex-col gap-2">
                  {summary.nutritionEntries.map((entry) => (
                    <li
                      key={entry.id}
                      className="flex items-start justify-between gap-3 rounded-xl bg-subtle px-3.5 py-2.5"
                    >
                      <div className="flex flex-col gap-0.5">
                        <span className="text-sm font-medium text-ink">
                          {entry.notePl || "Szybki wpis makro"}
                        </span>
                        <span className="text-xs text-muted tabular-nums">
                          {entry.kcal} kcal · B {entry.proteinG} g · W{" "}
                          {entry.carbsG} g · T {entry.fatG} g
                        </span>
                      </div>
                      <span className="shrink-0 text-xs text-muted tabular-nums">
                        {formatTimePl(entry.createdAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {summary.hydrationEntries.length > 0 ? (
              <div className="flex flex-col gap-2">
                <h3 className="text-xs font-medium uppercase tracking-wide text-muted">
                  Nawodnienie
                </h3>
                <ul className="flex flex-col gap-2">
                  {summary.hydrationEntries.map((entry) => (
                    <li
                      key={entry.id}
                      className="flex items-center justify-between gap-3 rounded-xl bg-subtle px-3.5 py-2.5"
                    >
                      <span className="text-sm font-medium text-ink tabular-nums">
                        +{entry.waterMl} ml wody
                      </span>
                      <span className="text-xs text-muted tabular-nums">
                        {formatTimePl(entry.createdAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        )}
      </section>
    </div>
  );
}
