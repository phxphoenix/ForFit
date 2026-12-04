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
    <div className="min-h-[100dvh] bg-canvas text-ink pb-[calc(5.25rem+env(safe-area-inset-bottom))]">
      <SwAndThemeSync theme={settings.theme} />
      <TopQuickNav />
      <main className="mx-auto flex w-full max-w-xl flex-col gap-4 px-4 py-4">
        <IosInstallBanner />
        {children}
      </main>
      <BottomTabBar nutritionEnabled={settings.nutritionEnabled} />
    </div>
  );
}
