import crypto from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { ensureDbReady, type AppDb } from "@/db";
import { sessions, users } from "@/db/schema";
import { UnauthorizedError } from "@/lib/api";
import type { AuthUserDto } from "@/features/auth/contracts";

export const SESSION_COOKIE_NAME = "forfit_session";
export const SESSION_DURATION_DAYS = 60;
export const SESSION_RENEWAL_THRESHOLD_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export function hashSessionToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken, "utf8").digest("hex");
}

export function computeSessionExpiry(now: Date = new Date()): Date {
  return new Date(now.getTime() + SESSION_DURATION_DAYS * DAY_MS);
}

export async function createSession(
  db: AppDb,
  userId: string,
  now: Date = new Date()
): Promise<{ rawToken: string; expiresAt: Date }> {
  const rawToken = generateSessionToken();
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = computeSessionExpiry(now);

  await db.insert(sessions).values({
    id: crypto.randomUUID(),
    userId,
    tokenHash,
    expiresAt: expiresAt.toISOString(),
    createdAt: now.toISOString(),
  });

  return { rawToken, expiresAt };
}

function parseCookieHeader(header: string, name: string): string | null {
  const segments = header.split(";");
  for (const segment of segments) {
    const eqIndex = segment.indexOf("=");
    if (eqIndex <= 0) {
      continue;
    }
    const key = segment.slice(0, eqIndex).trim();
    if (key === name) {
      const rawVal = segment.slice(eqIndex + 1).trim();
      try {
        return decodeURIComponent(rawVal);
      } catch {
        return rawVal;
      }
    }
  }
  return null;
}

export async function extractSessionToken(req?: Request): Promise<string | null> {
  if (req) {
    const cookieHeader = req.headers.get("cookie");
    if (!cookieHeader) {
      return null;
    }
    return parseCookieHeader(cookieHeader, SESSION_COOKIE_NAME);
  }

  try {
    const cookieStore = await cookies();
    return cookieStore.get(SESSION_COOKIE_NAME)?.value ?? null;
  } catch {
    return null;
  }
}

export async function getSessionUser(
  req?: Request,
  dbOverride?: AppDb,
  now: Date = new Date()
): Promise<AuthUserDto | null> {
  const rawToken = await extractSessionToken(req);
  if (!rawToken || !/^[0-9a-f]{64}$/i.test(rawToken)) {
    return null;
  }

  const db = dbOverride ?? (await ensureDbReady());
  const tokenHash = hashSessionToken(rawToken);
  const nowIso = now.toISOString();

  const rows = await db
    .select({
      sessionId: sessions.id,
      expiresAt: sessions.expiresAt,
      id: users.id,
      email: users.email,
      displayName: users.displayName,
      isDemo: users.isDemo,
      createdAt: users.createdAt,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, nowIso)))
    .limit(1);

  const match = rows[0];
  if (!match) {
    return null;
  }

  const remainingMs = new Date(match.expiresAt).getTime() - now.getTime();
  if (remainingMs < SESSION_RENEWAL_THRESHOLD_DAYS * DAY_MS) {
    const renewedExpiry = computeSessionExpiry(now).toISOString();
    await db
      .update(sessions)
      .set({ expiresAt: renewedExpiry })
      .where(eq(sessions.id, match.sessionId));
  }

  return {
    id: match.id,
    email: match.email,
    displayName: match.displayName,
    isDemo: match.isDemo,
    createdAt: match.createdAt,
  };
}

export async function requireSessionUser(
  req?: Request,
  dbOverride?: AppDb,
  now: Date = new Date()
): Promise<AuthUserDto> {
  const user = await getSessionUser(req, dbOverride, now);
  if (!user) {
    throw new UnauthorizedError();
  }
  return user;
}

export async function deleteSessionByToken(
  db: AppDb,
  rawToken: string
): Promise<void> {
  if (!rawToken) {
    return;
  }
  const tokenHash = hashSessionToken(rawToken);
  await db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
}

export function attachSessionCookie(
  res: NextResponse,
  rawToken: string,
  expiresAt: Date
): void {
  res.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: rawToken,
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    expires: expiresAt,
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 0,
  });
}
