import type { Locale } from "@/lib/i18n/config";

const pl = {
  meta: {
    loginTitle: "Logowanie",
    registerTitle: "Rejestracja",
  },
  hero: {
    imageAlt:
      "Rzeźba schodkowa z trawertynu i mosiądzu utrzymująca kobaltową kulę w nasłonecznionym pawilonie",
    brandTag: "ForFit · Pawilon Ruchu",
    quote: "Równowaga siły, oddechu i codziennego światła.",
    caption: "Artefakt I · Równowaga ciężaru i ciszy",
  },
  header: {
    eyebrow: "Brama Pawilonu",
    loginTitle: "Wejdź do swojego rytmu",
    registerTitle: "Rozpocznij swój rytm",
    loginLead:
      "Spokojny powrót do Twojego rytmu ruchu — bez presji, liczników winy i zbędnego zgiełku.",
    registerLead:
      "Zapisuj treningi, pilnuj odpoczynku i buduj spokojną ciągłość bez krzyczących powiadomień.",
  },
  tabs: {
    ariaLabel: "Tryb dostępu",
    login: "Logowanie",
    register: "Rejestracja",
  },
  localeToggle: {
    ariaLabel: "Wybierz język",
    pl: "PL",
    en: "EN",
    plTitle: "Polski",
    enTitle: "English",
  },
  fields: {
    displayNameLabel: "Imię lub pseudonim",
    displayNamePlaceholder: "np. Katarzyna",
    emailLabel: "Adres e-mail",
    emailPlaceholder: "twoj@email.pl",
    passwordLabel: "Hasło",
    passwordPlaceholderLogin: "Twoje hasło",
    passwordPlaceholderRegister: "Co najmniej 8 znaków",
  },
  actions: {
    submitting: "Chwileczkę...",
    submitLogin: "Zaloguj się",
    submitRegister: "Utwórz konto",
    dividerLabel: "albo bez wpisywania hasła",
    demoLoading: "Przygotowuję konto demo...",
    demoCta: "Wypróbuj konto Demo",
  },
  errors: {
    operationFailed: "Nie udało się wykonać operacji.",
    demoFailed: "Nie udało się uruchomić konta demo.",
    networkError: "Brak połączenia z serwerem. Spróbuj ponownie.",
    localeSwitchFailed: "Nie udało się zmienić języka. Spróbuj ponownie.",
  },
};

export type AuthMessages = typeof pl;

const en: AuthMessages = {
  meta: {
    loginTitle: "Sign in",
    registerTitle: "Create account",
  },
  hero: {
    imageAlt:
      "Stepped travertine and brass sculpture holding a cobalt sphere in a sunlit pavilion",
    brandTag: "ForFit · Movement Pavilion",
    quote: "Balance of strength, breath, and daily light.",
    caption: "Artifact I · Balance of weight and stillness",
  },
  header: {
    eyebrow: "Pavilion Gate",
    loginTitle: "Step into your rhythm",
    registerTitle: "Begin your rhythm",
    loginLead:
      "A calm return to your movement rhythm — no pressure, guilt streaks, or unnecessary noise.",
    registerLead:
      "Log workouts, protect rest, and build steady consistency without loud notifications.",
  },
  tabs: {
    ariaLabel: "Access mode",
    login: "Sign in",
    register: "Sign up",
  },
  localeToggle: {
    ariaLabel: "Choose language",
    pl: "PL",
    en: "EN",
    plTitle: "Polski",
    enTitle: "English",
  },
  fields: {
    displayNameLabel: "Name or nickname",
    displayNamePlaceholder: "e.g. Kate",
    emailLabel: "Email address",
    emailPlaceholder: "you@example.com",
    passwordLabel: "Password",
    passwordPlaceholderLogin: "Your password",
    passwordPlaceholderRegister: "At least 8 characters",
  },
  actions: {
    submitting: "Just a moment...",
    submitLogin: "Sign in",
    submitRegister: "Create account",
    dividerLabel: "or skip the password",
    demoLoading: "Preparing demo account...",
    demoCta: "Try Demo account",
  },
  errors: {
    operationFailed: "Could not complete the request.",
    demoFailed: "Could not start the demo account.",
    networkError: "Cannot reach the server. Please try again.",
    localeSwitchFailed: "Could not change the language. Please try again.",
  },
};

const MESSAGES: Record<Locale, AuthMessages> = { pl, en };

export function getAuthMessages(locale: Locale): AuthMessages {
  return MESSAGES[locale];
}
