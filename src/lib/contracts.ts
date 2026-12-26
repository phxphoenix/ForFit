import { z } from "zod";
import { isValidIsoDateString, validateIanaTimezone } from "@/lib/dates";
import { LocaleSchema, type Locale } from "@/lib/i18n/config";

export { LocaleSchema, type Locale };

export const MovementPatternSchema = z.enum([
  "HORIZONTAL_PUSH",
  "VERTICAL_PUSH",
  "HORIZONTAL_PULL",
  "VERTICAL_PULL",
  "KNEE_DOMINANT",
  "HIP_HINGE",
  "CORE",
  "CARRY_CONDITIONING",
  "MOBILITY",
]);
export type MovementPattern = z.infer<typeof MovementPatternSchema>;

export const PrimaryMuscleSchema = z.enum([
  "CHEST",
  "BACK",
  "SHOULDERS",
  "QUADS",
  "HAMSTRINGS_GLUTES",
  "ARMS",
  "CORE",
  "FULL_BODY",
]);
export type PrimaryMuscle = z.infer<typeof PrimaryMuscleSchema>;

export const EquipmentTypeSchema = z.enum([
  "MACHINE",
  "FREE_WEIGHT",
  "CABLE",
  "BODYWEIGHT",
  "MOBILITY",
]);
export type EquipmentType = z.infer<typeof EquipmentTypeSchema>;

export const SetTypeSchema = z.enum([
  "STRENGTH",
  "BODYWEIGHT",
  "TIMED",
  "CARDIO",
]);
export type SetType = z.infer<typeof SetTypeSchema>;

export const DayTypeSchema = z.enum(["TRAINING", "RECOVERY", "REST"]);
export type DayType = z.infer<typeof DayTypeSchema>;

export const ThemeSchema = z.enum(["light", "dark"]);
export type ThemeMode = z.infer<typeof ThemeSchema>;

export const SessionTypeSchema = z.enum(["STANDARD", "RESCUE"]);
export type SessionType = z.infer<typeof SessionTypeSchema>;

export const EnergyLevelSchema = z.enum(["LOW", "MODERATE"]);
export type EnergyLevel = z.infer<typeof EnergyLevelSchema>;

export const TimeHHmmSchema = z
  .string({ required_error: "Podaj godzinę w formacie HH:MM." })
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Podaj godzinę w formacie HH:MM (np. 22:00).");

export const IsoDateSchema = z
  .string({ required_error: "Podaj datę." })
  .refine(isValidIsoDateString, "Podaj poprawną datę w formacie RRRR-MM-DD.");

export const IanaTimezoneSchema = z
  .string({ required_error: "Podaj strefę czasową." })
  .trim()
  .min(1, "Strefa czasowa nie może być pusta.")
  .refine(validateIanaTimezone, "Nieprawidłowa strefa czasowa IANA (np. Europe/Warsaw).");

export const SafeVideoUrlSchema = z
  .string()
  .trim()
  .url("Podaj poprawny adres URL wideo.")
  .refine(
    (value) => /^https?:\/\//i.test(value),
    "Adres wideo musi zaczynać się od http:// lub https://."
  );

export const RescueStepSchema = z.object({
  titlePl: z.string().trim().min(1),
  cuePl: z.string().trim().min(1),
  durationSec: z.number().int().min(5).max(1800),
  svgPoseKey: z.string().trim().min(1),
  kind: z.enum(["WORK", "REST"]).optional(),
});
export type RescueStepDto = z.infer<typeof RescueStepSchema>;

export const RegisterSchema = z.object({
  email: z
    .string({ required_error: "Podaj adres e-mail." })
    .trim()
    .email("Podaj poprawny adres e-mail.")
    .max(254, "Adres e-mail jest zbyt długi.")
    .transform((value) => value.toLowerCase()),
  password: z
    .string({ required_error: "Podaj hasło." })
    .min(8, "Hasło musi mieć co najmniej 8 znaków.")
    .max(128, "Hasło nie może przekraczać 128 znaków."),
  displayName: z
    .string({ required_error: "Podaj imię lub nazwę." })
    .trim()
    .min(2, "Imię musi mieć co najmniej 2 znaki.")
    .max(60, "Imię nie może przekraczać 60 znaków."),
});
export type RegisterPayload = z.infer<typeof RegisterSchema>;

