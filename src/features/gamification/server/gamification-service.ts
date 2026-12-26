import crypto from "node:crypto";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import type { BaseSQLiteDatabase } from "drizzle-orm/sqlite-core";
import type { ResultSet } from "@libsql/client";
import type { AppDb } from "@/db";
import * as schema from "@/db/schema";
import {
  badges,
  gamificationState,
  scheduleEntries,
  userBadges,
  userSettings,
  weeklyChallenges,
  workoutSessions,
} from "@/db/schema";
import {
  getDayOfWeekMonZero,
  getIsoWeekString,
  getLocalDateString,
  getPreviousIsoWeekString,
  isValidIsoDateString,
  shiftLocalDateDays,
} from "@/lib/dates";
import {
  getDayShortLabel,
  localizeBadge,
  localizeWeeklyChallenge,
} from "@/lib/i18n/catalog";
import { parseLocale, type Locale } from "@/lib/i18n/config";
import type {
  BadgeDto,
  GamificationOverviewDto,
  GamificationStateDto,
  WeekDaySummaryDto,
  WeeklyChallengeDto,
} from "@/features/gamification/contracts";

export type DbExecutor =
  | AppDb
  | BaseSQLiteDatabase<"async", ResultSet, typeof schema>;

function getIsoWeekFromLocalDate(localDate: string): string | null {
  if (!isValidIsoDateString(localDate)) {
    return null;
  }
  const [yStr, mStr, dStr] = localDate.split("-");
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  const utcNoon = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return getIsoWeekString(utcNoon, "UTC");
}

function formatSessionsDescriptionPl(target: number): string {
  if (target === 1) {
    return "Wykonaj 1 sesję treningową lub ratunkową w tym tygodniu.";
  }
  if (target >= 2 && target <= 4) {
    return `Wykonaj ${target} sesje treningowe lub ratunkowe w tym tygodniu.`;
  }
  return `Wykonaj ${target} sesji treningowych lub ratunkowych w tym tygodniu.`;
}

function clampTargetSessions(value: number | undefined): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return 3;
  }
  return Math.min(6, Math.max(1, Math.trunc(value)));
}

/**
 * Idempotently awards a badge to a user by its canonical slug.
 */
export async function awardBadgeBySlug(
  db: DbExecutor,
  userId: string,
  slug: string,
  now: Date = new Date()
): Promise<void> {
  const [badge] = await db
    .select({ id: badges.id })
    .from(badges)
    .where(eq(badges.slug, slug))
    .limit(1);

  if (!badge) {
    return;
  }

  await db
    .insert(userBadges)
    .values({
      id: crypto.randomUUID(),
      userId,
      badgeId: badge.id,
      awardedAt: now.toISOString(),
    })
    .onConflictDoNothing();
}

/**
 * Atomically increments quick swap counter and awards "odwaga-zmiany" badge idempotently.
 */
export async function incrementQuickSwapCount(
  db: DbExecutor,
  userId: string,
  now: Date = new Date()
): Promise<void> {
  const [settings] = await db
    .select({ timezone: userSettings.timezone })
    .from(userSettings)
    .where(eq(userSettings.userId, userId))
    .limit(1);

  const timezone = settings?.timezone ?? "Europe/Warsaw";
  const currentIsoWeek = getIsoWeekString(now, timezone);
  const nowIso = now.toISOString();

  await db
    .insert(gamificationState)
    .values({
      userId,
      weeklyStreakCount: 0,
      longestWeeklyStreak: 0,
      currentIsoWeek,
      currentWeekSessions: 0,
      lastEvaluatedWeek: null,
      totalSessionsCompleted: 0,
      totalRescueSessions: 0,
      totalQuickSwaps: 1,
      updatedAt: nowIso,
    })
    .onConflictDoUpdate({
      target: gamificationState.userId,
      set: {
        totalQuickSwaps: sql`${gamificationState.totalQuickSwaps} + 1`,
        updatedAt: nowIso,
      },
    });

  await awardBadgeBySlug(db, userId, "odwaga-zmiany", now);
}

/**
 * Re-evaluates recovery-aware weekly rhythm, streaks, badges, and weekly challenges for a user.
 * Safe to invoke both directly with `AppDb` or inside an existing Drizzle `tx`.
 */
