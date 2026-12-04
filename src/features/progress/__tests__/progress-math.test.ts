import { describe, expect, it } from "vitest";
import {
  computeEpleyE1Rm,
  computeSevenDaySmoothedTrend,
} from "@/features/progress/server/progress-math";

describe("progress-math", () => {
  describe("computeEpleyE1Rm", () => {
    it("returns exact weightKg (rounded to 1 decimal) when reps === 1", () => {
      expect(computeEpleyE1Rm(100, 1)).toBe(100);
      expect(computeEpleyE1Rm(82.5, 1)).toBe(82.5);
    });

    it("computes Epley 1RM = weightKg * (1 + reps / 30) rounded to 1 decimal place", () => {
      expect(computeEpleyE1Rm(100, 5)).toBe(116.7);
      expect(computeEpleyE1Rm(80, 10)).toBe(106.7);
      expect(computeEpleyE1Rm(60, 15)).toBe(90);
    });

    it("returns 0 for null, undefined, zero, negative, or non-finite inputs", () => {
      expect(computeEpleyE1Rm(null, 5)).toBe(0);
      expect(computeEpleyE1Rm(80, null)).toBe(0);
      expect(computeEpleyE1Rm(undefined, 8)).toBe(0);
      expect(computeEpleyE1Rm(0, 8)).toBe(0);
      expect(computeEpleyE1Rm(-20, 5)).toBe(0);
      expect(computeEpleyE1Rm(80, 0)).toBe(0);
      expect(computeEpleyE1Rm(80, -3)).toBe(0);
      expect(computeEpleyE1Rm(Number.NaN, 5)).toBe(0);
      expect(computeEpleyE1Rm(80, Number.POSITIVE_INFINITY)).toBe(0);
    });
  });

  describe("computeSevenDaySmoothedTrend", () => {
    it("returns empty array for empty input", () => {
      expect(computeSevenDaySmoothedTrend([])).toEqual([]);
    });

    it("sorts points chronologically by YYYY-MM-DD and computes a 7-day rolling window average", () => {
      const smoothed = computeSevenDaySmoothedTrend([
        { recordedDate: "2026-11-05", value: 80.5 },
        { recordedDate: "2026-11-01", value: 82.0 },
        { recordedDate: "2026-11-03", value: 81.0 },
        { recordedDate: "2026-11-07", value: 80.0 },
        { recordedDate: "2026-11-10", value: 79.0 },
      ]);

      expect(smoothed.map((p) => p.recordedDate)).toEqual([
        "2026-11-01",
        "2026-11-03",
        "2026-11-05",
        "2026-11-07",
        "2026-11-10",
      ]);

      // 2026-11-01: [82.0] -> 82
      expect(smoothed[0]?.trendValue).toBe(82);
      // 2026-11-03: [82.0, 81.0] -> 81.5
      expect(smoothed[1]?.trendValue).toBe(81.5);
      // 2026-11-05: [82.0, 81.0, 80.5] -> 81.17
      expect(smoothed[2]?.trendValue).toBe(81.17);
      // 2026-11-07 (window Nov 1..Nov 7): [82.0, 81.0, 80.5, 80.0] -> 80.88
      expect(smoothed[3]?.trendValue).toBe(80.88);
      // 2026-11-10 (window Nov 4..Nov 10): [80.5, 80.0, 79.0] -> 79.83
      expect(smoothed[4]?.trendValue).toBe(79.83);
    });

    it("handles daily fluctuations over >7 consecutive days and excludes points older than 6 days prior", () => {
      const points = [
        { recordedDate: "2026-11-01", value: 85.0 },
        { recordedDate: "2026-11-02", value: 84.0 },
        { recordedDate: "2026-11-03", value: 83.0 },
        { recordedDate: "2026-11-04", value: 82.0 },
        { recordedDate: "2026-11-05", value: 81.0 },
        { recordedDate: "2026-11-06", value: 80.0 },
        { recordedDate: "2026-11-07", value: 79.0 },
        { recordedDate: "2026-11-08", value: 78.0 },
      ];

      const smoothed = computeSevenDaySmoothedTrend(points);
      // Day 7 (Nov 1..7): avg(85..79) = 82
      expect(smoothed[6]?.trendValue).toBe(82);
      // Day 8 (Nov 2..8): avg(84..78) = 81
      expect(smoothed[7]?.trendValue).toBe(81);
    });
  });
});
