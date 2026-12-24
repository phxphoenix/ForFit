import type { Metadata, Viewport } from "next";
import {
  Bricolage_Grotesque,
  IBM_Plex_Mono,
  Plus_Jakarta_Sans,
} from "next/font/google";
import { eq } from "drizzle-orm";
import { BRAND_HEX } from "@/components/ui/theme-constants";
import { ensureDbReady } from "@/db";
import { userSettings } from "@/db/schema";
import { getSessionUser } from "@/features/auth/server/session";
import "./globals.css";

const bricolageGrotesque = Bricolage_Grotesque({
  subsets: ["latin", "latin-ext"],
  variable: "--font-display",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext"],
  variable: "--font-sans",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "ForFit — Forma i Światło",
    template: "%s | ForFit",
  },
  description:
    "Spokojna, architektoniczna aplikacja treningowa dla iPhone i przeglądarek mobilnych.",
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
    { media: "(prefers-color-scheme: light)", color: BRAND_HEX.lightCanvas },
    { media: "(prefers-color-scheme: dark)", color: BRAND_HEX.darkCanvas },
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
    <html
      lang="pl"
      data-theme={theme}
      className={`${bricolageGrotesque.variable} ${plusJakartaSans.variable} ${ibmPlexMono.variable}`}
    >
      <body className="min-h-[100dvh] bg-canvas font-sans text-ink antialiased overflow-x-clip">
        {children}
      </body>
    </html>
  );
}
