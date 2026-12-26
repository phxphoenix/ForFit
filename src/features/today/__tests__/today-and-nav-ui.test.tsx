// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BottomTabBar } from "@/components/nav/BottomTabBar";
import { IosInstallBanner } from "@/components/nav/IosInstallBanner";
import { TodayClient } from "@/features/today/components/TodayClient";
import type { TodayDashboardDto } from "@/features/today/contracts";
import { LocaleProvider } from "@/lib/i18n";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
}));

const BASE_DASHBOARD: TodayDashboardDto = {
  user: {
    id: "user-1",
    displayName: "Kasia",
    isDemo: false,
  },
  localDate: "2026-12-04",
  timezone: "Europe/Warsaw",
  greetingPl: "Dzień dobry, Kasia",
  subtitlePl: "Twój spokojny plan na dziś czeka bez żadnej presji.",
  todaySchedule: {
    dayOfWeek: 4,
    dayLabelPl: "Piątek",
    dayType: "TRAINING",
    templateId: "tpl-1",
    templateNamePl: "Góra ciała — spokojna siła",
    preferredTime: "18:00",
    hasCompletedSessionToday: false,
    rescheduleTargets: [
      { dayOfWeek: 5, dayLabelPl: "Sobota", dayType: "RECOVERY" },
      { dayOfWeek: 6, dayLabelPl: "Niedziela", dayType: "REST" },
    ],
  },
  activeTemplates: [
    {
      id: "tpl-1",
      namePl: "Góra ciała — spokojna siła",
      descriptionPl: "Spokojny trening siłowy górnej części ciała.",
      estimatedMinutes: 45,
      exerciseCount: 4,
    },
  ],
  rescueRoutines: [
    {
      id: "res-1",
      slug: "poranne-rozruszanie",
      titlePl: "Poranne rozruszanie i oddech",
      subtitlePl: "10 minut lekkiego ruchu bez sprzętu.",
      durationMinutes: 10,
      energyLevel: "LOW",
    },
  ],
  featuredRescue: {
    id: "res-1",
    slug: "poranne-rozruszanie",
    titlePl: "Poranne rozruszanie i oddech",
    subtitlePl: "10 minut lekkiego ruchu bez sprzętu.",
    durationMinutes: 10,
    energyLevel: "LOW",
  },
  gamification: {
    state: {
      userId: "user-1",
      weeklyStreakCount: 2,
      longestWeeklyStreak: 3,
      currentIsoWeek: "2026-W49",
      currentWeekSessions: 1,
      lastEvaluatedWeek: "2026-W49",
      totalSessionsCompleted: 5,
      totalRescueSessions: 1,
      totalQuickSwaps: 1,
      updatedAt: "2026-12-04T09:00:00.000Z",
    },
    targetSessionsPerWeek: 3,
    currentIsoWeek: "2026-W49",
    badges: [],
    challenges: [],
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
        hasRescueSession: false,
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
  },
  nutritionEnabled: true,
  nutritionSummary: {
    logDate: "2026-12-04",
    nutritionEnabled: true,
    waterGoalMl: 2000,
    proteinGoalG: 120,
    totals: {
      waterMl: 500,
      kcal: 540,
      proteinG: 34,
      carbsG: 52,
      fatG: 18,
    },
    hydrationEntries: [],
    nutritionEntries: [],
  },
};

function stubMatchMedia(standalone: boolean) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query === "(display-mode: standalone)" ? standalone : false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

