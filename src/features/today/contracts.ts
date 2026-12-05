import type { GamificationOverviewDto } from "@/features/gamification/contracts";
import type { DailyNutritionSummaryDto } from "@/features/nutrition/contracts";
import type { RescueRoutineDto } from "@/features/rescue/contracts";
import type { DayType } from "@/features/schedule/contracts";

export type TodayUserSummaryDto = {
  id: string;
  displayName: string;
  isDemo: boolean;
};

export type TodayRescheduleTargetDto = {
  dayOfWeek: number;
  dayLabelPl: string;
  dayType: "RECOVERY" | "REST";
};

export type TodayScheduleDayDto = {
  dayOfWeek: number;
  dayLabelPl: string;
  dayType: DayType;
  templateId: string | null;
  templateNamePl: string | null;
  preferredTime: string;
  hasCompletedSessionToday: boolean;
  rescheduleTargets: TodayRescheduleTargetDto[];
};

export type TodayTemplateSummaryDto = {
  id: string;
  namePl: string;
  descriptionPl: string;
  estimatedMinutes: number;
  exerciseCount: number;
};

export type TodayRescueRoutineDto = Pick<
  RescueRoutineDto,
  "id" | "slug" | "titlePl" | "subtitlePl" | "durationMinutes" | "energyLevel"
>;

export type TodayDashboardDto = {
  user: TodayUserSummaryDto;
  localDate: string;
  timezone: string;
  greetingPl: string;
  subtitlePl: string;
  todaySchedule: TodayScheduleDayDto;
  activeTemplates: TodayTemplateSummaryDto[];
  rescueRoutines: TodayRescueRoutineDto[];
  featuredRescue: TodayRescueRoutineDto | null;
  gamification: GamificationOverviewDto;
  nutritionEnabled: boolean;
  nutritionSummary: DailyNutritionSummaryDto | null;
};