export const UserSettingsValuesSchema = z.object({
  theme: ThemeSchema,
  locale: LocaleSchema,
  targetSessionsPerWeek: z
    .number({ invalid_type_error: "Podaj liczbę treningów w tygodniu." })
    .int("Liczba treningów musi być liczbą całkowitą.")
    .min(1, "Wybierz co najmniej 1 dzień treningowy w tygodniu.")
    .max(
      6,
      "Maksymalnie 6 treningów w tygodniu — zostaw co najmniej 1 dzień na regenerację."
    ),
  nutritionEnabled: z.boolean(),
  waterGoalMl: z
    .number({ invalid_type_error: "Podaj dzienny cel wody w ml." })
    .int("Cel wody musi być liczbą całkowitą.")
    .min(500, "Minimalny cel nawodnienia to 500 ml.")
    .max(8000, "Maksymalny cel nawodnienia to 8000 ml."),
  proteinGoalG: z
    .number({ invalid_type_error: "Podaj dzienny cel białka w gramach." })
    .int("Cel białka musi być liczbą całkowitą.")
    .min(20, "Minimalny cel białka to 20 g.")
    .max(400, "Maksymalny cel białka to 400 g."),
  quietHoursStart: TimeHHmmSchema,
  quietHoursEnd: TimeHHmmSchema,
  timezone: IanaTimezoneSchema,
  remindersEnabled: z.boolean(),
});

export const UpdateSettingsSchema = UserSettingsValuesSchema.partial().refine(
  (obj) => Object.values(obj).some((val) => val !== undefined),
  { message: "Przekaż co najmniej jedno ustawienie do aktualizacji." }
);
export type UpdateSettingsInput = z.infer<typeof UpdateSettingsSchema>;

export type UserSettingsDto = {
  userId: string;
  theme: ThemeMode;
  locale: Locale;
  targetSessionsPerWeek: number;
  nutritionEnabled: boolean;
  waterGoalMl: number;
  proteinGoalG: number;
  quietHoursStart: string;
  quietHoursEnd: string;
  timezone: string;
  remindersEnabled: boolean;
  updatedAt: string;
};

const BaseWorkoutSetSchema = z.object({
  exerciseId: z.string().trim().min(1, "Wybierz ćwiczenie."),
  setOrder: z
    .number()
    .int("Numer serii musi być liczbą całkowitą.")
    .min(1, "Numer serii musi wynosić co najmniej 1."),
  setType: SetTypeSchema.optional(),
  reps: z
    .number()
    .int("Liczba powtórzeń musi być liczbą całkowitą.")
    .min(1, "Liczba powtórzeń musi być większa od 0.")
    .max(500, "Maksymalna liczba powtórzeń w serii to 500.")
    .nullable()
    .optional(),
  weightKg: z
    .number()
    .min(0, "Ciężar nie może być ujemny.")
    .max(1000, "Ciężar nie może przekraczać 1000 kg.")
    .nullable()
    .optional(),
  durationSec: z
    .number()
    .int("Czas trwania musi być liczbą całkowitą w sekundach.")
    .min(1, "Czas trwania musi być większy od 0 sekund.")
    .max(86400, "Czas trwania nie może przekraczać 24 godzin.")
    .nullable()
    .optional(),
  distanceMeters: z
    .number()
    .min(0, "Dystans nie może być ujemny.")
    .max(200000, "Dystans nie może przekraczać 200 000 m.")
    .nullable()
    .optional(),
  completed: z.boolean().default(true),
});

export function validateWorkoutSetForType(
  setType: SetType,
  set: {
    reps?: number | null;
    weightKg?: number | null;
    durationSec?: number | null;
    distanceMeters?: number | null;
  }
): string | null {
  if (setType === "STRENGTH") {
    if (set.reps == null || set.reps < 1) {
      return "Dla ćwiczenia siłowego podaj co najmniej 1 powtórzenie.";
    }
    if (set.weightKg == null || set.weightKg < 0) {
      return "Dla ćwiczenia siłowego podaj ciężar (>= 0 kg).";
    }
  } else if (setType === "BODYWEIGHT") {
    if (set.reps == null || set.reps < 1) {
      return "Dla ćwiczenia z masą ciała podaj co najmniej 1 powtórzenie.";
    }
  } else if (setType === "TIMED") {
    if (set.durationSec == null || set.durationSec < 1) {
      return "Dla ćwiczenia na czas podaj czas trwania większy od 0 s.";
    }
  } else if (setType === "CARDIO") {
    if (set.durationSec == null || set.durationSec < 1) {
      return "Dla ćwiczenia cardio podaj czas trwania większy od 0 s.";
    }
    if (set.distanceMeters != null && set.distanceMeters < 0) {
      return "Dystans nie może być ujemny.";
    }
  }
  return null;
}

