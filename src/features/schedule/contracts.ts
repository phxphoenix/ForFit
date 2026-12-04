import { z } from "zod";
import {
  DayTypeSchema,
  PushSubscribeInputSchema,
  TimeHHmmSchema,
  type DayType,
  type PushSubscribeInput,
} from "@/lib/contracts";

export {
  DayTypeSchema,
  PushSubscribeInputSchema,
  TimeHHmmSchema,
  type DayType,
  type PushSubscribeInput,
};

export const DAY_NAMES_PL = [
  "Poniedziałek",
  "Wtorek",
  "Środa",
  "Czwartek",
  "Piątek",
  "Sobota",
  "Niedziela",
] as const;

export const DAY_SHORT_LABELS_PL = [
  "Pn",
  "Wt",
  "Śr",
  "Cz",
  "Pt",
  "So",
  "Nd",
] as const;

export const DAY_TYPE_LABELS_PL: Record<DayType, string> = {
  TRAINING: "Trening",
  RECOVERY: "Regeneracja",
  REST: "Odpoczynek",
};

export const ScheduleDayOfWeekSchema = z
  .number({ invalid_type_error: "Dzień tygodnia musi być liczbą od 0 do 6." })
  .int("Dzień tygodnia musi być liczbą całkowitą.")
  .min(0, "Dzień tygodnia musi mieścić się w zakresie 0–6.")
  .max(6, "Dzień tygodnia musi mieścić się w zakresie 0–6.");

export const ScheduleEntryInputSchema = z.object({
  dayOfWeek: ScheduleDayOfWeekSchema,
  dayType: DayTypeSchema,
  templateId: z
    .string()
    .trim()
    .min(1, "Nieprawidłowy identyfikator planu treningowego.")
    .nullable()
    .optional(),
  preferredTime: TimeHHmmSchema.default("18:00"),
});
export type ScheduleEntryInput = z.infer<typeof ScheduleEntryInputSchema>;

const ScheduleEntriesArraySchema = z
  .array(ScheduleEntryInputSchema)
  .min(1, "Podaj co najmniej jeden dzień planu do zapisania.")
  .max(7, "Plan tygodnia może zawierać maksymalnie 7 dni.")
  .refine(
    (entries) =>
      new Set(entries.map((entry) => entry.dayOfWeek)).size === entries.length,
    {
      message: "Każdy dzień tygodnia (0–6) może wystąpić w planie tylko raz.",
    }
  );

export const UpdateScheduleSchema = z.preprocess(
  (raw) => (Array.isArray(raw) ? { entries: raw } : raw),
  z.object({
    entries: ScheduleEntriesArraySchema,
  })
);
export type UpdateScheduleInput = z.infer<typeof UpdateScheduleSchema>;

export const RescheduleSchema = z
  .object({
    fromDay: ScheduleDayOfWeekSchema,
    toDay: ScheduleDayOfWeekSchema,
  })
  .refine((val) => val.fromDay !== val.toDay, {
    message: "Wybierz inny dzień docelowy w tym tygodniu.",
    path: ["toDay"],
  });
export type RescheduleInput = z.infer<typeof RescheduleSchema>;

export const PushUnsubscribeSchema = z.object({
  endpoint: z
    .string({ required_error: "Brak adresu endpoint subskrypcji." })
    .trim()
    .url("Nieprawidłowy adres subskrypcji Web Push.")
    .refine(
      (u) => u.startsWith("https://"),
      "Endpoint Web Push musi używać protokołu HTTPS."
    ),
});
export type PushUnsubscribeInput = z.infer<typeof PushUnsubscribeSchema>;

export type ScheduleEntryDto = {
  id: string;
  dayOfWeek: number;
  dayLabelPl: string;
  shortLabelPl: string;
  dayType: DayType;
  templateId: string | null;
  templateNamePl: string | null;
  preferredTime: string;
  updatedAt: string;
};

export type ScheduleTemplateOptionDto = {
  id: string;
  namePl: string;
  estimatedMinutes: number;
};

export type WeeklyScheduleDto = {
  entries: ScheduleEntryDto[];
  templates: ScheduleTemplateOptionDto[];
  settings: {
    targetSessionsPerWeek: number;
    remindersEnabled: boolean;
    quietHoursStart: string;
    quietHoursEnd: string;
    timezone: string;
  };
  vapidPublicKey: string | null;
  pushConfigured: boolean;
  subscriptionCount: number;
  todayDayOfWeek: number;
};

export type RescheduleResultDto = {
  schedule: WeeklyScheduleDto;
  badgeAwarded: "elastycznosc";
  movedFromDay: number;
  movedToDay: number;
};

export type PushSubscriptionSafeDto = {
  id: string;
  endpoint: string;
  userAgent: string;
  lastNotifiedDate: string | null;
  createdAt: string;
};
