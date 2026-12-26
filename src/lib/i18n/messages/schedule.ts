import type { Locale } from "@/lib/i18n/config";
import { pluralize } from "@/lib/i18n/format";

const pl = {
  meta: {
    title: "Plan tygodnia",
  },
  hero: {
    alt: "Siedem trawertynowych filarów kolumnady odbijających się w spokojnym basenie bazaltowym",
    eyebrow: "Kolumnada 7 filarów",
    title: "Plan tygodnia",
    description:
      "Zaplanuj dni treningowe, regenerację i odpoczynek bez presji. Gdy dzień się zmieni, jednym kliknięciem przesuniesz trening w ramach tygodnia.",
    pillarsLabel: "7 dni",
    strengthWord: "filary siły",
    recoveryWord: "regeneracji",
    noPressure: "bez presji",
  },
  balance: {
    title: "Równowaga tygodnia",
    legendTraining: "Trening · Filar siły",
    legendRecovery: "Regeneracja · Łuk oddechu",
    legendRest: "Odpoczynek · Cisza",
    noRestWarning:
      "Warto zostawić co najmniej 1 dzień na regenerację lub spokojny odpoczynek.",
  },
  monoliths: {
    TRAINING: {
      altPrefix: "Kobaltowy monolit siły",
      roleTitle: "Filar siły",
    },
    RECOVERY: {
      altPrefix: "Terakotowa stela regeneracji",
      roleTitle: "Łuk regeneracji",
    },
    REST: {
      altPrefix: "Trawertynowy blok ciszy i odpoczynku",
      roleTitle: "Cisza i odpoczynek",
    },
  },
  planner: {
    ariaLabel: "Harmonogram tygodnia",
    todayBadge: "Dzisiaj",
    rescheduleBtn: "Przesuń trening",
    dayTypeGroupPrefix: "Typ dnia dla",
    templateLabel: "Szablon treningu",
    templateAriaPrefix: "Szablon treningu dla",
    templateEmptyOption: "Dowolny trening / bez szablonu",
    minutesSuffix: "min",
    timeLabel: "Pora",
    timeAriaPrefix: "Preferowana godzina dla",
    restDescription:
      "Dzień pełnego odpoczynku — brak przypomnień i pełne zachowanie serii.",
    reschedulePrompt: "Wybierz nowy dzień w tym tygodniu — bez żadnej kary:",
    cancelBtn: "Anuluj",
    saveSaving: "Zapisywanie planu...",
    saveUnsaved: "Zapisz plan tygodnia",
    saveDefault: "Zapisz zmiany planu",
  },
  push: {
    eyebrow: "Spokojny impuls · Web Push",
    title: "Łagodne przypomnienia (Web Push)",
    descriptionBefore:
      "Wysyłamy spokojne przypomnienie wyłącznie w zaplanowane dni treningowe, poza ciszą nocną (",
    descriptionAfter:
      ") i nigdy po ukończonym już treningu lub sesji ratunkowej.",
    iosTitle: "Tryb powiadomień wymaga aplikacji na ekranie początkowym",
    iosDescription:
      "Na iPhone powiadomienia push działają po dodaniu ForFit do ekranu początkowego (Udostępnij → Do ekranu początkowego) w iOS 16.4+.",
    enableBtn: "Włącz łagodne przypomnienia",
    enablingBtn: "Aktywowanie...",
    testBtn: "Wyślij próbne powiadomienie",
    disableBtn: "Wyłącz przypomnienia",
    settingsLink: "Zmień godziny ciszy nocnej i strefę czasową w Ustawieniach →",
  },
  status: {
    saved: "Plan tygodnia został zapisany.",
    saveFailed: "Nie udało się zapisać planu tygodnia.",
    rescheduleFailed: "Nie udało się przesunąć treningu.",
    networkError: "Brak połączenia z serwerem. Spróbuj ponownie.",
    pushNotSupported:
      "Powiadomienia push wymagają dodania ForFit do ekranu początkowego iPhone.",
    vapidMissing:
      "Serwer nie ma jeszcze skonfigurowanego klucza publicznego VAPID.",
    permissionDenied:
      "Zgoda na powiadomienia nie została przyznana. Możesz włączyć ją w ustawieniach urządzenia.",
    keysMissing:
      "Przeglądarka nie zwróciła pełnych kluczy subskrypcji Web Push.",
    subscribeFailed: "Nie udało się zapisać subskrypcji powiadomień.",
    settingsToggleFailed:
      "Zapisano urządzenie, ale nie udało się włączyć przełącznika przypomnień.",
    pushEnabled: "Włączono łagodne przypomnienia na dni treningowe.",
    pushEnableFailed: "Nie udało się aktywować powiadomień na tym urządzeniu.",
    pushDisabled: "Łagodne przypomnienia zostały wyłączone.",
    pushDisableFailed: "Nie udało się wyłączyć przypomnień. Spróbuj ponownie.",
    testSent: "Wysłano próbne spokojne powiadomienie.",
    testNotDelivered:
      "Powiadomienie próbne nie dotarło — sprawdź uprawnienia przeglądarki.",
    testFailed: "Nie udało się wysłać próbnego powiadomienia.",
  },
  notifications: {
    reminder: {
      title: "ForFit — spokojny przypominacz",
      body: "Dziś masz zaplanowany trening. Krótka sesja w Twoim tempie też świetnie się liczy.",
    },
    test: {
      title: "ForFit — spokojny przypominacz",
      body: "Powiadomienia działają prawidłowo. Będziemy przypominać wyłącznie w dni treningowe.",
    },
  },
};

