import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ensureDbReady } from "@/db";
import { getSessionUser } from "@/features/auth/server/session";
import { listExercises } from "@/features/exercises/server/exercises-service";
import { WorkoutLoggerClient } from "@/features/workouts/components/WorkoutLoggerClient";
import {
  getPreviousExercisePerformance,
  listWorkoutSessions,
  listWorkoutTemplates,
} from "@/features/workouts/server/workouts-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Trening — ForFit",
};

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
  const [templates, exercises, sessions] = await Promise.all([
    listWorkoutTemplates(db, user.id),
    listExercises(db, {}, user.id),
    listWorkoutSessions(db, user.id, 10),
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
