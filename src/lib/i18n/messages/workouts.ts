import type { Locale } from "@/lib/i18n/config";
import { pluralizeEn, pluralizePl } from "@/lib/i18n/format";

const pl = {
  meta: {
    title: "Trening — ForFit",
  },
  header: {
    eyebrow: "Studio Treningu",
    title: "Trening",
    lead: "Spokojne logowanie serii, podgląd poprzednich wyników i szybka zamiana sprzętu bez utraty danych.",
  },
  restTimer: {
    ariaLabel: "Timer przerwy między seriami",
    eyebrow: "Świetlik Turrella",
    title: "Zegar przerw",
    target: (mmss: string) => `Cel: ${mmss}`,
    oculusAlt:
      "Okrągły świetlik sufitowy w koncentrycznych stopniach terakoty i tynku otwarty na błękit pruski",
    status: {
      running: "Przerwa trwa",
      paused: "Wstrzymano",
      completed: "Przerwa zakończona — czas na serię",
      idle: "Gotowy na przerwę",
    },
    subtractAria: "Odejmij 15 sekund przerwy",
    addAria: "Dodaj 15 sekund przerwy",
    pause: "Pauza",
    resume: "Wznów",
    start: "Start",
    resetAria: "Resetuj timer przerwy",
    skipRest: "Pomiń przerwę",
  },
  draft: {
    defaultEmptyTitle: "Trening własny",
    savedLocallyPrefix: "Wersja robocza zapisywana lokalnie • start",
    discard: "Porzuć trening",
    discardedNotice: "Wersja robocza treningu została odrzucona.",
    titleLabel: "Nazwa treningu",
    notesLabel: "Notatka z treningu (opcjonalnie)",
    notesPlaceholder: "Jak się dziś trenowało?",
    finish: "Zakończ trening",
    saving: "Zapisywanie...",
    savedNotice: (weekSessions: number) =>
      `Trening zapisany! Sesje w tym tygodniu: ${weekSessions}.`,
    swappedNotice: (name: string) =>
      `Zamieniono ćwiczenie na „${name}” — zapisane serie zostały zachowane.`,
  },
  exercise: {
    eyebrow: (index: number) =>
      `Ćwiczenie ${String(index + 1).padStart(2, "0")}`,
    videoPreviewAria: (name: string) => `Podgląd techniki wideo: ${name}`,
    previousPrefix: "Poprzednio:",
    swapAria: (name: string) => `Maszyna zajęta? Zamień ćwiczenie ${name}`,
    swapButton: "Maszyna zajęta? Zamień",
    removeAria: (name: string) => `Usuń ćwiczenie ${name}`,
    cuePrefix: "Wskazówka:",
    repsUnit: "powt.",
    addSet: "Dodaj serię",
    addExercise: "Dodaj ćwiczenie do treningu",
    pickerTitle: "Wybierz ćwiczenie z bazy",
    pickerCloseAria: "Zamknij wybór ćwiczenia",
    pickerSearchAria: "Szukaj ćwiczenia do dodania",
    pickerSearchPlaceholder: "Wpisz nazwę ćwiczenia...",
    pickerAddBadge: "Dodaj",
  },
  setGrid: {
    set: "Seria",
    weight: "Ciężar",
    reps: "Powt.",
    timeSec: "Czas (s)",
    distance: "Dystans",
    previous: "Poprzednio",
    status: "Status",
    weightAria: (setNum: number, name: string) =>
      `Ciężar w kg, seria ${setNum}, ${name}`,
    repsAria: (setNum: number, name: string) =>
      `Powtórzenia, seria ${setNum}, ${name}`,
    durationAria: (setNum: number, name: string) =>
      `Czas w sekundach, seria ${setNum}, ${name}`,
    distanceAria: (setNum: number, name: string) =>
      `Dystans w metrach, seria ${setNum}, ${name}`,
    weightPlaceholder: "kg",
    repsPlaceholder: "powt.",
    bwRepsPlaceholder: "np. 12",
    timedPlaceholder: "np. 45",
    completeAria: (setNum: number, name: string) =>
      `Oznacz serię ${setNum} jako ukończoną, ${name}`,
    completed: "Gotowe",
    save: "Zapisz",
    removeSetAria: (setNum: number, name: string) =>
      `Usuń serię ${setNum}, ${name}`,
  },
  startSection: {
    eyebrow: "Nowa sesja",
    title: "Rozpocznij sesję",
    description:
      "Wybierz gotowy plan lub zacznij pusty trening i dodawaj ćwiczenia na bieżąco.",
    startEmpty: "Rozpocznij pusty trening",
  },
  templates: {
    heading: "Twoje plany treningowe",
    newButton: "Nowy plan",
    editTitle: "Edytuj plan treningowy",
    newTitle: "Nowy plan treningowy",
    closeFormAria: "Zamknij formularz planu",
    nameLabel: "Nazwa planu",
    namePlaceholder: "np. Spokojna góra ciała",
    descriptionLabel: "Krótki opis",
    descriptionPlaceholder: "Opcjonalna notatka",
    estimatedMinutesLabel: "Szacowany czas (min)",
    exercisesLabel: "Ćwiczenia w planie",
    exerciseSelectAria: (idx: number) => `Ćwiczenie ${idx + 1} w planie`,
    targetSetsAria: (idx: number) => `Liczba serii dla ćwiczenia ${idx + 1}`,
    setsOption: (count: number) => `${count} ser.`,
    removeItemAria: (idx: number) => `Usuń pozycję ${idx + 1}`,
    addItem: "Dodaj pozycję",
    saving: "Zapisywanie planu...",
    save: "Zapisz plan",
    empty:
      "Nie masz jeszcze zapisanych planów. Utwórz własny lub rozpocznij pusty trening.",
    editAria: (name: string) => `Edytuj plan ${name}`,
    deleteAria: (name: string) => `Usuń plan ${name}`,
    startAria: (name: string) => `Rozpocznij trening: ${name}`,
    startButton: "Rozpocznij trening",
    updatedNotice: "Zaktualizowano plan treningowy.",
    createdNotice: "Utworzono nowy plan treningowy.",
    deletedNotice: "Usunięto plan treningowy.",
  },
  history: {
    eyebrow: "Archiwum",
    title: "Ostatnie ukończone sesje",
    empty:
      "Brak zapisanych sesji. Twój pierwszy ukończony trening pojawi się tutaj.",
    rescueBadge: "Sesja ratunkowa",
    standardBadge: "Trening",
    setsCount: (count: number) =>
      `${count} ${pluralizePl(count, "seria", "serie", "serii")}`,
    deleteAria: (title: string) => `Usuń sesję ${title}`,
    deletedNotice: "Usunięto sesję z historii.",
  },
  lightbox: {
    fallbackTitle: "Podgląd techniki",
    pauseAria: "Wstrzymaj animację techniki",
    playAria: "Odtwórz animację techniki",
    cuesHeading: "Kluczowe wskazówki",
  },
  errors: {
    titleTooShort: "Podaj nazwę treningu (co najmniej 2 znaki).",
    invalidNumbers: (name: string, order: number) =>
      `Sprawdź wartości liczbowe w ćwiczeniu „${name}” (seria ${order}).`,
    invalidSetData: (name: string) =>
      `Nieprawidłowe dane serii w ćwiczeniu „${name}”.`,
    noCompletedSets:
      "Oznacz co najmniej jedną serię jako ukończoną przed zapisem.",
    saveSessionFailed: "Nie udało się zapisać sesji treningowej.",
    offlineDraftSafe:
      "Brak połączenia z serwerem. Twój szkic jest bezpieczny lokalnie.",
    estimatedMinutesRequired: "Podaj szacowany czas treningu w minutach.",
    saveTemplateFailed: "Nie udało się zapisać planu treningowego.",
    offlineRetry: "Brak połączenia z serwerem. Spróbuj ponownie.",
    deleteTemplateFailed: "Nie udało się usunąć planu.",
    deleteSessionFailed: "Nie udało się usunąć sesji.",
    offline: "Brak połączenia z serwerem.",
  },
};

