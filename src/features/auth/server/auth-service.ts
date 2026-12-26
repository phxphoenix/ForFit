import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import type { AppDb } from "@/db";
import { ensureDemoSeeded } from "@/db/seed";
import { gamificationState, userSettings, users } from "@/db/schema";
import { ConflictError, UnauthorizedError } from "@/lib/api";
import { getIsoWeekString } from "@/lib/dates";
import { parseLocale, type Locale } from "@/lib/i18n/config";
import type { AuthUserDto, LoginInput, RegisterInput } from "@/features/auth/contracts";
import { hashPassword, verifyPassword } from "@/features/auth/server/password";
import {
  createSession,
  deleteSessionByToken,
  extractSessionToken,
} from "@/features/auth/server/session";

const DEMO_EMAIL = "demo@forfit.app";
const DEMO_DISPLAY_NAME = "Konto Demo";
const DUMMY_PASSWORD_HASH =
  "scrypt$00000000000000000000000000000000$00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000";

export type AuthSessionResult = {
  user: AuthUserDto;
  locale: Locale;
  rawToken: string;
  expiresAt: Date;
};

export async function registerUser(
  db: AppDb,
  input: RegisterInput,
  initialLocale?: Locale | null
): Promise<AuthSessionResult> {
  const now = new Date();
  const nowIso = now.toISOString();
  const passwordHash = await hashPassword(input.password);
  const userId = crypto.randomUUID();
  const currentIsoWeek = getIsoWeekString(now, "Europe/Warsaw");
  const locale = parseLocale(initialLocale);

  try {
    return await db.transaction(
      async (tx) => {
        const existing = await tx
          .select({ id: users.id })
          .from(users)
          .where(eq(users.email, input.email))
          .limit(1);

        if (existing.length > 0) {
          throw new ConflictError("Konto z tym adresem e-mail już istnieje.");
        }

        await tx.insert(users).values({
          id: userId,
          email: input.email,
          passwordHash,
          displayName: input.displayName,
          isDemo: false,
          createdAt: nowIso,
        });

        await tx.insert(userSettings).values({
          userId,
          theme: "light",
          locale,
          targetSessionsPerWeek: 3,
          nutritionEnabled: true,
          waterGoalMl: 2000,
          proteinGoalG: 120,
          quietHoursStart: "22:00",
          quietHoursEnd: "07:30",
          timezone: "Europe/Warsaw",
          remindersEnabled: false,
          updatedAt: nowIso,
        });

        await tx.insert(gamificationState).values({
          userId,
          weeklyStreakCount: 0,
          longestWeeklyStreak: 0,
          currentIsoWeek,
          currentWeekSessions: 0,
          lastEvaluatedWeek: null,
          totalSessionsCompleted: 0,
          totalRescueSessions: 0,
          totalQuickSwaps: 0,
          updatedAt: nowIso,
        });

        const { rawToken, expiresAt } = await createSession(tx as unknown as AppDb, userId, now);

        return {
          user: {
            id: userId,
            email: input.email,
            displayName: input.displayName,
            isDemo: false,
            createdAt: nowIso,
          },
          locale,
          rawToken,
          expiresAt,
        };
      },
      { behavior: "immediate" }
    );
  } catch (err: unknown) {
    if (err instanceof ConflictError) {
      throw err;
    }
    if (
      err instanceof Error &&
      /UNIQUE constraint failed|SQLITE_CONSTRAINT_UNIQUE/i.test(err.message)
    ) {
      throw new ConflictError("Konto z tym adresem e-mail już istnieje.");
    }
    throw err;
  }
}

