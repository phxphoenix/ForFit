"use client";

import { useState } from "react";
import { CheckCircle2, RefreshCw, ShieldCheck, Sparkles } from "lucide-react";
import type { GamificationOverviewDto } from "@/features/gamification/contracts";
import {
  ActionButton,
  EditorialBadge,
  EditorialHeader,
  EditorialLinkButton,
  EditorialSurface,
  StatusBanner,
} from "@/components/ui/editorial-primitives";
import { GENERATED_ASSETS } from "@/components/ui/theme-constants";

type GamificationClientProps = {
  initialOverview: GamificationOverviewDto;
};

type ApiResponseShape =
  | { ok: true; data: GamificationOverviewDto }
  | { ok: false; code: string; message: string };

/**
 * Carlo Scarpa geometric equilibrium seal emblem (44x44 inline SVG using CSS tokens).
 */
function ScarpaSealEmblem({
  iconKey,
  earned,
}: {
  iconKey: string;
  earned: boolean;
}) {
  const stroke = earned ? "var(--ui-primary)" : "var(--ui-border)";
  const accent = earned ? "var(--ui-accent-warm)" : "var(--ui-border)";
  const brass = earned ? "var(--ui-brass)" : "var(--ui-border)";

  return (
    <svg
      viewBox="0 0 44 44"
      className="h-11 w-11 shrink-0"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="2"
        y="2"
        width="40"
        height="40"
        stroke={brass}
        strokeWidth="1.25"
      />
      {iconKey === "sprout" || iconKey === "calendar-check" ? (
        <>
          <path
            d="M12 36 V14 H22 V24 H32 V36 Z"
            stroke={stroke}
            strokeWidth="1.75"
          />
          <line
            x1="10"
            y1="10"
            x2="34"
            y2="10"
            stroke={accent}
            strokeWidth="2"
          />
        </>
      ) : iconKey === "heart-handshake" ? (
        <>
          <rect
            x="8"
            y="19"
            width="28"
            height="6"
            stroke={accent}
            strokeWidth="1.75"
          />
          <line
            x1="8"
            y1="31"
            x2="36"
            y2="31"
            stroke={stroke}
            strokeWidth="1.5"
          />
        </>
      ) : iconKey === "refresh-cw" || iconKey === "arrow-left-right" ? (
        <>
          <circle cx="22" cy="22" r="10" stroke={stroke} strokeWidth="1.75" />
          <circle cx="22" cy="22" r="4" fill={accent} />
        </>
      ) : (
        <>
          <path
            d="M10 34 H34 V24 H24 V16 H10 Z"
            stroke={stroke}
            strokeWidth="1.75"
          />
          <circle cx="29" cy="13" r="5" fill={stroke} />
        </>
      )}
    </svg>
  );
}

function formatPlDate(isoString: string): string {
  try {
    return new Intl.DateTimeFormat("pl-PL", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date(isoString));
  } catch {
    return isoString.slice(0, 10);
  }
}