describe("BottomTabBar, IosInstallBanner & TodayClient UI (S10)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    stubMatchMedia(false);
    Object.defineProperty(window.navigator, "standalone", {
      writable: true,
      configurable: true,
      value: false,
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders Żywienie tab only when nutritionEnabled is true and enforces >=44px links", () => {
    const { rerender } = render(<BottomTabBar nutritionEnabled={true} />);

    const zywienieLink = screen.getByRole("link", { name: /Żywienie/i });
    expect(zywienieLink.getAttribute("href")).toBe("/zywienie");
    for (const link of screen.getAllByRole("link")) {
      expect(link.className).toContain("min-h-11");
    }

    rerender(<BottomTabBar nutritionEnabled={false} />);
    expect(screen.queryByRole("link", { name: /Żywienie/i })).toBeNull();
    expect(screen.getAllByRole("link")).toHaveLength(4);
  });

  it("shows IosInstallBanner in non-standalone mode, persists dismissal in localStorage, and hides in standalone", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<IosInstallBanner />);

    expect(
      screen.getByText(/Dodaj do ekranu początkowego na iPhone/i)
    ).toBeTruthy();

    const dismissBtn = screen.getByRole("button", {
      name: /Zamknij wskazówkę instalacji/i,
    });
    expect(dismissBtn.className).toContain("min-h-11");
    await user.click(dismissBtn);

    expect(
      screen.queryByText(/Dodaj do ekranu początkowego na iPhone/i)
    ).toBeNull();
    expect(window.localStorage.getItem("forfit.iosInstallDismissed")).toBe("1");

    // Re-mounting remains dismissed
    unmount();
    render(<IosInstallBanner />);
    expect(
      screen.queryByText(/Dodaj do ekranu początkowego na iPhone/i)
    ).toBeNull();

    // Even without dismissal key, standalone mode hides banner
    cleanup();
    window.localStorage.clear();
    stubMatchMedia(true);
    render(<IosInstallBanner />);
    expect(
      screen.queryByText(/Dodaj do ekranu początkowego na iPhone/i)
    ).toBeNull();
  });

  it("renders Rescue CTA + Today hydration quick-add when enabled, and omits hydration completely when disabled", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        ok: true,
        data: {
          ...BASE_DASHBOARD.nutritionSummary,
          totals: {
            ...BASE_DASHBOARD.nutritionSummary!.totals,
            waterMl: 750,
          },
        },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const { rerender } = render(<TodayClient initialDashboard={BASE_DASHBOARD} />);

    expect(
      screen.getByText(/Brak czasu lub energii\? Sesja ratunkowa \(10–15 min\)/i)
    ).toBeTruthy();
    const rescueLink = screen.getByRole("link", {
      name: /Uruchom sesję ratunkową/i,
    });
    expect(rescueLink.getAttribute("href")).toBe(
      "/ratunkowe?slug=poranne-rozruszanie"
    );
    expect(rescueLink.className).toContain("min-h-11");

    const add250Btn = screen.getByRole("button", { name: "+250 ml" });
    expect(add250Btn.className).toContain("min-h-11");
    await user.click(add250Btn);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/nutrition",
        expect.objectContaining({ method: "POST" })
      );
    });
    expect(screen.getByText(/750 \/ 2000 ml/)).toBeTruthy();

    rerender(
      <TodayClient
        initialDashboard={{
          ...BASE_DASHBOARD,
          nutritionEnabled: false,
          nutritionSummary: null,
        }}
      />
    );
    expect(screen.queryByRole("button", { name: "+250 ml" })).toBeNull();
    expect(screen.queryByRole("button", { name: "+500 ml" })).toBeNull();
    expect(screen.queryByText(/Nawodnienie/i)).toBeNull();
    expect(
      document.querySelector('img[src="/assets/generated/scarpa-cistern-basin.jpg"]')
    ).toBeNull();
  });

  it("renders Forma i Światło architectural hero, 7-pillar monolith colonnade, Scarpa cistern, and guilt-free inline reschedule", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        ok: true,
        data: {
          movedToDay: 5,
          schedule: {
            entries: [
              {
                dayOfWeek: 4,
                dayLabelPl: "Piątek",
                dayType: "REST",
                templateId: null,
                templateNamePl: null,
              },
              {
                dayOfWeek: 5,
                dayLabelPl: "Sobota",
                dayType: "TRAINING",
                templateId: "tpl-1",
                templateNamePl: "Góra ciała — spokojna siła",
              },
            ],
          },
        },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const { container } = render(
      <TodayClient initialDashboard={BASE_DASHBOARD} />
    );

    // 1. Hero pavilion with architectural photograph & h1 greeting containing displayName
    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading.textContent).toContain("Kasia");
    expect(
      container.querySelector(
        'img[src="/assets/generated/forma-chamber-dzisiaj.jpg"]'
      )
    ).not.toBeNull();

    // 2. 7-Pillar Sculptural Monolith Colonnade & all 4 monolith archetypes
    expect(
      container.querySelector(
        'img[src="/assets/generated/forma-colonnade-rhythm.jpg"]'
      )
    ).not.toBeNull();
    expect(
      container.querySelector('img[src="/assets/generated/monolith-done.jpg"]')
    ).not.toBeNull();
    expect(
      container.querySelector(
        'img[src="/assets/generated/monolith-strength.jpg"]'
      )
    ).not.toBeNull();
    expect(
      container.querySelector(
        'img[src="/assets/generated/monolith-recovery.jpg"]'
      )
    ).not.toBeNull();
    expect(
      container.querySelector('img[src="/assets/generated/monolith-rest.jpg"]')
    ).not.toBeNull();

    // 3. Rescue sanctuary & Scarpa cistern photography + preserved heading
    expect(
      container.querySelector(
        'img[src="/assets/generated/forma-sanctuary-rescue.jpg"]'
      )
    ).not.toBeNull();
    const cisternImg = container.querySelector(
      'img[src="/assets/generated/scarpa-cistern-basin.jpg"]'
    );
    expect(cisternImg).not.toBeNull();
    expect(cisternImg?.className).toContain("object-cover");
    expect(cisternImg?.className).not.toContain("object-fill");
    expect(screen.getByRole("button", { name: "+250 ml" }).querySelector("svg")).toBeNull();
    expect(screen.getByRole("button", { name: "+500 ml" }).querySelector("svg")).toBeNull();
    expect(
      screen.getByRole("heading", { name: /Nawodnienie i białko/i })
    ).toBeTruthy();

    // 4. Every rendered button and link enforces >= 44px touch target (min-h-11) & visible focus ring
    for (const el of [
      ...screen.getAllByRole("button"),
      ...screen.getAllByRole("link"),
    ]) {
      expect(el.className).toContain("min-h-11");
      expect(el.className).toContain("focus-visible:outline");
    }

    // 5. Inline guilt-free reschedule flow
    const rescheduleBtn = screen.getByRole("button", {
      name: /Przesuń trening/i,
    });
    await user.click(rescheduleBtn);

    const saturdayBtn = screen.getByRole("button", {
      name: /Sobota \(Regeneracja\)/i,
    });
    await user.click(saturdayBtn);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/schedule/reschedule",
        expect.objectContaining({ method: "POST" })
      );
    });
    expect(
      screen.getByText(/Przeniesiono trening na dzień Sobota bez żadnej kary/i)
    ).toBeTruthy();
  });

  it("renders English Today dashboard copy, colonnade roles, Scarpa cistern, and reschedule confirmation under LocaleProvider(en)", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        ok: true,
        data: {
          movedToDay: 5,
          schedule: {
            entries: [
              {
                dayOfWeek: 4,
                dayLabelPl: "Piątek",
                dayType: "REST",
                templateId: null,
                templateNamePl: null,
              },
              {
                dayOfWeek: 5,
                dayLabelPl: "Sobota",
                dayType: "TRAINING",
                templateId: "tpl-1",
                templateNamePl: "Upper Body — Calm Strength",
              },
            ],
          },
        },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const enDashboard: TodayDashboardDto = {
      ...BASE_DASHBOARD,
      greetingPl: "Good morning, Kasia",
      subtitlePl: "Your calm plan for today is ready with zero pressure.",
      todaySchedule: {
        ...BASE_DASHBOARD.todaySchedule,
        dayLabelPl: "Friday",
        templateNamePl: "Upper Body — Calm Strength",
        rescheduleTargets: [
          { dayOfWeek: 5, dayLabelPl: "Saturday", dayType: "RECOVERY" },
          { dayOfWeek: 6, dayLabelPl: "Sunday", dayType: "REST" },
        ],
      },
      featuredRescue: {
        ...BASE_DASHBOARD.featuredRescue!,
        titlePl: "Equipment-Free Morning Wake-Up",
        subtitlePl: "10 minutes of gentle movement with no equipment.",
      },
      gamification: {
        ...BASE_DASHBOARD.gamification,
        weekDays: BASE_DASHBOARD.gamification.weekDays.map((d, idx) => ({
          ...d,
          dayLabelPl: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][idx] ?? d.dayLabelPl,
        })),
      },
    };

    render(
      <LocaleProvider initialLocale="en">
        <TodayClient initialDashboard={enDashboard} />
      </LocaleProvider>
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "Good morning, Kasia" })
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: /Hydration & protein/i })
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: /Today's balance/i })
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: /Your workout templates/i })
    ).toBeTruthy();
    expect(
      screen.getByRole("link", { name: /Start rescue routine/i })
    ).toBeTruthy();
    expect(screen.getByText(/7-Pillar Colonnade/i)).toBeTruthy();
    expect(screen.getByText(/Friday · Training/i)).toBeTruthy();

    await user.click(
      screen.getByRole("button", { name: /Reschedule workout/i })
    );
    await user.click(
      screen.getByRole("button", { name: /Saturday \(Recovery\)/i })
    );

    await waitFor(() => {
      expect(
        screen.getByText(/Workout moved to Saturday with zero penalty/i)
      ).toBeTruthy();
    });
  });
});
