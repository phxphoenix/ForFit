import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ensureDbReady } from "@/db";
import { getSessionUser } from "@/features/auth/server/session";
import { GamificationClient } from "@/features/gamification/components/GamificationClient";
import { getGamificationOverview } from "@/features/gamification/server/gamification-service";
import { getUserSettings } from "@/features/settings/server/settings-service";
import { getGamificationMessages } from "@/lib/i18n/messages/gamification";
import { resolveServerLocale } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const user = await getSessionUser();
  const db = user ? await ensureDbReady() : null;
  const userLocale =
    user && db ? (await getUserSettings(db, user.id)).locale : null;
  const locale = await resolveServerLocale(userLocale);
  return { title: getGamificationMessages(locale).meta.title };
}

export default async function RytmPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const db = await ensureDbReady();
  const overview = await getGamificationOverview(db, user.id);

  return <GamificationClient initialOverview={overview} />;
}
