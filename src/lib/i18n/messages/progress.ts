import type { Locale } from "@/lib/i18n/config";

const pl = {
  meta: {
    title: "Postępy i pomiary — ForFit",
    description:
      "Spokojny podgląd rekordów osobistych, szacowanego 1RM oraz 7-dniowego trendu ciała.",
  },
  header: {
    eyebrow: "Horyzont Postępów",
    title: "Postępy i pomiary",
    lead: "Spokojny podgląd rekordów osobistych, szacowanego 1RM oraz 7-dniowego trendu ciała — bez codziennego szumu.",
  },
  exercises: {
    eyebrow: "Elewacja siły · model Epleya",
    heading: "Progres w ćwiczeniach",
    selectLabel: "Wybierz ćwiczenie",
    sessionsAbbr: "ses.",
    metricGroupAriaLabel: "Metryka wykresu ćwiczenia",
    metrics: {
      bestE1Rm: "Szac. 1RM (e1RM)",
      maxWeightKg: "Maks. ciężar",
      totalVolumeKg: "Objętość",
      totalReps: "Suma powtórzeń",
      totalVolumeKgWeighted: "Objętość (z obciążeniem)",
      totalDurationSec: "Łączny czas",
      totalDistanceMeters: "Dystans",
      cardioDurationSec: "Czas",
    },
    units: {
      reps: "powt.",
      kg: "kg",
      s: "s",
      m: "m",
      min: "min",
    },
    emptyChart:
      "Komnata czeka na pierwszy ślad — zapisz pierwszy trening z tym ćwiczeniem, aby zobaczyć krzywą postępu.",
    chartAriaLabel: (
      exerciseName: string,
      metricLabel: string,
      count: number
    ) =>
      `Wykres postępu dla ćwiczenia ${exerciseName}: ${metricLabel}. Liczba punktów: ${count}.`,
    chartAriaLabelFallback: "Wykres postępu ćwiczenia",
    loadError: "Nie udało się pobrać danych ćwiczenia.",
    networkError: "Brak połączenia z serwerem. Spróbuj ponownie.",
  },
  prs: {
    heading: "Rekordy osobiste (PR)",
    est1Rm: "Szac. 1RM (Epley)",
    maxWeight: "Maks. ciężar",
    bestVolume: "Najlepsza objętość",
    maxReps: "Maks. powtórzeń",
    maxAddedWeight: "Maks. ciężar dod.",
    longestSet: "Najdłuższa seria",
    bestDistance: "Najlepszy dystans",
    longestTime: "Najdłuższy czas",
  },
  table: {
    date: "Data",
    sets: "Serie",
    result: "Wynik",
    details: "Szczegóły",
    strengthDetails: (maxWeightKg: number, volumeKg: number) =>
      `maks. ${maxWeightKg} kg · obj. ${volumeKg} kg`,
  },
  chart: {
    inspectHint: "Wybierz datę poniżej lub punkt na krzywej",
    pointSelectorAriaLabel: "Wybór punktu na wykresie",
    defaultSecondaryLabel: "Pomiar",
    prLevel: "Poziom PR",
    pointsCount: (count: number) => `Punkty: ${count}`,
  },
  body: {
    eyebrow: "Spokojny trend ciała",
    heading: "Masa ciała i obwody",
    lead: "Średnia krocząca z 7 dni spokojnie wygładza codzienne wahania nawodnienia.",
    selectGroupAriaLabel: "Wybierz pomiar ciała do wykresu",
    latestLabel: "Ostatni pomiar",
    trend7dLabel: "Trend 7-dniowy",
    dailyReadingLabel: "Pomiar dnia",
    chartAriaLabel: (label: string, count: number) =>
      `Wykres pomiarów (${label}) z 7-dniową średnią kroczącą. Liczba pomiarów: ${count}.`,
    emptyChart: (label: string) =>
      `Brak zapisanych pomiarów dla kategorii „${label}”. Dodaj pierwszy wpis obok.`,
    historyHeading: "Historia pomiarów",
    deleteAriaLabel: (date: string) => `Usuń pomiar z dnia ${date}`,
    summaryLabels: {
      waist: "talia",
      chest: "klatka",
      hips: "biodra",
      arm: "ramię",
      thigh: "udo",
    },
  },
  form: {
    eyebrow: "Nowy wpis",
    heading: "Dodaj nowy pomiar",
    dateLabel: "Data pomiaru",
    fields: {
      weightKg: { label: "Masa ciała (kg)", placeholder: "np. 74.5" },
      waistCm: { label: "Talia (cm)", placeholder: "np. 80.0" },
      chestCm: { label: "Klatka (cm)", placeholder: "np. 98.0" },
      hipsCm: { label: "Biodra (cm)", placeholder: "np. 96.0" },
      armCm: { label: "Ramię (cm)", placeholder: "np. 34.0" },
      thighCm: { label: "Udo (cm)", placeholder: "np. 56.0" },
    },
    submit: "Zapisz pomiar",
    submitting: "Zapisywanie...",
    validationFallback: "Sprawdź poprawność wprowadzonych pomiarów ciała.",
    saveError:
      "Nie udało się zapisać pomiaru. Wpisane wartości pozostały w formularzu.",
    saveNetworkError:
      "Brak połączenia z serwerem. Wpisane wartości pozostały w formularzu.",
    saveSuccess: "Zapisano nowy pomiar ciała.",
    deleteError: "Nie udało się usunąć pomiaru.",
    deleteSuccess: "Usunięto wybrany pomiar.",
  },
};

