import type { Locale } from "@/lib/i18n/config";

const pl = {
  meta: {
    title: "Ustawienia",
  },
  header: {
    eyebrow: "Ustawienia Pawilonu",
    title: "Ustawienia",
    demoSuffix: " · Konto Demo",
  },
  language: {
    eyebrow: "Język interfejsu",
    title: "Język aplikacji",
    description:
      "Przełącz wszystkie ekrany, opisy ćwiczeń, sesje ratunkowe i powiadomienia między językiem polskim a angielskim.",
    groupAriaLabel: "Wybierz język aplikacji",
    plLabel: "Polski",
    plSub: "Domyślny język aplikacji i katalogu (PL)",
    enLabel: "English",
    enSub: "Interfejs i katalog po angielsku (EN)",
    switchedToPl: "Zmieniono język aplikacji na Polski.",
    switchedToEn: "Zmieniono język aplikacji na English.",
    switchFailed: "Nie udało się zmienić języka.",
  },
  theme: {
    eyebrow: "Polaryzacja światła",
    title: "Wygląd i spokój oczu",
    description:
      "Wybierz jasny tynk wapienny lub ciemny nocny skyspace dopasowany do pory dnia.",
    lightLabel: "Jasny · Wapienny Dzień",
    lightSub: "Słoneczny tynk wapienny i błękit pruski",
    darkLabel: "Ciemny · Nocny Skyspace",
    darkSub: "Nocny bazalt i ciepły bursztyn",
    switchedToDark: "Włączono motyw Ciemny · Nocny Skyspace.",
    switchedToLight: "Włączono motyw Jasny · Wapienny Dzień.",
  },
  rhythm: {
    eyebrow: "Kolumnada tygodnia",
    title: "Tygodniowy rytm treningów",
    description:
      "Wybierz cel od 1 do 6 sesji tygodniowo. Co najmniej 1 dzień zawsze zostaje na spokojną regenerację.",
    groupAriaLabel: "Docelowa liczba treningów w tygodniu",
  },
  nutrition: {
    eyebrow: "Cysterna i Białko",
    title: "Nawodnienie i lekkie makro",
    description:
      "Gdy wyłączysz moduł, zniknie z ekranu Dzisiaj i nawigacji, a dotychczasowe wpisy pozostaną bezpieczne.",
    switchAriaLabel: "Moduł żywienia i nawodnienia",
    waterGoalLabel: "Cel wody (ml)",
    proteinGoalLabel: "Cel białka (g)",
  },
  reminders: {
    eyebrow: "Cisza i strefa czasu",
    title: "Spokojne przypomnienia i cisza nocna",
    description:
      "Nigdy nie wysyłamy powiadomień w dni odpoczynku, w ciszy nocnej ani po ukończonym już treningu.",
    switchAriaLabel: "Przypomnienia o treningu",
    quietStartLabel: "Początek ciszy nocnej",
    quietEndLabel: "Koniec ciszy nocnej",
    timezoneLabel: "Strefa czasowa",
    timezones: {
      "Europe/Warsaw": "Polska (Europe/Warsaw)",
      "Europe/Berlin": "Europa Środkowa (Europe/Berlin)",
      "Europe/London": "Londyn (Europe/London)",
      UTC: "UTC",
      "America/New_York": "Nowy Jork (America/New_York)",
    },
  },
  actions: {
    saving: "Zapisywanie...",
    save: "Zapisz ustawienia",
    loggingOut: "Wylogowywanie...",
    logout: "Wyloguj się",
  },
  status: {
    saved: "Ustawienia zostały zapisane.",
    saveFailed: "Nie udało się zapisać ustawień.",
    networkError: "Brak połączenia z serwerem. Spróbuj ponownie.",
    logoutFailed: "Nie udało się wylogować. Spróbuj ponownie.",
  },
};

export type SettingsMessages = typeof pl;

const en: SettingsMessages = {
  meta: {
    title: "Settings",
  },
  header: {
    eyebrow: "Pavilion Settings",
    title: "Settings",
    demoSuffix: " · Demo Account",
  },
  language: {
    eyebrow: "Interface language",
    title: "App language",
    description:
      "Switch all screens, exercise cues, rescue routines, and reminders between Polish and English.",
    groupAriaLabel: "Choose app language",
    plLabel: "Polski",
    plSub: "Polish interface and catalog (PL)",
    enLabel: "English",
    enSub: "English interface and catalog (EN)",
    switchedToPl: "App language switched to Polski.",
    switchedToEn: "App language switched to English.",
    switchFailed: "Could not change language.",
  },
  theme: {
    eyebrow: "Light polarity",
    title: "Appearance & eye comfort",
    description:
      "Choose sunlit lime plaster or dark nocturnal skyspace to match the time of day.",
    lightLabel: "Light · Limestone Day",
    lightSub: "Sunlit lime plaster and Prussian cobalt",
    darkLabel: "Dark · Nocturnal Skyspace",
    darkSub: "Nocturnal basalt and warm amber",
    switchedToDark: "Switched to Dark · Nocturnal Skyspace theme.",
    switchedToLight: "Switched to Light · Limestone Day theme.",
  },
  rhythm: {
    eyebrow: "Weekly colonnade",
    title: "Weekly workout rhythm",
    description:
      "Choose a target of 1 to 6 sessions per week. At least 1 day is always reserved for calm recovery.",
    groupAriaLabel: "Target workouts per week",
  },
  nutrition: {
    eyebrow: "Cistern & Protein",
    title: "Hydration & light macros",
    description:
      "Turning this off hides it from Today and navigation while keeping your previous entries safe.",
    switchAriaLabel: "Nutrition and hydration module",
    waterGoalLabel: "Water goal (ml)",
    proteinGoalLabel: "Protein goal (g)",
  },
  reminders: {
    eyebrow: "Quiet hours & timezone",
    title: "Calm reminders & quiet hours",
    description:
      "We never send notifications on rest days, during quiet hours, or after a completed workout.",
    switchAriaLabel: "Workout reminders",
    quietStartLabel: "Quiet hours start",
    quietEndLabel: "Quiet hours end",
    timezoneLabel: "Timezone",
    timezones: {
      "Europe/Warsaw": "Poland (Europe/Warsaw)",
      "Europe/Berlin": "Central Europe (Europe/Berlin)",
      "Europe/London": "London (Europe/London)",
      UTC: "UTC",
      "America/New_York": "New York (America/New_York)",
    },
  },
  actions: {
    saving: "Saving...",
    save: "Save settings",
    loggingOut: "Signing out...",
    logout: "Sign out",
  },
  status: {
    saved: "Settings saved.",
    saveFailed: "Could not save settings.",
    networkError: "Cannot reach the server. Please try again.",
    logoutFailed: "Could not sign out. Please try again.",
  },
};

const MESSAGES: Record<Locale, SettingsMessages> = { pl, en };

export function getSettingsMessages(locale: Locale): SettingsMessages {
  return MESSAGES[locale];
}