export async function loginUser(
  db: AppDb,
  input: LoginInput
): Promise<AuthSessionResult> {
  const rows = await db
    .select({
      id: users.id,
      email: users.email,
      displayName: users.displayName,
      isDemo: users.isDemo,
      createdAt: users.createdAt,
      passwordHash: users.passwordHash,
    })
    .from(users)
    .where(eq(users.email, input.email))
    .limit(1);

  const found = rows[0];
  if (!found) {
    await verifyPassword(input.password, DUMMY_PASSWORD_HASH);
    throw new UnauthorizedError("Nieprawidłowy adres e-mail lub hasło.");
  }

  const valid = await verifyPassword(input.password, found.passwordHash);
  if (!valid) {
    throw new UnauthorizedError("Nieprawidłowy adres e-mail lub hasło.");
  }

  const { rawToken, expiresAt } = await createSession(db, found.id);

  const settingsRows = await db
    .select({ locale: userSettings.locale })
    .from(userSettings)
    .where(eq(userSettings.userId, found.id))
    .limit(1);
  const locale = parseLocale(settingsRows[0]?.locale);

  return {
    user: {
      id: found.id,
      email: found.email,
      displayName: found.displayName,
      isDemo: found.isDemo,
      createdAt: found.createdAt,
    },
    locale,
    rawToken,
    expiresAt,
  };
}

export async function loginDemoUser(
  db: AppDb,
  initialLocale?: Locale | null
): Promise<AuthSessionResult> {
  const now = new Date();
  const nowIso = now.toISOString();
  const currentIsoWeek = getIsoWeekString(now, "Europe/Warsaw");
  const generatedHash = await hashPassword(crypto.randomBytes(24).toString("hex"));
  const defaultDemoLocale = parseLocale(initialLocale);

  return db.transaction(
    async (tx) => {
      const existing = await tx
        .select({
          id: users.id,
          email: users.email,
          displayName: users.displayName,
          isDemo: users.isDemo,
          createdAt: users.createdAt,
        })
        .from(users)
        .where(eq(users.email, DEMO_EMAIL))
        .limit(1);

      let demoUser = existing[0];
      if (!demoUser) {
        const demoId = crypto.randomUUID();
        await tx
          .insert(users)
          .values({
            id: demoId,
            email: DEMO_EMAIL,
            passwordHash: generatedHash,
            displayName: DEMO_DISPLAY_NAME,
            isDemo: true,
            createdAt: nowIso,
          })
          .onConflictDoNothing();

        const reloaded = await tx
          .select({
            id: users.id,
            email: users.email,
            displayName: users.displayName,
            isDemo: users.isDemo,
            createdAt: users.createdAt,
          })
          .from(users)
          .where(eq(users.email, DEMO_EMAIL))
          .limit(1);
        demoUser = reloaded[0]!;
      }

      await tx
        .insert(userSettings)
        .values({
          userId: demoUser.id,
          theme: "light",
          locale: defaultDemoLocale,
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

      await tx
        .insert(gamificationState)
        .values({
          userId: demoUser.id,
          weeklyStreakCount: 0,
          longestWeeklyStreak: 0,
          currentIsoWeek,
          currentWeekSessions: 0,
          lastEvaluatedWeek: null,
          totalSessionsCompleted: 0,
          totalRescueSessions: 0,
          totalQuickSwaps: 0,
          updatedAt: nowIso,
        })
        .onConflictDoNothing();

      await ensureDemoSeeded(tx as unknown as AppDb, demoUser.id);

      const { rawToken, expiresAt } = await createSession(
        tx as unknown as AppDb,
        demoUser.id,
        now
      );

      const settingsRows = await tx
        .select({ locale: userSettings.locale })
        .from(userSettings)
        .where(eq(userSettings.userId, demoUser.id))
        .limit(1);
      const locale = parseLocale(settingsRows[0]?.locale);

      return {
        user: demoUser,
        locale,
        rawToken,
        expiresAt,
      };
    },
    { behavior: "immediate" }
  );
}

export async function logoutByRequest(db: AppDb, req: Request): Promise<void> {
  const rawToken = await extractSessionToken(req);
  if (rawToken) {
    await deleteSessionByToken(db, rawToken);
  }
}
