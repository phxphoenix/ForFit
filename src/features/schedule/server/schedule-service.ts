import crypto from "node:crypto";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import type { BaseSQLiteDatabase } from "drizzle-orm/sqlite-core";
import type { ResultSet } from "@libsql/client";
import type { AppDb } from "@/db";
import * as schema from "@/db/schema";
import {
  pushSubscriptions,
  scheduleEntries,
  userSettings,
  workoutTemplates,
  type DayType,
} from "@/db/schema";
import { awardBadgeBySlug } from "@/features/gamification/server/gamification-service";
import {
  type RescheduleInput,
  type RescheduleResultDto,
  type ScheduleEntryDto,
  type ScheduleEntryInput,
  type ScheduleTemplateOptionDto,
  type WeeklyScheduleDto,
} from "@/features/schedule/contracts";
import { ForbiddenError, NotFoundError, ValidationError } from "@/lib/api";
import { getDayOfWeekMonZero } from "@/lib/dates";
import { getEnv, getPushConfig } from "@/lib/env";
import { parseLocale } from "@/lib/i18n/config";
import { getDayName, getDayShortLabel } from "@/lib/i18n/catalog/labels";

type DbExecutor = AppDb | BaseSQLiteDatabase<"async", ResultSet, typeof schema>;

const DEFAULT_WEEK_BLUEPRINT: ReadonlyArray<{
  dayOfWeek: number;
  dayType: DayType;
  preferredTime: string;
}> = [
  { dayOfWeek: 0, dayType: "TRAINING", preferredTime: "18:00" },
  { dayOfWeek: 1, dayType: "REST", preferredTime: "18:00" },
  { dayOfWeek: 2, dayType: "TRAINING", preferredTime: "18:00" },
  { dayOfWeek: 3, dayType: "RECOVERY", preferredTime: "18:00" },
  { dayOfWeek: 4, dayType: "TRAINING", preferredTime: "18:00" },
  { dayOfWeek: 5, dayType: "RECOVERY", preferredTime: "10:30" },
  { dayOfWeek: 6, dayType: "REST", preferredTime: "18:00" },
];

export function getPublicVapidKey(): string | null {
  const current = getEnv();
  return current.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? current.VAPID_PUBLIC_KEY ?? null;
}

async function ensureDefaultScheduleInExecutor(
  db: DbExecutor,
  userId: string,
  nowIso: string
): Promise<void> {
  const existingDays = await db
    .select({ dayOfWeek: scheduleEntries.dayOfWeek })
    .from(scheduleEntries)
    .where(eq(scheduleEntries.userId, userId));

  const present = new Set(existingDays.map((row) => row.dayOfWeek));
  const missing = DEFAULT_WEEK_BLUEPRINT.filter(
    (blueprint) => !present.has(blueprint.dayOfWeek)
  );

  if (missing.length === 0) {
    return;
  }

  await db
    .insert(scheduleEntries)
    .values(
      missing.map((blueprint) => ({
        id: crypto.randomUUID(),
        userId,
        dayOfWeek: blueprint.dayOfWeek,
        dayType: blueprint.dayType,
        templateId: null,
        preferredTime: blueprint.preferredTime,
        updatedAt: nowIso,
      }))
    )
    .onConflictDoNothing();
}

