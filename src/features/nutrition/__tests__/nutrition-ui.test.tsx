// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NutritionClient } from "@/features/nutrition/components/NutritionClient";
import type { DailyNutritionSummaryDto } from "@/features/nutrition/contracts";
import { LocaleProvider } from "@/lib/i18n/client";

const BASE_SUMMARY: DailyNutritionSummaryDto = {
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
  hydrationEntries: [
    {
      id: "h-1",
      logDate: "2026-12-04",
      waterMl: 500,
      createdAt: "2026-12-04T08:30:00.000Z",
    },
  ],
  nutritionEntries: [
    {
      id: "n-1",
      logDate: "2026-12-04",
      kcal: 540,
      proteinG: 34,
      carbsG: 52,
      fatG: 18,
      notePl: "Owsianka z jogurtem",
      createdAt: "2026-12-04T08:30:00.000Z",
    },
  ],
};

describe("NutritionClient UI (/zywienie)", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders calm Polish disabled notice with >=44px link to /ustawienia when nutritionEnabled is false", () => {
    render(
      <NutritionClient
        initialSummary={{
          ...BASE_SUMMARY,
          nutritionEnabled: false,
        }}
      />
    );

    expect(
      screen.getByText(/Moduł żywienia i nawodnienia jest wyłączony w ustawieniach/i)
    ).toBeTruthy();

    const settingsLink = screen.getByRole("link", {
      name: /Przejdź do ustawień/i,
    });
    expect(settingsLink.getAttribute("href")).toBe("/ustawienia");
    expect(settingsLink.className).toContain("min-h-11");

    expect(screen.queryByRole("button", { name: "+250 ml" })).toBeNull();
  });

  it("supports 1-tap +250 ml / +500 ml hydration quick-adds and updates totals", async () => {
    const user = userEvent.setup();
    const updatedSummary: DailyNutritionSummaryDto = {
      ...BASE_SUMMARY,
      totals: {
        ...BASE_SUMMARY.totals,
        waterMl: 750,
      },
      hydrationEntries: [
        {
          id: "h-2",
          logDate: "2026-12-04",
          waterMl: 250,
          createdAt: "2026-12-04T10:00:00.000Z",
        },
        ...BASE_SUMMARY.hydrationEntries,
      ],
    };

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true, data: updatedSummary }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<NutritionClient initialSummary={BASE_SUMMARY} />);

    const btn250 = screen.getByRole("button", { name: "+250 ml" });
    const btn500 = screen.getByRole("button", { name: "+500 ml" });
    expect(btn250.className).toContain("min-h-11");
    expect(btn500.className).toContain("min-h-11");
    // No redundant Plus icon next to "+250 ml" / "+500 ml" text
    expect(btn250.querySelector("svg")).toBeNull();
    expect(btn500.querySelector("svg")).toBeNull();
    // Correct Polish pluralization for 1 entry
    expect(screen.getAllByText("1 wpis")).toHaveLength(2);

    await user.click(btn250);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/nutrition",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ logDate: "2026-12-04", waterMl: 250 }),
        })
      );
    });

    expect(screen.getByText(/750 \/ 2000 ml/)).toBeTruthy();
    expect(screen.getByText("2 wpisy")).toBeTruthy();
  });

  it("validates macro form inputs (>=16px) and submits quick macro log", async () => {
    const user = userEvent.setup();
    const updatedSummary: DailyNutritionSummaryDto = {
      ...BASE_SUMMARY,
      totals: {
        waterMl: 500,
        kcal: 940,
        proteinG: 66,
        carbsG: 92,
        fatG: 28,
      },
      nutritionEntries: [
        {
          id: "n-2",
          logDate: "2026-12-04",
          kcal: 400,
          proteinG: 32,
          carbsG: 40,
          fatG: 10,
          notePl: "Koktajl białkowy",
          createdAt: "2026-12-04T12:00:00.000Z",
        },
        ...BASE_SUMMARY.nutritionEntries,
      ],
    };

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true, data: updatedSummary }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<NutritionClient initialSummary={BASE_SUMMARY} />);

    const kcalInput = screen.getByLabelText("Kalorie (kcal)");
    const proteinInput = screen.getByLabelText("Białko (g)");
    const carbsInput = screen.getByLabelText("Węglowodany (g)");
    const fatInput = screen.getByLabelText("Tłuszcze (g)");
    const noteInput = screen.getByLabelText("Notatka (opcjonalnie)");

    for (const input of [
      kcalInput,
      proteinInput,
      carbsInput,
      fatInput,
      noteInput,
    ]) {
      expect(input.className).toContain("text-base");
    }

    // Empty submission shows Polish validation error without network call
    const submitBtn = screen.getByRole("button", { name: /Zapisz wpis/i });
    expect(submitBtn.className).toContain("min-h-11");
    await user.click(submitBtn);
    expect(screen.getByRole("alert").textContent).toMatch(/Podaj co najmniej jedną/i);
    expect(fetchMock).not.toHaveBeenCalled();

    await user.type(kcalInput, "400");
    await user.type(proteinInput, "32");
    await user.type(carbsInput, "40");
    await user.type(fatInput, "10");
    await user.type(noteInput, "Koktajl białkowy");

    await user.click(submitBtn);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/nutrition",
        expect.objectContaining({
          method: "POST",
        })
      );
    });

    expect(screen.getByText(/66 \/ 120 g/)).toBeTruthy();
    expect(screen.getByText("Koktajl białkowy")).toBeTruthy();
  });

  it("renders Scarpa cistern & protein channel assets, supports Cofnij & per-entry Usuń via DELETE /api/nutrition, and disables Cofnij when empty (AC-12)", async () => {
    const user = userEvent.setup();
    const afterUndoWater: DailyNutritionSummaryDto = {
      ...BASE_SUMMARY,
      totals: {
        ...BASE_SUMMARY.totals,
        waterMl: 0,
      },
      hydrationEntries: [],
    };
    const afterDeleteNutrition: DailyNutritionSummaryDto = {
      ...afterUndoWater,
      totals: {
        waterMl: 0,
        kcal: 0,
        proteinG: 0,
        carbsG: 0,
        fatG: 0,
      },
      nutritionEntries: [],
    };

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ ok: true, data: afterUndoWater }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ ok: true, data: afterDeleteNutrition }),
      });
    vi.stubGlobal("fetch", fetchMock);

    const { container } = render(
      <NutritionClient initialSummary={BASE_SUMMARY} />
    );

    // Local Nano Banana 3 assets
    const imgs = Array.from(container.querySelectorAll("img"));
    expect(
      imgs.some((img) =>
        (img.getAttribute("src") ?? "").includes(
          "/assets/generated/scarpa-cistern-basin.jpg"
        )
      )
    ).toBe(true);
    expect(
      imgs.some((img) =>
        (img.getAttribute("src") ?? "").includes(
          "/assets/generated/protein-stone-channel.jpg"
        )
      )
    ).toBe(true);

    // Undo latest hydration entry
    const undoWaterBtn = screen.getByRole("button", {
      name: /Cofnij ostatni wpis wody/i,
    });
    expect(undoWaterBtn.className).toContain("min-h-11");
    expect((undoWaterBtn as HTMLButtonElement).disabled).toBe(false);

    await user.click(undoWaterBtn);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenNthCalledWith(
        1,
        "/api/nutrition",
        expect.objectContaining({
          method: "DELETE",
          body: JSON.stringify({
            kind: "hydration",
            id: "h-1",
            logDate: "2026-12-04",
          }),
        })
      );
    });

    expect(screen.getByText(/0 \/ 2000 ml/)).toBeTruthy();
    expect(screen.getByText("0 wpisów")).toBeTruthy();
    expect(screen.getByRole("status").textContent).toMatch(/Cofnięto/i);
    expect((undoWaterBtn as HTMLButtonElement).disabled).toBe(true);

    // Delete specific nutrition entry via per-entry Usuń button
    const deleteMacroBtn = screen.getByRole("button", {
      name: /Usuń wpis żywieniowy Owsianka z jogurtem/i,
    });
    expect(deleteMacroBtn.className).toContain("min-h-11");

    await user.click(deleteMacroBtn);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenNthCalledWith(
        2,
        "/api/nutrition",
        expect.objectContaining({
          method: "DELETE",
          body: JSON.stringify({
            kind: "nutrition",
            id: "n-1",
            logDate: "2026-12-04",
          }),
        })
      );
    });

    expect(screen.getByText(/0 \/ 120 g/)).toBeTruthy();
    const undoMacroBtn = screen.getByRole("button", {
      name: /Cofnij ostatni wpis żywieniowy/i,
    });
    expect((undoMacroBtn as HTMLButtonElement).disabled).toBe(true);
  });

  it("renders English Scarpa cistern, protein channel, pluralization, macro form, and disabled state under LocaleProvider('en') while preserving user notes", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ok: true,
        data: {
          ...BASE_SUMMARY,
          totals: {
            ...BASE_SUMMARY.totals,
            waterMl: 750,
          },
          hydrationEntries: [
            {
              id: "h-2",
              logDate: "2026-12-04",
              waterMl: 250,
              createdAt: "2026-12-04T10:00:00.000Z",
            },
            ...BASE_SUMMARY.hydrationEntries,
          ],
        },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const { unmount } = render(
      <LocaleProvider initialLocale="en">
        <NutritionClient initialSummary={BASE_SUMMARY} />
      </LocaleProvider>
    );

    expect(
      screen.getByRole("heading", { name: "Nutrition & hydration" })
    ).toBeTruthy();
    expect(screen.getByText("Carlo Scarpa Cistern")).toBeTruthy();
    expect(screen.getByText("Travertine Channel")).toBeTruthy();
    expect(screen.getByRole("progressbar", { name: "Hydration progress" })).toBeTruthy();
    expect(
      screen.getByRole("progressbar", { name: "Daily protein goal progress" })
    ).toBeTruthy();

    // Singular English pluralization
    expect(screen.getAllByText("1 entry")).toHaveLength(2);

    // User-authored note stays untouched verbatim
    expect(screen.getByText("Owsianka z jogurtem")).toBeTruthy();
    expect(screen.getByText(/P 34 g · C 52 g · F 18 g/)).toBeTruthy();

    // English validation error on empty macro form
    await user.click(screen.getByRole("button", { name: "Save entry" }));
    expect(screen.getByRole("alert").textContent).toMatch(
      /Enter at least one calorie or macronutrient value/i
    );

    // Quick-add button & pluralization update to "2 entries"
    const btn250 = screen.getByRole("button", { name: "+250 ml" });
    expect(btn250.className).toContain("min-h-11");
    await user.click(btn250);

    await waitFor(() => {
      expect(screen.getByText("2 entries")).toBeTruthy();
      expect(screen.getByRole("status").textContent).toMatch(
        /Added \+250 ml of water/i
      );
    });

    // Disabled state rendered in English
    unmount();
    render(
      <LocaleProvider initialLocale="en">
        <NutritionClient
          initialSummary={{ ...BASE_SUMMARY, nutritionEnabled: false }}
        />
      </LocaleProvider>
    );
    expect(
      screen.getByText(
        /Nutrition and hydration tracking is turned off in Settings/i
      )
    ).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Go to Settings" }).getAttribute("href")
    ).toBe("/ustawienia");
  });
});
