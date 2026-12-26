import type { Locale } from "@/lib/i18n/config";
import { pluralizeEn, pluralizePl } from "@/lib/i18n/format";

const pl = {
  meta: {
    title: "Dziś — ForFit",
  },
  greetings: {
    morning: (displayName: string) => `Dzień dobry, ${displayName}`,
    afternoon: (displayName: string) => `Cześć, ${displayName}`,
    evening: (displayName: string) => `Dobry wieczór, ${displayName}`,
  },
  subtitles: {
    completedToday:
      "Dzisiejszy ruch jest już zaliczony — świetna robota we własnym tempie.",
    training:
      "Dziś masz zaplanowany trening. Jeśli zabraknie czasu, sesja ratunkowa też utrzymuje Twój rytm.",
    recovery:
      "Dzień spokojnej regeneracji i mobilności — wspiera postęp bez zbędnej presji.",
    rest: "Dzień odpoczynku. Regeneracja wzmacnia ciało i nigdy nie przerywa Twojej serii.",
  },
  fallbackTodayLabel: "Dzisiaj",
  monolithRoles: {
    done: "Ukończony",
    strength: "Filar Siły",
    recovery: "Regeneracja",
    rest: "Cisza",
  },
  hero: {
    imgAlt:
      "Sklepiony łuk pawilonu z jasnego tynku wapiennego, płaszczyzna terakoty, ściana pruskiego błękitu i basen bazaltowy",
    completedTodayBadge: "Ukończono dziś",
    focusTrainingFallback: "Zaplanowany trening",
    focusRecovery: "Spokojna regeneracja i mobilność",
    focusRest: "Dzień pełnego odpoczynku",
    startWorkout: "Rozpocznij trening",
    goToWorkout: "Przejdź do treningu",
    reschedule: "Przesuń trening",
    weekPlan: "Plan tygodnia",
    reschedulePrompt:
      "Wybierz inny dzień w tym tygodniu — bez żadnej utraty serii:",
    rescheduleTarget: (dayLabel: string, dayTypeLabel: string) =>
      `${dayLabel} (${dayTypeLabel})`,
  },
  colonnade: {
    imgAlt:
      "Siedem filarów kolumnady trawertynowej rzucających równoległe cienie na ścianę terakotową",
    eyebrow: "Kolumnada 7 filarów",
    titlePrefix: "Twój rytm tygodnia",
    sessionsCount: (done: number, target: number) =>
      `${done} / ${target} ${pluralizePl(target, "sesja", "sesje", "sesji")}`,
    rhythmAndBadges: "Rytm i odznaki",
    progressAriaLabel: "Postęp rytmu w tym tygodniu",
    weekDaysAriaLabel: "Siedem dni tygodnia",
    pillarAriaLabel: (dayLabel: string, roleLabel: string, isToday: boolean) =>
      `${dayLabel}: ${roleLabel}${isToday ? " (dzisiaj)" : ""}`,
    todaySuffix: " · Dziś",
  },
  rescue: {
    imgAlt:
      "Spokojne sanktuarium z ciemnego kobaltu, tafli wody i bursztynowej szczeliny świetlnej",
    eyebrow: "Nisza Ratunkowa · Komnata Oddechu",
    heading: "Brak czasu lub energii? Sesja ratunkowa (10–15 min)",
    body: "Spokojny zestaw bez sprzętu, który podtrzymuje Twój tygodniowy rytm i wycisza przypomnienia na dziś bez poczucia winy.",
    launchAriaLabel: "Uruchom sesję ratunkową",
    launchWithTitle: (title: string, durationMinutes: number) =>
      `Uruchom: ${title} (${durationMinutes} min)`,
    chooseFallback: "Wybierz sesję ratunkową",
  },
  nutrition: {
    eyebrow: "Cysterna Wody · Scarpa",
    heading: "Nawodnienie i białko",
    journalLink: "Dziennik",
    goalReachedBadge: "Cel osiągnięty",
    hydrationProgressAriaLabel: "Nawodnienie dzisiaj",
    proteinLabel: "Białko",
    proteinProgressAriaLabel: "Białko dzisiaj",
    waterAdded: (amountMl: number) => `Dodano +${amountMl} ml wody.`,
  },
  balance: {
    eyebrow: "Biuro Rytmu",
    heading: "Dzisiejsza równowaga",
    completedThisWeekTitle: "Ukończone sesje w tygodniu",
    completedThisWeekHint: "Cisza i regeneracja też budują filar",
    streakTitle: "Spokojna seria tygodniowa",
    longestStreak: (weeks: number) => `Najdłuższa: ${weeks} tyg.`,
    weeksShort: (weeks: number) => `${weeks} tyg.`,
    totalCompletedTitle: "Łącznie ukończonych sesji",
    includingRescue: (count: number) => `W tym ratunkowe: ${count}`,
  },
  templates: {
    eyebrow: "Plany w pawilonie",
    heading: "Twoje plany treningowe",
    allLink: "Wszystkie",
    emptyBody:
      "Komnata czeka na pierwszy ślad. Możesz rozpocząć pusty trening i dodawać ćwiczenia w trakcie.",
    openLogger: "Otwórz dziennik treningu",
    meta: (minutes: number, exerciseCount: number) =>
      `~${minutes} min · ${exerciseCount} ćw.`,
    startAriaLabel: (name: string) => `Rozpocznij plan: ${name}`,
    start: "Start",
  },
  feedback: {
    rescheduleError: "Nie udało się przesunąć dzisiejszego treningu.",
    rescheduleSuccess: (dayLabel: string) =>
      `Przeniesiono trening na dzień ${dayLabel} bez żadnej kary.`,
    waterError: "Nie udało się zapisać nawodnienia.",
    networkError: "Brak połączenia z serwerem. Spróbuj ponownie.",
  },
};

