import crypto from "node:crypto";
import { asc, eq } from "drizzle-orm";
import type { AppDb } from "@/db";
import { rescueRoutines, userSettings, workoutSessions } from "@/db/schema";
import { evaluateGamificationForUser } from "@/features/gamification/server/gamification-service";
import {
  CompleteRescueInputSchema,
  type CompleteRescueInput,
  type CompleteRescueResultDto,
  type RescueRoutineDto,
  type RescueStepDto,
} from "@/features/rescue/contracts";
import {
  NotFoundError,
  ValidationError,
  zodErrorToFieldErrors,
} from "@/lib/api";
import { getLocalDateString } from "@/lib/dates";
import {
  DEFAULT_LOCALE,
  localizeErrorMessage,
  localizeFieldErrors,
  type Locale,
} from "@/lib/i18n";
import {
  localizeRescueRoutine,
  localizeRescueTitle,
} from "@/lib/i18n/catalog";

function mapRoutineRow(row: typeof rescueRoutines.$inferSelect): RescueRoutineDto {
  const steps: RescueStepDto[] = Array.isArray(row.stepsJson)
    ? row.stepsJson.map((step) => ({
        titlePl: step.titlePl,
        cuePl: step.cuePl,
        durationSec: step.durationSec,
        svgPoseKey: step.svgPoseKey,
        ...(step.kind ? { kind: step.kind } : {}),
      }))
    : [];

  return {
    id: row.id,
    slug: row.slug,
    titlePl: row.titlePl,
    subtitlePl: row.subtitlePl,
    durationMinutes: row.durationMinutes,
    energyLevel: row.energyLevel,
    steps,
  };
}

/**
 * Lists all curated 10–15 min rescue routines in deterministic order,
 * localized by canonical slug when `locale === "en"`.
 */
export async function listRescueRoutines(
  db: AppDb,
  locale: Locale = DEFAULT_LOCALE
): Promise<RescueRoutineDto[]> {
  const rows = await db
    .select()
    .from(rescueRoutines)
    .orderBy(asc(rescueRoutines.durationMinutes), asc(rescueRoutines.slug));

  return rows.map((row) => localizeRescueRoutine(mapRoutineRow(row), locale));
}

/**
 * Persists a completed 10–15 min RESCUE session and evaluates recovery-aware
 * gamification atomically inside a single IMMEDIATE transaction.
 * Also marks today's localDate as completed in workout_sessions, which suppresses
 * same-day workout push reminders.
 */
export async function completeRescueSession(
  db: AppDb,
  userId: string,
  rawInput: CompleteRescueInput | unknown,
  now: Date = new Date(),
  locale: Locale = DEFAULT_LOCALE
): Promise<CompleteRescueResultDto> {
  const parsed = CompleteRescueInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(
      localizeErrorMessage(
        parsed.error.issues[0]?.message ??
          "Sprawdź poprawność danych sesji ratunkowej.",
        locale
      ),
      localizeFieldErrors(zodErrorToFieldErrors(parsed.error), locale)
    );
  }

  const input = parsed.data;

  return db.transaction(
    async (tx) => {
      const [routine] = await tx
        .select()
        .from(rescueRoutines)
        .where(eq(rescueRoutines.id, input.routineId))
        .limit(1);

      if (!routine) {
        throw new NotFoundError(
          localizeErrorMessage("Nie znaleziono wybranej sesji ratunkowej.", locale)
        );
      }

      const [settings] = await tx
        .select({ timezone: userSettings.timezone })
        .from(userSettings)
        .where(eq(userSettings.userId, userId))
        .limit(1);

      const timezone = settings?.timezone ?? "Europe/Warsaw";
      const localDate = getLocalDateString(now, timezone);

      const stepsDurationSum = Array.isArray(routine.stepsJson)
        ? routine.stepsJson.reduce((acc, step) => acc + step.durationSec, 0)
        : 0;
      const fallbackDurationSec =
        stepsDurationSum > 0 ? stepsDurationSum : routine.durationMinutes * 60;
      const durationSec = input.durationSec ?? fallbackDurationSec;

      const completedAt = now.toISOString();
      const startedAt = new Date(
        now.getTime() - durationSec * 1000
      ).toISOString();
      const sessionId = crypto.randomUUID();
      const notesPl = input.notesPl ?? "";

      await tx.insert(workoutSessions).values({
        id: sessionId,
        userId,
        templateId: null,
        rescueRoutineId: routine.id,
        sessionType: "RESCUE",
        status: "COMPLETED",
        titlePl: routine.titlePl,
        localDate,
        startedAt,
        completedAt,
        durationSec,
        notesPl,
      });

      const gamification = await evaluateGamificationForUser(tx, userId, now);

      return {
        session: {
          id: sessionId,
          userId,
          rescueRoutineId: routine.id,
          sessionType: "RESCUE",
          status: "COMPLETED",
          titlePl: localizeRescueTitle(routine.slug, routine.titlePl, locale),
          localDate,
          startedAt,
          completedAt,
          durationSec,
          notesPl,
        },
        gamification,
      };
    },
    { behavior: "immediate" }
  );
}
