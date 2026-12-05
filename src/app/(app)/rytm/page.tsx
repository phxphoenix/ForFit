import { redirect } from "next/navigation";
import { ensureDbReady } from "@/db";
import { getSessionUser } from "@/features/auth/server/session";
import { GamificationClient } from "@/features/gamification/components/GamificationClient";
import { getGamificationOverview } from "@/features/gamification/server/gamification-service";

export const dynamic = "force-dynamic";

export default async function RytmPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const db = await ensureDbReady();
  const overview = await getGamificationOverview(db, user.id);

  return <GamificationClient initialOverview={overview} />;
}
