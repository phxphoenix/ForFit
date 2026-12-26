import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ensureDbReady } from "@/db";
import { getSessionUser } from "@/features/auth/server/session";
import { NutritionClient } from "@/features/nutrition/components/NutritionClient";
import { getDailyNutritionSummary } from "@/features/nutrition/server/nutrition-service";
import { getUserSettings } from "@/features/settings/server/settings-service";
import { getNutritionMessages } from "@/lib/i18n/messages/nutrition";
import { resolveServerLocale } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const user = await getSessionUser();
  const db = user ? await ensureDbReady() : null;
  const settings = user && db ? await getUserSettings(db, user.id) : null;
  const locale = await resolveServerLocale(settings?.locale);
  const t = getNutritionMessages(locale);
  return {
    title: t.meta.title,
    description: t.meta.description,
  };
}

export default async function ZywieniePage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const db = await ensureDbReady();
  const summary = await getDailyNutritionSummary(db, user.id);

  return <NutritionClient initialSummary={summary} />;
}
