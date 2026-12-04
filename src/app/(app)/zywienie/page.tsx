import { redirect } from "next/navigation";
import { ensureDbReady } from "@/db";
import { getSessionUser } from "@/features/auth/server/session";
import { NutritionClient } from "@/features/nutrition/components/NutritionClient";
import { getDailyNutritionSummary } from "@/features/nutrition/server/nutrition-service";

export const dynamic = "force-dynamic";

export default async function ZywieniePage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const db = await ensureDbReady();
  const summary = await getDailyNutritionSummary(db, user.id);

  return <NutritionClient initialSummary={summary} />;
}
