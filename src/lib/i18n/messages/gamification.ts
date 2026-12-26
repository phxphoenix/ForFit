import type { Locale } from "@/lib/i18n/config";
import { pluralizeEn, pluralizePl } from "@/lib/i18n/format";

const pl = {
  meta: {
    title: "Rytm i odznaki — ForFit",
  },
  header: {
    eyebrow: "Artefakty Równowagi · Rytm Pawilonu",
    title: "Twój rytm i odznaki",
    lead: "Spokojna konsekwencja bez presji — liczy się rytm całego tygodnia.",
    refreshAriaLabel: "Odśwież rytm",
    refreshLabel: "Odśwież",
  },
  weekly: {
    eyebrow: "Telemetria tygodnia",
    heading: "Rytm tego tygodnia",
    isoWeek: (isoWeek: string) => `Tydzień ISO ${isoWeek}`,
    progressAriaLabel: "Postęp tygodniowego rytmu",
    goalReached:
      "Cel tygodnia został osiągnięty — czas na spokojną regenerację.",
    remaining: (count: number) =>
      `Zostało jeszcze ${count} ${pluralizePl(count, "spotkanie", "spotkania", "spotkań")} z ruchem w tym tygodniu.`,
    daysAriaLabel: "Aktywność w poszczególnych dniach tygodnia",
    dayStandardDone: (dayLabel: string) => `${dayLabel}: ukończony trening`,
    dayRescueDone: (dayLabel: string) =>
      `${dayLabel}: ukończona sesja ratunkowa`,
    dayRestOrFree: (dayLabel: string) =>
      `${dayLabel}: regeneracja lub dzień wolny`,
    ruleRest:
      "Dni odpoczynku i regeneracji nigdy nie przerywają Twojej serii.",
    ruleRescueBefore: "10–15 minutowe ",
    ruleRescueStrong: "Sesje ratunkowe",
    ruleRescueAfter:
      " wliczają się do celu tygodnia i chronią rytm w słabszy dzień.",
    ruleMissed:
      "Pojedynczy opuszczony trening możesz bez stresu nadrobić w innym dniu tego samego tygodnia.",
  },
  stats: {
    sectionAriaLabel: "Podsumowanie serii i sesji",
    currentStreakLabel: "Aktualna seria rytmu",
    record: (weeksText: string) => `Rekord: ${weeksText}`,
    completedSessionsLabel: "Ukończone sesje",
    includingRescue: (count: number) => `W tym ratunkowe: ${count}`,
    formatWeeks: (count: number) =>
      `${count} ${pluralizePl(count, "tydzień", "tygodnie", "tygodni")}`,
  },
  challenges: {
    heading: "Łagodne wyzwania tygodnia",
    completedBadge: "Ukończone",
  },
  badges: {
    eyebrow: "Artefakty Równowagi",
    heading: "Spokojne odznaki",
    artifactsImgAlt:
      "Rzeźba z trawertynu, szczotkowanego mosiądzu i kobaltowej kuli symbolizująca równowagę",
    artifactsCaption: "Trawertyn · mosiądz · kobaltowa kula równowagi",
    earnedDate: (formattedDate: string) => `Zdobyta: ${formattedDate}`,
    unearnedHint: "Do zdobycia w swoim tempie",
  },
  actions: {
    rescueCta: "Sesja ratunkowa (10–15 min)",
    settingsCta: "Cel tygodnia w ustawieniach",
  },
  feedback: {
    refreshError: "Nie udało się odświeżyć podsumowania rytmu.",
    networkError: "Brak połączenia z serwerem. Spróbuj ponownie.",
  },
};

export type GamificationMessages = typeof pl;

const en: GamificationMessages = {
  meta: {
    title: "Rhythm & Badges — ForFit",
  },
  header: {
    eyebrow: "Artifacts of Equilibrium · Pavilion Rhythm",
    title: "Your rhythm & badges",
    lead: "Calm consistency without pressure — the rhythm of the whole week is what counts.",
    refreshAriaLabel: "Refresh rhythm",
    refreshLabel: "Refresh",
  },
  weekly: {
    eyebrow: "Weekly telemetry",
    heading: "This week's rhythm",
    isoWeek: (isoWeek: string) => `ISO week ${isoWeek}`,
    progressAriaLabel: "Weekly rhythm progress",
    goalReached: "Weekly goal reached — time for calm recovery.",
    remaining: (count: number) =>
      `${count} ${pluralizeEn(count, "session", "sessions")} left to reach this week's rhythm.`,
    daysAriaLabel: "Activity across the days of the week",
    dayStandardDone: (dayLabel: string) => `${dayLabel}: workout completed`,
    dayRescueDone: (dayLabel: string) =>
      `${dayLabel}: rescue routine completed`,
    dayRestOrFree: (dayLabel: string) => `${dayLabel}: recovery or rest day`,
    ruleRest: "Rest and recovery days never break your streak.",
    ruleRescueBefore: "10–15 minute ",
    ruleRescueStrong: "Rescue routines",
    ruleRescueAfter:
      " count toward your weekly goal and protect your rhythm on lower-energy days.",
    ruleMissed:
      "A single skipped workout can be made up calmly on another day of the same week.",
  },
  stats: {
    sectionAriaLabel: "Streak and session summary",
    currentStreakLabel: "Current rhythm streak",
    record: (weeksText: string) => `Record: ${weeksText}`,
    completedSessionsLabel: "Completed sessions",
    includingRescue: (count: number) => `Including rescue: ${count}`,
    formatWeeks: (count: number) =>
      `${count} ${pluralizeEn(count, "week", "weeks")}`,
  },
  challenges: {
    heading: "Gentle weekly challenges",
    completedBadge: "Completed",
  },
  badges: {
    eyebrow: "Artifacts of Equilibrium",
    heading: "Calm badges",
    artifactsImgAlt:
      "Sculpture of travertine, brushed brass, and a cobalt sphere symbolizing balance",
    artifactsCaption: "Travertine · brass · cobalt sphere of balance",
    earnedDate: (formattedDate: string) => `Earned: ${formattedDate}`,
    unearnedHint: "Ready to earn at your own pace",
  },
  actions: {
    rescueCta: "Rescue routine (10–15 min)",
    settingsCta: "Weekly goal in settings",
  },
  feedback: {
    refreshError: "Could not refresh your rhythm overview.",
    networkError: "Could not reach the server. Please try again.",
  },
};

const MESSAGES: Record<Locale, GamificationMessages> = { pl, en };

export function getGamificationMessages(locale: Locale): GamificationMessages {
  return MESSAGES[locale];
}
