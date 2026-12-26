import type { Locale } from "@/lib/i18n/config";

const pl = {
  meta: {
    title: "Atelier Ruchu — Baza ćwiczeń | ForFit",
  },
  header: {
    eyebrow: "Atelier Ruchu · Rysunki Modulora",
    title: "Baza ćwiczeń",
    lead: "Spokojne wskazówki techniczne, animacje wideo HD, rysunki Modulora oraz szybka zamiana sprzętu.",
  },
  search: {
    label: "Szukaj ćwiczenia",
    placeholder: "np. wyciskanie, przysiad, wiosłowanie...",
  },
  filters: {
    muscleHeading: "Partia mięśniowa",
    muscleAriaLabel: "Filtruj według partii mięśniowej",
    allMuscles: "Wszystkie",
    equipmentHeading: "Sprzęt",
    equipmentAriaLabel: "Filtruj według sprzętu",
    allEquipment: "Cały sprzęt",
    countLabel: (count: number) => `Wyświetlono ćwiczeń: ${count}`,
    clear: "Wyczyść filtry",
  },
  empty: {
    title: "Komnata czeka na dopasowanie",
    description:
      "Brak ćwiczeń spełniających wybrane kryteria. Spróbuj wyczyścić filtry.",
    clear: "Wyczyść filtry",
  },
  media: {
    zoomStageAria: (name: string) => `Powiększ animację: ${name}`,
    pauseAria: (name: string) => `Wstrzymaj animację: ${name}`,
    playAria: (name: string) => `Odtwórz animację: ${name}`,
    pauseTitle: "Wstrzymaj",
    playTitle: "Odtwórz",
    zoomAria: (name: string) => `Powiększ podgląd techniki: ${name}`,
    zoomTitle: "Powiększ",
    externalVideoAria: (name: string) => `Wideo techniki: ${name}`,
    openVideo: "Otwórz wideo techniki",
    illustrationAria: (title: string) => `Ilustracja techniki: ${title}`,
  },
  lightbox: {
    fallbackTitle: "Podgląd techniki",
    pauseAria: (name: string) => `Wstrzymaj animację w podglądzie: ${name}`,
    playAria: (name: string) => `Odtwórz animację w podglądzie: ${name}`,
    cueLabel: (index: number) =>
      `Wskazówka ${String(index + 1).padStart(2, "0")}`,
    modulorLabel: "Rysunek Modulora",
    close: "Zamknij podgląd",
  },
  card: {
    viewAlternatives: "Podgląd zamienników",
  },
  swapNote: (name: string) => `Wybrano zamiennik: ${name}.`,
  quickSwap: {
    eyebrow: "Szybka zamiana",
    title: "Maszyna zajęta? Wybierz zamiennik",
    insteadOf: "Zamiast:",
    closeAria: "Zamknij okno zamiany ćwiczenia",
    loading: "Szukam pasujących zamienników...",
    fetchFailed: "Nie udało się pobrać zamienników.",
    connectionError: "Wystąpił problem z połączeniem.",
    retry: "Spróbuj ponownie",
    empty:
      "Brak dostępnych zamienników na innym sprzęcie dla tego wzorca ruchu.",
    swapAction: "Zamień",
  },
};

export type ExercisesMessages = typeof pl;

const en: ExercisesMessages = {
  meta: {
    title: "Movement Atelier — Exercise Library | ForFit",
  },
  header: {
    eyebrow: "Movement Atelier · Modulor Drawings",
    title: "Exercise library",
    lead: "Calm technique cues, HD video loops, Modulor drawings, and instant equipment swaps.",
  },
  search: {
    label: "Search exercises",
    placeholder: "e.g. press, squat, row...",
  },
  filters: {
    muscleHeading: "Muscle group",
    muscleAriaLabel: "Filter by muscle group",
    allMuscles: "All",
    equipmentHeading: "Equipment",
    equipmentAriaLabel: "Filter by equipment",
    allEquipment: "All equipment",
    countLabel: (count: number) => `Exercises shown: ${count}`,
    clear: "Clear filters",
  },
  empty: {
    title: "The chamber awaits a match",
    description:
      "No exercises match your selected criteria. Try clearing the filters.",
    clear: "Clear filters",
  },
  media: {
    zoomStageAria: (name: string) => `Enlarge animation: ${name}`,
    pauseAria: (name: string) => `Pause animation: ${name}`,
    playAria: (name: string) => `Play animation: ${name}`,
    pauseTitle: "Pause",
    playTitle: "Play",
    zoomAria: (name: string) => `Enlarge technique preview: ${name}`,
    zoomTitle: "Enlarge",
    externalVideoAria: (name: string) => `Technique video: ${name}`,
    openVideo: "Open technique video",
    illustrationAria: (title: string) => `Technique illustration: ${title}`,
  },
  lightbox: {
    fallbackTitle: "Technique preview",
    pauseAria: (name: string) => `Pause preview animation: ${name}`,
    playAria: (name: string) => `Play preview animation: ${name}`,
    cueLabel: (index: number) => `Cue ${String(index + 1).padStart(2, "0")}`,
    modulorLabel: "Modulor drawing",
    close: "Close preview",
  },
  card: {
    viewAlternatives: "View alternatives",
  },
  swapNote: (name: string) => `Selected alternative: ${name}.`,
  quickSwap: {
    eyebrow: "Quick Swap",
    title: "Machine busy? Pick an alternative",
    insteadOf: "Instead of:",
    closeAria: "Close exercise swap dialog",
    loading: "Looking for matching alternatives...",
    fetchFailed: "Could not load alternatives.",
    connectionError: "A connection error occurred.",
    retry: "Try again",
    empty:
      "No alternatives available on different equipment for this movement pattern.",
    swapAction: "Swap",
  },
};

const MESSAGES: Record<Locale, ExercisesMessages> = { pl, en };

export function getExercisesMessages(locale: Locale): ExercisesMessages {
  return MESSAGES[locale];
}
