// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { GamificationClient } from "@/features/gamification/components/GamificationClient";
import type { GamificationOverviewDto } from "@/features/gamification/contracts";
import { LocaleProvider } from "@/lib/i18n";

const SAMPLE_OVERVIEW: GamificationOverviewDto = {
  targetSessionsPerWeek: 3,
  currentIsoWeek: "2026-W49",
  state: {
    userId: "u-1",
    weeklyStreakCount: 2,
    longestWeeklyStreak: 4,
    currentIsoWeek: "2026-W49",
    currentWeekSessions: 2,
    lastEvaluatedWeek: "2026-W49",
    totalSessionsCompleted: 8,
    totalRescueSessions: 2,
    totalQuickSwaps: 1,
    updatedAt: "2026-12-04T12:00:00.000Z",
  },
  weekDays: [
    {
      date: "2026-11-30",
      dayOfWeek: 0,
      dayLabelPl: "Pn",
      hasStandardSession: true,
      hasRescueSession: false,
      isToday: false,
    },
    {
      date: "2026-12-01",
      dayOfWeek: 1,
      dayLabelPl: "Wt",
      hasStandardSession: false,
      hasRescueSession: false,
      isToday: false,
    },
    {
      date: "2026-12-02",
      dayOfWeek: 2,
      dayLabelPl: "Śr",
      hasStandardSession: false,
      hasRescueSession: true,
      isToday: false,
    },
    {
      date: "2026-12-03",
      dayOfWeek: 3,
      dayLabelPl: "Cz",
      hasStandardSession: false,
      hasRescueSession: false,
      isToday: false,
    },
    {
      date: "2026-12-04",
      dayOfWeek: 4,
      dayLabelPl: "Pt",
      hasStandardSession: false,
      hasRescueSession: false,
      isToday: true,
    },
    {
      date: "2026-12-05",
      dayOfWeek: 5,
      dayLabelPl: "So",
      hasStandardSession: false,
      hasRescueSession: false,
      isToday: false,
    },
    {
      date: "2026-12-06",
      dayOfWeek: 6,
      dayLabelPl: "Nd",
      hasStandardSession: false,
      hasRescueSession: false,
      isToday: false,
    },
  ],
  challenges: [
    {
      id: "ch-1",
      isoWeek: "2026-W49",
      challengeSlug: "tygodniowy-rytm",
      titlePl: "Spokojny rytm tygodnia",
      descriptionPl: "Wykonaj 3 sesje treningowe lub ratunkowe w tym tygodniu.",
      targetCount: 3,
      currentCount: 2,
      completedAt: null,
    },
    {
      id: "ch-2",
      isoWeek: "2026-W49",
      challengeSlug: "dzien-regeneracji",
      titlePl: "Czas na regenerację",
      descriptionPl:
        "Zaplanuj co najmniej jeden dzień odpoczynku lub mobilizacji.",
      targetCount: 1,
      currentCount: 1,
      completedAt: "2026-12-01T10:00:00.000Z",
    },
  ],
  badges: [
    {
      id: "b-1",
      slug: "pierwszy-krok",
      titlePl: "Pierwszy spokojny krok",
      descriptionPl:
        "Ukończono pierwszą sesję treningową lub ratunkową w ForFit.",
      iconKey: "sprout",
      earned: true,
      awardedAt: "2026-11-15T10:00:00.000Z",
    },
    {
      id: "b-2",
      slug: "tydzien-w-rytmie",
      titlePl: "Tydzień w rytmie",
      descriptionPl:
        "Zrealizowano tygodniowy cel sesji przy zachowaniu dnia regeneracji.",
      iconKey: "calendar-check",
      earned: false,
      awardedAt: null,
    },
  ],
};

