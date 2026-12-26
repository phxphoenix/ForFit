import crypto from "node:crypto";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import type { BaseSQLiteDatabase } from "drizzle-orm/sqlite-core";
import type { ResultSet } from "@libsql/client";
import type { AppDb } from "@/db";
import * as schema from "@/db/schema";
import {
  exercises,
  userSettings,
  workoutSessions,
  workoutSets,
  workoutTemplateItems,
  workoutTemplates,
} from "@/db/schema";
import { isSafeVideoUrl, type ExerciseDto } from "@/features/exercises/contracts";
import {
  evaluateGamificationForUser,
  incrementQuickSwapCount,
} from "@/features/gamification/server/gamification-service";
import {
  CreateTemplateSchema,
  CreateWorkoutSessionSchema,
  UpdateTemplateSchema,
  validateWorkoutSetForType,
  type CreateTemplateInput,
  type CreateWorkoutSessionInput,
  type CreateWorkoutSessionResultDto,
  type PreviousExercisePerformanceDto,
  type UpdateTemplateInput,
  type WorkoutSessionDto,
  type WorkoutSetDto,
  type WorkoutTemplateDto,
  type WorkoutTemplateItemDto,
} from "@/features/workouts/contracts";
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
  zodErrorToFieldErrors,
} from "@/lib/api";
import { getLocalDateString } from "@/lib/dates";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/config";
import {
  localizeExercise,
  localizeExerciseName,
} from "@/lib/i18n/catalog";

type DbExecutor = AppDb | BaseSQLiteDatabase<"async", ResultSet, typeof schema>;
type ExerciseRow = typeof exercises.$inferSelect;

function toExerciseDto(row: ExerciseRow): ExerciseDto {
  return {
    id: row.id,
    slug: row.slug,
    namePl: row.namePl,
    movementPattern: row.movementPattern,
    primaryMuscle: row.primaryMuscle,
    equipment: row.equipment,
    setType: row.setType,
    cuesPl: Array.isArray(row.cuesPl) ? row.cuesPl : [],
    svgPoseKey: row.svgPoseKey,
    videoUrl: isSafeVideoUrl(row.videoUrl) ? row.videoUrl.trim() : null,
    isSystem: row.isSystem,
  };
}

async function resolveAccessibleExercises(
  db: DbExecutor,
  userId: string,
  exerciseIds: string[]
): Promise<Map<string, ExerciseDto>> {
  const uniqueIds = Array.from(new Set(exerciseIds));
  if (uniqueIds.length === 0) {
    return new Map();
  }

  const rows = await db
    .select()
    .from(exercises)
    .where(inArray(exercises.id, uniqueIds));

  const rowMap = new Map(rows.map((r) => [r.id, r]));
  const result = new Map<string, ExerciseDto>();

  for (const id of uniqueIds) {
    const row = rowMap.get(id);
    if (!row) {
      throw new NotFoundError("Nie znaleziono jednego z wybranych ćwiczeń.");
    }
    if (!row.isSystem && row.userId !== userId) {
      throw new ForbiddenError("Brak uprawnień do wybranego ćwiczenia.");
    }
    result.set(id, toExerciseDto(row));
  }

  return result;
}

async function hydrateTemplates(
  db: DbExecutor,
  templateRows: Array<typeof workoutTemplates.$inferSelect>,
  locale: Locale = DEFAULT_LOCALE
): Promise<WorkoutTemplateDto[]> {
  if (templateRows.length === 0) {
    return [];
  }

  const templateIds = templateRows.map((t) => t.id);
  const itemRows = await db
    .select({
      item: workoutTemplateItems,
      exercise: exercises,
    })
    .from(workoutTemplateItems)
    .innerJoin(exercises, eq(workoutTemplateItems.exerciseId, exercises.id))
    .where(inArray(workoutTemplateItems.templateId, templateIds))
    .orderBy(asc(workoutTemplateItems.sortOrder));

  const itemsByTemplate = new Map<string, WorkoutTemplateItemDto[]>();
  for (const row of itemRows) {
    const list = itemsByTemplate.get(row.item.templateId) ?? [];
    list.push({
      id: row.item.id,
      exerciseId: row.item.exerciseId,
      sortOrder: row.item.sortOrder,
      targetSets: row.item.targetSets,
      defaultRestSec: row.item.defaultRestSec,
      exercise: localizeExercise(toExerciseDto(row.exercise), locale),
    });
    itemsByTemplate.set(row.item.templateId, list);
  }

  return templateRows.map((tpl) => ({
    id: tpl.id,
    namePl: tpl.namePl,
    descriptionPl: tpl.descriptionPl,
    estimatedMinutes: tpl.estimatedMinutes,
    createdAt: tpl.createdAt,
    updatedAt: tpl.updatedAt,
    items: itemsByTemplate.get(tpl.id) ?? [],
  }));
}

