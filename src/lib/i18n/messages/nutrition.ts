import type { Locale } from "@/lib/i18n/config";
import { pluralize } from "@/lib/i18n/format";

const pl = {
  meta: {
    title: "Żywienie i nawodnienie — ForFit",
    description:
      "Opcjonalny dziennik wody i makroskładników bez liczenia każdej kalorii.",
  },
  header: {
    eyebrow: "Cysterna i Białko",
    title: "Żywienie i nawodnienie",
    lead: (formattedDate: string) =>
      `Proste notowanie bez liczenia każdej kalorii · ${formattedDate}`,
    disabledLead: "Opcjonalny dziennik wody i makroskładników.",
  },
  disabled: {
    heading: "Moduł żywienia i nawodnienia jest wyłączony w ustawieniach",
    description:
      "Twoje wcześniejsze wpisy są bezpiecznie zachowane w historii. Możesz włączyć ten moduł ponownie w dowolnym momencie bez utraty danych.",
    goToSettings: "Przejdź do ustawień",
  },
  hydration: {
    eyebrow: "Cysterna Carlo Scarpy",
    heading: "Nawodnienie",
    goalSurplus: (ml: number) => `Cel +${ml} ml`,
    goalMet: "Cel osiągnięty",
    percentOfGoal: (pct: number) => `${pct}% celu`,
    progressAriaLabel: "Postęp nawodnienia",
    undoAriaLabel: "Cofnij ostatni wpis wody",
    undo: "Cofnij",
    entriesHeading: "Dzisiejsze porcje wody",
    empty: "Cysterna czeka na pierwszą szklankę wody.",
    entryLabel: (ml: number) => `+${ml} ml wody`,
    deleteAriaLabel: (ml: number) => `Usuń wpis wody +${ml} ml`,
    delete: "Usuń",
    addedSuccess: (ml: number) => `Dodano +${ml} ml wody.`,
    undoSuccess: (ml: number) => `Cofnięto ostatni wpis wody (+${ml} ml).`,
    deleteSuccess: (ml: number) => `Usunięto wpis wody (+${ml} ml).`,
  },
  macros: {
    eyebrow: "Rynna z trawertynu",
    heading: "Cel białka i makro",
    progressAriaLabel: "Postęp dziennego celu białka",
    goalMarker: "cel",
    daySummary: "Podsumowanie dnia",
    undoAriaLabel: "Cofnij ostatni wpis żywieniowy",
    undo: "Cofnij",
    totals: {
      calories: "Kalorie",
      protein: "Białko",
      carbs: "Węgle",
      fat: "Tłuszcze",
    },
    abbr: {
      protein: "B",
      carbs: "W",
      fat: "T",
    },
    form: {
      kcalLabel: "Kalorie (kcal)",
      kcalPlaceholder: "np. 450",
      proteinLabel: "Białko (g)",
      proteinPlaceholder: "np. 32",
      carbsLabel: "Węglowodany (g)",
      carbsPlaceholder: "np. 45",
      fatLabel: "Tłuszcze (g)",
      fatPlaceholder: "np. 15",
      noteLabel: "Notatka (opcjonalnie)",
      notePlaceholder: "np. Koktajl białkowy lub obiad",
      submit: "Zapisz wpis",
      submitting: "Zapisywanie...",
    },
    entriesHeading: "Posiłki i makroskładniki",
    empty: "Brak dzisiejszych wpisów żywieniowych.",
    defaultEntryLabel: "Szybki wpis makro",
    deleteAriaLabel: (label: string) => `Usuń wpis żywieniowy ${label}`,
    delete: "Usuń",
    savedSuccess: "Zapisano wpis żywieniowy.",
    undoSuccess: "Cofnięto ostatni wpis żywieniowy.",
    deleteSuccess: (label: string) => `Usunięto wpis żywieniowy: ${label}.`,
  },
  errors: {
    invalidNumbers: "Wpisz poprawne wartości liczbowe.",
    emptyMacro:
      "Podaj co najmniej jedną wartość kalorii lub makroskładnika większą od 0.",
    saveFailed: "Nie udało się zapisać wpisu.",
    deleteFailed: "Nie udało się usunąć wybranego wpisu.",
    networkError: "Brak połączenia z serwerem. Spróbuj ponownie.",
  },
};

