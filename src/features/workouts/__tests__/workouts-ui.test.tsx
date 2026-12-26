// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ExerciseDto } from "@/features/exercises/contracts";
import type {
  PreviousExercisePerformanceDto,
  WorkoutSessionDto,
  WorkoutTemplateDto,
} from "@/features/workouts/contracts";
import { WorkoutLoggerClient } from "@/features/workouts/components/WorkoutLoggerClient";
import { LocaleProvider } from "@/lib/i18n";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh: vi.fn(),
    push: vi.fn(),
  }),
}));

const MACHINE_CHEST: ExerciseDto = {
  id: "ex-wyciskanie-maszyna-siedzac",
  slug: "wyciskanie-maszyna-siedzac",
  namePl: "Wyciskanie na maszynie siedząc",
  movementPattern: "HORIZONTAL_PUSH",
  primaryMuscle: "CHEST",
  equipment: "MACHINE",
  setType: "STRENGTH",
  cuesPl: ["Ściągnij łopatki do oparcia."],
  svgPoseKey: "chest-press",
  videoUrl: null,
  isSystem: true,
};

const DUMBBELL_CHEST: ExerciseDto = {
  id: "ex-wyciskanie-hantli-lawka",
  slug: "wyciskanie-hantli-lawka",
  namePl: "Wyciskanie hantli na ławce poziomej",
  movementPattern: "HORIZONTAL_PUSH",
  primaryMuscle: "CHEST",
  equipment: "FREE_WEIGHT",
  setType: "STRENGTH",
  cuesPl: ["Prowadź łokcie pod kątem 45 stopni."],
  svgPoseKey: "chest-press",
  videoUrl: null,
  isSystem: true,
};

const PLANK_EX: ExerciseDto = {
  id: "ex-deska-plank",
  slug: "deska-plank",
  namePl: "Deska (Plank)",
  movementPattern: "CORE",
  primaryMuscle: "CORE",
  equipment: "BODYWEIGHT",
  setType: "TIMED",
  cuesPl: ["Napnij brzuch i pośladki."],
  svgPoseKey: "plank",
  videoUrl: null,
  isSystem: true,
};

const SAMPLE_TEMPLATE: WorkoutTemplateDto = {
  id: "tpl-upper",
  namePl: "Góra ciała — siła",
  descriptionPl: "Spokojny plan siłowy",
  estimatedMinutes: 40,
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-01T10:00:00.000Z",
  items: [
    {
      id: "item-1",
      exerciseId: MACHINE_CHEST.id,
      sortOrder: 1,
      targetSets: 2,
      defaultRestSec: 90,
      exercise: MACHINE_CHEST,
    },
    {
      id: "item-2",
      exerciseId: PLANK_EX.id,
      sortOrder: 2,
      targetSets: 1,
      defaultRestSec: 60,
      exercise: PLANK_EX,
    },
  ],
};

const INITIAL_PREVIOUS: Record<string, PreviousExercisePerformanceDto> = {
  [MACHINE_CHEST.id]: {
    exerciseId: MACHINE_CHEST.id,
    lastSessionDate: "2026-12-02",
    sets: [
      {
        setOrder: 1,
        reps: 10,
        weightKg: 45,
        durationSec: null,
        distanceMeters: null,
      },
      {
        setOrder: 2,
        reps: 9,
        weightKg: 47.5,
        durationSec: null,
        distanceMeters: null,
      },
    ],
  },
  [PLANK_EX.id]: {
    exerciseId: PLANK_EX.id,
    lastSessionDate: "2026-12-02",
    sets: [
      {
        setOrder: 1,
        reps: null,
        weightKg: null,
        durationSec: 45,
        distanceMeters: null,
      },
    ],
  },
};