export type WorkoutsMessages = typeof pl;

const en: WorkoutsMessages = {
  meta: {
    title: "Workout — ForFit",
  },
  header: {
    eyebrow: "Workout Studio",
    title: "Workout",
    lead: "Calm set logging, previous performance prefill, and instant equipment swaps without losing progress.",
  },
  restTimer: {
    ariaLabel: "Rest timer between sets",
    eyebrow: "Turrell Oculus",
    title: "Rest timer",
    target: (mmss: string) => `Target: ${mmss}`,
    oculusAlt:
      "Circular overhead oculus skylight with concentric terracotta and plaster rings opening to Prussian blue sky",
    status: {
      running: "Rest in progress",
      paused: "Paused",
      completed: "Rest complete — ready for next set",
      idle: "Ready to rest",
    },
    subtractAria: "Subtract 15 seconds from rest",
    addAria: "Add 15 seconds to rest",
    pause: "Pause",
    resume: "Resume",
    start: "Start",
    resetAria: "Reset rest timer",
    skipRest: "Skip rest",
  },
  draft: {
    defaultEmptyTitle: "Custom workout",
    savedLocallyPrefix: "Draft saved locally • started",
    discard: "Discard workout",
    discardedNotice: "Workout draft discarded.",
    titleLabel: "Workout title",
    notesLabel: "Workout notes (optional)",
    notesPlaceholder: "How did today's session feel?",
    finish: "Finish workout",
    saving: "Saving...",
    savedNotice: (weekSessions: number) =>
      `Workout saved! Sessions this week: ${weekSessions}.`,
    swappedNotice: (name: string) =>
      `Swapped exercise to “${name}” — your logged sets were kept.`,
  },
  exercise: {
    eyebrow: (index: number) =>
      `Exercise ${String(index + 1).padStart(2, "0")}`,
    videoPreviewAria: (name: string) => `Video technique preview: ${name}`,
    previousPrefix: "Previous:",
    swapAria: (name: string) => `Machine busy? Swap exercise ${name}`,
    swapButton: "Machine busy? Swap",
    removeAria: (name: string) => `Remove exercise ${name}`,
    cuePrefix: "Cue:",
    repsUnit: "reps",
    addSet: "Add set",
    addExercise: "Add exercise to workout",
    pickerTitle: "Choose an exercise from library",
    pickerCloseAria: "Close exercise picker",
    pickerSearchAria: "Search exercise to add",
    pickerSearchPlaceholder: "Type an exercise name...",
    pickerAddBadge: "Add",
  },
  setGrid: {
    set: "Set",
    weight: "Weight",
    reps: "Reps",
    timeSec: "Time (s)",
    distance: "Distance",
    previous: "Previous",
    status: "Status",
    weightAria: (setNum: number, name: string) =>
      `Weight in kg, set ${setNum}, ${name}`,
    repsAria: (setNum: number, name: string) =>
      `Reps, set ${setNum}, ${name}`,
    durationAria: (setNum: number, name: string) =>
      `Duration in seconds, set ${setNum}, ${name}`,
    distanceAria: (setNum: number, name: string) =>
      `Distance in meters, set ${setNum}, ${name}`,
    weightPlaceholder: "kg",
    repsPlaceholder: "reps",
    bwRepsPlaceholder: "e.g. 12",
    timedPlaceholder: "e.g. 45",
    completeAria: (setNum: number, name: string) =>
      `Mark set ${setNum} as completed, ${name}`,
    completed: "Done",
    save: "Log",
    removeSetAria: (setNum: number, name: string) =>
      `Remove set ${setNum}, ${name}`,
  },
  startSection: {
    eyebrow: "New session",
    title: "Start a session",
    description:
      "Pick a saved template or start an empty workout and add exercises as you go.",
    startEmpty: "Start empty workout",
  },
  templates: {
    heading: "Your workout templates",
    newButton: "New template",
    editTitle: "Edit workout template",
    newTitle: "New workout template",
    closeFormAria: "Close template form",
    nameLabel: "Template name",
    namePlaceholder: "e.g. Calm upper body",
    descriptionLabel: "Short description",
    descriptionPlaceholder: "Optional note",
    estimatedMinutesLabel: "Estimated duration (min)",
    exercisesLabel: "Exercises in template",
    exerciseSelectAria: (idx: number) => `Exercise ${idx + 1} in template`,
    targetSetsAria: (idx: number) => `Target sets for exercise ${idx + 1}`,
    setsOption: (count: number) => `${count} ${count === 1 ? "set" : "sets"}`,
    removeItemAria: (idx: number) => `Remove item ${idx + 1}`,
    addItem: "Add exercise",
    saving: "Saving template...",
    save: "Save template",
    empty:
      "You don't have any saved templates yet. Create your own or start an empty workout.",
    editAria: (name: string) => `Edit template ${name}`,
    deleteAria: (name: string) => `Delete template ${name}`,
    startAria: (name: string) => `Start workout: ${name}`,
    startButton: "Start workout",
    updatedNotice: "Workout template updated.",
    createdNotice: "New workout template created.",
    deletedNotice: "Workout template deleted.",
  },
  history: {
    eyebrow: "Archive",
    title: "Recent completed sessions",
    empty:
      "No saved sessions yet. Your first completed workout will appear here.",
    rescueBadge: "Rescue session",
    standardBadge: "Workout",
    setsCount: (count: number) =>
      `${count} ${pluralizeEn(count, "set", "sets")}`,
    deleteAria: (title: string) => `Delete session ${title}`,
    deletedNotice: "Session removed from history.",
  },
  lightbox: {
    fallbackTitle: "Technique preview",
    pauseAria: "Pause technique animation",
    playAria: "Play technique animation",
    cuesHeading: "Key cues",
  },
  errors: {
    titleTooShort: "Enter a workout title (at least 2 characters).",
    invalidNumbers: (name: string, order: number) =>
      `Check numeric values for “${name}” (set ${order}).`,
    invalidSetData: (name: string) =>
      `Invalid set data for “${name}”.`,
    noCompletedSets: "Mark at least one set as completed before saving.",
    saveSessionFailed: "Failed to save the workout session.",
    offlineDraftSafe:
      "Unable to reach the server. Your draft is safely stored locally.",
    estimatedMinutesRequired: "Enter estimated workout duration in minutes.",
    saveTemplateFailed: "Failed to save the workout template.",
    offlineRetry: "Unable to reach the server. Please try again.",
    deleteTemplateFailed: "Failed to delete the template.",
    deleteSessionFailed: "Failed to delete the session.",
    offline: "Unable to reach the server.",
  },
};

const MESSAGES: Record<Locale, WorkoutsMessages> = { pl, en };

export function getWorkoutsMessages(locale: Locale): WorkoutsMessages {
  return MESSAGES[locale];
}
