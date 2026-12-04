import type { Metadata, Viewport } from "next";
import { eq } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { userSettings } from "@/db/schema";
import { getSessionUser } from "@/features/auth/server/session";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "ForFit — Spokojny rytm ruchu",
    template: "%s | ForFit",
  },
  description:
    "Spokojna, wspierająca aplikacja treningowa dla iPhone i przeglądarek mobilnych.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "ForFit",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F7F6F2" },
    { media: "(prefers-color-scheme: dark)", color: "#161C1A" },
  ],
};

async function resolveInitialTheme(): Promise<"light" | "dark"> {
  try {
    const user = await getSessionUser();
    if (!user) {
      return "light";
    }
    const db = await ensureDbReady();
    const rows = await db
      .select({ theme: userSettings.theme })
      .from(userSettings)
      .where(eq(userSettings.userId, user.id))
      .limit(1);
    return rows[0]?.theme === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const theme = await resolveInitialTheme();

  return (
    <html lang="pl" data-theme={theme}>
      <body className="min-h-[100dvh] bg-canvas text-ink antialiased">
        {children}
      </body>
    </html>
  );
}