describe("GamificationClient UI (/rytm)", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders weekly rhythm, recovery-aware copy, challenges, badges, and tabular-nums counters in Polish", () => {
    render(<GamificationClient initialOverview={SAMPLE_OVERVIEW} />);

    expect(
      screen.getByRole("heading", { name: /Twój rytm i odznaki/i })
    ).toBeTruthy();

    const progressEls = screen.getAllByText("2 / 3");
    expect(progressEls.length).toBeGreaterThanOrEqual(1);
    for (const el of progressEls) {
      expect(el.className).toContain("tabular-nums");
    }

    expect(
      screen.getByText(/Dni odpoczynku i regeneracji nigdy nie przerywają/i)
    ).toBeTruthy();
    expect(screen.getByText(/Sesje ratunkowe/i)).toBeTruthy();
    expect(screen.getByText("2 tygodnie")).toBeTruthy();
    expect(screen.getByText("Spokojny rytm tygodnia")).toBeTruthy();
    expect(screen.getByText("Ukończone")).toBeTruthy();
    expect(screen.getByText("Pierwszy spokojny krok")).toBeTruthy();
    expect(screen.getByText("Do zdobycia w swoim tempie")).toBeTruthy();

    const refreshBtn = screen.getByRole("button", { name: /Odśwież rytm/i });
    expect(refreshBtn.className).toContain("min-h-11");

    expect(
      screen.getByRole("region", { name: /Rytm tego tygodnia/i })
    ).toBeTruthy();
    expect(
      screen.getByRole("region", { name: /Spokojne odznaki/i })
    ).toBeTruthy();

    const artifactsImg = document.querySelector(
      'img[src="/assets/generated/forma-scarpa-artifacts.jpg"]'
    );
    expect(artifactsImg).toBeTruthy();

    for (const link of screen.getAllByRole("link")) {
      expect(link.className).toContain("min-h-11");
    }
  });

  it("refreshes overview via GET /api/gamification and renders updated state", async () => {
    const user = userEvent.setup();
    const updated: GamificationOverviewDto = {
      ...SAMPLE_OVERVIEW,
      state: {
        ...SAMPLE_OVERVIEW.state,
        currentWeekSessions: 3,
        weeklyStreakCount: 3,
      },
    };
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true, data: updated }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<GamificationClient initialOverview={SAMPLE_OVERVIEW} />);

    await user.click(screen.getByRole("button", { name: /Odśwież rytm/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith("/api/gamification", {
        method: "GET",
      });
      expect(screen.getAllByText("3 / 3").length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText("3 tygodnie")).toBeTruthy();
    });
  });

  it("renders English headings, pluralized weeks, badges, challenges, and labels under LocaleProvider(en)", () => {
    const enOverview: GamificationOverviewDto = {
      ...SAMPLE_OVERVIEW,
      weekDays: SAMPLE_OVERVIEW.weekDays.map((d, idx) => ({
        ...d,
        dayLabelPl: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][idx] ?? d.dayLabelPl,
      })),
      challenges: [
        {
          ...SAMPLE_OVERVIEW.challenges[0]!,
          titlePl: "Calm weekly rhythm",
          descriptionPl: "Complete 3 training or rescue sessions this week.",
        },
        {
          ...SAMPLE_OVERVIEW.challenges[1]!,
          titlePl: "Time for recovery",
          descriptionPl: "Schedule at least one rest or mobility day.",
        },
      ],
      badges: [
        {
          ...SAMPLE_OVERVIEW.badges[0]!,
          titlePl: "First Calm Step",
          descriptionPl:
            "Completed your first training or rescue session in ForFit.",
        },
        {
          ...SAMPLE_OVERVIEW.badges[1]!,
          titlePl: "Week in Rhythm",
          descriptionPl:
            "Hit your weekly session goal while honoring a recovery day.",
        },
      ],
    };

    render(
      <LocaleProvider initialLocale="en">
        <GamificationClient initialOverview={enOverview} />
      </LocaleProvider>
    );

    expect(
      screen.getByRole("heading", { name: /Your rhythm & badges/i })
    ).toBeTruthy();
    expect(
      screen.getByRole("region", { name: /This week's rhythm/i })
    ).toBeTruthy();
    expect(
      screen.getByRole("region", { name: /Calm badges/i })
    ).toBeTruthy();
    expect(screen.getByText("2 weeks")).toBeTruthy();
    expect(screen.getByText("Record: 4 weeks")).toBeTruthy();
    expect(screen.getByText("1 session left to reach this week's rhythm.")).toBeTruthy();
    expect(screen.getByText("Calm weekly rhythm")).toBeTruthy();
    expect(screen.getByText("Completed")).toBeTruthy();
    expect(screen.getByText("First Calm Step")).toBeTruthy();
    expect(screen.getByText("Ready to earn at your own pace")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Refresh rhythm/i })).toBeTruthy();
  });
});
