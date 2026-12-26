import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ensureDbReady } from "@/db";
import { getSessionUser } from "@/features/auth/server/session";
import { SettingsClient } from "@/features/settings/components/SettingsClient";
import { getUserSettings } from "@/features/settings/server/settings-service";
import type { Locale } from "@/lib/i18n";
import { getSettingsMessages } from "@/lib/i18n/messages/settings";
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
    title: getSettingsMessages(locale).meta.title,
  };
}

export default async function UstawieniaPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const db = await ensureDbReady();
  const settings = await getUserSettings(db, user.id);

  return (
    <SettingsClient
      initialSettings={settings}
      user={{
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        isDemo: user.isDemo,
      }}
    />
  );
}
