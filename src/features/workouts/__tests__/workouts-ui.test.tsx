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
});
