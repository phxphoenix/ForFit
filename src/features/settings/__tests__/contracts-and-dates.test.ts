import { describe, expect, it } from "vitest";
import {
  BodyMetricInputSchema,
  EquipmentTypeSchema,
  MovementPatternSchema,
  NutritionLogInputSchema,
  PrimaryMuscleSchema,
  PushSubscribeInputSchema,
  SafeVideoUrlSchema,
  SetTypeSchema,
  UpdateSettingsSchema,
  WorkoutSetInputSchema,
} from "@/lib/contracts";
import {
  getDayOfWeekMonZero,
  getIsoWeekString,
  getLocalDateString,
  getPreviousIsoWeekString,
  isWithinQuietHours,
  validateIanaTimezone,
} from "@/lib/dates";

describe("Date & Timezone Helpers (src/lib/dates.ts)", () => {
  it("validates IANA timezones accurately", () => {
    expect(validateIanaTimezone("Europe/Warsaw")).toBe(true);
    expect(validateIanaTimezone("America/New_York")).toBe(true);
    expect(validateIanaTimezone("UTC")).toBe(true);
    expect(validateIanaTimezone("")).toBe(false);
    expect(validateIanaTimezone("Invalid/Timezone")).toBe(false);
    expect(validateIanaTimezone("Mars/Olympus")).toBe(false);
  });

  it("computes local calendar date and Mon=0 weekday in Europe/Warsaw across UTC midnight", () => {
    // 2026-06-14T22:30:00Z is 2026-06-15T00:30:00+02:00 (Monday in Warsaw, Sunday in UTC)
    const instant = new Date("2026-06-14T22:30:00.000Z");

    expect(getLocalDateString(instant, "UTC")).toBe("2026-06-14");
    expect(getLocalDateString(instant, "Europe/Warsaw")).toBe("2026-06-15");

    expect(getDayOfWeekMonZero(instant, "UTC")).toBe(6); // Sunday
    expect(getDayOfWeekMonZero(instant, "Europe/Warsaw")).toBe(0); // Monday
  });

  it("computes ISO week string and previous ISO week across year boundaries (52 and 53 weeks)", () => {
    // 2026-01-01 is Thursday -> 2026-W01; 2026-W01 prev is 2025-W52
    const jan1_2026 = new Date("2026-01-01T12:00:00.000Z");
    expect(getIsoWeekString(jan1_2026, "Europe/Warsaw")).toBe("2026-W01");
    expect(getPreviousIsoWeekString("2026-W01")).toBe("2025-W52");

    // 2021-01-04 is Monday -> 2021-W01; 2020 had 53 ISO weeks -> prev is 2020-W53
    const jan4_2021 = new Date("2021-01-04T12:00:00.000Z");
    expect(getIsoWeekString(jan4_2021, "Europe/Warsaw")).toBe("2021-W01");
    expect(getPreviousIsoWeekString("2021-W01")).toBe("2020-W53");

    expect(getPreviousIsoWeekString("2026-W49")).toBe("2026-W48");
  });

  it("evaluates overnight and daytime quiet hours accurately", () => {
    // Overnight 22:00 - 07:30
    expect(isWithinQuietHours("22:00", "22:00", "07:30")).toBe(true);
    expect(isWithinQuietHours("23:45", "22:00", "07:30")).toBe(true);
    expect(isWithinQuietHours("00:00", "22:00", "07:30")).toBe(true);
    expect(isWithinQuietHours("07:29", "22:00", "07:30")).toBe(true);
    expect(isWithinQuietHours("07:30", "22:00", "07:30")).toBe(false);
    expect(isWithinQuietHours("14:00", "22:00", "07:30")).toBe(false);
    expect(isWithinQuietHours("21:59", "22:00", "07:30")).toBe(false);

    // Same-day 13:00 - 15:00
    expect(isWithinQuietHours("13:30", "13:00", "15:00")).toBe(true);
    expect(isWithinQuietHours("15:00", "13:00", "15:00")).toBe(false);
    expect(isWithinQuietHours("12:59", "13:00", "15:00")).toBe(false);
  });
});

