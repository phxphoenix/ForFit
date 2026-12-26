import type {
  DayType,
  EquipmentType,
  MovementPattern,
  PrimaryMuscle,
  SetType,
} from "@/db/schema";
import type { RescueEnergyLevel } from "@/features/rescue/contracts";
import type { BodyMetricField } from "@/features/progress/contracts";
import type { Locale } from "@/lib/i18n/config";

export const DAY_NAMES: Record<
  Locale,
  readonly [string, string, string, string, string, string, string]
> = {
  pl: [
    "Poniedziałek",
    "Wtorek",
    "Środa",
    "Czwartek",
    "Piątek",
    "Sobota",
    "Niedziela",
  ],
  en: [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ],
};

export const DAY_SHORT_LABELS: Record<
  Locale,
  readonly [string, string, string, string, string, string, string]
> = {
  pl: ["Pn", "Wt", "Śr", "Cz", "Pt", "So", "Nd"],
  en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
};

export const DAY_TYPE_LABELS: Record<Locale, Record<DayType, string>> = {
  pl: {
    TRAINING: "Trening",
    RECOVERY: "Regeneracja",
    REST: "Odpoczynek",
  },
  en: {
    TRAINING: "Training",
    RECOVERY: "Recovery",
    REST: "Rest",
  },
};

export const PRIMARY_MUSCLE_LABELS: Record<
  Locale,
  Record<PrimaryMuscle, string>
> = {
  pl: {
    CHEST: "Klatka",
    BACK: "Plecy",
    SHOULDERS: "Barki",
    QUADS: "Uda (przód)",
    HAMSTRINGS_GLUTES: "Pośladki i tył ud",
    ARMS: "Ramiona",
    CORE: "Brzuch / Core",
    FULL_BODY: "Całe ciało",
  },
  en: {
    CHEST: "Chest",
    BACK: "Back",
    SHOULDERS: "Shoulders",
    QUADS: "Quads",
    HAMSTRINGS_GLUTES: "Glutes & Hamstrings",
    ARMS: "Arms",
    CORE: "Core",
    FULL_BODY: "Full Body",
  },
};

export const EQUIPMENT_LABELS: Record<Locale, Record<EquipmentType, string>> = {
  pl: {
    MACHINE: "Maszyny",
    FREE_WEIGHT: "Wolne ciężary",
    CABLE: "Wyciąg",
    BODYWEIGHT: "Masa ciała",
    MOBILITY: "Mobilność",
  },
  en: {
    MACHINE: "Machines",
    FREE_WEIGHT: "Free weights",
    CABLE: "Cable",
    BODYWEIGHT: "Bodyweight",
    MOBILITY: "Mobility",
  },
};

export const MOVEMENT_PATTERN_LABELS: Record<
  Locale,
  Record<MovementPattern, string>
> = {
  pl: {
    HORIZONTAL_PUSH: "Wypychanie poziome",
    VERTICAL_PUSH: "Wypychanie pionowe",
    HORIZONTAL_PULL: "Przyciąganie poziome",
    VERTICAL_PULL: "Przyciąganie pionowe",
    KNEE_DOMINANT: "Wzorzec przysiadu",
    HIP_HINGE: "Zawias biodrowy",
    CORE: "Stabilizacja",
    CARRY_CONDITIONING: "Kondycja i noszenie",
    MOBILITY: "Mobilność",
  },
  en: {
    HORIZONTAL_PUSH: "Horizontal push",
    VERTICAL_PUSH: "Vertical push",
    HORIZONTAL_PULL: "Horizontal pull",
    VERTICAL_PULL: "Vertical pull",
    KNEE_DOMINANT: "Squat pattern",
    HIP_HINGE: "Hip hinge",
    CORE: "Core stability",
    CARRY_CONDITIONING: "Carry & conditioning",
    MOBILITY: "Mobility",
  },
};

export const SET_TYPE_LABELS: Record<Locale, Record<SetType, string>> = {
  pl: {
    STRENGTH: "Siłowe (kg × powt.)",
    BODYWEIGHT: "Masa ciała (powt.)",
    TIMED: "Na czas (sek.)",
    CARDIO: "Cardio (czas + dystans)",
  },
  en: {
    STRENGTH: "Strength (kg × reps)",
    BODYWEIGHT: "Bodyweight (reps)",
    TIMED: "Timed (sec)",
    CARDIO: "Cardio (time + distance)",
  },
};

export const RESCUE_ENERGY_LABELS: Record<
  Locale,
  Record<RescueEnergyLevel, string>
> = {
  pl: {
    LOW: "Niska energia",
    MODERATE: "Umiarkowana energia",
  },
  en: {
    LOW: "Low energy",
    MODERATE: "Moderate energy",
  },
};

export type BodyMetricLabelEntry = {
  readonly label: string;
  readonly unit: string;
};

export const BODY_METRIC_LABELS: Record<
  Locale,
  Record<BodyMetricField, BodyMetricLabelEntry>
> = {
  pl: {
    weightKg: { label: "Masa ciała", unit: "kg" },
    waistCm: { label: "Talia", unit: "cm" },
    chestCm: { label: "Klatka piersiowa", unit: "cm" },
    hipsCm: { label: "Biodra", unit: "cm" },
    armCm: { label: "Ramię", unit: "cm" },
    thighCm: { label: "Udo", unit: "cm" },
  },
  en: {
    weightKg: { label: "Body weight", unit: "kg" },
    waistCm: { label: "Waist", unit: "cm" },
    chestCm: { label: "Chest", unit: "cm" },
    hipsCm: { label: "Hips", unit: "cm" },
    armCm: { label: "Arm", unit: "cm" },
    thighCm: { label: "Thigh", unit: "cm" },
  },
};

export function getDayName(dayOfWeek: number, locale: Locale): string {
  return DAY_NAMES[locale][dayOfWeek] ?? "";
}

export function getDayShortLabel(dayOfWeek: number, locale: Locale): string {
  return DAY_SHORT_LABELS[locale][dayOfWeek] ?? "";
}

export function getDayTypeLabel(dayType: DayType, locale: Locale): string {
  return DAY_TYPE_LABELS[locale][dayType];
}

export function getPrimaryMuscleLabel(
  muscle: PrimaryMuscle,
  locale: Locale
): string {
  return PRIMARY_MUSCLE_LABELS[locale][muscle];
}

export function getEquipmentLabel(
  equipment: EquipmentType,
  locale: Locale
): string {
  return EQUIPMENT_LABELS[locale][equipment];
}

export function getMovementPatternLabel(
  pattern: MovementPattern,
  locale: Locale
): string {
  return MOVEMENT_PATTERN_LABELS[locale][pattern];
}

export function getSetTypeLabel(setType: SetType, locale: Locale): string {
  return SET_TYPE_LABELS[locale][setType];
}

export function getRescueEnergyLabel(
  energy: RescueEnergyLevel,
  locale: Locale
): string {
  return RESCUE_ENERGY_LABELS[locale][energy];
}

export function getBodyMetricLabel(
  field: BodyMetricField,
  locale: Locale
): BodyMetricLabelEntry {
  return BODY_METRIC_LABELS[locale][field];
}
