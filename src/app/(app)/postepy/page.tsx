import type { Metadata } from "next";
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
import { getProgressMessages } from "@/lib/i18n/messages/progress";
import { resolveServerLocale } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const user = await getSessionUser();
  const db = user ? await ensureDbReady() : null;
  const settings = user && db ? await getUserSettings(db, user.id) : null;
  const locale = await resolveServerLocale(settings?.locale);
  const t = getProgressMessages(locale);
  return {
    title: t.meta.title,
    description: t.meta.description,
  };
}

export default async function PostepyPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const db = await ensureDbReady();
  const settings = await getUserSettings(db, user.id);
  const [initialProgress, initialMetrics] = await Promise.all([
    getExerciseProgress(db, user.id, undefined, settings.locale),
    listBodyMetrics(db, user.id),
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
