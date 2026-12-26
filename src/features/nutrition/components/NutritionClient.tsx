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
import { useLocale } from "@/lib/i18n/client";
import { toIntlLocale, type Locale } from "@/lib/i18n/config";
import { formatIsoDate } from "@/lib/i18n/format";
import {
  formatNutritionEntryCount,
  getNutritionMessages,
} from "@/lib/i18n/messages/nutrition";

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

function formatTime(isoTimestamp: string, locale: Locale): string {
  try {
    return new Intl.DateTimeFormat(toIntlLocale(locale), {
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(isoTimestamp));
  } catch {
    return "";
  }
}

function formatDateHeading(isoDate: string, locale: Locale): string {
  try {
    return formatIsoDate(isoDate, locale, {
      weekday: "long",
      day: "numeric",
      month: "long",
    });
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
  const { locale } = useLocale();
  const t = getNutritionMessages(locale);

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
          eyebrow={t.header.eyebrow}
          title={t.header.title}
          lead={t.header.disabledLead}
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
                  {t.disabled.heading}
                </h2>
                <p className="max-w-[60ch] text-sm leading-relaxed text-muted">
                  {t.disabled.description}
                </p>
              </div>
            </div>

            <div>
              <EditorialLinkButton href="/ustawienia" variant="primary">
                <Settings className="h-4 w-4" aria-hidden="true" />
                {t.disabled.goToSettings}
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
          firstFieldErr ?? failure.message ?? t.errors.saveFailed
        );
        return false;
      }

      setSummary(body.data);
      setStatusMessage(successMsg);
      return true;
    } catch {
      setErrorMessage(t.errors.networkError);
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
        setErrorMessage(failure.message ?? t.errors.deleteFailed);
        return;
      }

      setSummary(body.data);
      setStatusMessage(successMsg);
    } catch {
      setErrorMessage(t.errors.networkError);
    } finally {
      setDeletingEntryId(null);
    }
  }

  async function handleQuickWater(amountMl: number) {
    if (isBusy) return;
    await submitNutritionPayload(
      { logDate: summary.logDate, waterMl: amountMl },
      t.hydration.addedSuccess(amountMl),
      "water"
    );
  }

  async function handleUndoWater() {
    const latest = summary.hydrationEntries[0];
    if (!latest || isBusy) return;
    await deleteEntry(
      "hydration",
      latest.id,
      t.hydration.undoSuccess(latest.waterMl)
    );
  }

  async function handleUndoNutrition() {
    const latest = summary.nutritionEntries[0];
    if (!latest || isBusy) return;
    await deleteEntry("nutrition", latest.id, t.macros.undoSuccess);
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
      setErrorMessage(t.errors.invalidNumbers);
      return;
    }

    if (
      (kcal ?? 0) <= 0 &&
      (proteinG ?? 0) <= 0 &&
      (carbsG ?? 0) <= 0 &&
      (fatG ?? 0) <= 0
    ) {
      setErrorMessage(t.errors.emptyMacro);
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
      t.macros.savedSuccess,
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
        eyebrow={t.header.eyebrow}
        title={t.header.title}
        lead={t.header.lead(formatDateHeading(summary.logDate, locale))}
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
                    {t.hydration.eyebrow}
                  </p>
                  <h2
                    id="hydration-section-heading"
                    className="font-display text-xl font-bold tracking-[-0.02em] text-ink"
                  >
                    {t.hydration.heading}
                  </h2>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {waterGoalMet ? (
                  <EditorialBadge tone="ok" className="tabular-nums">
                    {waterSurplusMl > 0
                      ? t.hydration.goalSurplus(waterSurplusMl)
                      : t.hydration.goalMet}
                  </EditorialBadge>
                ) : (
                  <EditorialBadge tone="neutral" className="tabular-nums">
                    {t.hydration.percentOfGoal(waterPercent)}
                  </EditorialBadge>
                )}
              </div>
            </div>

            {/* Photographic Travertine Water Cistern */}
            <div
              role="progressbar"
              aria-label={t.hydration.progressAriaLabel}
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
                        : t.hydration.goalMet}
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
                aria-label={t.hydration.undoAriaLabel}
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                {t.hydration.undo}
              </ActionButton>
            </div>

            {/* Today's hydration entries with per-entry AC-12 Delete */}
            <div className="mt-1 flex flex-col gap-2 border-t border-hairline pt-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-mono text-xs font-medium uppercase tracking-[0.1em] text-muted">
                  {t.hydration.entriesHeading}
                </h3>
                <span className="font-mono text-xs text-muted tabular-nums">
                  {formatNutritionEntryCount(
                    summary.hydrationEntries.length,
                    locale
                  )}
                </span>
              </div>
              {summary.hydrationEntries.length === 0 ? (
                <p className="text-sm text-muted">
                  {t.hydration.empty}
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
                          {t.hydration.entryLabel(entry.waterMl)}
                        </span>
                        <span className="font-mono text-xs text-muted tabular-nums">
                          {formatTime(entry.createdAt, locale)}
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          void deleteEntry(
                            "hydration",
                            entry.id,
                            t.hydration.deleteSuccess(entry.waterMl)
                          )
                        }
                        aria-label={t.hydration.deleteAriaLabel(entry.waterMl)}
                        className={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-[var(--ui-radius-sm)] border border-border-subtle bg-surface px-3 text-xs font-semibold text-muted transition-colors hover:border-danger hover:bg-danger-bg hover:text-danger disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS_RING_CLASS}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        {t.hydration.delete}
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
                    {t.macros.eyebrow}
                  </p>
                  <h2
                    id="macro-section-heading"
                    className="font-display text-xl font-bold tracking-[-0.02em] text-ink"
                  >
                    {t.macros.heading}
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
                      : t.hydration.goalMet
                    : t.hydration.percentOfGoal(proteinPercent)}
                </EditorialBadge>
              </div>
            </div>

            {/* Travertine Stone Protein Channel with Brushed Brass Inlay */}
            <div className="flex flex-col gap-1.5">
              <div
                role="progressbar"
                aria-label={t.macros.progressAriaLabel}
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
                  {summary.proteinGoalG} g · {t.macros.goalMarker}
                </span>
              </div>
            </div>

            {/* Undo latest nutrition entry + macro totals */}
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs text-muted">
                {t.macros.daySummary}
              </span>
              <ActionButton
                type="button"
                variant="quiet"
                disabled={summary.nutritionEntries.length === 0 || isBusy}
                onClick={() => void handleUndoNutrition()}
                aria-label={t.macros.undoAriaLabel}
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                {t.macros.undo}
              </ActionButton>
            </div>

            <div className="grid grid-cols-4 gap-2 text-center tabular-nums">
              <div className="rounded-[var(--ui-radius-sm)] border border-hairline bg-canvas px-2 py-2.5">
                <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-muted">
                  {t.macros.totals.calories}
                </p>
                <p className="mt-0.5 font-mono text-sm font-bold text-ink">
                  {summary.totals.kcal}
                </p>
              </div>
              <div className="rounded-[var(--ui-radius-sm)] border border-hairline bg-canvas px-2 py-2.5">
                <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-muted">
                  {t.macros.totals.protein}
                </p>
                <p className="mt-0.5 font-mono text-sm font-bold text-ink">
                  {summary.totals.proteinG} g
                </p>
              </div>
              <div className="rounded-[var(--ui-radius-sm)] border border-hairline bg-canvas px-2 py-2.5">
                <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-muted">
                  {t.macros.totals.carbs}
                </p>
                <p className="mt-0.5 font-mono text-sm font-bold text-ink">
                  {summary.totals.carbsG} g
                </p>
              </div>
              <div className="rounded-[var(--ui-radius-sm)] border border-hairline bg-canvas px-2 py-2.5">
                <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-muted">
                  {t.macros.totals.fat}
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
                    {t.macros.form.kcalLabel}
                  </label>
                  <EditorialInput
                    id="nutrition-kcal"
                    type="text"
                    inputMode="numeric"
                    value={kcalInput}
                    onChange={(e) => setKcalInput(e.target.value)}
                    placeholder={t.macros.form.kcalPlaceholder}
                    className="tabular-nums"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="nutrition-protein"
                    className="text-xs font-medium text-muted"
                  >
                    {t.macros.form.proteinLabel}
                  </label>
                  <EditorialInput
                    id="nutrition-protein"
                    type="text"
                    inputMode="decimal"
                    value={proteinInput}
                    onChange={(e) => setProteinInput(e.target.value)}
                    placeholder={t.macros.form.proteinPlaceholder}
                    className="tabular-nums"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="nutrition-carbs"
                    className="text-xs font-medium text-muted"
                  >
                    {t.macros.form.carbsLabel}
                  </label>
                  <EditorialInput
                    id="nutrition-carbs"
                    type="text"
                    inputMode="decimal"
                    value={carbsInput}
                    onChange={(e) => setCarbsInput(e.target.value)}
                    placeholder={t.macros.form.carbsPlaceholder}
                    className="tabular-nums"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="nutrition-fat"
                    className="text-xs font-medium text-muted"
                  >
                    {t.macros.form.fatLabel}
                  </label>
                  <EditorialInput
                    id="nutrition-fat"
                    type="text"
                    inputMode="decimal"
                    value={fatInput}
                    onChange={(e) => setFatInput(e.target.value)}
                    placeholder={t.macros.form.fatPlaceholder}
                    className="tabular-nums"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="nutrition-note"
                  className="text-xs font-medium text-muted"
                >
                  {t.macros.form.noteLabel}
                </label>
                <EditorialInput
                  id="nutrition-note"
                  type="text"
                  maxLength={200}
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder={t.macros.form.notePlaceholder}
                />
              </div>

              <ActionButton
                type="submit"
                variant="primary"
                disabled={isBusy}
                className="w-full"
              >
                <Flame className="h-4 w-4" aria-hidden="true" />
                {isSubmittingMacros
                  ? t.macros.form.submitting
                  : t.macros.form.submit}
              </ActionButton>
            </form>

            {/* Today's nutrition entries with per-entry AC-12 Delete */}
            <div className="mt-1 flex flex-col gap-2 border-t border-hairline pt-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-mono text-xs font-medium uppercase tracking-[0.1em] text-muted">
                  {t.macros.entriesHeading}
                </h3>
                <span className="font-mono text-xs text-muted tabular-nums">
                  {formatNutritionEntryCount(
                    summary.nutritionEntries.length,
                    locale
                  )}
                </span>
              </div>
              {summary.nutritionEntries.length === 0 ? (
                <p className="text-sm text-muted">
                  {t.macros.empty}
                </p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {summary.nutritionEntries.map((entry) => {
                    const entryLabel =
                      entry.notePl || t.macros.defaultEntryLabel;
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
                            {entry.kcal} kcal · {t.macros.abbr.protein}{" "}
                            {entry.proteinG} g · {t.macros.abbr.carbs}{" "}
                            {entry.carbsG} g · {t.macros.abbr.fat}{" "}
                            {entry.fatG} g ·{" "}
                            {formatTime(entry.createdAt, locale)}
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void deleteEntry(
                              "nutrition",
                              entry.id,
                              t.macros.deleteSuccess(entryLabel)
                            )
                          }
                          aria-label={t.macros.deleteAriaLabel(entryLabel)}
                          className={`inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-[var(--ui-radius-sm)] border border-border-subtle bg-surface px-3 text-xs font-semibold text-muted transition-colors hover:border-danger hover:bg-danger-bg hover:text-danger disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS_RING_CLASS}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          {t.macros.delete}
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