export type TodayMessages = typeof pl;

const en: TodayMessages = {
  meta: {
    title: "Today — ForFit",
  },
  greetings: {
    morning: (displayName: string) => `Good morning, ${displayName}`,
    afternoon: (displayName: string) => `Hello, ${displayName}`,
    evening: (displayName: string) => `Good evening, ${displayName}`,
  },
  subtitles: {
    completedToday:
      "Today's movement is already logged — great work at your own pace.",
    training:
      "You have a workout planned today. Short on time? A rescue routine keeps your rhythm alive too.",
    recovery:
      "A calm day of recovery and mobility — supporting progress with zero pressure.",
    rest: "A rest day. Recovery strengthens your body and never breaks your streak.",
  },
  fallbackTodayLabel: "Today",
  monolithRoles: {
    done: "Completed",
    strength: "Strength Pillar",
    recovery: "Recovery",
    rest: "Stillness",
  },
  hero: {
    imgAlt:
      "Vaulted pavilion arch in pale lime plaster, terracotta plane, Prussian blue wall, and basalt pool",
    completedTodayBadge: "Completed today",
    focusTrainingFallback: "Planned workout",
    focusRecovery: "Calm recovery & mobility",
    focusRest: "Full rest day",
    startWorkout: "Start workout",
    goToWorkout: "Open workout logger",
    reschedule: "Reschedule workout",
    weekPlan: "Weekly plan",
    reschedulePrompt:
      "Pick another day this week — with zero streak penalty:",
    rescheduleTarget: (dayLabel: string, dayTypeLabel: string) =>
      `${dayLabel} (${dayTypeLabel})`,
  },
  colonnade: {
    imgAlt:
      "Seven travertine colonnade pillars casting parallel shadows across a terracotta wall",
    eyebrow: "7-Pillar Colonnade",
    titlePrefix: "Your weekly rhythm",
    sessionsCount: (done: number, target: number) =>
      `${done} / ${target} ${pluralizeEn(target, "session", "sessions")}`,
    rhythmAndBadges: "Rhythm & badges",
    progressAriaLabel: "Weekly rhythm progress",
    weekDaysAriaLabel: "Seven days of the week",
    pillarAriaLabel: (dayLabel: string, roleLabel: string, isToday: boolean) =>
      `${dayLabel}: ${roleLabel}${isToday ? " (today)" : ""}`,
    todaySuffix: " · Today",
  },
  rescue: {
    imgAlt:
      "Calm sanctuary of deep cobalt, still water, and an amber slit of light",
    eyebrow: "Rescue Sanctuary · Breath Chamber",
    heading: "Low on time or energy? Rescue routine (10–15 min)",
    body: "A calm, equipment-free session that sustains your weekly rhythm and silences today's reminders with zero guilt.",
    launchAriaLabel: "Start rescue routine",
    launchWithTitle: (title: string, durationMinutes: number) =>
      `Start: ${title} (${durationMinutes} min)`,
    chooseFallback: "Choose a rescue routine",
  },
  nutrition: {
    eyebrow: "Water Cistern · Scarpa",
    heading: "Hydration & protein",
    journalLink: "Log",
    goalReachedBadge: "Goal reached",
    hydrationProgressAriaLabel: "Today's hydration",
    proteinLabel: "Protein",
    proteinProgressAriaLabel: "Today's protein",
    waterAdded: (amountMl: number) => `Added +${amountMl} ml of water.`,
  },
  balance: {
    eyebrow: "Rhythm Ledger",
    heading: "Today's balance",
    completedThisWeekTitle: "Sessions completed this week",
    completedThisWeekHint: "Stillness and recovery build the pillar too",
    streakTitle: "Calm weekly streak",
    longestStreak: (weeks: number) =>
      `Longest: ${weeks} ${pluralizeEn(weeks, "wk", "wks")}`,
    weeksShort: (weeks: number) =>
      `${weeks} ${pluralizeEn(weeks, "wk", "wks")}`,
    totalCompletedTitle: "Total completed sessions",
    includingRescue: (count: number) => `Including rescue: ${count}`,
  },
  templates: {
    eyebrow: "Pavilion plans",
    heading: "Your workout templates",
    allLink: "View all",
    emptyBody:
      "The chamber is ready for your first session. Start an empty workout and add exercises as you go.",
    openLogger: "Open workout logger",
    meta: (minutes: number, exerciseCount: number) =>
      `~${minutes} min · ${exerciseCount} ${pluralizeEn(exerciseCount, "ex.", "ex.")}`,
    startAriaLabel: (name: string) => `Start template: ${name}`,
    start: "Start",
  },
  feedback: {
    rescheduleError: "Could not reschedule today's workout.",
    rescheduleSuccess: (dayLabel: string) =>
      `Workout moved to ${dayLabel} with zero penalty.`,
    waterError: "Could not save hydration entry.",
    networkError: "Could not reach the server. Please try again.",
  },
};

const MESSAGES: Record<Locale, TodayMessages> = { pl, en };

export function getTodayMessages(locale: Locale): TodayMessages {
  return MESSAGES[locale];
}
