import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ensureDbReady } from "@/db";
import { getSessionUser } from "@/features/auth/server/session";
import { listExercises } from "@/features/exercises/server/exercises-service";
import { WorkoutLoggerClient } from "@/features/workouts/components/WorkoutLoggerClient";
import { getUserSettings } from "@/features/settings/server/settings-service";
import {
  getPreviousExercisePerformance,
  listWorkoutSessions,
  listWorkoutTemplates,
} from "@/features/workouts/server/workouts-service";
import type { Locale } from "@/lib/i18n/config";
import { getWorkoutsMessages } from "@/lib/i18n/messages/workouts";
import { resolveServerLocale } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const user = await getSessionUser();
  let userLocale: Locale | null = null;
  if (user) {
    const db = await ensureDbReady();
    const settings = await getUserSettings(db, user.id);
    userLocale = settings.locale;
  }
  const locale = await resolveServerLocale(userLocale);
  return {
    title: getWorkoutsMessages(locale).meta.title,
  };
}

type TreningPageProps = {
  searchParams?: Promise<{ templateId?: string }>;
};

export default async function TreningPage({ searchParams }: TreningPageProps) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const resolvedParams = searchParams ? await searchParams : {};
  const requestedTemplateId = resolvedParams.templateId?.trim() || null;

  const db = await ensureDbReady();
  const settings = await getUserSettings(db, user.id);
  const locale = await resolveServerLocale(settings.locale);
  const [templates, exercises, sessions] = await Promise.all([
    listWorkoutTemplates(db, user.id, locale),
    listExercises(db, {}, user.id, locale),
    listWorkoutSessions(db, user.id, 10, locale),
  ]);

  const templateExerciseIds = Array.from(
    new Set(
      templates.flatMap((tpl) => tpl.items.map((item) => item.exerciseId))
    )
  );
  const initialPreviousByExerciseId = await getPreviousExercisePerformance(
    db,
    user.id,
    templateExerciseIds
  );

  return (
    <WorkoutLoggerClient
      userId={user.id}
      initialTemplates={templates}
      initialExercises={exercises}
      initialSessions={sessions}
      initialPreviousByExerciseId={initialPreviousByExerciseId}
      requestedTemplateId={requestedTemplateId}
    />
  );
}
