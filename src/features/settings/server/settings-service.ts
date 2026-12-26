import { eq } from "drizzle-orm";
import type { AppDb } from "@/db";
import { userSettings } from "@/db/schema";
import type { UpdateSettingsInput, UserSettingsDto } from "@/lib/contracts";

function toDto(row: typeof userSettings.$inferSelect): UserSettingsDto {
  return {
    userId: row.userId,
    theme: row.theme,
    locale: row.locale,
    targetSessionsPerWeek: row.targetSessionsPerWeek,
    nutritionEnabled: row.nutritionEnabled,
    waterGoalMl: row.waterGoalMl,
    proteinGoalG: row.proteinGoalG,
    quietHoursStart: row.quietHoursStart,
    quietHoursEnd: row.quietHoursEnd,
    timezone: row.timezone,
    remindersEnabled: row.remindersEnabled,
    updatedAt: row.updatedAt,
  };
}

export async function getUserSettings(
  db: AppDb,
  userId: string
): Promise<UserSettingsDto> {
  const rows = await db
    .select()
    .from(userSettings)
    .where(eq(userSettings.userId, userId))
    .limit(1);

  if (rows[0]) {
    return toDto(rows[0]);
  }

  const nowIso = new Date().toISOString();
  await db
    .insert(userSettings)
    .values({
      userId,
      theme: "light",
      locale: "pl",
      targetSessionsPerWeek: 3,
      nutritionEnabled: true,
      waterGoalMl: 2000,
      proteinGoalG: 120,
      quietHoursStart: "22:00",
      quietHoursEnd: "07:30",
      timezone: "Europe/Warsaw",
      remindersEnabled: false,
      updatedAt: nowIso,
    })
    .onConflictDoNothing();

  const reloaded = await db
    .select()
    .from(userSettings)
    .where(eq(userSettings.userId, userId))
    .limit(1);

  return toDto(reloaded[0]!);
}

export async function updateUserSettings(
  db: AppDb,
  userId: string,
  input: UpdateSettingsInput
): Promise<UserSettingsDto> {
  const current = await getUserSettings(db, userId);
  const nowIso = new Date().toISOString();

  await db
    .update(userSettings)
    .set({
      theme: input.theme ?? current.theme,
      locale: input.locale ?? current.locale,
      targetSessionsPerWeek:
        input.targetSessionsPerWeek ?? current.targetSessionsPerWeek,
      nutritionEnabled: input.nutritionEnabled ?? current.nutritionEnabled,
      waterGoalMl: input.waterGoalMl ?? current.waterGoalMl,
      proteinGoalG: input.proteinGoalG ?? current.proteinGoalG,
      quietHoursStart: input.quietHoursStart ?? current.quietHoursStart,
      quietHoursEnd: input.quietHoursEnd ?? current.quietHoursEnd,
      timezone: input.timezone ?? current.timezone,
      remindersEnabled: input.remindersEnabled ?? current.remindersEnabled,
      updatedAt: nowIso,
    })
    .where(eq(userSettings.userId, userId));

  return getUserSettings(db, userId);
}