export type NutritionMessages = typeof pl;

const en: NutritionMessages = {
  meta: {
    title: "Nutrition & hydration — ForFit",
    description:
      "Optional water and macronutrient log without counting every calorie.",
  },
  header: {
    eyebrow: "Cistern & Protein",
    title: "Nutrition & hydration",
    lead: (formattedDate: string) =>
      `Simple logging without counting every calorie · ${formattedDate}`,
    disabledLead: "Optional water and macronutrient journal.",
  },
  disabled: {
    heading: "Nutrition and hydration tracking is turned off in Settings",
    description:
      "Your previous entries remain safely preserved in history. You can turn this module back on anytime without losing any data.",
    goToSettings: "Go to Settings",
  },
  hydration: {
    eyebrow: "Carlo Scarpa Cistern",
    heading: "Hydration",
    goalSurplus: (ml: number) => `Goal +${ml} ml`,
    goalMet: "Goal reached",
    percentOfGoal: (pct: number) => `${pct}% of goal`,
    progressAriaLabel: "Hydration progress",
    undoAriaLabel: "Undo latest water entry",
    undo: "Undo",
    entriesHeading: "Today's water entries",
    empty: "The cistern is waiting for your first glass of water.",
    entryLabel: (ml: number) => `+${ml} ml water`,
    deleteAriaLabel: (ml: number) => `Delete water entry +${ml} ml`,
    delete: "Delete",
    addedSuccess: (ml: number) => `Added +${ml} ml of water.`,
    undoSuccess: (ml: number) => `Undid latest water entry (+${ml} ml).`,
    deleteSuccess: (ml: number) => `Deleted water entry (+${ml} ml).`,
  },
  macros: {
    eyebrow: "Travertine Channel",
    heading: "Protein goal & macros",
    progressAriaLabel: "Daily protein goal progress",
    goalMarker: "goal",
    daySummary: "Daily summary",
    undoAriaLabel: "Undo latest nutrition entry",
    undo: "Undo",
    totals: {
      calories: "Calories",
      protein: "Protein",
      carbs: "Carbs",
      fat: "Fat",
    },
    abbr: {
      protein: "P",
      carbs: "C",
      fat: "F",
    },
    form: {
      kcalLabel: "Calories (kcal)",
      kcalPlaceholder: "e.g. 450",
      proteinLabel: "Protein (g)",
      proteinPlaceholder: "e.g. 32",
      carbsLabel: "Carbohydrates (g)",
      carbsPlaceholder: "e.g. 45",
      fatLabel: "Fat (g)",
      fatPlaceholder: "e.g. 15",
      noteLabel: "Note (optional)",
      notePlaceholder: "e.g. Protein shake or lunch",
      submit: "Save entry",
      submitting: "Saving...",
    },
    entriesHeading: "Meals & macros",
    empty: "No nutrition entries logged today.",
    defaultEntryLabel: "Quick macro entry",
    deleteAriaLabel: (label: string) => `Delete nutrition entry ${label}`,
    delete: "Delete",
    savedSuccess: "Nutrition entry saved.",
    undoSuccess: "Undid latest nutrition entry.",
    deleteSuccess: (label: string) => `Deleted nutrition entry: ${label}.`,
  },
  errors: {
    invalidNumbers: "Enter valid numeric values.",
    emptyMacro:
      "Enter at least one calorie or macronutrient value greater than 0.",
    saveFailed: "Could not save entry.",
    deleteFailed: "Could not delete the selected entry.",
    networkError: "Could not reach the server. Please try again.",
  },
};

const MESSAGES: Record<Locale, NutritionMessages> = { pl, en };

export function getNutritionMessages(locale: Locale): NutritionMessages {
  return MESSAGES[locale];
}

export function formatNutritionEntryCount(
  count: number,
  locale: Locale
): string {
  const abs = Math.abs(Math.trunc(count));
  const unit = pluralize(locale, abs, {
    pl: ["wpis", "wpisy", "wpisów"],
    en: ["entry", "entries"],
  });
  return `${abs} ${unit}`;
}