export async function listWorkoutTemplates(
  db: AppDb,
  userId: string,
  locale: Locale = DEFAULT_LOCALE
): Promise<WorkoutTemplateDto[]> {
  const rows = await db
    .select()
    .from(workoutTemplates)
    .where(eq(workoutTemplates.userId, userId))
    .orderBy(desc(workoutTemplates.updatedAt), asc(workoutTemplates.namePl));

  return hydrateTemplates(db, rows, locale);
}

export async function createWorkoutTemplate(
  db: AppDb,
  userId: string,
  rawInput: CreateTemplateInput | unknown,
  now: Date = new Date(),
  locale: Locale = DEFAULT_LOCALE
): Promise<WorkoutTemplateDto> {
  const parsed = CreateTemplateSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(
      "Sprawdź poprawność danych planu treningowego.",
      zodErrorToFieldErrors(parsed.error)
    );
  }

  const input = parsed.data;
  await resolveAccessibleExercises(
    db,
    userId,
    input.items.map((item) => item.exerciseId)
  );

  const templateId = crypto.randomUUID();
  const nowIso = now.toISOString();

  await db.transaction(
    async (tx) => {
      await tx.insert(workoutTemplates).values({
        id: templateId,
        userId,
        namePl: input.namePl,
        descriptionPl: input.descriptionPl,
        estimatedMinutes: input.estimatedMinutes,
        createdAt: nowIso,
        updatedAt: nowIso,
      });

      await tx.insert(workoutTemplateItems).values(
        input.items.map((item, idx) => ({
          id: crypto.randomUUID(),
          templateId,
          exerciseId: item.exerciseId,
          sortOrder: item.sortOrder ?? idx + 1,
          targetSets: item.targetSets,
          defaultRestSec: item.defaultRestSec,
        }))
      );
    },
    { behavior: "immediate" }
  );

  const createdRows = await db
    .select()
    .from(workoutTemplates)
    .where(
      and(
        eq(workoutTemplates.id, templateId),
        eq(workoutTemplates.userId, userId)
      )
    )
    .limit(1);

  const hydrated = await hydrateTemplates(db, createdRows, locale);
  const created = hydrated[0];
  if (!created) {
    throw new NotFoundError("Nie udało się odczytać utworzonego planu.");
  }
  return created;
}

export async function updateWorkoutTemplate(
  db: AppDb,
  userId: string,
  templateId: string,
  rawInput: UpdateTemplateInput | unknown,
  now: Date = new Date(),
  locale: Locale = DEFAULT_LOCALE
): Promise<WorkoutTemplateDto> {
  const parsed = UpdateTemplateSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(
      "Sprawdź poprawność danych planu treningowego.",
      zodErrorToFieldErrors(parsed.error)
    );
  }

  const existingRows = await db
    .select()
    .from(workoutTemplates)
    .where(eq(workoutTemplates.id, templateId))
    .limit(1);

  const existing = existingRows[0];
  if (!existing) {
    throw new NotFoundError("Nie znaleziono planu treningowego.");
  }
  if (existing.userId !== userId) {
    throw new ForbiddenError(
      "Brak uprawnień do edycji tego planu treningowego."
    );
  }

  const input = parsed.data;
  if (input.items) {
    await resolveAccessibleExercises(
      db,
      userId,
      input.items.map((item) => item.exerciseId)
    );
  }

  const nowIso = now.toISOString();

  await db.transaction(
    async (tx) => {
      await tx
        .update(workoutTemplates)
        .set({
          namePl: input.namePl ?? existing.namePl,
          descriptionPl: input.descriptionPl ?? existing.descriptionPl,
          estimatedMinutes: input.estimatedMinutes ?? existing.estimatedMinutes,
          updatedAt: nowIso,
        })
        .where(
          and(
            eq(workoutTemplates.id, templateId),
            eq(workoutTemplates.userId, userId)
          )
        );

      if (input.items) {
        await tx
          .delete(workoutTemplateItems)
          .where(eq(workoutTemplateItems.templateId, templateId));

        await tx.insert(workoutTemplateItems).values(
          input.items.map((item, idx) => ({
            id: crypto.randomUUID(),
            templateId,
            exerciseId: item.exerciseId,
            sortOrder: item.sortOrder ?? idx + 1,
            targetSets: item.targetSets,
            defaultRestSec: item.defaultRestSec,
          }))
        );
      }
    },
    { behavior: "immediate" }
  );

  const updatedRows = await db
    .select()
    .from(workoutTemplates)
    .where(
      and(
        eq(workoutTemplates.id, templateId),
        eq(workoutTemplates.userId, userId)
      )
    )
    .limit(1);

  const hydrated = await hydrateTemplates(db, updatedRows, locale);
  const updated = hydrated[0];
  if (!updated) {
    throw new NotFoundError("Nie znaleziono planu treningowego.");
  }
  return updated;
}