export const WorkoutSetInputSchema = BaseWorkoutSetSchema.superRefine((val, ctx) => {
  if (val.setType && val.completed !== false) {
    const err = validateWorkoutSetForType(val.setType, val);
    if (err) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: err,
      });
    }
  }
});
export type WorkoutSetInput = z.infer<typeof WorkoutSetInputSchema>;

const positiveBodyWeight = z
  .number()
  .gt(0, "Masa ciała musi być większa od 0 kg.")
  .lte(400, "Masa ciała nie może przekraczać 400 kg.")
  .nullable()
  .optional();

const positiveCircumference = z
  .number()
  .gt(0, "Obwód musi być większy od 0 cm.")
  .lte(300, "Obwód nie może przekraczać 300 cm.")
  .nullable()
  .optional();

export const BodyMetricInputSchema = z
  .object({
    recordedDate: IsoDateSchema,
    weightKg: positiveBodyWeight,
    waistCm: positiveCircumference,
    chestCm: positiveCircumference,
    hipsCm: positiveCircumference,
    armCm: positiveCircumference,
    thighCm: positiveCircumference,
  })
  .refine(
    (val) =>
      val.weightKg != null ||
      val.waistCm != null ||
      val.chestCm != null ||
      val.hipsCm != null ||
      val.armCm != null ||
      val.thighCm != null,
    { message: "Podaj co najmniej jeden pomiar ciała (np. masę ciała lub obwód)." }
  );
export type BodyMetricInput = z.infer<typeof BodyMetricInputSchema>;

export const NutritionLogInputSchema = z
  .object({
    logDate: IsoDateSchema.optional(),
    waterMl: z
      .number()
      .int("Ilość wody musi być liczbą całkowitą w ml.")
      .min(0, "Ilość wody nie może być ujemna.")
      .max(5000, "Jednorazowy wpis wody nie może przekraczać 5000 ml.")
      .optional(),
    kcal: z
      .number()
      .int("Kalorie muszą być liczbą całkowitą.")
      .min(0, "Kalorie nie mogą być ujemne.")
      .max(15000, "Kalorie nie mogą przekraczać 15 000 kcal.")
      .optional(),
    proteinG: z
      .number()
      .min(0, "Białko nie może być ujemne.")
      .max(1000, "Białko nie może przekraczać 1000 g.")
      .optional(),
    carbsG: z
      .number()
      .min(0, "Węglowodany nie mogą być ujemne.")
      .max(1000, "Węglowodany nie mogą przekraczać 1000 g.")
      .optional(),
    fatG: z
      .number()
      .min(0, "Tłuszcze nie mogą być ujemne.")
      .max(1000, "Tłuszcze nie mogą przekraczać 1000 g.")
      .optional(),
    notePl: z
      .string()
      .trim()
      .max(200, "Notatka może mieć maksymalnie 200 znaków.")
      .optional(),
  })
  .refine(
    (val) =>
      (val.waterMl ?? 0) > 0 ||
      (val.kcal ?? 0) > 0 ||
      (val.proteinG ?? 0) > 0 ||
      (val.carbsG ?? 0) > 0 ||
      (val.fatG ?? 0) > 0,
    { message: "Podaj wartość wody lub makroskładników większą od 0." }
  );
export type NutritionLogInput = z.infer<typeof NutritionLogInputSchema>;

export const PushSubscribeInputSchema = z.object({
  endpoint: z
    .string({ required_error: "Brak adresu endpoint subskrypcji." })
    .url("Nieprawidłowy adres subskrypcji Web Push.")
    .refine(
      (u) => u.startsWith("https://"),
      "Endpoint Web Push musi używać protokołu HTTPS."
    ),
  keys: z.object({
    p256dh: z.string().min(1, "Brak klucza p256dh."),
    auth: z.string().min(1, "Brak klucza auth."),
  }),
  userAgent: z.string().max(300).optional(),
});
export type PushSubscribeInput = z.infer<typeof PushSubscribeInputSchema>;