describe("Shared Zod Contracts (src/lib/contracts.ts)", () => {
  it("exports all required domain enum schemas", () => {
    expect(MovementPatternSchema.options).toHaveLength(9);
    expect(PrimaryMuscleSchema.options).toHaveLength(8);
    expect(EquipmentTypeSchema.options).toHaveLength(5);
    expect(SetTypeSchema.options).toEqual(["STRENGTH", "BODYWEIGHT", "TIMED", "CARDIO"]);
  });

  it("validates UpdateSettingsSchema bounds (targetSessionsPerWeek 1..6, rejects 0 and 7)", () => {
    expect(UpdateSettingsSchema.safeParse({ targetSessionsPerWeek: 0 }).success).toBe(false);
    expect(UpdateSettingsSchema.safeParse({ targetSessionsPerWeek: 7 }).success).toBe(false);
    expect(UpdateSettingsSchema.safeParse({ targetSessionsPerWeek: 1 }).success).toBe(true);
    expect(UpdateSettingsSchema.safeParse({ targetSessionsPerWeek: 6 }).success).toBe(true);
    expect(UpdateSettingsSchema.safeParse({ timezone: "Invalid/Zone" }).success).toBe(false);
    expect(UpdateSettingsSchema.safeParse({ timezone: "Europe/Warsaw" }).success).toBe(true);
    expect(UpdateSettingsSchema.safeParse({ quietHoursStart: "25:00" }).success).toBe(false);
    expect(UpdateSettingsSchema.safeParse({ waterGoalMl: 400 }).success).toBe(false);
    expect(UpdateSettingsSchema.safeParse({ proteinGoalG: 500 }).success).toBe(false);
    expect(UpdateSettingsSchema.safeParse({}).success).toBe(false);
  });

  it("enforces WorkoutSetInputSchema numeric and modality bounds", () => {
    expect(
      WorkoutSetInputSchema.safeParse({
        exerciseId: "ex-1",
        setOrder: 1,
        setType: "STRENGTH",
        reps: 10,
        weightKg: 60,
        completed: true,
      }).success
    ).toBe(true);

    expect(
      WorkoutSetInputSchema.safeParse({
        exerciseId: "ex-1",
        setOrder: 1,
        setType: "STRENGTH",
        reps: 10,
        weightKg: -5,
      }).success
    ).toBe(false);

    expect(
      WorkoutSetInputSchema.safeParse({
        exerciseId: "ex-1",
        setOrder: 1,
        setType: "STRENGTH",
        reps: 10,
        weightKg: 1001,
      }).success
    ).toBe(false);

    expect(
      WorkoutSetInputSchema.safeParse({
        exerciseId: "ex-1",
        setOrder: 1,
        setType: "TIMED",
        durationSec: 0,
      }).success
    ).toBe(false);

    expect(
      WorkoutSetInputSchema.safeParse({
        exerciseId: "ex-1",
        setOrder: 1,
        setType: "CARDIO",
        durationSec: 600,
        distanceMeters: -10,
      }).success
    ).toBe(false);
  });

  it("enforces BodyMetricInputSchema, NutritionLogInputSchema, PushSubscribeInputSchema, and SafeVideoUrlSchema", () => {
    expect(
      BodyMetricInputSchema.safeParse({ recordedDate: "2026-06-15", weightKg: 72.5 }).success
    ).toBe(true);
    expect(
      BodyMetricInputSchema.safeParse({ recordedDate: "2026-06-15", weightKg: 0 }).success
    ).toBe(false);
    expect(
      BodyMetricInputSchema.safeParse({ recordedDate: "2026-06-15", waistCm: 350 }).success
    ).toBe(false);
    expect(
      BodyMetricInputSchema.safeParse({ recordedDate: "2026-06-15" }).success
    ).toBe(false);

    expect(NutritionLogInputSchema.safeParse({ waterMl: 250 }).success).toBe(true);
    expect(NutritionLogInputSchema.safeParse({ waterMl: 5001 }).success).toBe(false);
    expect(NutritionLogInputSchema.safeParse({ kcal: 15001 }).success).toBe(false);
    expect(NutritionLogInputSchema.safeParse({ waterMl: 0, kcal: 0 }).success).toBe(false);

    expect(
      PushSubscribeInputSchema.safeParse({
        endpoint: "https://push.example.com/sub/1",
        keys: { p256dh: "key1", auth: "auth1" },
      }).success
    ).toBe(true);
    expect(
      PushSubscribeInputSchema.safeParse({
        endpoint: "http://insecure.example.com/sub/1",
        keys: { p256dh: "key1", auth: "auth1" },
      }).success
    ).toBe(false);

    expect(SafeVideoUrlSchema.safeParse("https://cdn.example.com/ex.mp4").success).toBe(true);
    expect(SafeVideoUrlSchema.safeParse("javascript:alert(1)").success).toBe(false);
    expect(SafeVideoUrlSchema.safeParse("data:text/html,<script>").success).toBe(false);
  });
});