export type ScheduleMessages = typeof pl;

const en: ScheduleMessages = {
  meta: {
    title: "Weekly schedule",
  },
  hero: {
    alt: "Seven travertine colonnade pillars reflecting in a calm basalt basin",
    eyebrow: "7-pillar colonnade",
    title: "Weekly schedule",
    description:
      "Plan training, recovery, and rest days without pressure. When your day shifts, move a workout within the week in one tap.",
    pillarsLabel: "7 days",
    strengthWord: "strength pillars",
    recoveryWord: "recovery",
    noPressure: "no pressure",
  },
  balance: {
    title: "Weekly balance",
    legendTraining: "Training · Strength pillar",
    legendRecovery: "Recovery · Breath arch",
    legendRest: "Rest · Stillness",
    noRestWarning:
      "Consider leaving at least 1 day for recovery or calm rest.",
  },
  monoliths: {
    TRAINING: {
      altPrefix: "Cobalt strength monolith",
      roleTitle: "Strength pillar",
    },
    RECOVERY: {
      altPrefix: "Terracotta recovery stele",
      roleTitle: "Recovery arch",
    },
    REST: {
      altPrefix: "Travertine stillness and rest block",
      roleTitle: "Stillness & rest",
    },
  },
  planner: {
    ariaLabel: "Weekly schedule grid",
    todayBadge: "Today",
    rescheduleBtn: "Move workout",
    dayTypeGroupPrefix: "Day type for",
    templateLabel: "Workout template",
    templateAriaPrefix: "Workout template for",
    templateEmptyOption: "Any workout / no template",
    minutesSuffix: "min",
    timeLabel: "Time",
    timeAriaPrefix: "Preferred time for",
    restDescription:
      "Full rest day — no reminders and your rhythm stays intact.",
    reschedulePrompt: "Choose a new day this week — with zero penalty:",
    cancelBtn: "Cancel",
    saveSaving: "Saving schedule...",
    saveUnsaved: "Save weekly schedule",
    saveDefault: "Save schedule changes",
  },
  push: {
    eyebrow: "Gentle nudge · Web Push",
    title: "Gentle reminders (Web Push)",
    descriptionBefore:
      "We send a calm reminder only on scheduled training days, outside quiet hours (",
    descriptionAfter:
      "), and never after a completed workout or rescue session.",
    iosTitle: "Notifications require the Home Screen app",
    iosDescription:
      "On iPhone, push notifications work after adding ForFit to your Home Screen (Share → Add to Home Screen) on iOS 16.4+.",
    enableBtn: "Enable gentle reminders",
    enablingBtn: "Enabling...",
    testBtn: "Send test notification",
    disableBtn: "Disable reminders",
    settingsLink: "Change quiet hours and time zone in Settings →",
  },
  status: {
    saved: "Weekly schedule saved.",
    saveFailed: "Failed to save weekly schedule.",
    rescheduleFailed: "Failed to move workout.",
    networkError: "Unable to connect to the server. Please try again.",
    pushNotSupported:
      "Push notifications require adding ForFit to your iPhone Home Screen.",
    vapidMissing: "The server does not have a public VAPID key configured yet.",
    permissionDenied:
      "Notification permission was not granted. You can enable it in your device settings.",
    keysMissing:
      "The browser did not return complete Web Push subscription keys.",
    subscribeFailed: "Failed to save notification subscription.",
    settingsToggleFailed:
      "Device registered, but failed to turn on the reminder toggle.",
    pushEnabled: "Gentle reminders enabled for training days.",
    pushEnableFailed: "Failed to enable notifications on this device.",
    pushDisabled: "Gentle reminders have been disabled.",
    pushDisableFailed: "Failed to disable reminders. Please try again.",
    testSent: "Calm test notification sent.",
    testNotDelivered:
      "Test notification was not delivered — check browser permissions.",
    testFailed: "Failed to send test notification.",
  },
  notifications: {
    reminder: {
      title: "ForFit — calm reminder",
      body: "You have a workout scheduled today. A short session at your own pace counts too.",
    },
    test: {
      title: "ForFit — calm reminder",
      body: "Notifications are working properly. We will only remind you on training days.",
    },
  },
};

