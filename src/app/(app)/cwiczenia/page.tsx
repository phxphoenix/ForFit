import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ensureDbReady } from "@/db";
import { getSessionUser } from "@/features/auth/server/session";
import { ExerciseLibraryClient } from "@/features/exercises/components/ExerciseLibraryClient";
import { listExercises } from "@/features/exercises/server/exercises-service";
import { getUserSettings } from "@/features/settings/server/settings-service";
import type { Locale } from "@/lib/i18n";
import { getExercisesMessages } from "@/lib/i18n/messages/exercises";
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
    title: getExercisesMessages(locale).meta.title,
  };
}

export default async function CwiczeniaPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const db = await ensureDbReady();
  const settings = await getUserSettings(db, user.id);
  const locale = await resolveServerLocale(settings.locale);
  const initialExercises = await listExercises(db, {}, user.id, locale);

  return <ExerciseLibraryClient initialExercises={initialExercises} />;
}
