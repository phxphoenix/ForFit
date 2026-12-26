import type { Locale } from "@/lib/i18n/config";
import { pluralizeEn } from "@/lib/i18n/format";

export type BadgeTranslation = {
  readonly title: string;
  readonly description: string;
};

/**
 * Idiomatic English translations for all 6 seeded calm badges in src/db/seed.ts,
 * keyed strictly by canonical slug.
 */
export const BADGE_CATALOG_EN: Readonly<Record<string, BadgeTranslation>> = {
  "pierwszy-krok": {
    title: "First Calm Step",
    description: "Completed your first training or rescue session in ForFit.",
  },
  "tydzien-w-rytmie": {
    title: "Week in Rhythm",
    description:
      "Hit your weekly session goal while honoring a recovery day.",
  },
  "plan-awaryjny": {
    title: "Backup Plan Champion",
    description: "Chose a 10–15 minute rescue routine on a lower-energy day.",
  },
  elastycznosc: {
    title: "No Pressure — Rescheduled",
    description:
      "Shifted a workout in your weekly plan to fit real-life priorities.",
  },
  "odwaga-zmiany": {
    title: "Agile Swap",
    description:
      "Used Quick Swap to adapt an exercise when equipment was busy.",
  },
  "konsekwencja-4": {
    title: "4 Weeks of Balance",
    description:
      "Maintained a calm rhythm of training and recovery for 4 weeks.",
  },
};

export type ChallengeTranslation = {
  readonly title: string;
  readonly description: (targetCount: number) => string;
};

/**
 * Idiomatic English translations for system weekly challenges.
 */
export const CHALLENGE_CATALOG_EN: Readonly<
  Record<string, ChallengeTranslation>
> = {
  "tygodniowy-rytm": {
    title: "Calm weekly rhythm",
    description: (targetCount: number) =>
      `Complete ${targetCount} training or rescue ${pluralizeEn(targetCount, "session", "sessions")} this week.`,
  },
  "dzien-regeneracji": {
    title: "Time for recovery",
    description: () => "Schedule at least one rest or mobility day.",
  },
};

/**
 * Localizes a badge DTO without mutating input.
 */
export function localizeBadge<
  T extends { slug: string; titlePl: string; descriptionPl: string },
>(dto: T, locale: Locale): T {
  if (locale !== "en") {
    return dto;
  }
  const entry = BADGE_CATALOG_EN[dto.slug];
  if (!entry) {
    return dto;
  }
  return {
    ...dto,
    titlePl: entry.title,
    descriptionPl: entry.description,
  };
}

/**
 * Localizes a weekly challenge DTO without mutating input.
 */
export function localizeWeeklyChallenge<
  T extends {
    challengeSlug: string;
    titlePl: string;
    descriptionPl: string;
    targetCount: number;
  },
>(dto: T, locale: Locale): T {
  if (locale !== "en") {
    return dto;
  }
  const entry = CHALLENGE_CATALOG_EN[dto.challengeSlug];
  if (!entry) {
    return dto;
  }
  return {
    ...dto,
    titlePl: entry.title,
    descriptionPl: entry.description(dto.targetCount),
  };
}
