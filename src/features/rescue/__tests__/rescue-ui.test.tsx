// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RescueClient } from "@/features/rescue/components/RescueClient";
import type { RescueRoutineDto } from "@/features/rescue/contracts";

const TEST_ROUTINES: RescueRoutineDto[] = [
  {
    id: "rescue-poranne-rozruszanie",
    slug: "poranne-rozruszanie",
    titlePl: "Poranne rozruszanie bez sprzętu",
    subtitlePl: "Delikatne obudzenie stawów w 10 minut.",
    durationMinutes: 10,
    energyLevel: "LOW",
    steps: [
      {
        titlePl: "Spokojny oddech przeponowy",
        cuePl: "Wdech nosem przez 4 sekundy, wydech 6 sekund.",
        durationSec: 90,
        svgPoseKey: "mobility-open",
        kind: "WORK",
      },
      {
        titlePl: "Koci grzbiet w klęku",
        cuePl: "Płynnie zaokrąglaj i prostuj kręgosłup.",
        durationSec: 120,
        svgPoseKey: "mobility-spine",
        kind: "WORK",
      },
    ],
  },
  {
    id: "rescue-szybka-sila-15",
    slug: "szybka-sila-15",
    titlePl: "Szybka siła w 15 minut",
    subtitlePl: "Kompaktowy obwód całego ciała.",
    durationMinutes: 15,
    energyLevel: "MODERATE",
    steps: [
      {
        titlePl: "Przysiad klasyczny",
        cuePl: "Stabilne stopy i spokojne tempo.",
        durationSec: 120,
        svgPoseKey: "squat",
        kind: "WORK",
      },
    ],
  },
];

describe("RescueClient UI (S5)", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("renders rescue routines with Polish energy badges and auto-selects routine matching ?slug=", () => {
    render(
      <RescueClient
        userId="user-1"
        routines={TEST_ROUTINES}
        initialSlug="szybka-sila-15"
      />
    );

    expect(screen.getByText("Sesje ratunkowe")).toBeInTheDocument();
    expect(screen.getByText("Niska energia")).toBeInTheDocument();
    expect(screen.getByText("Umiarkowana energia")).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: /Wybrana sesja: Szybka siła w 15 minut/i })
    ).toBeInTheDocument();
  });

  it("runs 1-tap guided interval player with SVG illustration, step controls, and completes rhythm credit", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          ok: true,
          data: {
            session: {
              id: "sess-rescue-1",
              userId: "user-1",
              rescueRoutineId: "rescue-poranne-rozruszanie",
              sessionType: "RESCUE",
              status: "COMPLETED",
              titlePl: "Poranne rozruszanie bez sprzętu",
              localDate: "2026-12-04",
              startedAt: "2026-12-04T10:00:00.000Z",
              completedAt: "2026-12-04T10:05:00.000Z",
              durationSec: 300,
              notesPl: "",
            },
            gamification: {
              userId: "user-1",
              weeklyStreakCount: 1,
              longestWeeklyStreak: 1,
              currentIsoWeek: "2026-W49",
              currentWeekSessions: 2,
              lastEvaluatedWeek: "2026-W49",
              totalSessionsCompleted: 2,
              totalRescueSessions: 1,
              totalQuickSwaps: 0,
              updatedAt: "2026-12-04T10:05:00.000Z",
            },
          },
        }),
        { status: 201, headers: { "content-type": "application/json" } }
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    render(<RescueClient userId="user-1" routines={TEST_ROUTINES} />);

    const startButtons = screen.getAllByRole("button", {
      name: /Rozpocznij sesję ratunkową/i,
    });
    expect(startButtons.length).toBeGreaterThanOrEqual(2);
    await user.click(startButtons[0]!);

    // Active guided player displays step title, SVG illustration, tabular countdown, and cue
    expect(screen.getByText("Krok 1 z 2")).toBeInTheDocument();
    expect(screen.getByText("Spokojny oddech przeponowy")).toBeInTheDocument();
    expect(
      screen.getByText("Wdech nosem przez 4 sekundy, wydech 6 sekund.")
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: /Ilustracja techniki: Spokojny oddech przeponowy/i })
    ).toBeInTheDocument();
    expect(screen.getByText("01:30")).toBeInTheDocument();

    // Skip to next step
    await user.click(screen.getByRole("button", { name: /Pomiń krok/i }));
    expect(screen.getByText("Krok 2 z 2")).toBeInTheDocument();
    expect(screen.getByText("Koci grzbiet w klęku")).toBeInTheDocument();
    expect(screen.getByText("02:00")).toBeInTheDocument();

    // Complete session early / finish & credit rhythm
    const completeBtn = screen.getByRole("button", {
      name: /Zakończ i zalicz rytm/i,
    });
    await user.click(completeBtn);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/rescue/complete",
        expect.objectContaining({
          method: "POST",
        })
      );
    });

    expect(
      await screen.findByText(/Brawo! Sesja ratunkowa zaliczona/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Dzisiejsze przypomnienia zostały wyciszone/i)
    ).toBeInTheDocument();
  });
});
