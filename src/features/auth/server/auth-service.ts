import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import type { AppDb } from "@/db";
import { gamificationState, userSettings, users } from "@/db/schema";
import { ConflictError, UnauthorizedError } from "@/lib/api";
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

function formatIsoWeek(date: Date): string {
  const utc = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  );
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

export type AuthSessionResult = {
  user: AuthUserDto;
  rawToken: string;
  expiresAt: Date;
};

export async function registerUser(
  db: AppDb,
  input: RegisterInput
): Promise<AuthSessionResult> {
  const now = new Date();
  const nowIso = now.toISOString();
  const passwordHash = await hashPassword(input.password);
  const userId = crypto.randomUUID();
  const currentIsoWeek = formatIsoWeek(now);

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

  return {
    user: {
      id: found.id,
      email: found.email,
      displayName: found.displayName,
      isDemo: found.isDemo,
      createdAt: found.createdAt,
    },
    rawToken,
    expiresAt,
  };
}

export async function loginDemoUser(db: AppDb): Promise<AuthSessionResult> {
  const now = new Date();
  const nowIso = now.toISOString();
  const currentIsoWeek = formatIsoWeek(now);
  const generatedHash = await hashPassword(crypto.randomBytes(24).toString("hex"));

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

      const { rawToken, expiresAt } = await createSession(
        tx as unknown as AppDb,
        demoUser.id,
        now
      );

      return {
        user: demoUser,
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
