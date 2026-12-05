import { redirect } from "next/navigation";
import { ensureDbReady } from "@/db";
import { getSessionUser } from "@/features/auth/server/session";
import { ExerciseLibraryClient } from "@/features/exercises/components/ExerciseLibraryClient";
import { listExercises } from "@/features/exercises/server/exercises-service";

export const dynamic = "force-dynamic";

export default async function CwiczeniaPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const db = await ensureDbReady();
  const initialExercises = await listExercises(db, {}, user.id);

  return <ExerciseLibraryClient initialExercises={initialExercises} />;
}
