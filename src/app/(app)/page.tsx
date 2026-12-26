import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ensureDbReady } from "@/db";
import { getSessionUser } from "@/features/auth/server/session";
import { getUserSettings } from "@/features/settings/server/settings-service";
import { TodayClient } from "@/features/today/components/TodayClient";
import { getTodayDashboard } from "@/features/today/server/today-service";
import { getTodayMessages } from "@/lib/i18n/messages/today";
import { resolveServerLocale } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const user = await getSessionUser();
  const db = user ? await ensureDbReady() : null;
  const userLocale =
    user && db ? (await getUserSettings(db, user.id)).locale : null;
  const locale = await resolveServerLocale(userLocale);
  return { title: getTodayMessages(locale).meta.title };
}

export default async function TodayPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const db = await ensureDbReady();
  const dashboard = await getTodayDashboard(db, user);

  return <TodayClient initialDashboard={dashboard} />;
}
