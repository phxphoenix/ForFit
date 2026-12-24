"use client";

import { useState, type FormEvent } from "react";
import {
  Droplets,
  Flame,
  Info,
  RotateCcw,
  Settings,
  Trash2,
  Utensils,
} from "lucide-react";
import {
  ActionButton,
  EditorialBadge,
  EditorialHeader,
  EditorialInput,
  EditorialLinkButton,
  EditorialSurface,
  StatusBanner,
} from "@/components/ui/editorial-primitives";
import {
  FOCUS_RING_CLASS,
  GENERATED_ASSETS,
} from "@/components/ui/theme-constants";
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

function formatEntryCountPl(count: number): string {
  const abs = Math.abs(Math.trunc(count));
  const mod10 = abs % 10;
  const mod100 = abs % 100;
  if (abs === 1) {
    return `${abs} wpis`;
  }
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${abs} wpisy`;
  }
  return `${abs} wpisów`;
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
  const [deletingEntryId, setDeletingEntryId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!summary.nutritionEnabled) {
    return (
      <div className="flex flex-col gap-6 pb-8">
        <EditorialHeader
          eyebrow="Cysterna i Białko"
          title="Żywienie i nawodnienie"
          lead="Opcjonalny dziennik wody i makroskładników."
        />

        <EditorialSurface
          variant="slab"
          padding="lg"
          className="flex flex-col gap-5"
        >
          <section
            aria-labelledby="nutrition-disabled-heading"
            className="flex flex-col gap-4"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--ui-radius-sm)] border border-hairline bg-canvas text-primary">
                <Info className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="flex flex-col gap-1.5">
                <h2
                  id="nutrition-disabled-heading"
                  className="font-display text-lg font-bold tracking-[-0.015em] text-ink"
                >
                  Moduł żywienia i nawodnienia jest wyłączony w ustawieniach
                </h2>
                <p className="max-w-[60ch] text-sm leading-relaxed text-muted">
                  Twoje wcześniejsze wpisy są bezpiecznie zachowane w historii.
                  Możesz włączyć ten moduł ponownie w dowolnym momencie bez
                  utraty danych.
                </p>
              </div>
            </div>

            <div>
              <EditorialLinkButton href="/ustawienia" variant="primary">
                <Settings className="h-4 w-4" aria-hidden="true" />
                Przejdź do ustawień
              </EditorialLinkButton>
            </div>
          </section>
        </EditorialSurface>
      </div>
    );
  }

  const waterRatio = summary.totals.waterMl / Math.max(1, summary.waterGoalMl);
  const waterPercent = Math.round(waterRatio * 100);
  const waterBarHeightPct = Math.min(96, Math.max(0, Math.round(waterRatio * 84)));
  const waterSurplusMl = summary.totals.waterMl - summary.waterGoalMl;
  const waterGoalMet = waterSurplusMl >= 0;

  const proteinRatio =
    summary.totals.proteinG / Math.max(1, summary.proteinGoalG);
  const proteinPercent = Math.round(proteinRatio * 100);
  const proteinBarWidthPct = Math.min(100, Math.max(0, Math.round(proteinRatio * 100)));
  const proteinSurplusG = Math.round((summary.totals.proteinG - summary.proteinGoalG) * 10) / 10;
  const proteinGoalMet = proteinSurplusG >= 0;
  const proteinHalfGoal = Math.round(summary.proteinGoalG / 2);

  const cisternStep75 = Math.round(summary.waterGoalMl * 0.75);
  const cisternStep50 = Math.round(summary.waterGoalMl * 0.5);
  const cisternStep25 = Math.round(summary.waterGoalMl * 0.25);

  const isBusy =
    isSubmittingWater || isSubmittingMacros || deletingEntryId !== null;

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

  async function deleteEntry(
    kind: "hydration" | "nutrition",
    id: string,
    successMsg: string
  ) {
    if (deletingEntryId !== null) return;
    setErrorMessage(null);
    setStatusMessage(null);
    setDeletingEntryId(id);

    try {
      const res = await fetch("/api/nutrition", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          id,
          logDate: summary.logDate,
        }),
      });
      const body = (await res.json()) as ApiResponseShape;
      if (!res.ok || !body.ok) {
        const failure = body as Extract<ApiResponseShape, { ok: false }>;
        setErrorMessage(
          failure.message ?? "Nie udało się usunąć wybranego wpisu."
        );
        return;
      }

      setSummary(body.data);
      setStatusMessage(successMsg);
    } catch {
      setErrorMessage("Brak połączenia z serwerem. Spróbuj ponownie.");
    } finally {
      setDeletingEntryId(null);
    }
  }

  async function handleQuickWater(amountMl: number) {
    if (isBusy) return;
    await submitNutritionPayload(
      { logDate: summary.logDate, waterMl: amountMl },
      `Dodano +${amountMl} ml wody.`,
      "water"
    );
  }

  async function handleUndoWater() {
    const latest = summary.hydrationEntries[0];
    if (!latest || isBusy) return;
    await deleteEntry(
      "hydration",
      latest.id,
      `Cofnięto ostatni wpis wody (+${latest.waterMl} ml).`
    );
  }

  async function handleUndoNutrition() {
    const latest = summary.nutritionEntries[0];
    if (!latest || isBusy) return;
    await deleteEntry(
      "nutrition",
      latest.id,
      "Cofnięto ostatni wpis żywieniowy."
    );
  }

  async function handleMacroSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isBusy) return;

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
    <div className="flex flex-col gap-6 pb-8">
      <EditorialHeader
        eyebrow="Cysterna i Białko"
        title="Żywienie i nawodnienie"
        lead={`Proste notowanie bez liczenia każdej kalorii · ${formatDatePl(summary.logDate)}`}
      />

      {errorMessage ? (
        <StatusBanner tone="danger">{errorMessage}</StatusBanner>
      ) : null}

      {statusMessage ? (
        <StatusBanner tone="success">{statusMessage}</StatusBanner>
      ) : null}

      {/* Asymmetric 7/5 Architectural Split: Carlo Scarpa Water Cistern + Travertine Protein Channel */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* LEFT COLUMN (7/12): Carlo Scarpa Photographic Travertine Water Cistern */}
        <EditorialSurface
          variant="slab"
          padding="lg"
          className="flex flex-col gap-4 lg:col-span-7"
        >
          <section
            aria-labelledby="hydration-section-heading"
            className="flex flex-col gap-4"
          >
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Droplets className="h-5 w-5 text-primary" aria-hidden="true" />
                <div>
                  <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-terracotta">
                    Cysterna Carlo Scarpy
                  </p>
                  <h2
                    id="hydration-section-heading"
                    className="font-display text-xl font-bold tracking-[-0.02em] text-ink"
                  >
                    Nawodnienie
                  </h2>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {waterGoalMet ? (
                  <EditorialBadge tone="ok" className="tabular-nums">
                    {waterSurplusMl > 0
                      ? `Cel +${waterSurplusMl} ml`
                      : "Cel osiągnięty"}
                  </EditorialBadge>
                ) : (
                  <EditorialBadge tone="neutral" className="tabular-nums">
                    {waterPercent}% celu
                  </EditorialBadge>
                )}
              </div>
            </div>

            {/* Photographic Travertine Water Cistern */}
            <div
              role="progressbar"
              aria-label="Postęp nawodnienia"
              aria-valuemin={0}
              aria-valuemax={summary.waterGoalMl}
              aria-valuenow={Math.min(
                summary.totals.waterMl,
                summary.waterGoalMl
              )}
              className="grid grid-cols-[minmax(0,1fr)_4.4rem] items-stretch overflow-hidden rounded-[var(--ui-radius-sm)] border border-border-subtle bg-surface"
            >
              <div className="relative aspect-[16/9] min-h-48 overflow-hidden bg-subtle">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={GENERATED_ASSETS.scarpaCisternBasin}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 z-[1] h-full w-full object-cover"
                />

                {/* Recessed water cavity */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[11.2%_7.3%_8.8%_7.4%] z-[2] overflow-hidden"
                >
                  {/* Brushed brass goal line */}
                  <div className="absolute right-0 left-0 bottom-[84%] z-[3] border-t-2 border-dashed border-brass/85" />

                  {/* Translucent multiply water fill */}
                  <div
                    className="absolute right-0 bottom-0 left-0 bg-gradient-to-b from-water-top/75 via-water/80 to-monolith-deep/90 mix-blend-multiply transition-[height] duration-500 ease-[var(--ui-ease-standard)]"
                    style={{ height: `${waterBarHeightPct}%` }}
                  />
                  {/* Specular meniscus sheen */}
                  {waterBarHeightPct > 0 ? (
                    <div
                      className="absolute right-0 bottom-0 left-0 border-t-2 border-primary-fg/80 bg-gradient-to-b from-primary-fg/30 via-transparent to-transparent transition-[height] duration-500 ease-[var(--ui-ease-standard)]"
                      style={{ height: `${waterBarHeightPct}%` }}
                    />
                  ) : null}
                </div>

                {/* Calibrated HUD Readout */}
                <div className="pointer-events-none absolute top-3 right-3 left-3 z-[4] flex flex-wrap items-center justify-between gap-2">
                  <div className="rounded-[var(--ui-radius-sm)] border border-brass/40 border-l-[3px] border-l-brass bg-surface/92 px-2.5 py-1 font-mono text-sm font-semibold text-ink tabular-nums shadow-xs">
                    {summary.totals.waterMl} / {summary.waterGoalMl} ml
                  </div>
                  {waterGoalMet ? (
                    <span className="rounded-[var(--ui-radius-sm)] border border-status-ok-border bg-status-ok-bg px-2 py-0.5 font-mono text-xs font-bold text-status-ok tabular-nums">
                      {waterSurplusMl > 0
                        ? `+${waterSurplusMl} ml`
                        : "Cel osiągnięty"}
                    </span>
                  ) : null}
                </div>
              </div>

              {/* Stepped Scarpa brass scale */}
              <div
                aria-hidden="true"
                className="flex flex-col justify-between border-l-2 border-l-brass bg-surface px-2 py-3 text-right font-mono text-[11px] text-muted tabular-nums"
              >
                <span className="font-semibold text-brass">
                  {summary.waterGoalMl}
                </span>
                <span>{cisternStep75}</span>
                <span>{cisternStep50}</span>
                <span>{cisternStep25}</span>
              </div>
            </div>

            {/* Hydration quick actions + AC-12 Undo */}
            <div className="flex flex-wrap items-center gap-2.5">
              <ActionButton
                type="button"
                variant="primary"
                disabled={isBusy}
                onClick={() => void handleQuickWater(250)}
                className="flex-1 tabular-nums"
              >
                +250 ml
              </ActionButton>
              <ActionButton
                type="button"
                variant="secondary"
                disabled={isBusy}
                onClick={() => void handleQuickWater(500)}
                className="flex-1 tabular-nums"
              >
                +500 ml
              </ActionButton>
              <ActionButton
                type="button"
                variant="quiet"
                disabled={summary.hydrationEntries.length === 0 || isBusy}
                onClick={() => void handleUndoWater()}
                aria-label="Cofnij ostatni wpis wody"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Cofnij
              </ActionButton>
            </div>

            {/* Today's hydration entries with per-entry AC-12 Delete */}
            <div className="mt-1 flex flex-col gap-2 border-t border-hairline pt-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-mono text-xs font-medium uppercase tracking-[0.1em] text-muted">
                  Dzisiejsze porcje wody
                </h3>
                <span className="font-mono text-xs text-muted tabular-nums">
                  {formatEntryCountPl(summary.hydrationEntries.length)}
                </span>
              </div>
              {summary.hydrationEntries.length === 0 ? (
                <p className="text-sm text-muted">
                  Cysterna czeka na pierwszą szklankę wody.
                </p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {summary.hydrationEntries.map((entry) => (
                    <li
                      key={entry.id}
                      className="flex items-center justify-between gap-3 rounded-[var(--ui-radius-sm)] border border-hairline bg-canvas px-3.5 py-2"
                    >
                      <div className="flex items-baseline gap-2.5">
                        <span className="font-mono text-sm font-semibold text-ink tabular-nums">
                          +{entry.waterMl} ml wody
                        </span>
                        <span className="font-mono text-xs text-muted tabular-nums">
                          {formatTimePl(entry.createdAt)}
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          void deleteEntry(
                            "hydration",
                            entry.id,
                            `Usunięto wpis wody (+${entry.waterMl} ml).`
                          )
                        }
                        aria-label={`Usuń wpis wody +${entry.waterMl} ml`}
                        className={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-[var(--ui-radius-sm)] border border-border-subtle bg-surface px-3 text-xs font-semibold text-muted transition-colors hover:border-danger hover:bg-danger-bg hover:text-danger disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS_RING_CLASS}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Usuń
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </EditorialSurface>

        {/* RIGHT COLUMN (5/12): Travertine Protein Channel + Quick Macro Form */}
        <EditorialSurface
          variant="slab"
          padding="lg"
          className="flex flex-col gap-4 lg:col-span-5"
        >
          <section
            aria-labelledby="macro-section-heading"
            className="flex flex-col gap-4"
          >
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Utensils
                  className="h-5 w-5 text-terracotta"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-terracotta">
                    Rynna z trawertynu
                  </p>
                  <h2
                    id="macro-section-heading"
                    className="font-display text-xl font-bold tracking-[-0.02em] text-ink"
                  >
                    Cel białka i makro
                  </h2>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-base font-bold text-ink tabular-nums">
                  {summary.totals.proteinG} / {summary.proteinGoalG} g
                </span>
                <EditorialBadge
                  tone={proteinGoalMet ? "ok" : "neutral"}
                  className="tabular-nums"
                >
                  {proteinGoalMet
                    ? proteinSurplusG > 0
                      ? `+${proteinSurplusG} g`
                      : "Cel osiągnięty"
                    : `${proteinPercent}% celu`}
                </EditorialBadge>
              </div>
            </div>

            {/* Travertine Stone Protein Channel with Brushed Brass Inlay */}
            <div className="flex flex-col gap-1.5">
              <div
                role="progressbar"
                aria-label="Postęp dziennego celu białka"
                aria-valuemin={0}
                aria-valuemax={summary.proteinGoalG}
                aria-valuenow={Math.min(
                  summary.totals.proteinG,
                  summary.proteinGoalG
                )}
                className="relative h-11 overflow-hidden rounded-[var(--ui-radius-sm)] border border-border-subtle bg-subtle"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={GENERATED_ASSETS.proteinStoneChannel}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 z-[1] h-full w-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-x-2 inset-y-2 z-[2] overflow-hidden rounded-[2px] bg-monolith-deep/25 shadow-inner"
                >
                  <div
                    className={`h-full transition-[width] duration-500 ease-[var(--ui-ease-standard)] ${
                      proteinGoalMet
                        ? "bg-gradient-to-r from-brass via-terracotta to-status-ok"
                        : "bg-gradient-to-r from-brass to-terracotta"
                    }`}
                    style={{ width: `${proteinBarWidthPct}%` }}
                  />
                  <span className="pointer-events-none absolute top-0 bottom-0 left-1/2 z-[3] w-px bg-primary-fg/50" />
                </div>
              </div>
              <div className="flex items-center justify-between font-mono text-[11px] text-muted tabular-nums">
                <span>0 g</span>
                <span>{proteinHalfGoal} g · ½</span>
                <span className="font-semibold text-brass">
                  {summary.proteinGoalG} g · cel
                </span>
              </div>
            </div>

            {/* Undo latest nutrition entry + macro totals */}
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs text-muted">
                Podsumowanie dnia
              </span>
              <ActionButton
                type="button"
                variant="quiet"
                disabled={summary.nutritionEntries.length === 0 || isBusy}
                onClick={() => void handleUndoNutrition()}
                aria-label="Cofnij ostatni wpis żywieniowy"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Cofnij
              </ActionButton>
            </div>

            <div className="grid grid-cols-4 gap-2 text-center tabular-nums">
              <div className="rounded-[var(--ui-radius-sm)] border border-hairline bg-canvas px-2 py-2.5">
                <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-muted">
                  Kalorie
                </p>
                <p className="mt-0.5 font-mono text-sm font-bold text-ink">
                  {summary.totals.kcal}
                </p>
              </div>
              <div className="rounded-[var(--ui-radius-sm)] border border-hairline bg-canvas px-2 py-2.5">
                <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-muted">
                  Białko
                </p>
                <p className="mt-0.5 font-mono text-sm font-bold text-ink">
                  {summary.totals.proteinG} g
                </p>
              </div>
              <div className="rounded-[var(--ui-radius-sm)] border border-hairline bg-canvas px-2 py-2.5">
                <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-muted">
                  Węgle
                </p>
                <p className="mt-0.5 font-mono text-sm font-bold text-ink">
                  {summary.totals.carbsG} g
                </p>
              </div>
              <div className="rounded-[var(--ui-radius-sm)] border border-hairline bg-canvas px-2 py-2.5">
                <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-muted">
                  Tłuszcze
                </p>
                <p className="mt-0.5 font-mono text-sm font-bold text-ink">
                  {summary.totals.fatG} g
                </p>
              </div>
            </div>

            {/* Quick macro entry form */}
            <form
              onSubmit={handleMacroSubmit}
              noValidate
              className="flex flex-col gap-3 border-t border-hairline pt-4"
            >
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="nutrition-kcal"
                    className="text-xs font-medium text-muted"
                  >
                    Kalorie (kcal)
                  </label>
                  <EditorialInput
                    id="nutrition-kcal"
                    type="text"
                    inputMode="numeric"
                    value={kcalInput}
                    onChange={(e) => setKcalInput(e.target.value)}
                    placeholder="np. 450"
                    className="tabular-nums"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="nutrition-protein"
                    className="text-xs font-medium text-muted"
                  >
                    Białko (g)
                  </label>
                  <EditorialInput
                    id="nutrition-protein"
                    type="text"
                    inputMode="decimal"
                    value={proteinInput}
                    onChange={(e) => setProteinInput(e.target.value)}
                    placeholder="np. 32"
                    className="tabular-nums"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="nutrition-carbs"
                    className="text-xs font-medium text-muted"
                  >
                    Węglowodany (g)
                  </label>
                  <EditorialInput
                    id="nutrition-carbs"
                    type="text"
                    inputMode="decimal"
                    value={carbsInput}
                    onChange={(e) => setCarbsInput(e.target.value)}
                    placeholder="np. 45"
                    className="tabular-nums"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="nutrition-fat"
                    className="text-xs font-medium text-muted"
                  >
                    Tłuszcze (g)
                  </label>
                  <EditorialInput
                    id="nutrition-fat"
                    type="text"
                    inputMode="decimal"
                    value={fatInput}
                    onChange={(e) => setFatInput(e.target.value)}
                    placeholder="np. 15"
                    className="tabular-nums"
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
                <EditorialInput
                  id="nutrition-note"
                  type="text"
                  maxLength={200}
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="np. Koktajl białkowy lub obiad"
                />
              </div>

              <ActionButton
                type="submit"
                variant="primary"
                disabled={isBusy}
                className="w-full"
              >
                <Flame className="h-4 w-4" aria-hidden="true" />
                {isSubmittingMacros ? "Zapisywanie..." : "Zapisz wpis"}
              </ActionButton>
            </form>

            {/* Today's nutrition entries with per-entry AC-12 Delete */}
            <div className="mt-1 flex flex-col gap-2 border-t border-hairline pt-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-mono text-xs font-medium uppercase tracking-[0.1em] text-muted">
                  Posiłki i makroskładniki
                </h3>
                <span className="font-mono text-xs text-muted tabular-nums">
                  {formatEntryCountPl(summary.nutritionEntries.length)}
                </span>
              </div>
              {summary.nutritionEntries.length === 0 ? (
                <p className="text-sm text-muted">
                  Brak dzisiejszych wpisów żywieniowych.
                </p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {summary.nutritionEntries.map((entry) => {
                    const entryLabel = entry.notePl || "Szybki wpis makro";
                    return (
                      <li
                        key={entry.id}
                        className="flex items-center justify-between gap-3 rounded-[var(--ui-radius-sm)] border border-hairline bg-canvas px-3.5 py-2.5"
                      >
                        <div className="min-w-0 flex flex-col gap-0.5">
                          <span className="truncate text-sm font-medium text-ink">
                            {entryLabel}
                          </span>
                          <span className="font-mono text-xs text-muted tabular-nums">
                            {entry.kcal} kcal · B {entry.proteinG} g · W{" "}
                            {entry.carbsG} g · T {entry.fatG} g ·{" "}
                            {formatTimePl(entry.createdAt)}
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void deleteEntry(
                              "nutrition",
                              entry.id,
                              `Usunięto wpis żywieniowy: ${entryLabel}.`
                            )
                          }
                          aria-label={`Usuń wpis żywieniowy ${entryLabel}`}
                          className={`inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-[var(--ui-radius-sm)] border border-border-subtle bg-surface px-3 text-xs font-semibold text-muted transition-colors hover:border-danger hover:bg-danger-bg hover:text-danger disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS_RING_CLASS}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Usuń
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>
        </EditorialSurface>
      </div>
    </div>
  );
}