async function readWeeklyScheduleSnapshot(
  db: DbExecutor,
  userId: string,
  now: Date
): Promise<WeeklyScheduleDto> {
  const [entryRows, templateRows, settingsRows, subCountRows] = await Promise.all([
    db
      .select()
      .from(scheduleEntries)
      .where(eq(scheduleEntries.userId, userId))
      .orderBy(asc(scheduleEntries.dayOfWeek)),
    db
      .select({
        id: workoutTemplates.id,
        namePl: workoutTemplates.namePl,
        estimatedMinutes: workoutTemplates.estimatedMinutes,
      })
      .from(workoutTemplates)
      .where(eq(workoutTemplates.userId, userId))
      .orderBy(asc(workoutTemplates.namePl)),
    db
      .select({
        locale: userSettings.locale,
        targetSessionsPerWeek: userSettings.targetSessionsPerWeek,
        remindersEnabled: userSettings.remindersEnabled,
        quietHoursStart: userSettings.quietHoursStart,
        quietHoursEnd: userSettings.quietHoursEnd,
        timezone: userSettings.timezone,
      })
      .from(userSettings)
      .where(eq(userSettings.userId, userId))
      .limit(1),
    db
      .select({ count: sql<number>`count(*)` })
      .from(pushSubscriptions)
      .where(eq(pushSubscriptions.userId, userId)),
  ]);

  const templateMap = new Map(templateRows.map((tpl) => [tpl.id, tpl.namePl]));
  const settingsRow = settingsRows[0];
  const locale = parseLocale(settingsRow?.locale);
  const timezone = settingsRow?.timezone ?? "Europe/Warsaw";

  const entries: ScheduleEntryDto[] = entryRows.map((row) => ({
    id: row.id,
    dayOfWeek: row.dayOfWeek,
    dayLabelPl: getDayName(row.dayOfWeek, locale),
    shortLabelPl: getDayShortLabel(row.dayOfWeek, locale),
    dayType: row.dayType,
    templateId: row.templateId,
    templateNamePl: row.templateId ? (templateMap.get(row.templateId) ?? null) : null,
    preferredTime: row.preferredTime,
    updatedAt: row.updatedAt,
  }));

  const templates: ScheduleTemplateOptionDto[] = templateRows.map((tpl) => ({
    id: tpl.id,
    namePl: tpl.namePl,
    estimatedMinutes: tpl.estimatedMinutes,
  }));

  const vapidPublicKey = getPublicVapidKey();
  const pushConfigured = getPushConfig() !== null;

  return {
    entries,
    templates,
    settings: {
      targetSessionsPerWeek: settingsRow?.targetSessionsPerWeek ?? 3,
      remindersEnabled: settingsRow?.remindersEnabled ?? false,
      quietHoursStart: settingsRow?.quietHoursStart ?? "22:00",
      quietHoursEnd: settingsRow?.quietHoursEnd ?? "07:30",
      timezone,
    },
    vapidPublicKey,
    pushConfigured,
    subscriptionCount: Number(subCountRows[0]?.count ?? 0),
    todayDayOfWeek: getDayOfWeekMonZero(now, timezone),
  };
}

/**
 * Returns the user's Mon-Sun (0..6) weekly schedule, auto-initializing calm defaults
 * inside an immediate SQLite transaction when any day slot is missing.
 */
export async function getWeeklySchedule(
  db: AppDb,
  userId: string,
  now: Date = new Date()
): Promise<WeeklyScheduleDto> {
  const existingDays = await db
    .select({ dayOfWeek: scheduleEntries.dayOfWeek })
    .from(scheduleEntries)
    .where(eq(scheduleEntries.userId, userId));

  if (existingDays.length < 7) {
    const nowIso = now.toISOString();
    await db.transaction(
      async (tx) => {
        await ensureDefaultScheduleInExecutor(tx, userId, nowIso);
      },
      { behavior: "immediate" }
    );
  }

  return readWeeklyScheduleSnapshot(db, userId, now);
}

/**
 * Validates template ownership and updates one or more weekly schedule slots atomically.
 */