export type ProgressMessages = typeof pl;

const en: ProgressMessages = {
  meta: {
    title: "Progress & measurements — ForFit",
    description:
      "A calm overview of personal records, estimated 1RM, and your 7-day body trend.",
  },
  header: {
    eyebrow: "Progress Horizon",
    title: "Progress & measurements",
    lead: "A calm overview of personal records, estimated 1RM, and your 7-day body trend — without daily noise.",
  },
  exercises: {
    eyebrow: "Strength elevation · Epley model",
    heading: "Exercise progression",
    selectLabel: "Select exercise",
    sessionsAbbr: "sess.",
    metricGroupAriaLabel: "Exercise chart metric",
    metrics: {
      bestE1Rm: "Est. 1RM (e1RM)",
      maxWeightKg: "Max weight",
      totalVolumeKg: "Volume",
      totalReps: "Total reps",
      totalVolumeKgWeighted: "Volume (weighted)",
      totalDurationSec: "Total duration",
      totalDistanceMeters: "Distance",
      cardioDurationSec: "Duration",
    },
    units: {
      reps: "reps",
      kg: "kg",
      s: "s",
      m: "m",
      min: "min",
    },
    emptyChart:
      "Ready for your first entry — log a workout with this exercise to see your progression curve.",
    chartAriaLabel: (
      exerciseName: string,
      metricLabel: string,
      count: number
    ) => `Progress chart for ${exerciseName}: ${metricLabel}. Points: ${count}.`,
    chartAriaLabelFallback: "Exercise progress chart",
    loadError: "Could not load exercise data.",
    networkError: "Could not reach the server. Please try again.",
  },
  prs: {
    heading: "Personal records (PR)",
    est1Rm: "Est. 1RM (Epley)",
    maxWeight: "Max weight",
    bestVolume: "Best volume",
    maxReps: "Max reps",
    maxAddedWeight: "Max added weight",
    longestSet: "Longest set",
    bestDistance: "Best distance",
    longestTime: "Longest duration",
  },
  table: {
    date: "Date",
    sets: "Sets",
    result: "Result",
    details: "Details",
    strengthDetails: (maxWeightKg: number, volumeKg: number) =>
      `max ${maxWeightKg} kg · vol. ${volumeKg} kg`,
  },
  chart: {
    inspectHint: "Select a date below or a point on the curve",
    pointSelectorAriaLabel: "Select a chart point",
    defaultSecondaryLabel: "Reading",
    prLevel: "PR level",
    pointsCount: (count: number) => `Points: ${count}`,
  },
  body: {
    eyebrow: "Calm body trend",
    heading: "Body weight & measurements",
    lead: "A 7-day moving average calmly smooths out daily hydration fluctuations.",
    selectGroupAriaLabel: "Select body measurement for chart",
    latestLabel: "Latest reading",
    trend7dLabel: "7-day trend",
    dailyReadingLabel: "Daily reading",
    chartAriaLabel: (label: string, count: number) =>
      `Measurement chart (${label}) with 7-day moving average. Measurements: ${count}.`,
    emptyChart: (label: string) =>
      `No saved measurements for “${label}”. Add your first entry beside this chart.`,
    historyHeading: "Measurement history",
    deleteAriaLabel: (date: string) => `Delete measurement from ${date}`,
    summaryLabels: {
      waist: "waist",
      chest: "chest",
      hips: "hips",
      arm: "arm",
      thigh: "thigh",
    },
  },
  form: {
    eyebrow: "New entry",
    heading: "Add new measurement",
    dateLabel: "Measurement date",
    fields: {
      weightKg: { label: "Body weight (kg)", placeholder: "e.g. 74.5" },
      waistCm: { label: "Waist (cm)", placeholder: "e.g. 80.0" },
      chestCm: { label: "Chest (cm)", placeholder: "e.g. 98.0" },
      hipsCm: { label: "Hips (cm)", placeholder: "e.g. 96.0" },
      armCm: { label: "Arm (cm)", placeholder: "e.g. 34.0" },
      thighCm: { label: "Thigh (cm)", placeholder: "e.g. 56.0" },
    },
    submit: "Save measurement",
    submitting: "Saving...",
    validationFallback: "Please check the entered body measurements.",
    saveError:
      "Could not save the measurement. Your entered values remain in the form.",
    saveNetworkError:
      "Could not reach the server. Your entered values remain in the form.",
    saveSuccess: "New body measurement saved.",
    deleteError: "Could not delete the measurement.",
    deleteSuccess: "Selected measurement deleted.",
  },
};

const MESSAGES: Record<Locale, ProgressMessages> = { pl, en };

export function getProgressMessages(locale: Locale): ProgressMessages {
  return MESSAGES[locale];
}
