// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ExerciseDto } from "@/features/exercises/contracts";
import { ExerciseIllustration } from "@/features/exercises/components/ExerciseIllustration";
import { QuickSwapSheet } from "@/features/exercises/components/QuickSwapSheet";
import { ExerciseLibraryClient } from "@/features/exercises/components/ExerciseLibraryClient";
import { LocaleProvider } from "@/lib/i18n";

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
  {
    id: "ex-4",
    slug: "mostek-biodrowy",
    namePl: "Mostek biodrowy na macie",
    movementPattern: "HIP_HINGE",
    primaryMuscle: "HAMSTRINGS_GLUTES",
    equipment: "BODYWEIGHT",
    setType: "BODYWEIGHT",
    cuesPl: ["Napnij pośladki w górnej fazie ruchu."],
    svgPoseKey: "glute-bridge",
    videoUrl: null,
    isSystem: true,
  },
];

describe("Exercises UI Components (S5)", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders accessible Modulor SVG illustrations for all 21 seeded svgPoseKeys and unknown fallback", () => {
    for (const key of [...ALL_SEEDED_POSE_KEYS, "unknown-pose"]) {
      const { unmount } = render(
        <ExerciseIllustration svgPoseKey={key} titlePl={`Ćwiczenie ${key}`} />
      );
      const svg = screen.getByRole("img", {
        name: `Ilustracja techniki: Ćwiczenie ${key}`,
      });
      expect(svg).toBeInTheDocument();
      expect(svg.getAttribute("data-pose-key")).toBe(key);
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

  it("ExerciseLibraryClient filters by Polish search/muscle/equipment, renders Atelier media + Modulor fallback, and blocks unsafe videoUrls", async () => {
    const user = userEvent.setup();

    const { container } = render(
      <ExerciseLibraryClient initialExercises={SAMPLE_EXERCISES} />
    );

    // Search input uses text-base (>= 16px) and visible focus ring
    const searchInput = screen.getByRole("searchbox", {
      name: /Szukaj ćwiczenia/i,
    });
    expect(searchInput.className).toContain("text-base");
    expect(searchInput.className).toContain("focus-visible:outline");
    expect(searchInput.className).not.toContain(["focus:outline", "none"].join("-"));

    // Safe https .mp4 renders external video + safe link; unsafe javascript:/data: never render
    const externalVideos = container.querySelectorAll(
      'video[data-media-source="external"]'
    );
    expect(externalVideos).toHaveLength(1);
    expect(externalVideos[0]?.getAttribute("src")).toBe(
      "https://cdn.forfit.pl/demo/chest-press.mp4"
    );
    expect(container.innerHTML).not.toContain("javascript:");
    expect(container.innerHTML).not.toContain("data:text/html");

    // Atelier matched exercises render compressed HD flow videos; non-matched fallback to Modulor SVG
    const atelierVideos = container.querySelectorAll(
      'video[data-media-source="atelier"]'
    );
    expect(atelierVideos.length).toBeGreaterThanOrEqual(1);
    expect(
      screen.getByRole("img", {
        name: "Ilustracja techniki: Mostek biodrowy na macie",
      })
    ).toBeInTheDocument();

    // Discreet circular Zoom button opens Cinema Lightbox dialog with HD video & cues
    const zoomBtn = screen.getByRole("button", {
      name: /Powiększ podgląd techniki: Wyciskanie hantli na ławce poziomej/i,
    });
    expect(zoomBtn.className).toContain("min-h-11");
    await user.click(zoomBtn);

    const dialog = screen.getByRole("dialog");
    expect(
      within(dialog).getByRole("heading", {
        name: "Wyciskanie hantli na ławce poziomej",
      })
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText("Ustaw stopy stabilnie na podłodze.")
    ).toBeInTheDocument();
    expect(
      dialog.querySelector('video[data-media-source="lightbox"]')
    ).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    // Filter by muscle pill (Uda)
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

  it("renders ExerciseLibraryClient, QuickSwapSheet, media alt, and ExerciseIllustration in English while keeping custom exercises verbatim", async () => {
    const user = userEvent.setup();
    const customExercise: ExerciseDto = {
      id: "custom-1",
      slug: "custom-1",
      namePl: "Mój specjalny ruch",
      movementPattern: "CORE",
      primaryMuscle: "CORE",
      equipment: "BODYWEIGHT",
      setType: "BODYWEIGHT",
      cuesPl: ["Moja własna wskazówka."],
      svgPoseKey: "plank",
      videoUrl: null,
      isSystem: false,
    };

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        ok: true,
        data: {
          sourceExercise: {
            ...SAMPLE_EXERCISES[0]!,
            namePl: "Seated Chest Press Machine",
          },
          alternatives: [
            {
              ...SAMPLE_EXERCISES[1]!,
              namePl: "Flat Dumbbell Bench Press",
            },
          ],
        },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const { container } = render(
      <LocaleProvider initialLocale="en">
        <ExerciseLibraryClient
          initialExercises={[...SAMPLE_EXERCISES, customExercise]}
        />
      </LocaleProvider>
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "Exercise library" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("searchbox", { name: /Search exercises/i })
    ).toBeInTheDocument();
    expect(
      screen.getByText("Seated Chest Press Machine")
    ).toBeInTheDocument();
    expect(screen.getByText("Mój specjalny ruch")).toBeInTheDocument();
    expect(screen.getByText("Moja własna wskazówka.")).toBeInTheDocument();

    // Localized video alt text and SVG illustration aria-label
    const atelierVideo = container.querySelector(
      'video[data-media-source="atelier"]'
    );
    expect(atelierVideo?.getAttribute("aria-label")).toContain(
      "Technique animation:"
    );
    expect(
      screen.getByRole("img", {
        name: "Technique illustration: Mój specjalny ruch",
      })
    ).toBeInTheDocument();

    // Open QuickSwapSheet and confirm English copy
    const viewAltBtns = screen.getAllByRole("button", {
      name: /View alternatives/i,
    });
    await user.click(viewAltBtns[0]!);

    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByText("Machine busy? Pick an alternative")
    ).toBeInTheDocument();
    expect(
      await within(dialog).findByText("Flat Dumbbell Bench Press")
    ).toBeInTheDocument();
    expect(within(dialog).getByText("Swap")).toBeInTheDocument();
  });
});