export async function deleteWorkoutTemplate(
  db: AppDb,
  userId: string,
  templateId: string
): Promise<{ deletedId: string }> {
  const existingRows = await db
    .select({ id: workoutTemplates.id, userId: workoutTemplates.userId })
    .from(workoutTemplates)
    .where(eq(workoutTemplates.id, templateId))
    .limit(1);

  const existing = existingRows[0];
  if (!existing) {
    throw new NotFoundError("Nie znaleziono planu treningowego.");
  }
  if (existing.userId !== userId) {
    throw new ForbiddenError(
      "Brak uprawnień do usunięcia tego planu treningowego."
    );
  }

  await db
    .delete(workoutTemplates)
    .where(
      and(
        eq(workoutTemplates.id, templateId),
        eq(workoutTemplates.userId, userId)
      )
    );

  return { deletedId: templateId };
}

/**
 * Returns the most recent completed sets per exerciseId strictly for `userId`
 * so active workouts prefill previous weights, reps, duration, or distance.
 */
export async function getPreviousExercisePerformance(
  db: AppDb,
  userId: string,
  exerciseIds: string[]
): Promise<Record<string, PreviousExercisePerformanceDto>> {
  const uniqueIds = Array.from(
    new Set(exerciseIds.map((id) => id.trim()).filter(Boolean))
  );
  if (uniqueIds.length === 0) {
    return {};
  }

  const rows = await db
    .select({
      exerciseId: workoutSets.exerciseId,
      sessionId: workoutSessions.id,
      localDate: workoutSessions.localDate,
      setOrder: workoutSets.setOrder,
      reps: workoutSets.reps,
      weightKg: workoutSets.weightKg,
      durationSec: workoutSets.durationSec,
      distanceMeters: workoutSets.distanceMeters,
    })
    .from(workoutSets)
    .innerJoin(workoutSessions, eq(workoutSets.sessionId, workoutSessions.id))
    .where(
      and(
        eq(workoutSets.userId, userId),
        eq(workoutSessions.userId, userId),
        eq(workoutSessions.status, "COMPLETED"),
        eq(workoutSets.completed, true),
        inArray(workoutSets.exerciseId, uniqueIds)
      )
    )
    .orderBy(
      desc(workoutSessions.completedAt),
      desc(workoutSessions.localDate),
      asc(workoutSets.setOrder)
    );

  const latestSessionByExercise = new Map<string, string>();
  const result: Record<string, PreviousExercisePerformanceDto> = {};

  for (const row of rows) {
    const chosenSessionId = latestSessionByExercise.get(row.exerciseId);
    if (!chosenSessionId) {
      latestSessionByExercise.set(row.exerciseId, row.sessionId);
      result[row.exerciseId] = {
        exerciseId: row.exerciseId,
        lastSessionDate: row.localDate,
        sets: [
          {
            setOrder: row.setOrder,
            reps: row.reps,
            weightKg: row.weightKg,
            durationSec: row.durationSec,
            distanceMeters: row.distanceMeters,
          },
        ],
      };
      continue;
    }

    if (chosenSessionId === row.sessionId) {
      result[row.exerciseId]?.sets.push({
        setOrder: row.setOrder,
        reps: row.reps,
        weightKg: row.weightKg,
        durationSec: row.durationSec,
        distanceMeters: row.distanceMeters,
      });
    }
  }

  return result;
}