export function getScheduleMessages(locale: Locale): ScheduleMessages {
  return locale === "en" ? en : pl;
}

export function formatScheduleSessionsBadge(
  planned: number,
  target: number,
  locale: Locale
): string {
  const unit = pluralize(locale, target, {
    pl: ["sesja", "sesje", "sesji"],
    en: ["session", "sessions"],
  });
  return `${planned} / ${target} ${unit}`;
}

export function formatScheduleBalanceSummary(
  trainingDays: number,
  recoveryOrRestDays: number,
  locale: Locale
): string {
  if (locale === "en") {
    const trainUnit = pluralize(locale, trainingDays, {
      pl: ["dzień treningowy", "dni treningowe", "dni treningowych"],
      en: ["training day", "training days"],
    });
    const restUnit = pluralize(locale, recoveryOrRestDays, {
      pl: ["dzień", "dni", "dni"],
      en: ["day", "days"],
    });
    return `Planned ${trainingDays} ${trainUnit} and ${recoveryOrRestDays} recovery and rest ${restUnit}.`;
  }

  const trainLabel = `${trainingDays} ${pluralize(locale, trainingDays, {
    pl: ["dzień treningowy", "dni treningowe", "dni treningowych"],
    en: ["training day", "training days"],
  })}`;
  const restLabel = `${recoveryOrRestDays} ${pluralize(
    locale,
    recoveryOrRestDays,
    {
      pl: ["dzień regeneracji i odpoczynku", "dni regeneracji i odpoczynku", "dni regeneracji i odpoczynku"],
      en: ["recovery and rest day", "recovery and rest days"],
    }
  )}`;
  return `Zaplanowano ${trainLabel} oraz ${restLabel}.`;
}

export function formatRescheduledMessage(
  targetDayName: string,
  locale: Locale
): string {
  if (locale === "en") {
    return `Workout moved to ${targetDayName} without losing your rhythm.`;
  }
  return `Przeniesiono trening na dzień ${targetDayName} bez utraty rytmu.`;
}