export async function evaluateGamificationForUser(
  db: DbExecutor,
  userId: string,
  now: Date = new Date()
): Promise<GamificationStateDto> {
  const [settingsRow] = await db
    .select({
      targetSessionsPerWeek: userSettings.targetSessionsPerWeek,
      timezone: userSettings.timezone,
    })
    .from(userSettings)
    .where(eq(userSettings.userId, userId))
    .limit(1);

  const targetSessionsPerWeek = clampTargetSessions(
    settingsRow?.targetSessionsPerWeek
  );
  const timezone = settingsRow?.timezone ?? "Europe/Warsaw";
  const currentIsoWeek = getIsoWeekString(now, timezone);
  const nowIso = now.toISOString();

  const [existingState] = await db
    .select()
    .from(gamificationState)
    .where(eq(gamificationState.userId, userId))
    .limit(1);

  const completedSessions = await db
    .select({
      sessionType: workoutSessions.sessionType,
      localDate: workoutSessions.localDate,
    })
    .from(workoutSessions)
    .where(
      and(
        eq(workoutSessions.userId, userId),
        eq(workoutSessions.status, "COMPLETED")
      )
    );

  // Both STANDARD and RESCUE sessions count equally toward weekly rhythm
  const sessionsByWeek = new Map<string, number>();
  const rescueByWeek = new Map<string, number>();
  let totalSessionsCompleted = 0;
  let totalRescueSessions = 0;

  for (const session of completedSessions) {
    totalSessionsCompleted += 1;
    if (session.sessionType === "RESCUE") {
      totalRescueSessions += 1;
    }

    const isoWeek = getIsoWeekFromLocalDate(session.localDate);
    if (!isoWeek) {
      continue;
    }
    sessionsByWeek.set(isoWeek, (sessionsByWeek.get(isoWeek) ?? 0) + 1);
    if (session.sessionType === "RESCUE") {
      rescueByWeek.set(isoWeek, (rescueByWeek.get(isoWeek) ?? 0) + 1);
    }
  }

  const currentWeekSessions = sessionsByWeek.get(currentIsoWeek) ?? 0;
  const currentWeekRescueSessions = rescueByWeek.get(currentIsoWeek) ?? 0;

  // Walk consecutive qualifying ISO weeks:
  // - Current week adds +1 once targetSessionsPerWeek is met.
  // - Mid-week before week ends preserves prior consecutive qualifying weeks without penalty.
  // - Scheduled REST/RECOVERY days and single missed days made up within the same ISO week never break the streak.
  let weeklyStreakCount = 0;
  if (currentWeekSessions >= targetSessionsPerWeek) {
    weeklyStreakCount += 1;
  }

  let cursorWeek = getPreviousIsoWeekString(currentIsoWeek);
  while ((sessionsByWeek.get(cursorWeek) ?? 0) >= targetSessionsPerWeek) {
    weeklyStreakCount += 1;
    cursorWeek = getPreviousIsoWeekString(cursorWeek);
  }

  // Compute historical longest consecutive run of qualifying ISO weeks
  const qualifyingWeeks = Array.from(sessionsByWeek.entries())
    .filter(([, count]) => count >= targetSessionsPerWeek)
    .map(([week]) => week)
    .sort();

  let historicalLongest = 0;
  let currentRun = 0;
  let prevQualifyingWeek: string | null = null;
  for (const week of qualifyingWeeks) {
    if (
      prevQualifyingWeek !== null &&
      getPreviousIsoWeekString(week) === prevQualifyingWeek
    ) {
      currentRun += 1;
    } else {
      currentRun = 1;
    }
    if (currentRun > historicalLongest) {
      historicalLongest = currentRun;
    }
    prevQualifyingWeek = week;
  }

  const longestWeeklyStreak = Math.max(
    existingState?.longestWeeklyStreak ?? 0,
    historicalLongest,
    weeklyStreakCount
  );
  const totalQuickSwaps = existingState?.totalQuickSwaps ?? 0;

  await db
    .insert(gamificationState)
    .values({
      userId,
      weeklyStreakCount,
      longestWeeklyStreak,
      currentIsoWeek,
      currentWeekSessions,
      lastEvaluatedWeek: currentIsoWeek,
      totalSessionsCompleted,
      totalRescueSessions,
      totalQuickSwaps,
      updatedAt: nowIso,
    })
    .onConflictDoUpdate({
      target: gamificationState.userId,
      set: {
        weeklyStreakCount,
        longestWeeklyStreak,
        currentIsoWeek,
        currentWeekSessions,
        lastEvaluatedWeek: currentIsoWeek,
        totalSessionsCompleted,
        totalRescueSessions,
        updatedAt: nowIso,
      },
    });

  // Idempotent calm badge awards
  const earnedSlugs: string[] = [];
  if (totalSessionsCompleted >= 1) {
    earnedSlugs.push("pierwszy-krok");
  }
  if (weeklyStreakCount >= 1 || qualifyingWeeks.length >= 1) {
    earnedSlugs.push("tydzien-w-rytmie");
  }
  if (totalRescueSessions >= 1) {
    earnedSlugs.push("plan-awaryjny");
  }
  if (totalQuickSwaps >= 1) {
    earnedSlugs.push("odwaga-zmiany");
  }
  if (longestWeeklyStreak >= 4 || weeklyStreakCount >= 4) {
    earnedSlugs.push("konsekwencja-4");
  }

  if (earnedSlugs.length > 0) {
    const matchedBadges = await db
      .select({ id: badges.id })
      .from(badges)
      .where(inArray(badges.slug, earnedSlugs));

    for (const badge of matchedBadges) {
      await db
        .insert(userBadges)
        .values({
          id: crypto.randomUUID(),
          userId,
          badgeId: badge.id,
          awardedAt: nowIso,
        })
        .onConflictDoNothing();
    }
  }

  // Ensure current ISO week gentle challenges exist and reflect live progress
  const userSchedule = await db
    .select({ dayType: scheduleEntries.dayType })
    .from(scheduleEntries)
    .where(eq(scheduleEntries.userId, userId));

  const hasRestOrRecoveryDay = userSchedule.some(
    (entry) => entry.dayType === "REST" || entry.dayType === "RECOVERY"
  );
  const recoveryCredit =
    hasRestOrRecoveryDay || currentWeekRescueSessions >= 1 ? 1 : 0;

  const existingChallenges = await db
    .select()
    .from(weeklyChallenges)
    .where(
      and(
        eq(weeklyChallenges.userId, userId),
        eq(weeklyChallenges.isoWeek, currentIsoWeek)
      )
    );
  const existingBySlug = new Map(
    existingChallenges.map((c) => [c.challengeSlug, c])
  );

  const challengeSpecs = [
    {
      challengeSlug: "tygodniowy-rytm",
      titlePl: "Spokojny rytm tygodnia",
      descriptionPl: formatSessionsDescriptionPl(targetSessionsPerWeek),
      targetCount: targetSessionsPerWeek,
      currentCount: Math.min(currentWeekSessions, targetSessionsPerWeek),
      isCompleted: currentWeekSessions >= targetSessionsPerWeek,
    },
    {
      challengeSlug: "dzien-regeneracji",
      titlePl: "Czas na regenerację",
      descriptionPl:
        "Zaplanuj co najmniej jeden dzień odpoczynku lub mobilizacji.",
      targetCount: 1,
      currentCount: recoveryCredit,
      isCompleted: recoveryCredit >= 1,
    },
  ];

  for (const spec of challengeSpecs) {
    const existing = existingBySlug.get(spec.challengeSlug);
    const completedAt = spec.isCompleted
      ? (existing?.completedAt ?? nowIso)
      : null;

    if (!existing) {
      await db
        .insert(weeklyChallenges)
        .values({
          id: crypto.randomUUID(),
          userId,
          isoWeek: currentIsoWeek,
          challengeSlug: spec.challengeSlug,
          titlePl: spec.titlePl,
          descriptionPl: spec.descriptionPl,
          targetCount: spec.targetCount,
          currentCount: spec.currentCount,
          completedAt,
        })
        .onConflictDoNothing();
    } else {
      await db
        .update(weeklyChallenges)
        .set({
          titlePl: spec.titlePl,
          descriptionPl: spec.descriptionPl,
          targetCount: spec.targetCount,
          currentCount: spec.currentCount,
          completedAt,
        })
        .where(
          and(
            eq(weeklyChallenges.id, existing.id),
            eq(weeklyChallenges.userId, userId)
          )
        );
    }
  }

  return {
    userId,
    weeklyStreakCount,
    longestWeeklyStreak,
    currentIsoWeek,
    currentWeekSessions,
    lastEvaluatedWeek: currentIsoWeek,
    totalSessionsCompleted,
    totalRescueSessions,
    totalQuickSwaps,
    updatedAt: nowIso,
  };
}

