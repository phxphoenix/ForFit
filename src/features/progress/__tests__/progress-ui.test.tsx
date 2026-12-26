// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ProgressClient } from "@/features/progress/components/ProgressClient";
import type {
  BodyMetricsSummaryDto,
  ExerciseProgressDto,
} from "@/features/progress/contracts";
import { LocaleProvider } from "@/lib/i18n/client";

const SAMPLE_EXERCISES = [
  {
    id: "ex-1",
    slug: "wyciskanie-hantli-lawka",
    namePl: "Wyciskanie hantli na ławce poziomej",
    movementPattern: "HORIZONTAL_PUSH" as const,
    primaryMuscle: "CHEST" as const,
    equipment: "FREE_WEIGHT" as const,
    setType: "STRENGTH" as const,
    sessionCount: 2,
  },
  {
    id: "ex-2",
    slug: "marsz-bieznia",
    namePl: "Szybki marsz na bieżni",
    movementPattern: "CARRY_CONDITIONING" as const,
    primaryMuscle: "FULL_BODY" as const,
    equipment: "MACHINE" as const,
    setType: "CARDIO" as const,
    sessionCount: 1,
  },
];

const INITIAL_PROGRESS: ExerciseProgressDto = {
  exercises: SAMPLE_EXERCISES,
  selectedExercise: SAMPLE_EXERCISES[0]!,
  selectedSeries: [
    {
      sessionId: "s-1",
      localDate: "2026-11-24",
      completedAt: "2026-11-24T18:00:00.000Z",
      sessionTitlePl: "Góra ciała",
      setCount: 3,
      totalReps: 24,
      maxWeightKg: 24,
      totalVolumeKg: 576,
      bestE1Rm: 30.4,
      totalDurationSec: 0,
      totalDistanceMeters: 0,
    },
    {
      sessionId: "s-2",
      localDate: "2026-12-01",
      completedAt: "2026-12-01T18:00:00.000Z",
      sessionTitlePl: "Góra ciała",
      setCount: 3,
      totalReps: 24,
      maxWeightKg: 26,
      totalVolumeKg: 624,
      bestE1Rm: 32.9,
      totalDurationSec: 0,
      totalDistanceMeters: 0,
    },
  ],
  prs: {
    maxWeightKg: 26,
    bestE1Rm: 32.9,
    maxReps: 8,
    bestVolumeKg: 624,
    bestDurationSec: null,
    bestDistanceMeters: null,
  },
};

const INITIAL_METRICS: BodyMetricsSummaryDto = {
  metrics: [
    {
      id: "bm-1",
      recordedDate: "2026-11-25",
      weightKg: 76.4,
      waistCm: 82.0,
      chestCm: null,
      hipsCm: null,
      armCm: null,
      thighCm: null,
      createdAt: "2026-11-25T08:00:00.000Z",
    },
    {
      id: "bm-2",
      recordedDate: "2026-12-01",
      weightKg: 75.8,
      waistCm: 81.5,
      chestCm: null,
      hipsCm: null,
      armCm: null,
      thighCm: null,
      createdAt: "2026-12-01T08:00:00.000Z",
    },
  ],
  trends: {
    weightKg: [
      { id: "bm-1", recordedDate: "2026-11-25", value: 76.4, trendValue: 76.4 },
      { id: "bm-2", recordedDate: "2026-12-01", value: 75.8, trendValue: 76.1 },
    ],
    waistCm: [
      { id: "bm-1", recordedDate: "2026-11-25", value: 82.0, trendValue: 82.0 },
      { id: "bm-2", recordedDate: "2026-12-01", value: 81.5, trendValue: 81.75 },
    ],
    chestCm: [],
    hipsCm: [],
    armCm: [],
    thighCm: [],
  },
};