async function hydrateSessions(
  db: DbExecutor,
  sessionRows: Array<typeof workoutSessions.$inferSelect>,
  userId: string,
  locale: Locale = DEFAULT_LOCALE
): Promise<WorkoutSessionDto[]> {
  if (sessionRows.length === 0) {
    return [];
  }

  const sessionIds = sessionRows.map((s) => s.id);
  const setRows = await db
    .select({
      set: workoutSets,
      exerciseSlug: exercises.slug,
      exerciseNamePl: exercises.namePl,
      exerciseIsSystem: exercises.isSystem,
      setType: exercises.setType,
    })
    .from(workoutSets)
    .innerJoin(exercises, eq(workoutSets.exerciseId, exercises.id))
    .where(
      and(
        eq(workoutSets.userId, userId),
        inArray(workoutSets.sessionId, sessionIds)
      )
    )
    .orderBy(asc(workoutSets.setOrder));

  const setsBySession = new Map<string, WorkoutSetDto[]>();
  for (const row of setRows) {
    const list = setsBySession.get(row.set.sessionId) ?? [];
    list.push({
      id: row.set.id,
      exerciseId: row.set.exerciseId,
      exerciseNamePl: localizeExerciseName(
        row.exerciseSlug,
        row.exerciseNamePl,
        row.exerciseIsSystem,
        locale
      ),
      setType: row.setType,
      setOrder: row.set.setOrder,
      reps: row.set.reps,
      weightKg: row.set.weightKg,
      durationSec: row.set.durationSec,
      distanceMeters: row.set.distanceMeters,
      completed: row.set.completed,
    });
    setsBySession.set(row.set.sessionId, list);
  }

  return sessionRows.map((s) => ({
    id: s.id,
    templateId: s.templateId,
    rescueRoutineId: s.rescueRoutineId,
    sessionType: s.sessionType,
    status: s.status,
    titlePl: s.titlePl,
    localDate: s.localDate,
    startedAt: s.startedAt,
    completedAt: s.completedAt,
    durationSec: s.durationSec,
    notesPl: s.notesPl,
    sets: setsBySession.get(s.id) ?? [],
  }));
}

export async function listWorkoutSessions(
  db: AppDb,
  userId: string,
  limit = 20,
  locale: Locale = DEFAULT_LOCALE
): Promise<WorkoutSessionDto[]> {
  const safeLimit = Math.min(50, Math.max(1, Math.trunc(limit)));
  const rows = await db
    .select()
    .from(workoutSessions)
    .where(eq(workoutSessions.userId, userId))
    .orderBy(desc(workoutSessions.completedAt))
    .limit(safeLimit);

  return hydrateSessions(db, rows, userId, locale);
}

