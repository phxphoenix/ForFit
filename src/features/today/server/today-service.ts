import { and, eq } from "drizzle-orm";
import type { AppDb } from "@/db";
import { workoutSessions } from "@/db/schema";
import { getGamificationOverview } from "@/features/gamification/server/gamification-service";
import { getDailyNutritionSummary } from "@/features/nutrition/server/nutrition-service";
import { getDayName, localizeRescueRoutine } from "@/lib/i18n/catalog";
import { parseLocale, type Locale } from "@/lib/i18n/config";
import { getTodayMessages } from "@/lib/i18n/messages/today";
import { listRescueRoutines } from "@/features/rescue/server/rescue-service";
import { getWeeklySchedule } from "@/features/schedule/server/schedule-service";
import { getUserSettings } from "@/features/settings/server/settings-service";
import type {
  TodayDashboardDto,
  TodayRescueRoutineDto,
  TodayScheduleDayDto,
  TodayTemplateSummaryDto,
  TodayUserSummaryDto,
} from "@/features/today/contracts";
import { listWorkoutTemplates } from "@/features/workouts/server/workouts-service";
import { getLocalDateString, getLocalTimeString } from "@/lib/dates";

function buildGreeting(
  displayName: string,
  localTimeHHmm: string,
  locale: Locale
): string {
  const t = getTodayMessages(locale).greetings;
  const hour = Number(localTimeHHmm.slice(0, 2));
  if (Number.isFinite(hour) && hour >= 5 && hour < 12) {
    return t.morning(displayName);
  }
  if (Number.isFinite(hour) && hour >= 12 && hour < 18) {
    return t.afternoon(displayName);
  }
  return t.evening(displayName);
}

function buildSubtitle(
  dayType: "TRAINING" | "RECOVERY" | "REST",
  hasCompletedSessionToday: boolean,
  locale: Locale
): string {
  const t = getTodayMessages(locale).subtitles;
  if (hasCompletedSessionToday) {
    return t.completedToday;
  }
  if (dayType === "TRAINING") {
    return t.training;
  }
  if (dayType === "RECOVERY") {
    return t.recovery;
  }
  return t.rest;
}

/**
 * Aggregates the authenticated user's localized Today dashboard
 * from schedule, active templates, rescue routines, recovery-aware gamification,
 * and conditional nutrition/hydration modules.
 */
export async function getTodayDashboard(
  db: AppDb,
  user: TodayUserSummaryDto,
  now: Date = new Date(),
  localeOverride?: Locale
): Promise<TodayDashboardDto> {
  const settings = await getUserSettings(db, user.id);
  const locale = parseLocale(localeOverride ?? settings.locale);
  const t = getTodayMessages(locale);
  const timezone = settings.timezone;
  const localDate = getLocalDateString(now, timezone);
  const localTime = getLocalTimeString(now, timezone);

  // Run write-capable initializers sequentially on SQLite before parallel reads
  // to avoid single-connection write lock contention and ensure schedule defaults
  // are visible to gamification challenge evaluation.
  const weeklySchedule = await getWeeklySchedule(db, user.id, now);
  const gamification = await getGamificationOverview(db, user.id, now, locale);

  const [templates, routines, todayCompletedRows, nutritionSummary] =
    await Promise.all([
      listWorkoutTemplates(db, user.id),
      listRescueRoutines(db),
      db
        .select({ id: workoutSessions.id })
        .from(workoutSessions)
        .where(
          and(
            eq(workoutSessions.userId, user.id),
            eq(workoutSessions.status, "COMPLETED"),
            eq(workoutSessions.localDate, localDate)
          )
        )
        .limit(1),
      settings.nutritionEnabled
        ? getDailyNutritionSummary(db, user.id, localDate)
        : Promise.resolve(null),
    ]);

  const todayEntry =
    weeklySchedule.entries.find(
      (entry) => entry.dayOfWeek === weeklySchedule.todayDayOfWeek
    ) ?? weeklySchedule.entries[0];

  const todayDayOfWeek = todayEntry?.dayOfWeek ?? weeklySchedule.todayDayOfWeek;
  const todayDayType = todayEntry?.dayType ?? "REST";
  const hasCompletedSessionToday = todayCompletedRows.length > 0;

  const rescheduleTargets =
    todayDayType === "TRAINING"
      ? weeklySchedule.entries
          .filter(
            (entry) =>
              entry.dayOfWeek !== todayDayOfWeek &&
              (entry.dayType === "REST" || entry.dayType === "RECOVERY")
          )
          .map((entry) => ({
            dayOfWeek: entry.dayOfWeek,
            dayLabelPl:
              getDayName(entry.dayOfWeek, locale) || entry.dayLabelPl,
            dayType: entry.dayType as "RECOVERY" | "REST",
          }))
      : [];

  const todaySchedule: TodayScheduleDayDto = {
    dayOfWeek: todayDayOfWeek,
    dayLabelPl: getDayName(todayDayOfWeek, locale) || t.fallbackTodayLabel,
    dayType: todayDayType,
    templateId: todayEntry?.templateId ?? null,
    templateNamePl: todayEntry?.templateNamePl ?? null,
    preferredTime: todayEntry?.preferredTime ?? "18:00",
    hasCompletedSessionToday,
    rescheduleTargets,
  };

  const activeTemplates: TodayTemplateSummaryDto[] = templates.map((tpl) => ({
    id: tpl.id,
    namePl: tpl.namePl,
    descriptionPl: tpl.descriptionPl,
    estimatedMinutes: tpl.estimatedMinutes,
    exerciseCount: tpl.items.length,
  }));

  const rescueRoutines: TodayRescueRoutineDto[] = routines.map((r) => {
    const localized = localizeRescueRoutine(r, locale);
    return {
      id: localized.id,
      slug: localized.slug,
      titlePl: localized.titlePl,
      subtitlePl: localized.subtitlePl,
      durationMinutes: localized.durationMinutes,
      energyLevel: localized.energyLevel,
    };
  });

  const featuredRescue =
    rescueRoutines.find((r) => r.energyLevel === "LOW") ??
    rescueRoutines[0] ??
    null;

  return {
    user: {
      id: user.id,
      displayName: user.displayName,
      isDemo: user.isDemo,
    },
    localDate,
    timezone,
    greetingPl: buildGreeting(user.displayName, localTime, locale),
    subtitlePl: buildSubtitle(todayDayType, hasCompletedSessionToday, locale),
    todaySchedule,
    activeTemplates,
    rescueRoutines,
    featuredRescue,
    gamification,
    nutritionEnabled: settings.nutritionEnabled,
    nutritionSummary: settings.nutritionEnabled ? nutritionSummary : null,
  };
}
