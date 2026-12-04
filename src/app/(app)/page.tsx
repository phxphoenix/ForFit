import { redirect } from "next/navigation";
import { ensureDbReady } from "@/db";
import { getSessionUser } from "@/features/auth/server/session";
import { TodayClient } from "@/features/today/components/TodayClient";
import { getTodayDashboard } from "@/features/today/server/today-service";

export const dynamic = "force-dynamic";

export default async function TodayPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const db = await ensureDbReady();
  const dashboard = await getTodayDashboard(db, user);

  return <TodayClient initialDashboard={dashboard} />;
}