function formatWeeksPl(count: number): string {
  if (count === 1) return "1 tydzień";
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} tygodnie`;
  }
  return `${count} tygodni`;
}

export function GamificationClient({
  initialOverview,
}: GamificationClientProps) {
  const [overview, setOverview] =
    useState<GamificationOverviewDto>(initialOverview);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    state,
    targetSessionsPerWeek,
    currentIsoWeek,
    badges,
    challenges,
    weekDays,
  } = overview;

  const progressRatio = Math.min(
    100,
    Math.round(
      (Math.min(state.currentWeekSessions, targetSessionsPerWeek) /
        Math.max(1, targetSessionsPerWeek)) *
        100
    )
  );
  const goalReachedThisWeek =
    state.currentWeekSessions >= targetSessionsPerWeek;
  const earnedCount = badges.filter((b) => b.earned).length;

  async function handleRefresh() {
    if (isRefreshing) return;
    setIsRefreshing(true);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/gamification", { method: "GET" });
      const body = (await res.json()) as ApiResponseShape;
      if (!res.ok || !body.ok) {
        setErrorMessage(
          !body.ok && body.message
            ? body.message
            : "Nie udało się odświeżyć podsumowania rytmu."
        );
        return;
      }
      setOverview(body.data);
    } catch {
      setErrorMessage("Brak połączenia z serwerem. Spróbuj ponownie.");
    } finally {
      setIsRefreshing(false);
    }
  }

  return (
    <div className="flex flex-col gap-6 pb-8">
      <EditorialHeader
        eyebrow="Artefakty Równowagi · Rytm Pawilonu"
        title="Twój rytm i odznaki"
        lead="Spokojna konsekwencja bez presji — liczy się rytm całego tygodnia."
        action={
          <ActionButton
            variant="secondary"
            onClick={handleRefresh}
            disabled={isRefreshing}
            aria-label="Odśwież rytm"
            className="min-w-11 px-3.5"
          >
            <RefreshCw
              className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span className="hidden sm:inline">Odśwież</span>
          </ActionButton>
        }
      />

      {errorMessage ? (
        <StatusBanner tone="danger">{errorMessage}</StatusBanner>
      ) : null}

      {/* Weekly Rhythm Telemetry */}
      <section aria-labelledby="rytm-weekly-heading">
        <EditorialSurface variant="slab" padding="md">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-terracotta">
                Telemetria tygodnia
              </p>
              <h2
                id="rytm-weekly-heading"
                className="font-display text-xl font-bold tracking-[-0.02em] text-ink"
              >
                Rytm tego tygodnia
              </h2>
              <p className="font-mono text-xs text-muted tabular-nums">
                Tydzień ISO {currentIsoWeek}
              </p>
            </div>
            <p className="font-mono text-3xl font-semibold tracking-tight text-ink tabular-nums">
              {state.currentWeekSessions} / {targetSessionsPerWeek}
            </p>
          </div>

          <div
            role="progressbar"
            aria-label="Postęp tygodniowego rytmu"
            aria-valuemin={0}
            aria-valuemax={targetSessionsPerWeek}
            aria-valuenow={Math.min(
              state.currentWeekSessions,
              targetSessionsPerWeek
            )}
            className="mt-4 h-3 w-full overflow-hidden rounded-[var(--ui-radius-sm)] border border-hairline bg-subtle"
          >
            <div
              className="h-full bg-primary transition-all duration-300"
              style={{ width: `${progressRatio}%` }}
            />
          </div>

          <p className="mt-3 text-sm leading-relaxed text-ink">
            {goalReachedThisWeek
              ? "Cel tygodnia został osiągnięty — czas na spokojną regenerację."
              : `Zostało jeszcze ${targetSessionsPerWeek - state.currentWeekSessions} ${
                  targetSessionsPerWeek - state.currentWeekSessions === 1
                    ? "spotkanie"
                    : "spotkania"
                } z ruchem w tym tygodniu.`}
          </p>

          {/* 7-day Monday-Sunday colonnade rhythm strip */}
          <div
            aria-label="Aktywność w poszczególnych dniach tygodnia"
            className="mt-4 grid grid-cols-7 gap-1.5 sm:gap-2"
          >
            {weekDays.map((day) => {
              const hasAny = day.hasStandardSession || day.hasRescueSession;
              return (
                <div
                  key={day.date}
                  className={`flex flex-col items-center gap-1.5 rounded-[var(--ui-radius-sm)] border px-1 py-2.5 text-center ${
                    day.isToday
                      ? "border-terracotta border-t-2 border-t-terracotta bg-warm-soft/60"
                      : "border-hairline bg-canvas"
                  }`}
                >
                  <span className="font-mono text-xs font-semibold uppercase tracking-[0.06em] text-muted">
                    {day.dayLabelPl}
                  </span>
                  <span
                    aria-label={
                      day.hasStandardSession
                        ? `${day.dayLabelPl}: ukończony trening`
                        : day.hasRescueSession
                          ? `${day.dayLabelPl}: ukończona sesja ratunkowa`
                          : `${day.dayLabelPl}: regeneracja lub dzień wolny`
                    }
                    className={`flex h-7 w-7 items-center justify-center rounded-[var(--ui-radius-sm)] font-mono text-xs font-semibold ${
                      day.hasStandardSession
                        ? "bg-primary text-primary-fg"
                        : day.hasRescueSession
                          ? "bg-terracotta text-monolith-fg"
                          : "bg-subtle text-muted"
                    }`}
                  >
                    {hasAny ? "✓" : "·"}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Recovery-aware explanation */}
          <div className="mt-4 flex items-start gap-3 rounded-[var(--ui-radius-sm)] border border-hairline border-l-4 border-l-brass bg-canvas px-4 py-3">
            <ShieldCheck
              className="mt-0.5 h-5 w-5 shrink-0 text-primary"
              aria-hidden="true"
            />
            <ul className="flex flex-col gap-1 text-xs leading-relaxed text-muted">
              <li>
                Dni odpoczynku i regeneracji nigdy nie przerywają Twojej serii.
              </li>
              <li>
                10–15 minutowe{" "}
                <strong className="font-semibold text-ink">
                  Sesje ratunkowe
                </strong>{" "}
                wliczają się do celu tygodnia i chronią rytm w słabszy dzień.
              </li>
              <li>
                Pojedynczy opuszczony trening możesz bez stresu nadrobić w innym
                dniu tego samego tygodnia.
              </li>
            </ul>
          </div>
        </EditorialSurface>
      </section>

      {/* Streak & Lifetime Editorial Telemetry */}
      <section
        aria-label="Podsumowanie serii i sesji"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2"
      >
        <EditorialSurface variant="slab" padding="md">
          <p className="font-mono text-xs font-medium uppercase tracking-[0.1em] text-muted">
            Aktualna seria rytmu
          </p>
          <p className="mt-1.5 font-display text-3xl font-bold tracking-tight text-ink tabular-nums">
            {formatWeeksPl(state.weeklyStreakCount)}
          </p>
          <p className="mt-1 font-mono text-xs text-muted tabular-nums">
            Rekord: {formatWeeksPl(state.longestWeeklyStreak)}
          </p>
        </EditorialSurface>

        <EditorialSurface variant="slab" padding="md">
          <p className="font-mono text-xs font-medium uppercase tracking-[0.1em] text-muted">
            Ukończone sesje
          </p>
          <p className="mt-1.5 font-display text-3xl font-bold tracking-tight text-ink tabular-nums">
            {state.totalSessionsCompleted}
          </p>
          <p className="mt-1 font-mono text-xs text-muted tabular-nums">
            W tym ratunkowe: {state.totalRescueSessions}
          </p>
        </EditorialSurface>
      </section>

      {/* Weekly Challenges */}
      <section aria-labelledby="rytm-challenges-heading">
        <EditorialSurface variant="slab" padding="md">
          <div className="flex items-center gap-2.5">
            <Sparkles
              className="h-5 w-5 text-terracotta"
              aria-hidden="true"
            />
            <h2
              id="rytm-challenges-heading"
              className="font-display text-xl font-bold tracking-[-0.02em] text-ink"
            >
              Łagodne wyzwania tygodnia
            </h2>
          </div>

          <div className="mt-4 flex flex-col gap-3">
            {challenges.map((challenge) => {
              const pct = Math.min(
                100,
                Math.round(
                  (Math.min(challenge.currentCount, challenge.targetCount) /
                    Math.max(1, challenge.targetCount)) *
                    100
                )
              );
              const done = challenge.completedAt !== null;
              return (
                <div
                  key={challenge.id}
                  className="rounded-[var(--ui-radius-sm)] border border-hairline bg-canvas p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-ink">
                        {challenge.titlePl}
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-muted">
                        {challenge.descriptionPl}
                      </p>
                    </div>
                    <EditorialBadge
                      tone={done ? "ok" : "neutral"}
                      className="shrink-0 tabular-nums"
                    >
                      {done
                        ? "Ukończone"
                        : `${challenge.currentCount} / ${challenge.targetCount}`}
                    </EditorialBadge>
                  </div>
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-[var(--ui-radius-sm)] bg-subtle">
                    <div
                      className={`h-full transition-all duration-300 ${
                        done ? "bg-status-ok" : "bg-primary"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </EditorialSurface>
      </section>

      {/* Artefakty Równowagi — Scarpa Equilibrium Gallery */}
      <section aria-labelledby="rytm-badges-heading">
        <EditorialSurface variant="slab" padding="md">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-hairline pb-4">
            <div>
              <p className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-terracotta">
                Artefakty Równowagi
              </p>
              <h2
                id="rytm-badges-heading"
                className="font-display text-xl font-bold tracking-[-0.02em] text-ink"
              >
                Spokojne odznaki
              </h2>
            </div>
            <EditorialBadge tone="accent" className="tabular-nums">
              {earnedCount} / {badges.length}
            </EditorialBadge>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[0.88fr_1.12fr] lg:items-stretch">
            {/* Sculptural Scarpa Artifacts Photograph */}
            <figure className="relative flex min-h-[16rem] flex-col overflow-hidden rounded-[var(--ui-radius-sm)] border border-hairline bg-surface-tinted">
              <img
                src={GENERATED_ASSETS.scarpaArtifacts}
                alt="Rzeźba z trawertynu, szczotkowanego mosiądzu i kobaltowej kuli symbolizująca równowagę"
                className="h-full w-full flex-1 object-cover"
              />
              <figcaption className="border-t border-hairline bg-canvas px-3.5 py-2.5 font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                Trawertyn · mosiądz · kobaltowa kula równowagi
              </figcaption>
            </figure>

            {/* Equilibrium Seals Grid */}
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {badges.map((badge) => (
                <li
                  key={badge.id}
                  className={`flex flex-col gap-2.5 rounded-[var(--ui-radius-sm)] border border-hairline border-l-[3px] bg-canvas p-4 ${
                    badge.earned
                      ? "border-l-brass"
                      : "border-l-border-subtle opacity-75"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <ScarpaSealEmblem
                      iconKey={badge.iconKey}
                      earned={badge.earned}
                    />
                    {badge.earned ? (
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-status-ok"
                        aria-hidden="true"
                      />
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-base font-bold tracking-[-0.015em] text-ink">
                      {badge.titlePl}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-muted">
                      {badge.descriptionPl}
                    </p>
                  </div>
                  <p className="mt-auto border-t border-hairline pt-2 font-mono text-[11px] font-medium text-muted tabular-nums">
                    {badge.earned && badge.awardedAt
                      ? `Zdobyta: ${formatPlDate(badge.awardedAt)}`
                      : "Do zdobycia w swoim tempie"}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </EditorialSurface>
      </section>

      {/* Helpful actions */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <EditorialLinkButton href="/ratunkowe" variant="primary">
          Sesja ratunkowa (10–15 min)
        </EditorialLinkButton>
        <EditorialLinkButton href="/ustawienia" variant="secondary">
          Cel tygodnia w ustawieniach
        </EditorialLinkButton>
      </div>
    </div>
  );
}
