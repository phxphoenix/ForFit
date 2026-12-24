// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ScheduleClient } from "@/features/schedule/components/ScheduleClient";
import type { WeeklyScheduleDto } from "@/features/schedule/contracts";

const pushMock = vi.fn();
const refreshMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    refresh: refreshMock,
  }),
}));

const SAMPLE_SCHEDULE: WeeklyScheduleDto = {
  entries: [
    {
      id: "s-0",
      dayOfWeek: 0,
      dayLabelPl: "Poniedziałek",
      shortLabelPl: "Pn",
      dayType: "TRAINING",
      templateId: "tpl-1",
      templateNamePl: "Góra ciała — spokojna siła",
      preferredTime: "18:00",
      updatedAt: "2026-12-01T10:00:00.000Z",
    },
    {
      id: "s-1",
      dayOfWeek: 1,
      dayLabelPl: "Wtorek",
      shortLabelPl: "Wt",
      dayType: "REST",
      templateId: null,
      templateNamePl: null,
      preferredTime: "18:00",
      updatedAt: "2026-12-01T10:00:00.000Z",
    },
    {
      id: "s-2",
      dayOfWeek: 2,
      dayLabelPl: "Środa",
      shortLabelPl: "Śr",
      dayType: "TRAINING",
      templateId: "tpl-2",
      templateNamePl: "Dół ciała i stabilizacja",
      preferredTime: "18:00",
      updatedAt: "2026-12-01T10:00:00.000Z",
    },
    {
      id: "s-3",
      dayOfWeek: 3,
      dayLabelPl: "Czwartek",
      shortLabelPl: "Cz",
      dayType: "RECOVERY",
      templateId: null,
      templateNamePl: null,
      preferredTime: "18:00",
      updatedAt: "2026-12-01T10:00:00.000Z",
    },
    {
      id: "s-4",
      dayOfWeek: 4,
      dayLabelPl: "Piątek",
      shortLabelPl: "Pt",
      dayType: "TRAINING",
      templateId: "tpl-1",
      templateNamePl: "Góra ciała — spokojna siła",
      preferredTime: "17:30",
      updatedAt: "2026-12-01T10:00:00.000Z",
    },
    {
      id: "s-5",
      dayOfWeek: 5,
      dayLabelPl: "Sobota",
      shortLabelPl: "So",
      dayType: "RECOVERY",
      templateId: null,
      templateNamePl: null,
      preferredTime: "10:30",
      updatedAt: "2026-12-01T10:00:00.000Z",
    },
    {
      id: "s-6",
      dayOfWeek: 6,
      dayLabelPl: "Niedziela",
      shortLabelPl: "Nd",
      dayType: "REST",
      templateId: null,
      templateNamePl: null,
      preferredTime: "18:00",
      updatedAt: "2026-12-01T10:00:00.000Z",
    },
  ],
  templates: [
    { id: "tpl-1", namePl: "Góra ciała — spokojna siła", estimatedMinutes: 45 },
    { id: "tpl-2", namePl: "Dół ciała i stabilizacja", estimatedMinutes: 40 },
  ],
  settings: {
    targetSessionsPerWeek: 3,
    remindersEnabled: false,
    quietHoursStart: "22:00",
    quietHoursEnd: "07:30",
    timezone: "Europe/Warsaw",
  },
  vapidPublicKey: "BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8",
  pushConfigured: true,
  subscriptionCount: 0,
  todayDayOfWeek: 4,
};

