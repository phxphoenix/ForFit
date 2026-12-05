import { redirect } from "next/navigation";
import { ensureDbReady } from "@/db";
import { getSessionUser } from "@/features/auth/server/session";
import { ScheduleClient } from "@/features/schedule/components/ScheduleClient";
import { getWeeklySchedule } from "@/features/schedule/server/schedule-service";

export const dynamic = "force-dynamic";

export default async function PlanPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const db = await ensureDbReady();
  const initialSchedule = await getWeeklySchedule(db, user.id);

  return <ScheduleClient initialSchedule={initialSchedule} />;
}
