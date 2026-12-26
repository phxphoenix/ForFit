import type { Locale } from "@/lib/i18n/config";

const pl = {
  appName: "ForFit",
  languageName: "Polski",
  nav: {
    primaryAriaLabel: "Nawigacja główna",
    quickAriaLabel: "Szybkie skróty",
    today: "Dziś",
    workout: "Trening",
    plan: "Plan",
    progress: "Postępy",
    nutrition: "Żywienie",
    rescue: "Ratunkowe",
    exercises: "Ćwiczenia",
    rhythm: "Rytm",
    settings: "Ustawienia",
    tagline: "Spokojny rytm",
    brandSubline: "Twój spokojny rytm",
  },
  installBanner: {
    ariaLabel: "Instalacja aplikacji na iPhone",
    title: "Dodaj ForFit do ekranu głównego",
    description:
      "Otwórz menu Udostępnij w Safari i wybierz „Do ekranu początkowego”, aby korzystać z pełnego ekranu i powiadomień.",
    dismiss: "Zamknij",
  },
  actions: {
    save: "Zapisz",
    cancel: "Anuluj",
    close: "Zamknij",
    delete: "Usuń",
    edit: "Edytuj",
    back: "Wróć",
    retry: "Spróbuj ponownie",
    confirm: "Potwierdź",
    loading: "Ładowanie…",
    saving: "Zapisywanie…",
    undo: "Cofnij",
    done: "Gotowe",
  },
  meta: {
    defaultTitle: "ForFit — Twój spokojny rytm treningowy",
    defaultDescription:
      "Mobilny dziennik treningowy, sesje ratunkowe 5–15 min, zamiana ćwiczeń jednym kliknięciem i spokojna regularność bez presji.",
  },
  localeToggle: {
    ariaLabel: "Wybierz język",
    pl: "PL",
    en: "EN",
    plFull: "Polski",
    enFull: "English",
  },
  units: {
    min: "min",
    sec: "s",
    kg: "kg",
    cm: "cm",
    ml: "ml",
    g: "g",
    kcal: "kcal",
    m: "m",
  },
};

export type CommonMessages = typeof pl;

const en: CommonMessages = {
  appName: "ForFit",
  languageName: "English",
  nav: {
    primaryAriaLabel: "Primary navigation",
    quickAriaLabel: "Quick links",
    today: "Today",
    workout: "Workout",
    plan: "Plan",
    progress: "Progress",
    nutrition: "Nutrition",
    rescue: "Rescue",
    exercises: "Exercises",
    rhythm: "Rhythm",
    settings: "Settings",
    tagline: "Calm rhythm",
    brandSubline: "Your calm rhythm",
  },
  installBanner: {
    ariaLabel: "Install app on iPhone",
    title: "Add ForFit to your Home Screen",
    description:
      "Open the Share menu in Safari and choose “Add to Home Screen” for full-screen mode and reminders.",
    dismiss: "Dismiss",
  },
  actions: {
    save: "Save",
    cancel: "Cancel",
    close: "Close",
    delete: "Delete",
    edit: "Edit",
    back: "Back",
    retry: "Try again",
    confirm: "Confirm",
    loading: "Loading…",
    saving: "Saving…",
    undo: "Undo",
    done: "Done",
  },
  meta: {
    defaultTitle: "ForFit — Your calm training rhythm",
    defaultDescription:
      "Mobile workout logger, 5–15 min rescue routines, one-tap exercise swaps, and calm consistency without pressure.",
  },
  localeToggle: {
    ariaLabel: "Choose language",
    pl: "PL",
    en: "EN",
    plFull: "Polski",
    enFull: "English",
  },
  units: {
    min: "min",
    sec: "s",
    kg: "kg",
    cm: "cm",
    ml: "ml",
    g: "g",
    kcal: "kcal",
    m: "m",
  },
};

const MESSAGES: Record<Locale, CommonMessages> = { pl, en };

export function getCommonMessages(locale: Locale): CommonMessages {
  return MESSAGES[locale];
}