export async function createWorkoutSession(
  db: AppDb,
  userId: string,
  rawInput: CreateWorkoutSessionInput | unknown,
  options?: {
    now?: Date;
    locale?: Locale;
    beforeCommitHook?: () => Promise<void>;
  }
): Promise<CreateWorkoutSessionResultDto> {
  const parsed = CreateWorkoutSessionSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(
      "Sprawdź poprawność zapisanych serii treningowych.",
      zodErrorToFieldErrors(parsed.error)
    );
  }

  const input = parsed.data;
  const now = options?.now ?? new Date();

  if (input.templateId) {
    const tplRows = await db
      .select({ id: workoutTemplates.id, userId: workoutTemplates.userId })
      .from(workoutTemplates)
      .where(eq(workoutTemplates.id, input.templateId))
      .limit(1);

    const tpl = tplRows[0];
    if (!tpl) {
      throw new NotFoundError("Nie znaleziono wybranego planu treningowego.");
    }
    if (tpl.userId !== userId) {
      throw new ForbiddenError(
        "Brak uprawnień do użycia tego planu treningowego."
      );
    }
  }

  const exerciseMap = await resolveAccessibleExercises(
    db,
    userId,
    input.sets.map((s) => s.exerciseId)
  );

  // Enforce strict modality validation against database exercise.setType
  const modalityErrors: Record<string, string[]> = {};
  let firstErrorMessage: string | null = null;

  input.sets.forEach((set, index) => {
    const ex = exerciseMap.get(set.exerciseId);
    if (!ex) {
      return;
    }
    if (set.completed !== false) {
      const msg = validateWorkoutSetForType(ex.setType, set);
      if (msg) {
        modalityErrors[`sets.${index}`] = [msg];
        if (!firstErrorMessage) {
          firstErrorMessage = msg;
        }
      }
    }
  });

  if (firstErrorMessage) {
    throw new ValidationError(firstErrorMessage, modalityErrors);
  }

  const [settingsRow] = await db
    .select({ timezone: userSettings.timezone })
    .from(userSettings)
    .where(eq(userSettings.userId, userId))
    .limit(1);

  const timezone = settingsRow?.timezone ?? "Europe/Warsaw";
  const completedAtDate = input.completedAt ? new Date(input.completedAt) : now;
  const computedDuration =
    input.durationSec !== undefined
      ? input.durationSec
      : input.startedAt
        ? Math.max(
            0,
            Math.min(
              86400,
              Math.round(
                (completedAtDate.getTime() - new Date(input.startedAt).getTime()) /
                  1000
              )
            )
          )
        : 0;
  const startedAtDate = input.startedAt
    ? new Date(input.startedAt)
    : new Date(completedAtDate.getTime() - computedDuration * 1000);

  const sessionId = crypto.randomUUID();
  const localDate =
    input.localDate ?? getLocalDateString(completedAtDate, timezone);
  const startedAtIso = startedAtDate.toISOString();
  const completedAtIso = completedAtDate.toISOString();

  const responseLocale = options?.locale ?? DEFAULT_LOCALE;
  const preparedSets = input.sets.map((s) => {
    const ex = exerciseMap.get(s.exerciseId)!;
    return {
      id: crypto.randomUUID(),
      sessionId,
      userId,
      exerciseId: s.exerciseId,
      exerciseNamePl: localizeExerciseName(
        ex.slug,
        ex.namePl,
        ex.isSystem,
        responseLocale
      ),
      setType: ex.setType,
      setOrder: s.setOrder,
      reps: s.reps ?? null,
      weightKg: s.weightKg ?? null,
      durationSec: s.durationSec ?? null,
      distanceMeters: s.distanceMeters ?? null,
      completed: s.completed ?? true,
    };
  });

  const gamification = await db.transaction(
    async (tx) => {
      await tx.insert(workoutSessions).values({
        id: sessionId,
        userId,
        templateId: input.templateId ?? null,
        rescueRoutineId: null,
        sessionType: "STANDARD",
        status: "COMPLETED",
        titlePl: input.titlePl,
        localDate,
        startedAt: startedAtIso,
        completedAt: completedAtIso,
        durationSec: computedDuration,
        notesPl: input.notesPl,
      });

      await tx.insert(workoutSets).values(
        preparedSets.map((s) => ({
          id: s.id,
          sessionId: s.sessionId,
          userId: s.userId,
          exerciseId: s.exerciseId,
          setOrder: s.setOrder,
          reps: s.reps,
          weightKg: s.weightKg,
          durationSec: s.durationSec,
          distanceMeters: s.distanceMeters,
          completed: s.completed,
        }))
      );

      for (let i = 0; i < input.quickSwapsCount; i += 1) {
        await incrementQuickSwapCount(tx, userId, completedAtDate);
      }

      const evalResult = await evaluateGamificationForUser(
        tx,
        userId,
        completedAtDate
      );

      if (options?.beforeCommitHook) {
        await options.beforeCommitHook();
      }

      return evalResult;
    },
    { behavior: "immediate" }
  );

  return {
    session: {
      id: sessionId,
      templateId: input.templateId ?? null,
      rescueRoutineId: null,
      sessionType: "STANDARD",
      status: "COMPLETED",
      titlePl: input.titlePl,
      localDate,
      startedAt: startedAtIso,
      completedAt: completedAtIso,
      durationSec: computedDuration,
      notesPl: input.notesPl,
      sets: preparedSets.map((s) => ({
        id: s.id,
        exerciseId: s.exerciseId,
        exerciseNamePl: s.exerciseNamePl,
        setType: s.setType,
        setOrder: s.setOrder,
        reps: s.reps,
        weightKg: s.weightKg,
        durationSec: s.durationSec,
        distanceMeters: s.distanceMeters,
        completed: s.completed,
      })),
    },
    gamification,
  };
}

export async function deleteWorkoutSession(
  db: AppDb,
  userId: string,
  sessionId: string,
  now: Date = new Date()
): Promise<{
  deletedId: string;
  gamification: Awaited<ReturnType<typeof evaluateGamificationForUser>>;
}> {
  const existingRows = await db
    .select({ id: workoutSessions.id, userId: workoutSessions.userId })
    .from(workoutSessions)
    .where(eq(workoutSessions.id, sessionId))
    .limit(1);

  const existing = existingRows[0];
  if (!existing) {
    throw new NotFoundError("Nie znaleziono sesji treningowej.");
  }
  if (existing.userId !== userId) {
    throw new ForbiddenError(
      "Brak uprawnień do usunięcia tej sesji treningowej."
    );
  }

  const gamification = await db.transaction(
    async (tx) => {
      await tx
        .delete(workoutSessions)
        .where(
          and(
            eq(workoutSessions.id, sessionId),
            eq(workoutSessions.userId, userId)
          )
        );

      return evaluateGamificationForUser(tx, userId, now);
    },
    { behavior: "immediate" }
  );

  return {
    deletedId: sessionId,
    gamification,
  };
}
