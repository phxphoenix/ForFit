import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { ensureDbReady } from "@/db";
import { userSettings } from "@/db/schema";
import { getSessionUser } from "@/features/auth/server/session";
import { ScheduleClient } from "@/features/schedule/components/ScheduleClient";
import { getWeeklySchedule } from "@/features/schedule/server/schedule-service";
import type { Locale } from "@/lib/i18n/config";
import { getScheduleMessages } from "@/lib/i18n/messages/schedule";
import { resolveServerLocale } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const user = await getSessionUser();
  let userLocale: Locale | null = null;
  if (user) {
    const db = await ensureDbReady();
    const rows = await db
      .select({ locale: userSettings.locale })
      .from(userSettings)
      .where(eq(userSettings.userId, user.id))
      .limit(1);
    userLocale = rows[0]?.locale ?? null;
  }
  const locale = await resolveServerLocale(userLocale);
  return {
    title: getScheduleMessages(locale).meta.title,
  };
}

export default async function PlanPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const db = await ensureDbReady();
  const initialSchedule = await getWeeklySchedule(db, user.id);

  return <ScheduleClient initialSchedule={initialSchedule} />;
}