/**
 * Evaluates and returns the localized gamification overview for a user.
 */
export async function getGamificationOverview(
  db: DbExecutor,
  userId: string,
  now: Date = new Date(),
  localeOverride?: Locale
): Promise<GamificationOverviewDto> {
  const state = await evaluateGamificationForUser(db, userId, now);

  const [settingsRow] = await db
    .select({
      locale: userSettings.locale,
      targetSessionsPerWeek: userSettings.targetSessionsPerWeek,
      timezone: userSettings.timezone,
    })
    .from(userSettings)
    .where(eq(userSettings.userId, userId))
    .limit(1);

  const locale = parseLocale(localeOverride ?? settingsRow?.locale);
  const targetSessionsPerWeek = clampTargetSessions(
    settingsRow?.targetSessionsPerWeek
  );
  const timezone = settingsRow?.timezone ?? "Europe/Warsaw";

  const [allBadges, earnedRows, challengeRows, weekSessions] = await Promise.all([
    db.select().from(badges).orderBy(asc(badges.id)),
    db
      .select({
        badgeId: userBadges.badgeId,
        awardedAt: userBadges.awardedAt,
      })
      .from(userBadges)
      .where(eq(userBadges.userId, userId)),
    db
      .select()
      .from(weeklyChallenges)
      .where(
        and(
          eq(weeklyChallenges.userId, userId),
          eq(weeklyChallenges.isoWeek, state.currentIsoWeek)
        )
      )
      .orderBy(asc(weeklyChallenges.challengeSlug)),
    db
      .select({
        localDate: workoutSessions.localDate,
        sessionType: workoutSessions.sessionType,
      })
      .from(workoutSessions)
      .where(
        and(
          eq(workoutSessions.userId, userId),
          eq(workoutSessions.status, "COMPLETED")
        )
      ),
  ]);

  const earnedMap = new Map(
    earnedRows.map((row) => [row.badgeId, row.awardedAt])
  );

  const badgeDtos: BadgeDto[] = allBadges.map((badge) => {
    const awardedAt = earnedMap.get(badge.id) ?? null;
    return localizeBadge(
      {
        id: badge.id,
        slug: badge.slug,
        titlePl: badge.titlePl,
        descriptionPl: badge.descriptionPl,
        iconKey: badge.iconKey,
        earned: awardedAt !== null,
        awardedAt,
      },
      locale
    );
  });

  // Sort earned badges first, preserving deterministic order
  badgeDtos.sort((a, b) => Number(b.earned) - Number(a.earned));

  const challengeDtos: WeeklyChallengeDto[] = challengeRows.map((row) =>
    localizeWeeklyChallenge(
      {
        id: row.id,
        isoWeek: row.isoWeek,
        challengeSlug: row.challengeSlug,
        titlePl: row.titlePl,
        descriptionPl: row.descriptionPl,
        targetCount: row.targetCount,
        currentCount: row.currentCount,
        completedAt: row.completedAt,
      },
      locale
    )
  );

  const todayLocal = getLocalDateString(now, timezone);
  const todayDow = getDayOfWeekMonZero(now, timezone);
  const mondayLocal = shiftLocalDateDays(todayLocal, -todayDow);

  const weekDays: WeekDaySummaryDto[] = [];
  for (let i = 0; i < 7; i += 1) {
    const dateStr = shiftLocalDateDays(mondayLocal, i);
    const dayMatches = weekSessions.filter((s) => s.localDate === dateStr);
    weekDays.push({
      date: dateStr,
      dayOfWeek: i,
      dayLabelPl: getDayShortLabel(i, locale),
      hasStandardSession: dayMatches.some((s) => s.sessionType === "STANDARD"),
      hasRescueSession: dayMatches.some((s) => s.sessionType === "RESCUE"),
      isToday: dateStr === todayLocal,
    });
  }

  return {
    state,
    targetSessionsPerWeek,
    currentIsoWeek: state.currentIsoWeek,
    badges: badgeDtos,
    challenges: challengeDtos,
    weekDays,
  };
}