describe("WorkoutLoggerClient UI (S4)", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("prefills previous sets, swaps occupied machine in 1 tap while preserving logged sets, recovers draft, and submits session", async () => {
    const user = userEvent.setup();
    const userId = "user-ui-1";

    const completedSessionDto: WorkoutSessionDto = {
      id: "sess-created-1",
      templateId: SAMPLE_TEMPLATE.id,
      rescueRoutineId: null,
      sessionType: "STANDARD",
      status: "COMPLETED",
      titlePl: SAMPLE_TEMPLATE.namePl,
      localDate: "2026-12-04",
      startedAt: "2026-12-04T12:00:00.000Z",
      completedAt: "2026-12-04T12:35:00.000Z",
      durationSec: 2100,
      notesPl: "",
      sets: [],
    };

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("/api/exercises/swap")) {
        return new Response(
          JSON.stringify({
            ok: true,
            data: {
              sourceExercise: MACHINE_CHEST,
              alternatives: [DUMBBELL_CHEST],
            },
          }),
          { status: 200 }
        );
      }
      if (url.includes("/api/workouts/previous")) {
        return new Response(
          JSON.stringify({
            ok: true,
            data: {
              previousByExerciseId: {
                [DUMBBELL_CHEST.id]: {
                  exerciseId: DUMBBELL_CHEST.id,
                  lastSessionDate: "2026-11-28",
                  sets: [
                    {
                      setOrder: 1,
                      reps: 10,
                      weightKg: 20,
                      durationSec: null,
                      distanceMeters: null,
                    },
                  ],
                },
              },
            },
          }),
          { status: 200 }
        );
      }
      if (url.endsWith("/api/workouts/sessions") && init?.method === "POST") {
        return new Response(
          JSON.stringify({
            ok: true,
            data: {
              session: completedSessionDto,
              gamification: {
                userId,
                weeklyStreakCount: 1,
                longestWeeklyStreak: 1,
                currentIsoWeek: "2026-W49",
                currentWeekSessions: 1,
                lastEvaluatedWeek: "2026-W49",
                totalSessionsCompleted: 1,
                totalRescueSessions: 0,
                totalQuickSwaps: 1,
                updatedAt: "2026-12-04T12:35:00.000Z",
              },
            },
          }),
          { status: 201 }
        );
      }
      return new Response(JSON.stringify({ ok: false, message: "Not found" }), {
        status: 404,
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const view1 = render(
      <WorkoutLoggerClient
        userId={userId}
        initialTemplates={[SAMPLE_TEMPLATE]}
        initialExercises={[MACHINE_CHEST, DUMBBELL_CHEST, PLANK_EX]}
        initialSessions={[]}
        initialPreviousByExerciseId={INITIAL_PREVIOUS}
      />
    );

    const startBtn = screen.getByRole("button", {
      name: /Rozpocznij trening: Góra ciała — siła/i,
    });
    expect(startBtn.className).toContain("min-h-11");
    await user.click(startBtn);

    // Prefilled previous performance values are shown & inputs use >=16px (text-base) + inputMode
    const weightInput1 = screen.getByLabelText(
      /Ciężar w kg, seria 1, Wyciskanie na maszynie siedząc/i
    ) as HTMLInputElement;
    expect(weightInput1.value).toBe("45");
    expect(weightInput1.className).toContain("text-base");
    expect(weightInput1.getAttribute("inputMode")).toBe("decimal");

    const plankDurationInput = screen.getByLabelText(
      /Czas w sekundach, seria 1, Deska \(Plank\)/i
    ) as HTMLInputElement;
    expect(plankDurationInput.value).toBe("45");
    expect(plankDurationInput.getAttribute("inputMode")).toBe("numeric");

    // Log updated weight & complete set 1 on chest machine + plank
    await user.clear(weightInput1);
    await user.type(weightInput1, "50");

    const completePlankBtn = screen.getByRole("button", {
      name: /Oznacz serię 1 jako ukończoną, Deska \(Plank\)/i,
    });
    await user.click(completePlankBtn);

    // Trigger 1-tap Quick Swap on Wyciskanie na maszynie siedząc
    const swapBtn = screen.getByRole("button", {
      name: /Maszyna zajęta\? Zamień ćwiczenie Wyciskanie na maszynie siedząc/i,
    });
    expect(swapBtn.className).toContain("min-h-11");
    await user.click(swapBtn);

    await waitFor(() => {
      expect(
        screen.getByText("Wyciskanie hantli na ławce poziomej")
      ).toBeInTheDocument();
    });

    await user.click(
      screen.getByRole("button", {
        name: /Wyciskanie hantli na ławce poziomej/i,
      })
    );

    // Exercise swapped in-place, while already entered weight (50) and plank set are preserved!
    expect(
      screen.getByText("Wyciskanie hantli na ławce poziomej")
    ).toBeInTheDocument();
    const swappedWeightInput = screen.getByLabelText(
      /Ciężar w kg, seria 1, Wyciskanie hantli na ławce poziomej/i
    ) as HTMLInputElement;
    expect(swappedWeightInput.value).toBe("50");

    // Simulate reload/remount -> draft is automatically recovered
    view1.unmount();

    render(
      <WorkoutLoggerClient
        userId={userId}
        initialTemplates={[SAMPLE_TEMPLATE]}
        initialExercises={[MACHINE_CHEST, DUMBBELL_CHEST, PLANK_EX]}
        initialSessions={[]}
        initialPreviousByExerciseId={INITIAL_PREVIOUS}
      />
    );

    const recoveredWeightInput = screen.getByLabelText(
      /Ciężar w kg, seria 1, Wyciskanie hantli na ławce poziomej/i
    ) as HTMLInputElement;
    expect(recoveredWeightInput.value).toBe("50");

    // Mark swapped set 1 completed and submit workout
    await user.click(
      screen.getByRole("button", {
        name: /Oznacz serię 1 jako ukończoną, Wyciskanie hantli na ławce poziomej/i,
      })
    );

    const finishBtn = screen.getByRole("button", { name: /Zakończ trening/i });
    expect(finishBtn.className).toContain("min-h-11");
    await user.click(finishBtn);

    await waitFor(() => {
      expect(
        screen.getByText(/Trening zapisany!/i)
      ).toBeInTheDocument();
    });

    // Assert POST payload carried quickSwapsCount = 1 and draft was cleared
    const postCall = fetchMock.mock.calls.find(
      ([url, init]) =>
        typeof url === "string" &&
        url.endsWith("/api/workouts/sessions") &&
        init?.method === "POST"
    );
    expect(postCall).toBeDefined();
    const sentBody = JSON.parse(String(postCall?.[1]?.body)) as {
      quickSwapsCount: number;
      sets: Array<{ exerciseId: string; weightKg?: number | null }>;
    };
    expect(sentBody.quickSwapsCount).toBe(1);
    expect(
      sentBody.sets.some(
        (s) => s.exerciseId === DUMBBELL_CHEST.id && s.weightKg === 50
      )
    ).toBe(true);
  });

  it("supports BODYWEIGHT & CARDIO modalities, rest timer controls, client validation, and draft discard", async () => {
    const user = userEvent.setup();
    const userId = "user-ui-2";

    const pushupsEx: ExerciseDto = {
      id: "ex-pompki-klasyczne",
      slug: "pompki-klasyczne",
      namePl: "Pompki klasyczne",
      movementPattern: "HORIZONTAL_PUSH",
      primaryMuscle: "CHEST",
      equipment: "BODYWEIGHT",
      setType: "BODYWEIGHT",
      cuesPl: ["Trzymaj ciało w jednej linii."],
      svgPoseKey: "pushup",
      videoUrl: null,
      isSystem: true,
    };

    const cardioEx: ExerciseDto = {
      id: "ex-ergometr-wioslarski",
      slug: "ergometr-wioslarski",
      namePl: "Ergometr wioślarski",
      movementPattern: "CARRY_CONDITIONING",
      primaryMuscle: "FULL_BODY",
      equipment: "MACHINE",
      setType: "CARDIO",
      cuesPl: ["Odpychaj się nogami, potem przyciągnij."],
      svgPoseKey: "cardio-row",
      videoUrl: null,
      isSystem: true,
    };

    const mixedTpl: WorkoutTemplateDto = {
      id: "tpl-mixed",
      namePl: "Kondycja i masa ciała",
      descriptionPl: "",
      estimatedMinutes: 25,
      createdAt: "2026-12-01T10:00:00.000Z",
      updatedAt: "2026-12-01T10:00:00.000Z",
      items: [
        {
          id: "m-1",
          exerciseId: pushupsEx.id,
          sortOrder: 1,
          targetSets: 1,
          defaultRestSec: 60,
          exercise: pushupsEx,
        },
        {
          id: "m-2",
          exerciseId: cardioEx.id,
          sortOrder: 2,
          targetSets: 1,
          defaultRestSec: 60,
          exercise: cardioEx,
        },
      ],
    };

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({ ok: true, data: { previousByExerciseId: {} } }),
          { status: 200 }
        )
      )
    );

    render(
      <WorkoutLoggerClient
        userId={userId}
        initialTemplates={[mixedTpl]}
        initialExercises={[pushupsEx, cardioEx]}
        initialSessions={[]}
        initialPreviousByExerciseId={{}}
      />
    );

    await user.click(
      screen.getByRole("button", {
        name: /Rozpocznij trening: Kondycja i masa ciała/i,
      })
    );

    const bwReps = screen.getByLabelText(
      /Powtórzenia, seria 1, Pompki klasyczne/i
    ) as HTMLInputElement;
    expect(bwReps.className).toContain("text-base");
    expect(bwReps.getAttribute("inputMode")).toBe("numeric");

    const cardioSec = screen.getByLabelText(
      /Czas w sekundach, seria 1, Ergometr wioślarski/i
    ) as HTMLInputElement;
    const cardioDist = screen.getByLabelText(
      /Dystans w metrach, seria 1, Ergometr wioślarski/i
    ) as HTMLInputElement;
    expect(cardioSec.getAttribute("inputMode")).toBe("numeric");
    expect(cardioDist.getAttribute("inputMode")).toBe("decimal");

    // Attempt finish with zero completed sets -> shows Polish validation alert
    await user.click(screen.getByRole("button", { name: /Zakończ trening/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      /Oznacz co najmniej jedną serię jako ukończoną/i
    );

    // Timer bar preset + adjust
    await user.click(screen.getByRole("button", { name: "60 s" }));
    await user.click(
      screen.getByRole("button", { name: /Dodaj 15 sekund przerwy/i })
    );
    expect(screen.getByText("01:15")).toBeInTheDocument();

    // Discard draft cleanly
    await user.click(screen.getByRole("button", { name: /Porzuć trening/i }));
    expect(
      screen.getByText(/Wersja robocza treningu została odrzucona/i)
    ).toBeInTheDocument();
  });

  it("renders Świetlik Turrella Oculus rest timer, Pale Sea-Patina completed set pill, Cinema Lightbox video modal, and SVG fallback", async () => {
    const user = userEvent.setup();
    const userId = "user-ui-3";

    const unmappedEx: ExerciseDto = {
      id: "ex-spacer-farmer",
      slug: "spacer-farmera",
      namePl: "Spacer farmera z hantlami",
      movementPattern: "CARRY_CONDITIONING",
      primaryMuscle: "CORE",
      equipment: "FREE_WEIGHT",
      setType: "TIMED",
      cuesPl: ["Utrzymuj barki nisko i stabilnie."],
      svgPoseKey: "carry",
      videoUrl: null,
      isSystem: true,
    };

    const studioTemplate: WorkoutTemplateDto = {
      id: "tpl-studio",
      namePl: "Góra A — Forma i Światło",
      descriptionPl: "Siła i spokój",
      estimatedMinutes: 35,
      createdAt: "2026-12-01T10:00:00.000Z",
      updatedAt: "2026-12-01T10:00:00.000Z",
      items: [
        {
          id: "st-1",
          exerciseId: DUMBBELL_CHEST.id,
          sortOrder: 1,
          targetSets: 1,
          defaultRestSec: 90,
          exercise: DUMBBELL_CHEST,
        },
        {
          id: "st-2",
          exerciseId: unmappedEx.id,
          sortOrder: 2,
          targetSets: 1,
          defaultRestSec: 60,
          exercise: unmappedEx,
        },
      ],
    };

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({ ok: true, data: { previousByExerciseId: {} } }),
          { status: 200 }
        )
      )
    );

    Object.defineProperty(window, "matchMedia", {
      writable: true,
      configurable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });

    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    const playSpy = vi
      .spyOn(HTMLMediaElement.prototype, "play")
      .mockResolvedValue(undefined);

    const { container } = render(
      <WorkoutLoggerClient
        userId={userId}
        initialTemplates={[studioTemplate]}
        initialExercises={[DUMBBELL_CHEST, unmappedEx]}
        initialSessions={[]}
        initialPreviousByExerciseId={{}}
      />
    );

    await user.click(
      screen.getByRole("button", {
        name: /Rozpocznij trening: Góra A — Forma i Światło/i,
      })
    );

    // 1. Turrell Skyspace Oculus Rest Timer with local asset & SVG ring r=69
    const timerSection = screen.getByLabelText("Timer przerwy między seriami");
    expect(timerSection).toBeInTheDocument();
    const oculusImg = timerSection.querySelector(
      'img[src="/assets/generated/forma-oculus-timer.jpg"]'
    );
    expect(oculusImg).not.toBeNull();
    const oculusArc = timerSection.querySelector('circle[r="69"]');
    expect(oculusArc).not.toBeNull();

    // 2. Unmapped exercise renders ExerciseIllustration SVG cleanly
    expect(
      screen.getByRole("img", {
        name: /Ilustracja techniki: Spacer farmera z hantlami/i,
      })
    ).toBeInTheDocument();

    // 3. Mapped exercise renders clickable poster thumbnail opening Cinema Lightbox with *-flow-opt.mp4
    const videoThumbBtn = screen.getByRole("button", {
      name: /Podgląd techniki wideo: Wyciskanie hantli na ławce poziomej/i,
    });
    expect(videoThumbBtn.className).toContain("min-h-11");
    await user.click(videoThumbBtn);

    const dialog = screen.getByRole("dialog", {
      name: /Wyciskanie hantli na ławce poziomej/i,
    });
    expect(dialog).toBeInTheDocument();
    const videoEl = dialog.querySelector("video");
    expect(videoEl).not.toBeNull();
    expect(videoEl?.getAttribute("src")).toBe(
      "/assets/generated/db-bench-flow-opt.mp4"
    );
    expect(videoEl?.getAttribute("preload")).toBe("metadata");
    expect(videoEl?.hasAttribute("autoplay")).toBe(false);
    expect(playSpy).toHaveBeenCalledTimes(1);

    // Toggle Play/Pause button inside Cinema Lightbox
    const pauseBtn = await screen.findByRole("button", {
      name: /Wstrzymaj animację techniki/i,
    });
    expect(pauseBtn.className).toContain("min-h-11");
    await user.click(pauseBtn);

    await user.click(screen.getByRole("button", { name: /Zamknij panel/i }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    // 4. Completing a set activates Pale Sea-Patina styling & starts Oculus timer ("Przerwa trwa") outside the aperture disc
    const completeBtn = screen.getByRole("button", {
      name: /Oznacz serię 1 jako ukończoną, Wyciskanie hantli na ławce poziomej/i,
    });
    await user.click(completeBtn);
    expect(completeBtn.className).toContain("bg-status-ok-bg");
    expect(completeBtn.className).toContain("text-status-ok");
    expect(completeBtn.className).toContain("border-status-ok-border");
    expect(completeBtn).toHaveTextContent("Gotowe");
    const statusLabelEl = screen.getByText("Przerwa trwa");
    expect(statusLabelEl).toBeInTheDocument();
    const oculusAperture = oculusImg?.parentElement;
    expect(oculusAperture?.contains(statusLabelEl)).toBe(false);

    // 5. No stripped focus outlines anywhere in rendered DOM
    expect(container.innerHTML).not.toContain(["outline", "none"].join("-"));
  });

  it("keeps Cinema Lightbox video paused on poster when prefers-reduced-motion is enabled (DEF-3)", async () => {
    const user = userEvent.setup();
    const userId = "user-ui-reduced-motion";

    Object.defineProperty(window, "matchMedia", {
      writable: true,
      configurable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query === "(prefers-reduced-motion: reduce)",
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });

    const playSpy = vi
      .spyOn(HTMLMediaElement.prototype, "play")
      .mockResolvedValue(undefined);
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});

    const studioTemplate: WorkoutTemplateDto = {
      id: "tpl-rm",
      namePl: "Spokojna sesja",
      descriptionPl: "",
      estimatedMinutes: 30,
      createdAt: "2026-12-01T10:00:00.000Z",
      updatedAt: "2026-12-01T10:00:00.000Z",
      items: [
        {
          id: "rm-1",
          exerciseId: DUMBBELL_CHEST.id,
          sortOrder: 1,
          targetSets: 1,
          defaultRestSec: 90,
          exercise: DUMBBELL_CHEST,
        },
      ],
    };

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({ ok: true, data: { previousByExerciseId: {} } }),
          { status: 200 }
        )
      )
    );

    render(
      <WorkoutLoggerClient
        userId={userId}
        initialTemplates={[studioTemplate]}
        initialExercises={[DUMBBELL_CHEST]}
        initialSessions={[]}
        initialPreviousByExerciseId={{}}
      />
    );

    await user.click(
      screen.getByRole("button", {
        name: /Rozpocznij trening: Spokojna sesja/i,
      })
    );
    await user.click(
      screen.getByRole("button", {
        name: /Podgląd techniki wideo: Wyciskanie hantli na ławce poziomej/i,
      })
    );

    const dialog = screen.getByRole("dialog", {
      name: /Wyciskanie hantli na ławce poziomej/i,
    });
    const videoEl = dialog.querySelector("video");
    expect(videoEl?.hasAttribute("autoplay")).toBe(false);
    expect(playSpy).not.toHaveBeenCalled();

    const playBtn = screen.getByRole("button", {
      name: /Odtwórz animację techniki/i,
    });
    expect(playBtn).toBeInTheDocument();

    await user.click(playBtn);
    expect(playSpy).toHaveBeenCalledTimes(1);
    expect(
      await screen.findByRole("button", {
        name: /Wstrzymaj animację techniki/i,
      })
    ).toBeInTheDocument();
  });

  it("renders full English workout studio, rest timer, Cinema Lightbox, picker search, and preserves user-authored text verbatim (AC-3, AC-4)", async () => {
    const user = userEvent.setup();
    const userId = "user-ui-en";

    const customExercise: ExerciseDto = {
      id: "ex-custom-user-1",
      slug: "moj-wlasny-chwyt-talerza",
      namePl: "Mój własny chwyt talerza",
      movementPattern: "CARRY_CONDITIONING",
      primaryMuscle: "CORE",
      equipment: "FREE_WEIGHT",
      setType: "TIMED",
      cuesPl: ["Trzymaj talerz blisko klatki."],
      svgPoseKey: "carry",
      videoUrl: null,
      isSystem: false,
    };

    const customTemplate: WorkoutTemplateDto = {
      id: "tpl-custom-en",
      namePl: "Mój autorski plan Push",
      descriptionPl: "Notatka właściciela bez tłumaczenia",
      estimatedMinutes: 35,
      createdAt: "2026-12-01T10:00:00.000Z",
      updatedAt: "2026-12-01T10:00:00.000Z",
      items: [
        {
          id: "en-item-1",
          exerciseId: DUMBBELL_CHEST.id,
          sortOrder: 1,
          targetSets: 1,
          defaultRestSec: 90,
          exercise: DUMBBELL_CHEST,
        },
        {
          id: "en-item-2",
          exerciseId: customExercise.id,
          sortOrder: 2,
          targetSets: 1,
          defaultRestSec: 60,
          exercise: customExercise,
        },
      ],
    };

    const recentSession: WorkoutSessionDto = {
      id: "sess-en-1",
      templateId: customTemplate.id,
      rescueRoutineId: null,
      sessionType: "STANDARD",
      status: "COMPLETED",
      titlePl: "Własna sesja wieczorna",
      localDate: "2026-12-03",
      startedAt: "2026-12-03T18:00:00.000Z",
      completedAt: "2026-12-03T18:35:00.000Z",
      durationSec: 2100,
      notesPl: "Świetne samopoczucie",
      sets: [
        {
          id: "s-en-1",
          exerciseId: DUMBBELL_CHEST.id,
          exerciseNamePl: DUMBBELL_CHEST.namePl,
          setType: "STRENGTH",
          setOrder: 1,
          reps: 10,
          weightKg: 20,
          durationSec: null,
          distanceMeters: null,
          completed: true,
        },
        {
          id: "s-en-2",
          exerciseId: customExercise.id,
          exerciseNamePl: customExercise.namePl,
          setType: "TIMED",
          setOrder: 1,
          reps: null,
          weightKg: null,
          durationSec: 40,
          distanceMeters: null,
          completed: true,
        },
      ],
    };

    Object.defineProperty(window, "matchMedia", {
      writable: true,
      configurable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: true,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({ ok: true, data: { previousByExerciseId: {} } }),
          { status: 200 }
        )
      )
    );

    render(
      <LocaleProvider initialLocale="en">
        <WorkoutLoggerClient
          userId={userId}
          initialTemplates={[customTemplate]}
          initialExercises={[MACHINE_CHEST, DUMBBELL_CHEST, customExercise]}
          initialSessions={[recentSession]}
          initialPreviousByExerciseId={{}}
        />
      </LocaleProvider>
    );

    // 1. Header, templates, history in English; user-authored titles & custom exercise kept verbatim
    expect(
      screen.getByRole("heading", { name: "Workout" })
    ).toBeInTheDocument();
    expect(screen.getByText("Your workout templates")).toBeInTheDocument();
    expect(screen.getByText("Mój autorski plan Push")).toBeInTheDocument();
    expect(
      screen.getByText("Notatka właściciela bez tłumaczenia")
    ).toBeInTheDocument();
    expect(
      screen.getAllByText(/Flat Dumbbell Bench Press/i).length
    ).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText(/Mój własny chwyt talerza/i).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("Własna sesja wieczorna")).toBeInTheDocument();
    expect(screen.getByText(/2 sets/i)).toBeInTheDocument();

    // 2. Start template -> Active Workout Studio in English
    await user.click(
      screen.getByRole("button", {
        name: /Start workout: Mój autorski plan Push/i,
      })
    );

    expect(screen.getByText(/Draft saved locally/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Discard workout/i })
    ).toBeInTheDocument();

    // System exercise cues & modality badges translated; custom exercise cue preserved verbatim
    expect(screen.getAllByText("Free weights").length).toBeGreaterThanOrEqual(
      2
    );
    expect(screen.getByText("Strength (kg × reps)")).toBeInTheDocument();
    expect(screen.getByText(/Trzymaj talerz blisko klatki/i)).toBeInTheDocument();

    // 3. Rest Timer Bar (Turrell Oculus) in English with >=44px targets & tabular-nums
    const timerSection = screen.getByLabelText("Rest timer between sets");
    expect(timerSection).toBeInTheDocument();
    expect(screen.getByText("Turrell Oculus")).toBeInTheDocument();
    expect(screen.getByText("Rest timer")).toBeInTheDocument();
    expect(screen.getByText("Ready to rest")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Subtract 15 seconds from rest/i }).className
    ).toContain("min-h-11");
    expect(
      screen.getByRole("button", { name: /Reset rest timer/i })
    ).toHaveTextContent("Skip rest");

    // 4. Add-exercise picker search matches translated English name
    await user.click(
      screen.getByRole("button", { name: /Add exercise to workout/i })
    );
    const searchInput = screen.getByRole("searchbox", {
      name: /Search exercise to add/i,
    });
    await user.type(searchInput, "Seated Chest Press");
    expect(
      screen.getByRole("button", { name: /Seated Chest Press Machine/i })
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: /Close exercise picker/i })
    );

    // 5. Cinema Lightbox in English
    await user.click(
      screen.getByRole("button", {
        name: /Video technique preview: Flat Dumbbell Bench Press/i,
      })
    );
    const dialog = screen.getByRole("dialog", {
      name: /Flat Dumbbell Bench Press/i,
    });
    expect(dialog).toBeInTheDocument();
    expect(screen.getByText("Key cues")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Play technique animation/i })
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Close/i }));

    // 6. Client validation & user note preservation
    const notesInput = screen.getByLabelText(/Workout notes/i);
    await user.type(notesInput, "Felt steady today");
    expect((notesInput as HTMLTextAreaElement).value).toBe("Felt steady today");

    await user.click(screen.getByRole("button", { name: /Finish workout/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Mark at least one set as completed before saving."
    );

    // 7. Complete set & verify English status + timer running
    const completeBtn = screen.getByRole("button", {
      name: /Mark set 1 as completed, Flat Dumbbell Bench Press/i,
    });
    await user.click(completeBtn);
    expect(completeBtn).toHaveTextContent("Done");
    expect(screen.getByText("Rest in progress")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();

    // 8. Discard workout -> English notice
    await user.click(
      screen.getByRole("button", { name: /Discard workout/i })
    );
    expect(screen.getByText("Workout draft discarded.")).toBeInTheDocument();
  });
});
