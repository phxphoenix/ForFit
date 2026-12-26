// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SettingsClient } from "@/features/settings/components/SettingsClient";
import type { UserSettingsDto } from "@/lib/contracts";
import { LocaleProvider } from "@/lib/i18n";

const pushMock = vi.fn();
const refreshMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    refresh: refreshMock,
  }),
}));

const BASE_SETTINGS: UserSettingsDto = {
  userId: "user-1",
  theme: "light",
  locale: "pl",
  targetSessionsPerWeek: 3,
  nutritionEnabled: true,
  waterGoalMl: 2000,
  proteinGoalG: 120,
  quietHoursStart: "22:00",
  quietHoursEnd: "07:30",
  timezone: "Europe/Warsaw",
  remindersEnabled: false,
  updatedAt: "2026-12-04T12:00:00.000Z",
};

describe("SettingsClient UI (/ustawienia)", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    pushMock.mockReset();
    refreshMock.mockReset();
    delete document.documentElement.dataset.theme;
    document.documentElement.lang = "";
  });

  it("updates document.documentElement.dataset.theme immediately and persists via PATCH /api/settings", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        ok: true,
        data: { settings: { ...BASE_SETTINGS, theme: "dark" } },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <SettingsClient
        initialSettings={BASE_SETTINGS}
        user={{ id: "user-1", email: "ola@forfit.pl", displayName: "Ola", isDemo: false }}
      />
    );

    const darkBtn = screen.getByRole("button", { name: /Evening Moss|Ciemny/i });
    expect(darkBtn.className).toContain("min-h-11");

    await user.click(darkBtn);

    expect(document.documentElement.dataset.theme).toBe("dark");
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/settings",
        expect.objectContaining({
          method: "PATCH",
        })
      );
    });
  });

  it("enforces >=16px inputs, >=44px controls, saves rhythm/nutrition settings, and logs out", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        ok: true,
        data: { settings: { ...BASE_SETTINGS, targetSessionsPerWeek: 4, nutritionEnabled: false } },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <SettingsClient
        initialSettings={BASE_SETTINGS}
        user={{ id: "user-1", email: "ola@forfit.pl", displayName: "Ola", isDemo: false }}
      />
    );

    const waterInput = screen.getByLabelText(/Cel wody/i);
    expect(waterInput.className).toContain("text-base");

    const day4Btn = screen.getByRole("button", { name: "4" });
    expect(day4Btn.className).toContain("min-h-11");
    await user.click(day4Btn);

    const nutritionToggle = screen.getByRole("switch", { name: /Moduł żywienia i nawodnienia/i });
    await user.click(nutritionToggle);

    const saveBtn = screen.getByRole("button", { name: /Zapisz ustawienia/i });
    expect(saveBtn.className).toContain("min-h-11");
    await user.click(saveBtn);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/settings",
        expect.objectContaining({ method: "PATCH" })
      );
    });

    const logoutBtn = screen.getByRole("button", { name: /Wyloguj się/i });
    expect(logoutBtn.className).toContain("min-h-11");
    await user.click(logoutBtn);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith("/api/auth/logout", { method: "POST" });
      expect(pushMock).toHaveBeenCalledWith("/login");
    });
  });

  it("switches language to English and back to Polski via PATCH /api/settings and syncs html lang", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        ok: true,
        data: { settings: { ...BASE_SETTINGS, locale: "en" } },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <LocaleProvider initialLocale="pl">
        <SettingsClient
          initialSettings={BASE_SETTINGS}
          user={{ id: "user-1", email: "ola@forfit.pl", displayName: "Ola", isDemo: false }}
        />
      </LocaleProvider>
    );

    const plBtn = screen.getByRole("button", { name: /Polski/i });
    const enBtn = screen.getByRole("button", { name: /English/i });

    expect(plBtn).toHaveAttribute("aria-pressed", "true");
    expect(enBtn).toHaveAttribute("aria-pressed", "false");
    expect(enBtn.className).toContain("min-h-11");
    expect(enBtn.className).toContain("focus-visible:outline");

    await user.click(enBtn);

    expect(document.documentElement.lang).toBe("en");
    expect(enBtn).toHaveAttribute("aria-pressed", "true");
    expect(plBtn).toHaveAttribute("aria-pressed", "false");
    expect(
      screen.getByRole("heading", { level: 1, name: "Settings" })
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Water goal (ml)")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Save settings" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Sign out" })
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale: "en" }),
      });
      expect(refreshMock).toHaveBeenCalled();
    });

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ok: true,
        data: { settings: { ...BASE_SETTINGS, locale: "pl" } },
      }),
    });

    await user.click(plBtn);

    expect(document.documentElement.lang).toBe("pl");
    expect(
      screen.getByRole("heading", { level: 1, name: "Ustawienia" })
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Cel wody (ml)")).toBeInTheDocument();
  });

  it("rolls back optimistic locale switch and displays error banner when PATCH /api/settings fails", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({
        ok: false,
        code: "INTERNAL_ERROR",
        message: "Nie udało się zapisać ustawień.",
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <LocaleProvider initialLocale="pl">
        <SettingsClient
          initialSettings={BASE_SETTINGS}
          user={{ id: "user-1", email: "ola@forfit.pl", displayName: "Ola", isDemo: false }}
        />
      </LocaleProvider>
    );

    await user.click(screen.getByRole("button", { name: /English/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Nie udało się zapisać ustawień."
    );
    expect(document.documentElement.lang).toBe("pl");
    expect(screen.getByRole("button", { name: /Polski/i })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(
      screen.getByRole("heading", { level: 1, name: "Ustawienia" })
    ).toBeInTheDocument();
  });
});
