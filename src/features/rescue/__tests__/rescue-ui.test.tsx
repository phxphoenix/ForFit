// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RescueClient } from "@/features/rescue/components/RescueClient";
import type { RescueRoutineDto } from "@/features/rescue/contracts";
import { LocaleProvider } from "@/lib/i18n";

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

  it("renders twilight sanctuary hero, Polish energy badges, and auto-selects routine matching ?slug=", () => {
    const { container } = render(
      <RescueClient
        userId="user-1"
        routines={TEST_ROUTINES}
        initialSlug="szybka-sila-15"
      />
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "Sesje ratunkowe" })
    ).toBeInTheDocument();
    const heroImg = container.querySelector(
      'img[src="/assets/generated/forma-sanctuary-rescue.jpg"]'
    );
    expect(heroImg).toBeInTheDocument();
    expect(screen.getByText("Niska energia")).toBeInTheDocument();
    expect(screen.getAllByText("Umiarkowana energia").length).toBeGreaterThanOrEqual(
      1
    );
    expect(
      screen.getByRole("region", {
        name: /Wybrana sesja: Szybka siła w 15 minut/i,
      })
    ).toBeInTheDocument();
  });

  it("runs 1-tap guided interval player with Modulor SVG, breathing horizon, step list, and completes rhythm credit", async () => {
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
    expect(startButtons[0]?.className).toContain("min-h-11");
    await user.click(startButtons[0]!);

    // Active guided player displays step title heading, Modulor SVG illustration, tabular countdown, and cue
    expect(screen.getByText("Krok 1 z 2")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Spokojny oddech przeponowy" })
    ).toBeInTheDocument();
    expect(
      screen.getAllByText("Wdech nosem przez 4 sekundy, wydech 6 sekund.").length
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.getByRole("img", {
        name: /Ilustracja techniki: Spokojny oddech przeponowy/i,
      })
    ).toBeInTheDocument();
    expect(screen.getAllByText("01:30").length).toBeGreaterThanOrEqual(1);

    // Notes input uses >= 16px text-base and visible focus ring
    const notesInput = screen.getByLabelText(/Krótka notatka/i);
    expect(notesInput.className).toContain("text-base");
    expect(notesInput.className).toContain("focus-visible:outline");
    expect(notesInput.className).not.toContain(["focus:outline", "none"].join("-"));

    // Skip to next step
    await user.click(screen.getByRole("button", { name: /Pomiń krok/i }));
    expect(screen.getByText("Krok 2 z 2")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Koci grzbiet w klęku" })
    ).toBeInTheDocument();
    expect(screen.getAllByText("02:00").length).toBeGreaterThanOrEqual(1);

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
    expect(
      screen.getByRole("link", { name: /Zobacz Twój rytm/i })
    ).toHaveAttribute("href", "/rytm");
  });

  it("renders RescueClient routines, steps, and guided player in English when locale is en", async () => {
    const user = userEvent.setup();

    render(
      <LocaleProvider initialLocale="en">
        <RescueClient
          userId="user-en"
          routines={TEST_ROUTINES}
          initialSlug="poranne-rozruszanie"
        />
      </LocaleProvider>
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "Rescue routines" })
    ).toBeInTheDocument();
    expect(screen.getByText("Low energy")).toBeInTheDocument();
    expect(
      screen.getAllByText("Moderate energy").length
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.getAllByText("Equipment-Free Morning Wake-Up").length
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.getAllByText("15-Minute Quick Strength").length
    ).toBeGreaterThanOrEqual(1);

    const startButtons = screen.getAllByRole("button", {
      name: /Start rescue session/i,
    });
    await user.click(startButtons[0]!);

    expect(screen.getByText("Step 1 of 2")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Calm Diaphragmatic Breathing" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Finish & credit rhythm/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", {
        name: /Technique illustration: Calm Diaphragmatic Breathing/i,
      })
    ).toBeInTheDocument();
  });
});
