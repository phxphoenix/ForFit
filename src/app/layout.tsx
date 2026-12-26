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
import { getCommonMessages, LocaleProvider, type Locale } from "@/lib/i18n";
import { resolveServerLocale } from "@/lib/i18n/server";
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

async function resolveInitialPreferences(): Promise<{
  theme: "light" | "dark";
  locale: Locale;
}> {
  try {
    const user = await getSessionUser();
    if (!user) {
      return {
        theme: "light",
        locale: await resolveServerLocale(null),
      };
    }
    const db = await ensureDbReady();
    const rows = await db
      .select({ theme: userSettings.theme, locale: userSettings.locale })
      .from(userSettings)
      .where(eq(userSettings.userId, user.id))
      .limit(1);
    const theme = rows[0]?.theme === "dark" ? "dark" : "light";
    const locale = await resolveServerLocale(rows[0]?.locale ?? null);
    return { theme, locale };
  } catch {
    return {
      theme: "light",
      locale: await resolveServerLocale(null),
    };
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await resolveInitialPreferences();
  const t = getCommonMessages(locale);

  return {
    title: {
      default:
        locale === "en" ? "ForFit — Form & Light" : "ForFit — Forma i Światło",
      template: "%s | ForFit",
    },
    description: t.meta.defaultDescription,
    appleWebApp: {
      capable: true,
      statusBarStyle: "default",
      title: "ForFit",
    },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: BRAND_HEX.lightCanvas },
    { media: "(prefers-color-scheme: dark)", color: BRAND_HEX.darkCanvas },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { theme, locale } = await resolveInitialPreferences();

  return (
    <html
      lang={locale}
      data-theme={theme}
      className={`${bricolageGrotesque.variable} ${plusJakartaSans.variable} ${ibmPlexMono.variable}`}
    >
      <body className="min-h-[100dvh] bg-canvas font-sans text-ink antialiased overflow-x-clip">
        <LocaleProvider initialLocale={locale}>{children}</LocaleProvider>
      </body>
    </html>
  );
}
