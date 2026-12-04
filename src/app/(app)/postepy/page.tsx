import { redirect } from "next/navigation";
import { ensureDbReady } from "@/db";
import { getSessionUser } from "@/features/auth/server/session";
import { ProgressClient } from "@/features/progress/components/ProgressClient";
import {
  getExerciseProgress,
  listBodyMetrics,
} from "@/features/progress/server/progress-service";
import { getUserSettings } from "@/features/settings/server/settings-service";
import { getLocalDateString } from "@/lib/dates";

export const dynamic = "force-dynamic";

export default async function PostepyPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const db = await ensureDbReady();
  const [initialProgress, initialMetrics, settings] = await Promise.all([
    getExerciseProgress(db, user.id),
    listBodyMetrics(db, user.id),
    getUserSettings(db, user.id),
  ]);

  const defaultDate = getLocalDateString(new Date(), settings.timezone);

  return (
    <ProgressClient
      initialProgress={initialProgress}
      initialMetrics={initialMetrics}
      defaultDate={defaultDate}
    />
  );
}
