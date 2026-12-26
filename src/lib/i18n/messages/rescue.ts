import type { Locale } from "@/lib/i18n/config";
import { pluralizeEn, pluralizePl } from "@/lib/i18n/format";

const pl = {
  meta: {
    title: "Komnata Oddechu — Sesje ratunkowe | ForFit",
  },
  hero: {
    imageAlt:
      "Półmroczna komnata oddechu z kobaltową ścianą, kanałem wodnym, trawertynowym blokiem i ciepłą szczeliną światła",
    eyebrow: "Komnata Oddechu · Plan awaryjny bez presji",
    title: "Sesje ratunkowe",
    lead: "10–15 minut spokojnego ruchu na dni z mniejszą ilością czasu lub energii. Każda ukończona sesja utrzymuje Twój tygodniowy rytm.",
    activeSummary: (title: string, durationMinutes: number, steps: number) =>
      `${title} · ${durationMinutes} min · ${steps} ${pluralizePl(steps, "etap", "etapy", "etapów")}`,
  },
  errors: {
    saveFailed: "Nie udało się zapisać sesji ratunkowej. Spróbuj ponownie.",
    networkError:
      "Brak połączenia z serwerem. Twoja sesja pozostaje w pamięci urządzenia.",
  },
  completed: {
    regionAria: "Podsumowanie ukończonej sesji ratunkowej",
    eyebrow: "Rytm utrzymany",
    title: "Brawo! Sesja ratunkowa zaliczona",
    minutesUnit: "min",
    weekSessionsLabel: "Sesje w tym tygodniu",
    streakLabel: "Seria tygodniowa",
    streakUnit: "tyg.",
    remindersSilenced:
      "Dzisiejsze przypomnienia zostały wyciszone. Dobra robota w zgodzie z własnym tempem.",
    backToToday: "Wróć na Dzisiaj",
    viewRhythm: "Zobacz Twój rytm",
  },
  player: {
    regionAria: (title: string) => `Aktywny odtwarzacz sesji: ${title}`,
    allStepsDone: "Wszystkie kroki zakończone",
    restBanner: "Odpoczynek · Spokojny oddech",
    breathCue: "Wdech nosem · 4 s · Pauza · 2 s · Wydech · 6 s",
    stepCounter: (current: number, total: number) =>
      `Krok ${current} z ${total}`,
    paused: "Wstrzymano",
    wakeLockActive: "Ekran utrzymywany aktywny",
    wallClockHint: "Timer oparty na zegarze systemowym",
    restBadge: "Odpoczynek",
    workBadge: "Ruch",
    prevStep: "Poprzedni krok",
    pause: "Pauza",
    resume: "Wznów",
    done: "Gotowe",
    nextStep: "Pomiń krok",
    notesLabel: "Krótka notatka (opcjonalnie)",
    notesPlaceholder: "Jak się czujesz po sesji?",
    saving: "Zapisywanie sesji...",
    completeAndCredit: "Zakończ i zalicz rytm",
    discardWithoutSaving: "Przerwij bez zapisu",
    sequenceEyebrow: "Przebieg sesji",
    restShort: "Odpoczynek",
  },
  catalog: {
    selectedRegionAria: (title: string) => `Wybrana sesja: ${title}`,
    recommendedBadge: "Polecana na teraz",
    stepsCountLabel: (count: number) => `Kroków w sekwencji: ${count}`,
    startRoutine: "Rozpocznij sesję ratunkową",
    availableRegionAria: "Dostępne sesje ratunkowe",
    moreSteps: (count: number) =>
      `+ jeszcze ${count} ${pluralizePl(count, "krok", "kroki", "kroków")}`,
  },
};

export type RescueMessages = typeof pl;

const en: RescueMessages = {
  meta: {
    title: "Breath Chamber — Rescue Routines | ForFit",
  },
  hero: {
    imageAlt:
      "Dimly lit breath chamber with a cobalt wall, water channel, travertine block, and a warm slit of light",
    eyebrow: "Breath Chamber · No-pressure backup plan",
    title: "Rescue routines",
    lead: "10–15 minutes of calm movement for days with less time or energy. Every completed session keeps your weekly rhythm alive.",
    activeSummary: (title: string, durationMinutes: number, steps: number) =>
      `${title} · ${durationMinutes} min · ${steps} ${pluralizeEn(steps, "step", "steps")}`,
  },
  errors: {
    saveFailed: "Could not save the rescue session. Please try again.",
    networkError:
      "Cannot reach the server. Your session stays saved on this device.",
  },
  completed: {
    regionAria: "Completed rescue session summary",
    eyebrow: "Rhythm kept",
    title: "Well done! Rescue session completed",
    minutesUnit: "min",
    weekSessionsLabel: "Sessions this week",
    streakLabel: "Weekly streak",
    streakUnit: "wks",
    remindersSilenced:
      "Today's reminders have been silenced. Great work moving at your own pace.",
    backToToday: "Back to Today",
    viewRhythm: "View your rhythm",
  },
  player: {
    regionAria: (title: string) => `Active session player: ${title}`,
    allStepsDone: "All steps completed",
    restBanner: "Rest · Calm breathing",
    breathCue: "Inhale through nose · 4 s · Pause · 2 s · Exhale · 6 s",
    stepCounter: (current: number, total: number) =>
      `Step ${current} of ${total}`,
    paused: "Paused",
    wakeLockActive: "Screen kept awake",
    wallClockHint: "System wall-clock timer",
    restBadge: "Rest",
    workBadge: "Movement",
    prevStep: "Previous step",
    pause: "Pause",
    resume: "Resume",
    done: "Done",
    nextStep: "Skip step",
    notesLabel: "Short note (optional)",
    notesPlaceholder: "How do you feel after the session?",
    saving: "Saving session...",
    completeAndCredit: "Finish & credit rhythm",
    discardWithoutSaving: "Discard without saving",
    sequenceEyebrow: "Session flow",
    restShort: "Rest",
  },
  catalog: {
    selectedRegionAria: (title: string) => `Selected routine: ${title}`,
    recommendedBadge: "Recommended now",
    stepsCountLabel: (count: number) => `Steps in sequence: ${count}`,
    startRoutine: "Start rescue session",
    availableRegionAria: "Available rescue routines",
    moreSteps: (count: number) =>
      `+ ${count} more ${pluralizeEn(count, "step", "steps")}`,
  },
};

const MESSAGES: Record<Locale, RescueMessages> = { pl, en };

export function getRescueMessages(locale: Locale): RescueMessages {
  return MESSAGES[locale];
}