describe("ProgressClient UI (/postepy)", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders accessible SVG charts with role='img', Polish copy, PR cards, tabular-nums, and 16px decimal inputs", () => {
    render(
      <ProgressClient
        initialProgress={INITIAL_PROGRESS}
        initialMetrics={INITIAL_METRICS}
        defaultDate="2026-12-04"
      />
    );

    expect(
      screen.getByRole("heading", { name: /Postępy i pomiary/i })
    ).toBeTruthy();

    // Accessible SVG charts
    const charts = screen.getAllByRole("img");
    expect(charts.length).toBeGreaterThanOrEqual(2);
    expect(
      charts.every((el) => (el.getAttribute("aria-label") ?? "").length > 10)
    ).toBe(true);

    // PR values and tabular-nums
    const e1rmEls = screen.getAllByText(/32\.9 kg/i);
    expect(e1rmEls.length).toBeGreaterThanOrEqual(1);
    expect(e1rmEls[0]!.className).toContain("tabular-nums");

    // Input ergonomics: text-base (>= 16px) and inputMode="decimal"
    const weightInput = screen.getByLabelText(/Masa ciała \(kg\)/i);
    expect(weightInput.className).toContain("text-base");
    expect(weightInput.getAttribute("inputmode")).toBe("decimal");

    // Touch target >= 44px on primary submit button
    const submitBtn = screen.getByRole("button", { name: /Zapisz pomiar/i });
    expect(submitBtn.className).toContain("min-h-11");
  });

  it("loads selected exercise progress via GET /api/progress?exerciseId=...", async () => {
    const user = userEvent.setup();
    const cardioProgress: ExerciseProgressDto = {
      exercises: SAMPLE_EXERCISES,
      selectedExercise: SAMPLE_EXERCISES[1]!,
      selectedSeries: [
        {
          sessionId: "s-c1",
          localDate: "2026-12-02",
          completedAt: "2026-12-02T17:00:00.000Z",
          sessionTitlePl: "Cardio",
          setCount: 1,
          totalReps: 0,
          maxWeightKg: null,
          totalVolumeKg: 0,
          bestE1Rm: null,
          totalDurationSec: 1200,
          totalDistanceMeters: 1850,
        },
      ],
      prs: {
        maxWeightKg: null,
        bestE1Rm: null,
        maxReps: null,
        bestVolumeKg: null,
        bestDurationSec: 1200,
        bestDistanceMeters: 1850,
      },
    };

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true, data: cardioProgress }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <ProgressClient
        initialProgress={INITIAL_PROGRESS}
        initialMetrics={INITIAL_METRICS}
        defaultDate="2026-12-04"
      />
    );

    await user.selectOptions(screen.getByLabelText(/Wybierz ćwiczenie/i), "ex-2");

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/progress?exerciseId=ex-2",
        expect.objectContaining({ method: "GET" })
      );
      expect(screen.getAllByText(/1850 m/i).length).toBeGreaterThanOrEqual(1);
    });
  });

  it("submits new body metric via POST /api/metrics and refreshes smoothed trend list", async () => {
    const user = userEvent.setup();
    const updatedMetrics: BodyMetricsSummaryDto = {
      ...INITIAL_METRICS,
      metrics: [
        ...INITIAL_METRICS.metrics,
        {
          id: "bm-3",
          recordedDate: "2026-12-04",
          weightKg: 75.2,
          waistCm: null,
          chestCm: null,
          hipsCm: null,
          armCm: null,
          thighCm: null,
          createdAt: "2026-12-04T09:00:00.000Z",
        },
      ],
      trends: {
        ...INITIAL_METRICS.trends,
        weightKg: [
          ...INITIAL_METRICS.trends.weightKg,
          { id: "bm-3", recordedDate: "2026-12-04", value: 75.2, trendValue: 75.5 },
        ],
      },
    };

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          data: { metric: updatedMetrics.metrics[2] },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ ok: true, data: updatedMetrics }),
      });

    vi.stubGlobal("fetch", fetchMock);

    render(
      <ProgressClient
        initialProgress={INITIAL_PROGRESS}
        initialMetrics={INITIAL_METRICS}
        defaultDate="2026-12-04"
      />
    );

    const weightInput = screen.getByLabelText(/Masa ciała \(kg\)/i);
    await user.clear(weightInput);
    await user.type(weightInput, "75.2");
    await user.click(screen.getByRole("button", { name: /Zapisz pomiar/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenNthCalledWith(
        1,
        "/api/metrics",
        expect.objectContaining({ method: "POST" })
      );
      expect(screen.getAllByText(/75\.2 kg/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/75\.5 kg/i).length).toBeGreaterThanOrEqual(1);
    });
  });

  it("shows Polish validation error on empty body metric submission and supports deleting an entry", async () => {
    const user = userEvent.setup();
    const afterDeleteMetrics: BodyMetricsSummaryDto = {
      ...INITIAL_METRICS,
      metrics: [INITIAL_METRICS.metrics[1]!],
      trends: {
        ...INITIAL_METRICS.trends,
        weightKg: [INITIAL_METRICS.trends.weightKg[1]!],
        waistCm: [INITIAL_METRICS.trends.waistCm[1]!],
      },
    };

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ ok: true, data: { deletedId: "bm-1" } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ ok: true, data: afterDeleteMetrics }),
      });

    vi.stubGlobal("fetch", fetchMock);

    render(
      <ProgressClient
        initialProgress={INITIAL_PROGRESS}
        initialMetrics={INITIAL_METRICS}
        defaultDate="2026-12-04"
      />
    );

    // Submit empty form -> Polish validation alert, no network call
    await user.click(screen.getByRole("button", { name: /Zapisz pomiar/i }));
    expect(screen.getByRole("alert").textContent).toMatch(/Podaj co najmniej jeden pomiar/i);
    expect(fetchMock).not.toHaveBeenCalled();

    // Delete first entry
    const deleteBtn = screen.getByRole("button", {
      name: /Usuń pomiar z dnia 2026-11-25/i,
    });
    expect(deleteBtn.className).toContain("min-h-11");
    await user.click(deleteBtn);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenNthCalledWith(
        1,
        "/api/metrics/bm-1",
        expect.objectContaining({ method: "DELETE" })
      );
      expect(
        screen.queryByRole("button", { name: /Usuń pomiar z dnia 2026-11-25/i })
      ).toBeNull();
    });
  });

  it("supports interactive point inspection via >=44px TrendSvgChart selector buttons with zero SVG role=button nodes and left-aligned PR label", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <ProgressClient
        initialProgress={INITIAL_PROGRESS}
        initialMetrics={INITIAL_METRICS}
        defaultDate="2026-12-04"
      />
    );

    // No tiny scaled SVG <g role="button"> hit targets (DEF-1)
    expect(container.querySelectorAll('svg [role="button"]')).toHaveLength(0);

    // PR dashed-line label is left-aligned away from the final data point
    const prLabels = Array.from(container.querySelectorAll("svg text")).filter(
      (el) => (el.textContent ?? "").startsWith("PR ")
    );
    expect(prLabels.length).toBeGreaterThanOrEqual(1);
    for (const label of prLabels) {
      expect(label.getAttribute("text-anchor")).toBe("start");
    }

    const firstPointBtn = screen.getByRole("button", {
      name: /24\.11: 30\.4 kg/i,
    });
    expect(firstPointBtn.className).toContain("min-h-11");
    expect(firstPointBtn.getAttribute("aria-pressed")).toBe("false");

    await user.click(firstPointBtn);

    expect(firstPointBtn.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getAllByText(/30\.4 kg/i).length).toBeGreaterThanOrEqual(1);
  });

  it("renders English UI chrome, PR cards, body metric labels, en-GB dates, and SVG chart aria-labels under LocaleProvider('en')", async () => {
    const user = userEvent.setup();
    const enProgress: ExerciseProgressDto = {
      ...INITIAL_PROGRESS,
      exercises: [
        {
          ...SAMPLE_EXERCISES[0]!,
          namePl: "Flat Dumbbell Bench Press",
        },
        {
          ...SAMPLE_EXERCISES[1]!,
          namePl: "Incline Treadmill Brisk Walk",
        },
      ],
      selectedExercise: {
        ...SAMPLE_EXERCISES[0]!,
        namePl: "Flat Dumbbell Bench Press",
      },
    };

    render(
      <LocaleProvider initialLocale="en">
        <ProgressClient
          initialProgress={enProgress}
          initialMetrics={INITIAL_METRICS}
          defaultDate="2026-12-04"
        />
      </LocaleProvider>
    );

    expect(
      screen.getByRole("heading", { name: /Progress & measurements/i })
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: /Exercise progression/i })
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: /Body weight & measurements/i })
    ).toBeTruthy();

    // Localized PR cards & table headers
    expect(screen.getByText("Personal records (PR)")).toBeTruthy();
    expect(screen.getByText("Est. 1RM (Epley)")).toBeTruthy();
    expect(screen.getByText("Best volume")).toBeTruthy();
    expect(screen.getByText("Date")).toBeTruthy();
    expect(screen.getByText("Details")).toBeTruthy();

    // Localized SVG chart role="img" aria-labels
    const charts = screen.getAllByRole("img");
    expect(charts.length).toBeGreaterThanOrEqual(2);
    expect(charts[0]!.getAttribute("aria-label")).toMatch(
      /Progress chart for Flat Dumbbell Bench Press: Est\. 1RM \(e1RM\)\. Points: 2\./
    );
    expect(charts[1]!.getAttribute("aria-label")).toMatch(
      /Measurement chart \(Body weight\) with 7-day moving average\. Measurements: 2\./
    );

    // en-GB short date labels & chart legend
    expect(
      screen.getByRole("button", { name: /24\/11: 30\.4 kg/i })
    ).toBeTruthy();
    expect(screen.getAllByText("PR level").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Points: 2").length).toBeGreaterThanOrEqual(1);

    // Body metric tabs & empty state copy in English
    expect(screen.getByRole("button", { name: "Body weight" })).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Arm" }));
    expect(
      screen.getByText(/No saved measurements for “Arm”/i)
    ).toBeTruthy();

    // Ergonomics preserved on decimal inputs & submit button
    const weightInput = screen.getByLabelText("Body weight (kg)");
    expect(weightInput.className).toContain("text-base");
    expect(weightInput.getAttribute("inputmode")).toBe("decimal");
    const submitBtn = screen.getByRole("button", { name: "Save measurement" });
    expect(submitBtn.className).toContain("min-h-11");

    // Client-side validation error translated to English
    await user.click(submitBtn);
    expect(screen.getByRole("alert").textContent).toMatch(
      /Enter at least one body measurement/i
    );

    // History delete aria-label in English
    expect(
      screen.getByRole("button", {
        name: "Delete measurement from 2026-11-25",
      })
    ).toBeTruthy();
  });
});