export async function upsertWeeklySchedule(
  db: AppDb,
  userId: string,
  entries: ScheduleEntryInput[],
  now: Date = new Date()
): Promise<WeeklyScheduleDto> {
  const templateIds = Array.from(
    new Set(
      entries
        .map((e) => (e.dayType === "REST" ? null : (e.templateId ?? null)))
        .filter((id): id is string => id !== null)
    )
  );

  if (templateIds.length > 0) {
    const matchedTemplates = await db
      .select({ id: workoutTemplates.id, userId: workoutTemplates.userId })
      .from(workoutTemplates)
      .where(inArray(workoutTemplates.id, templateIds));

    const byId = new Map(matchedTemplates.map((t) => [t.id, t]));
    for (const tplId of templateIds) {
      const found = byId.get(tplId);
      if (!found) {
        throw new NotFoundError("Nie znaleziono wybranego planu treningowego.");
      }
      if (found.userId !== userId) {
        throw new ForbiddenError(
          "Nie masz uprawnień do przypisania tego planu treningowego."
        );
      }
    }
  }

  const nowIso = now.toISOString();

  await db.transaction(
    async (tx) => {
      await ensureDefaultScheduleInExecutor(tx, userId, nowIso);

      for (const entry of entries) {
        const resolvedTemplateId =
          entry.dayType === "REST" ? null : (entry.templateId ?? null);

        await tx
          .insert(scheduleEntries)
          .values({
            id: crypto.randomUUID(),
            userId,
            dayOfWeek: entry.dayOfWeek,
            dayType: entry.dayType,
            templateId: resolvedTemplateId,
            preferredTime: entry.preferredTime,
            updatedAt: nowIso,
          })
          .onConflictDoUpdate({
            target: [scheduleEntries.userId, scheduleEntries.dayOfWeek],
            set: {
              dayType: entry.dayType,
              templateId: resolvedTemplateId,
              preferredTime: entry.preferredTime,
              updatedAt: nowIso,
            },
          });
      }
    },
    { behavior: "immediate" }
  );

  return readWeeklyScheduleSnapshot(db, userId, now);
}

/**
 * Guilt-free 1-tap rescheduling: moves a scheduled TRAINING slot and its template
 * from `fromDay` to an available REST/RECOVERY `toDay` inside an immediate transaction,
 * and idempotently awards the "elastycznosc" badge.
 */
export async function rescheduleTrainingDay(
  db: AppDb,
  userId: string,
  input: RescheduleInput,
  options?: {
    now?: Date;
    afterMoveHook?: () => Promise<void>;
  }
): Promise<RescheduleResultDto> {
  if (input.fromDay === input.toDay) {
    throw new ValidationError("Wybierz inny dzień docelowy w tym tygodniu.");
  }

  const now = options?.now ?? new Date();
  const nowIso = now.toISOString();

  await db.transaction(
    async (tx) => {
      await ensureDefaultScheduleInExecutor(tx, userId, nowIso);

      const pairRows = await tx
        .select()
        .from(scheduleEntries)
        .where(
          and(
            eq(scheduleEntries.userId, userId),
            inArray(scheduleEntries.dayOfWeek, [input.fromDay, input.toDay])
          )
        );

      const fromRow = pairRows.find((r) => r.dayOfWeek === input.fromDay);
      const toRow = pairRows.find((r) => r.dayOfWeek === input.toDay);

      if (!fromRow || !toRow) {
        throw new NotFoundError("Nie znaleziono wskazanych dni w planie tygodnia.");
      }

      if (fromRow.dayType !== "TRAINING") {
        throw new ValidationError(
          "Możesz przesunąć wyłącznie dzień zaplanowany jako treningowy."
        );
      }

      if (toRow.dayType === "TRAINING") {
        throw new ValidationError(
          "Wybrany dzień ma już zaplanowany trening. Wybierz dzień odpoczynku lub regeneracji."
        );
      }

      await tx
        .update(scheduleEntries)
        .set({
          dayType: toRow.dayType,
          templateId: toRow.templateId,
          preferredTime: toRow.preferredTime,
          updatedAt: nowIso,
        })
        .where(
          and(
            eq(scheduleEntries.id, fromRow.id),
            eq(scheduleEntries.userId, userId)
          )
        );

      await tx
        .update(scheduleEntries)
        .set({
          dayType: "TRAINING",
          templateId: fromRow.templateId,
          preferredTime: fromRow.preferredTime,
          updatedAt: nowIso,
        })
        .where(
          and(eq(scheduleEntries.id, toRow.id), eq(scheduleEntries.userId, userId))
        );

      if (options?.afterMoveHook) {
        await options.afterMoveHook();
      }

      await awardBadgeBySlug(tx, userId, "elastycznosc", now);
    },
    { behavior: "immediate" }
  );

  const schedule = await readWeeklyScheduleSnapshot(db, userId, now);
  return {
    schedule,
    badgeAwarded: "elastycznosc",
    movedFromDay: input.fromDay,
    movedToDay: input.toDay,
  };
}
