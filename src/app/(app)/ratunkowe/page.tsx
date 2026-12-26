import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ensureDbReady } from "@/db";
import { getSessionUser } from "@/features/auth/server/session";
import { RescueClient } from "@/features/rescue/components/RescueClient";
import { listRescueRoutines } from "@/features/rescue/server/rescue-service";
import { getUserSettings } from "@/features/settings/server/settings-service";
import type { Locale } from "@/lib/i18n";
import { getRescueMessages } from "@/lib/i18n/messages/rescue";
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
    title: getRescueMessages(locale).meta.title,
  };
}

type RatunkowePageProps = {
  searchParams?: Promise<{ slug?: string }>;
};

export default async function RatunkowePage({
  searchParams,
}: RatunkowePageProps) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const resolvedParams = searchParams ? await searchParams : {};
  const initialSlug = resolvedParams.slug?.trim() || null;

  const db = await ensureDbReady();
  const settings = await getUserSettings(db, user.id);
  const locale = await resolveServerLocale(settings.locale);
  const routines = await listRescueRoutines(db, locale);

  return (
    <RescueClient
      userId={user.id}
      routines={routines}
      initialSlug={initialSlug}
    />
  );
}
