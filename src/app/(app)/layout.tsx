import { redirect } from "next/navigation";
import { BottomTabBar } from "@/components/nav/BottomTabBar";
import { IosInstallBanner } from "@/components/nav/IosInstallBanner";
import { SwAndThemeSync } from "@/components/nav/SwAndThemeSync";
import { TopQuickNav } from "@/components/nav/TopQuickNav";
import { ensureDbReady } from "@/db";
import { getSessionUser } from "@/features/auth/server/session";
import { getUserSettings } from "@/features/settings/server/settings-service";

export default async function AuthenticatedAppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const db = await ensureDbReady();
  const settings = await getUserSettings(db, user.id);

  return (
    <div className="min-h-[100dvh] bg-canvas text-ink pb-[calc(5.25rem+env(safe-area-inset-bottom))] lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-start lg:pb-0">
      <SwAndThemeSync theme={settings.theme} locale={settings.locale} />
      <TopQuickNav
        primarySlot={
          <BottomTabBar nutritionEnabled={settings.nutritionEnabled} />
        }
        userDisplayName={user.displayName}
        theme={settings.theme}
      />
      <main className="mx-auto flex w-full max-w-6xl min-w-0 flex-col gap-5 px-4 py-4 sm:px-6 lg:px-10 lg:py-8">
        <IosInstallBanner />
        {children}
      </main>
    </div>
  );
}