describe("ScheduleClient UI (/plan)", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("renders Mon-Sun Polish schedule, >= 44px controls, >= 16px inputs, and calm standalone iOS fallback", () => {
    // Simulate non-standalone browser without PushManager/Notification
    render(<ScheduleClient initialSchedule={SAMPLE_SCHEDULE} />);

    expect(
      screen.getByRole("heading", { name: /Plan tygodnia/i })
    ).toBeTruthy();

    for (const dayName of [
      "Poniedziałek",
      "Wtorek",
      "Środa",
      "Czwartek",
      "Piątek",
      "Sobota",
      "Niedziela",
    ]) {
      expect(screen.getByText(dayName)).toBeTruthy();
    }

    const rescheduleButtons = screen.getAllByRole("button", {
      name: /Przesuń trening/i,
    });
    expect(rescheduleButtons).toHaveLength(3);
    for (const btn of rescheduleButtons) {
      expect(btn.className).toContain("min-h-11");
    }

    const selects = screen.getAllByRole("combobox");
    for (const select of selects) {
      expect(select.className).toContain("text-base");
      expect(select.className).toContain("min-h-11");
    }

    expect(
      screen.getByText(/dodaniu ForFit do ekranu początkowego/i)
    ).toBeTruthy();

    const images = Array.from(document.querySelectorAll("img"));
    expect(
      images.some((img) =>
        img.getAttribute("src")?.includes("/assets/generated/forma-colonnade-rhythm.jpg")
      )
    ).toBe(true);
    expect(
      images.filter((img) =>
        img.getAttribute("src")?.includes("/assets/generated/monolith-strength.jpg")
      )
    ).toHaveLength(3);
    expect(
      images.filter((img) =>
        img.getAttribute("src")?.includes("/assets/generated/monolith-recovery.jpg")
      )
    ).toHaveLength(2);
    expect(
      images.filter((img) =>
        img.getAttribute("src")?.includes("/assets/generated/monolith-rest.jpg")
      )
    ).toHaveLength(2);
  });

  it("performs guilt-free 1-tap Przesuń trening via POST /api/schedule/reschedule", async () => {
    const user = userEvent.setup();
    const movedSchedule: WeeklyScheduleDto = {
      ...SAMPLE_SCHEDULE,
      entries: SAMPLE_SCHEDULE.entries.map((entry) => {
        if (entry.dayOfWeek === 0) {
          return {
            ...entry,
            dayType: "REST",
            templateId: null,
            templateNamePl: null,
          };
        }
        if (entry.dayOfWeek === 1) {
          return {
            ...entry,
            dayType: "TRAINING",
            templateId: "tpl-1",
            templateNamePl: "Góra ciała — spokojna siła",
          };
        }
        return entry;
      }),
    };

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        ok: true,
        data: {
          schedule: movedSchedule,
          badgeAwarded: "elastycznosc",
          movedFromDay: 0,
          movedToDay: 1,
        },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<ScheduleClient initialSchedule={SAMPLE_SCHEDULE} />);

    const rescheduleButtons = screen.getAllByRole("button", {
      name: /Przesuń trening/i,
    });
    await user.click(rescheduleButtons[0]!);

    const targetOption = await screen.findByRole("button", {
      name: /Wtorek.*Odpoczynek/i,
    });
    expect(targetOption.className).toContain("min-h-11");
    await user.click(targetOption);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/schedule/reschedule",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ fromDay: 0, toDay: 1 }),
        })
      );
      expect(
        screen.getByText(/Przeniesiono trening/i)
      ).toBeTruthy();
    });
  });

  it("registers /sw.js and subscribes PushManager on explicit tap of Włącz łagodne przypomnienia", async () => {
    const user = userEvent.setup();

    const mockSubscribe = vi.fn().mockResolvedValue({
      toJSON: () => ({
        endpoint: "https://web.push.apple.com/sub-123",
        keys: {
          p256dh: "mock-p256dh",
          auth: "mock-auth",
        },
      }),
    });
    const mockRegister = vi.fn().mockResolvedValue({});
    const mockReady = Promise.resolve({
      pushManager: {
        getSubscription: vi.fn().mockResolvedValue(null),
        subscribe: mockSubscribe,
      },
    });

    Object.defineProperty(window, "PushManager", {
      value: function PushManager() {},
      configurable: true,
    });
    Object.defineProperty(window, "Notification", {
      value: {
        permission: "default",
        requestPermission: vi.fn().mockResolvedValue("granted"),
      },
      configurable: true,
    });
    Object.defineProperty(navigator, "serviceWorker", {
      value: {
        register: mockRegister,
        ready: mockReady,
      },
      configurable: true,
    });

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          data: {
            subscription: {
              id: "sub-1",
              endpoint: "https://web.push.apple.com/sub-123",
            },
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ ok: true, data: { settings: {} } }),
      });
    vi.stubGlobal("fetch", fetchMock);

    render(<ScheduleClient initialSchedule={SAMPLE_SCHEDULE} />);

    const enableBtn = await screen.findByRole("button", {
      name: /Włącz łagodne przypomnienia/i,
    });
    expect(enableBtn.className).toContain("min-h-11");
    await user.click(enableBtn);

    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalledWith("/sw.js");
      expect(mockSubscribe).toHaveBeenCalledTimes(1);
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/push/subscribe",
        expect.objectContaining({ method: "POST" })
      );
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/settings",
        expect.objectContaining({
          method: "PATCH",
          body: JSON.stringify({ remindersEnabled: true }),
        })
      );
    });
  });

  it("saves edited day types via PUT /api/schedule when Zapisz plan tygodnia is tapped", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        ok: true,
        data: {
          ...SAMPLE_SCHEDULE,
          entries: SAMPLE_SCHEDULE.entries.map((entry) =>
            entry.dayOfWeek === 1 ? { ...entry, dayType: "RECOVERY" as const } : entry
          ),
        },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<ScheduleClient initialSchedule={SAMPLE_SCHEDULE} />);

    const tuesdayGroup = screen.getByRole("group", {
      name: /Typ dnia dla Wtorek/i,
    });
    const recoveryBtn = within(tuesdayGroup).getByRole("button", {
      name: "Regeneracja",
    });
    await user.click(recoveryBtn);

    const saveBtn = screen.getByRole("button", { name: /Zapisz plan tygodnia/i });
    expect(saveBtn.className).toContain("min-h-11");
    await user.click(saveBtn);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/schedule",
        expect.objectContaining({ method: "PUT" })
      );
      expect(screen.getByText(/Plan tygodnia został zapisany/i)).toBeTruthy();
    });
  });
});
