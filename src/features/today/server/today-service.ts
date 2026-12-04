import { and, eq } from "drizzle-orm";
import type { AppDb } from "@/db";
import { workoutSessions } from "@/db/schema";
import { getGamificationOverview } from "@/features/gamification/server/gamification-service";
import { getDailyNutritionSummary } from "@/features/nutrition/server/nutrition-service";
import { listRescueRoutines } from "@/features/rescue/server/rescue-service";
import { DAY_NAMES_PL } from "@/features/schedule/contracts";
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

function buildGreetingPl(displayName: string, localTimeHHmm: string): string {
  const hour = Number(localTimeHHmm.slice(0, 2));
  if (Number.isFinite(hour) && hour >= 5 && hour < 12) {
    return `Dzień dobry, ${displayName}`;
  }
  if (Number.isFinite(hour) && hour >= 12 && hour < 18) {
    return `Cześć, ${displayName}`;
  }
  return `Dobry wieczór, ${displayName}`;
}

function buildSubtitlePl(
  dayType: "TRAINING" | "RECOVERY" | "REST",
  hasCompletedSessionToday: boolean
): string {
  if (hasCompletedSessionToday) {
    return "Dzisiejszy ruch jest już zaliczony — świetna robota we własnym tempie.";
  }
  if (dayType === "TRAINING") {
    return "Dziś masz zaplanowany trening. Jeśli zabraknie czasu, sesja ratunkowa też utrzymuje Twój rytm.";
  }
  if (dayType === "RECOVERY") {
    return "Dzień spokojnej regeneracji i mobilności — wspiera postęp bez zbędnej presji.";
  }
  return "Dzień odpoczynku. Regeneracja wzmacnia ciało i nigdy nie przerywa Twojej serii.";
}

/**
 * Aggregates the authenticated user's Polish "Dzisiaj" Today dashboard
 * from schedule, active templates, rescue routines, recovery-aware gamification,
 * and conditional nutrition/hydration modules.
 */
export async function getTodayDashboard(
  db: AppDb,
  user: TodayUserSummaryDto,
  now: Date = new Date()
): Promise<TodayDashboardDto> {
  const settings = await getUserSettings(db, user.id);
  const timezone = settings.timezone;
  const localDate = getLocalDateString(now, timezone);
  const localTime = getLocalTimeString(now, timezone);

  // Run write-capable initializers sequentially on SQLite before parallel reads
  // to avoid single-connection write lock contention and ensure schedule defaults
  // are visible to gamification challenge evaluation.
  const weeklySchedule = await getWeeklySchedule(db, user.id, now);
  const gamification = await getGamificationOverview(db, user.id, now);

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
            dayLabelPl: entry.dayLabelPl,
            dayType: entry.dayType as "RECOVERY" | "REST",
          }))
      : [];

  const todaySchedule: TodayScheduleDayDto = {
    dayOfWeek: todayDayOfWeek,
    dayLabelPl:
      todayEntry?.dayLabelPl ?? DAY_NAMES_PL[todayDayOfWeek] ?? "Dzisiaj",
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

  const rescueRoutines: TodayRescueRoutineDto[] = routines.map((r) => ({
    id: r.id,
    slug: r.slug,
    titlePl: r.titlePl,
    subtitlePl: r.subtitlePl,
    durationMinutes: r.durationMinutes,
    energyLevel: r.energyLevel,
  }));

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
    greetingPl: buildGreetingPl(user.displayName, localTime),
    subtitlePl: buildSubtitlePl(todayDayType, hasCompletedSessionToday),
    todaySchedule,
    activeTemplates,
    rescueRoutines,
    featuredRescue,
    gamification,
    nutritionEnabled: settings.nutritionEnabled,
    nutritionSummary: settings.nutritionEnabled ? nutritionSummary : null,
  };
}
