// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ExerciseDto } from "@/features/exercises/contracts";
import { ExerciseIllustration } from "@/features/exercises/components/ExerciseIllustration";
import { QuickSwapSheet } from "@/features/exercises/components/QuickSwapSheet";
import { ExerciseLibraryClient } from "@/features/exercises/components/ExerciseLibraryClient";

const ALL_SEEDED_POSE_KEYS = [
  "arm-curl",
  "cardio-row",
  "carry",
  "chest-fly",
  "chest-press",
  "dead-bug",
  "glute-bridge",
  "hinge",
  "lat-pulldown",
  "lunge",
  "mobility-hips",
  "mobility-open",
  "mobility-spine",
  "mobility-stretch",
  "overhead-press",
  "plank",
  "pushup",
  "row",
  "squat",
  "triceps-pushdown",
  "walk",
];

const SAMPLE_EXERCISES: ExerciseDto[] = [
  {
    id: "ex-1",
    slug: "wyciskanie-maszyna-siedzac",
    namePl: "Wyciskanie na maszynie siedząc",
    movementPattern: "HORIZONTAL_PUSH",
    primaryMuscle: "CHEST",
    equipment: "MACHINE",
    setType: "STRENGTH",
    cuesPl: [
      "Ściągnij łopatki delikatnie do siebie.",
      "Wypchnij uchwyty płynnie z wydechem.",
    ],
    svgPoseKey: "chest-press",
    videoUrl: "https://cdn.forfit.pl/demo/chest-press.mp4",
    isSystem: true,
  },
  {
    id: "ex-2",
    slug: "wyciskanie-hantli-lawka",
    namePl: "Wyciskanie hantli na ławce poziomej",
    movementPattern: "HORIZONTAL_PUSH",
    primaryMuscle: "CHEST",
    equipment: "FREE_WEIGHT",
    setType: "STRENGTH",
    cuesPl: ["Ustaw stopy stabilnie na podłodze."],
    svgPoseKey: "chest-press",
    videoUrl: "javascript:alert(1)",
    isSystem: true,
  },
  {
    id: "ex-3",
    slug: "przysiad-klasyczny",
    namePl: "Przysiad klasyczny bez obciążenia",
    movementPattern: "KNEE_DOMINANT",
    primaryMuscle: "QUADS",
    equipment: "BODYWEIGHT",
    setType: "BODYWEIGHT",
    cuesPl: ["Zejdź spokojnie między kolana."],
    svgPoseKey: "squat",
    videoUrl: "data:text/html,<script>alert(1)</script>",
    isSystem: true,
  },
];

describe("Exercises UI Components (S3)", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders accessible SVG illustrations for all seeded svgPoseKeys and unknown fallback", () => {
    for (const key of [...ALL_SEEDED_POSE_KEYS, "unknown-pose"]) {
      const { unmount } = render(
        <ExerciseIllustration svgPoseKey={key} titlePl={`Ćwiczenie ${key}`} />
      );
      const svg = screen.getByRole("img", {
        name: `Ilustracja techniki: Ćwiczenie ${key}`,
      });
      expect(svg).toBeInTheDocument();
      unmount();
    }
  });

  it("QuickSwapSheet fetches alternatives and triggers 1-tap onSelect with >= 44px controls", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const onClose = vi.fn();

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        ok: true,
        data: {
          sourceExercise: SAMPLE_EXERCISES[0],
          alternatives: [SAMPLE_EXERCISES[1]],
        },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <QuickSwapSheet
        exerciseId="ex-1"
        open={true}
        onClose={onClose}
        onSelect={onSelect}
      />
    );

    await waitFor(() => {
      expect(
        screen.getByText("Wyciskanie hantli na ławce poziomej")
      ).toBeInTheDocument();
    });

    const swapOptionBtn = screen.getByRole("button", {
      name: /Wyciskanie hantli na ławce poziomej/i,
    });
    expect(swapOptionBtn.className).toContain("min-h-11");

    await user.click(swapOptionBtn);
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(SAMPLE_EXERCISES[1]);
  });

  it("ExerciseLibraryClient filters by Polish search/muscle/equipment and blocks unsafe videoUrls", async () => {
    const user = userEvent.setup();

    const { container } = render(
      <ExerciseLibraryClient initialExercises={SAMPLE_EXERCISES} />
    );

    // Search input uses text-base (>= 16px) to avoid iOS Safari auto-zoom
    const searchInput = screen.getByRole("searchbox", {
      name: /Szukaj ćwiczenia/i,
    });
    expect(searchInput.className).toContain("text-base");

    // Safe https .mp4 renders video / safe link; unsafe javascript:/data: never render
    const videos = container.querySelectorAll("video");
    expect(videos).toHaveLength(1);
    expect(videos[0]?.getAttribute("src")).toBe(
      "https://cdn.forfit.pl/demo/chest-press.mp4"
    );
    expect(container.innerHTML).not.toContain("javascript:");
    expect(container.innerHTML).not.toContain("data:text/html");

    // Filter by muscle pill (Nogi / Uda)
    const quadsPill = screen.getByRole("button", { name: /Uda/i });
    expect(quadsPill.className).toContain("min-h-11");
    await user.click(quadsPill);

    expect(
      screen.getByText("Przysiad klasyczny bez obciążenia")
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Wyciskanie na maszynie siedząc")
    ).not.toBeInTheDocument();

    // Reset muscle to Wszystkie and filter by Polish search
    await user.click(screen.getByRole("button", { name: "Wszystkie" }));
    await user.type(searchInput, "hantli");

    expect(
      screen.getByText("Wyciskanie hantli na ławce poziomej")
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Przysiad klasyczny bez obciążenia")
    ).not.toBeInTheDocument();
  });
});
