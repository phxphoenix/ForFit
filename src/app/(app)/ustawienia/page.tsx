import { redirect } from "next/navigation";
import { ensureDbReady } from "@/db";
import { getSessionUser } from "@/features/auth/server/session";
import { SettingsClient } from "@/features/settings/components/SettingsClient";
import { getUserSettings } from "@/features/settings/server/settings-service";

export const dynamic = "force-dynamic";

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
