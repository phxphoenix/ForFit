import { z } from "zod";

export const GamificationStateDtoSchema = z.object({
  userId: z.string(),
  weeklyStreakCount: z.number().int().min(0),
  longestWeeklyStreak: z.number().int().min(0),
  currentIsoWeek: z.string(),
  currentWeekSessions: z.number().int().min(0),
  lastEvaluatedWeek: z.string().nullable(),
  totalSessionsCompleted: z.number().int().min(0),
  totalRescueSessions: z.number().int().min(0),
  totalQuickSwaps: z.number().int().min(0),
  updatedAt: z.string(),
});

export type GamificationStateDto = z.infer<typeof GamificationStateDtoSchema>;

export const BadgeDtoSchema = z.object({
  id: z.string(),
  slug: z.string(),
  titlePl: z.string(),
  descriptionPl: z.string(),
  iconKey: z.string(),
  earned: z.boolean(),
  awardedAt: z.string().nullable(),
});

export type BadgeDto = z.infer<typeof BadgeDtoSchema>;

export const WeeklyChallengeDtoSchema = z.object({
  id: z.string(),
  isoWeek: z.string(),
  challengeSlug: z.string(),
  titlePl: z.string(),
  descriptionPl: z.string(),
  targetCount: z.number().int().min(1),
  currentCount: z.number().int().min(0),
  completedAt: z.string().nullable(),
});

export type WeeklyChallengeDto = z.infer<typeof WeeklyChallengeDtoSchema>;

export const WeekDaySummaryDtoSchema = z.object({
  date: z.string(),
  dayOfWeek: z.number().int().min(0).max(6),
  dayLabelPl: z.string(),
  hasStandardSession: z.boolean(),
  hasRescueSession: z.boolean(),
  isToday: z.boolean(),
});

export type WeekDaySummaryDto = z.infer<typeof WeekDaySummaryDtoSchema>;

export const GamificationOverviewDtoSchema = z.object({
  state: GamificationStateDtoSchema,
  targetSessionsPerWeek: z.number().int().min(1).max(6),
  currentIsoWeek: z.string(),
  badges: z.array(BadgeDtoSchema),
  challenges: z.array(WeeklyChallengeDtoSchema),
  weekDays: z.array(WeekDaySummaryDtoSchema),
});

export type GamificationOverviewDto = z.infer<
  typeof GamificationOverviewDtoSchema
>;
