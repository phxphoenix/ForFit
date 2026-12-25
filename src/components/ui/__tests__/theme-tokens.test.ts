// @vitest-environment jsdom
import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import manifest from "@/app/manifest";
import { BottomTabBar } from "@/components/nav/BottomTabBar";
import { TopQuickNav } from "@/components/nav/TopQuickNav";
import {
  ActionButton,
  EditorialBadge,
  EditorialHeader,
  EditorialInput,
  EditorialSelect,
  EditorialSurface,
  SheetDialog,
  StatFigure,
  StatusBanner,
} from "@/components/ui/editorial-primitives";
import {
  EXERCISE_MEDIA_MAP,
  GENERATED_ASSETS,
  resolveExerciseMedia,
} from "@/components/ui/exercise-media-manifest";
import { BRAND_HEX, FOCUS_RING_CLASS } from "@/components/ui/theme-constants";
import { SYSTEM_EXERCISES } from "@/db/seed";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
}));

afterEach(() => {
  cleanup();
});

describe("Forma i Światło design tokens, media manifest & primitives (S1)", () => {
  it("synchronizes BRAND_HEX with DESIGN.md v2.1.0 and PWA manifest", () => {
    expect(BRAND_HEX.lightCanvas).toBe("#F3EDE2");
    expect(BRAND_HEX.darkCanvas).toBe("#0E131F");
    expect(BRAND_HEX.lightPrimary).toBe("#1E3A63");
    expect(BRAND_HEX.darkPrimary).toBe("#84B4F5");
    expect(BRAND_HEX.primaryAccent).toBe("#1E3A63");
    expect(BRAND_HEX.terracotta).toBe("#A54B1F");
    expect(BRAND_HEX.warmAccent).toBe("#A54B1F");
    expect(BRAND_HEX.brass).toBe("#8F6C28");
    expect(BRAND_HEX.seaPatina).toBe("#1F6169");
    expect(BRAND_HEX.iconGlyph).toBe("#FAF6EE");

    const data = manifest();
    expect(data.background_color).toBe(BRAND_HEX.lightCanvas);
    expect(data.theme_color).toBe(BRAND_HEX.lightPrimary);
  });

  it("ensures every declared generated asset and optimized video exists on disk with zero uncompressed originals", () => {
    const publicDir = path.resolve(process.cwd(), "public");
    const generatedDir = path.join(publicDir, "assets", "generated");
    const exercisesDir = path.join(publicDir, "assets", "exercises");
    const diskFiles = [
      ...fs.readdirSync(generatedDir),
      ...(fs.existsSync(exercisesDir) ? fs.readdirSync(exercisesDir) : []),
    ];

    // Zero uncompressed *-flow.mp4 or .gif originals allowed in public/
    const uncompressed = diskFiles.filter(
      (f) =>
        (f.endsWith("-flow.mp4") && !f.endsWith("-flow-opt.mp4")) ||
        f.endsWith(".gif") ||
        f.startsWith("Woman_")
    );
    expect(uncompressed).toEqual([]);

    for (const assetPath of Object.values(GENERATED_ASSETS)) {
      const fullPath = path.join(publicDir, assetPath.replace(/^\//, ""));
      expect(fs.existsSync(fullPath), `Missing asset: ${assetPath}`).toBe(true);
    }

    const mediaValues = Object.values(EXERCISE_MEDIA_MAP);
    expect(mediaValues.length).toBe(28);
    const uniqueVideos = new Set(mediaValues.map((m) => m.videoSrc));
    expect(uniqueVideos.size).toBe(28);

    for (const entry of mediaValues) {
      expect(entry.videoSrc).toMatch(
        /^\/assets\/(generated|exercises)\/.+-flow-opt\.mp4$/
      );
      expect(entry.posterSrc).toMatch(
        /^\/assets\/(generated|exercises)\/.+\.jpg$/
      );
      expect(
        fs.existsSync(path.join(publicDir, entry.videoSrc.replace(/^\//, ""))),
        `Missing video: ${entry.videoSrc}`
      ).toBe(true);
      expect(
        fs.existsSync(path.join(publicDir, entry.posterSrc.replace(/^\//, ""))),
        `Missing poster: ${entry.posterSrc}`
      ).toBe(true);
    }

    expect(
      resolveExerciseMedia({ slug: "wyciskanie-hantli-lawka" })?.videoSrc
    ).toBe("/assets/generated/db-bench-flow-opt.mp4");
    expect(
      resolveExerciseMedia({ slug: "wioslowanie-wyciag-dolny" })?.videoSrc
    ).toBe("/assets/generated/cable-row-flow-opt.mp4");
    expect(
      resolveExerciseMedia({ slug: "pompka-z-pauza" })?.videoSrc
    ).toBe("/assets/generated/pushup-pause-flow-opt.mp4");
    expect(
      resolveExerciseMedia({ slug: "przysiad-ze-sztanga" })?.videoSrc
    ).toBe("/assets/generated/bb-squat-flow-opt.mp4");
    expect(
      resolveExerciseMedia({ slug: "wyciskanie-hantli-nad-glowe-stojac" })
        ?.videoSrc
    ).toBe("/assets/generated/ohp-db-flow-opt.mp4");
    expect(
      resolveExerciseMedia({ slug: "wyciskanie-maszyna-siedzac" })?.videoSrc
    ).toBe("/assets/exercises/09-wyciskanie-maszyna-siedzac-flow-opt.mp4");
    expect(
      resolveExerciseMedia({ slug: "podciaganie-nachwytem" })?.videoSrc
    ).toBe("/assets/exercises/23-podciaganie-nachwytem-flow-opt.mp4");
    expect(
      resolveExerciseMedia({ slug: "przysiad-wyciag-dolny" })?.videoSrc
    ).toBe("/assets/exercises/28-przysiad-wyciag-dolny-flow-opt.mp4");

    // Strict 1:1 mapping invariant: NO svgPoseKey or fuzzy name fallbacks!
    expect(
      resolveExerciseMedia({ slug: "unknown-slug", svgPoseKey: "squat" })
    ).toBeNull();
    expect(
      resolveExerciseMedia({
        slug: "unknown-slug",
        namePl: "Deska (Plank) na przedramionach",
      })
    ).toBeNull();
    expect(resolveExerciseMedia({ slug: "non-existent" })).toBeNull();

    // Unrelated exercises MUST NOT inherit animations from other exercises
    for (const unmappedSlug of [
      "przysiad-klasyczny-ciezar-ciala",
      "uginanie-nog-maszyna",
      "rumunski-martwy-ciag-hantle",
      "hip-thrust-sztanga",
      "przeciaganie-linki-miedzy-nogami",
      "mostek-biodrowy",
      "uginanie-ramion-modlitewnik-maszyna",
      "uginanie-ramion-hantle",
      "uginanie-ramion-wyciag",
      "prostowanie-ramion-wyciag-gorny",
      "spiecia-brzucha-maszyna",
      "allahy-brzuch-wyciag",
      "dead-bug-mata",
      "koci-grzbiet",
    ]) {
      expect(
        resolveExerciseMedia({ slug: unmappedSlug }),
        `Exercise "${unmappedSlug}" must NOT inherit a mismatched animation`
      ).toBeNull();
    }

    // Every one of the 28 produced animations matches EXACTLY 1 exercise in SYSTEM_EXERCISES
    const matchedByVideo = new Map<string, string[]>();
    for (const ex of SYSTEM_EXERCISES) {
      const m = resolveExerciseMedia({
        slug: ex.slug,
        namePl: ex.namePl,
        svgPoseKey: ex.svgPoseKey,
      });
      if (m) {
        const list = matchedByVideo.get(m.videoSrc) ?? [];
        list.push(ex.slug);
        matchedByVideo.set(m.videoSrc, list);
      }
    }
    expect(matchedByVideo.size).toBe(28);
    for (const [videoSrc, slugs] of matchedByVideo.entries()) {
      expect(
        slugs,
        `Video ${videoSrc} must bind strictly 1:1 to one system exercise`
      ).toHaveLength(1);
    }
  });

  it("declares Light/Dark OKLCH tokens, hex fallbacks, strangler-fig aliases, @theme v2 tokens, grain, and reduced-motion in globals.css", () => {
    const css = fs.readFileSync(
      path.resolve(process.cwd(), "src/app/globals.css"),
      "utf8"
    );

    expect(css).toContain('[data-theme="light"]');
    expect(css).toContain('[data-theme="dark"]');
    expect(css).toContain("@supports (color: oklch(0 0 0))");
    expect(css).toContain("oklch(94.8% 0.016 83)");
    expect(css).toContain("oklch(18.8% 0.026 267)");
    expect(css).toContain("oklch(44.2% 0.064 202)");
    expect(css).toContain("feTurbulence");
    expect(css).toContain("prefers-reduced-motion: reduce");

    for (const legacyAlias of [
      "--bg-canvas",
      "--bg-surface",
      "--bg-subtle",
      "--text-primary",
      "--text-muted",
      "--accent-primary",
      "--accent-warm",
      "--border-subtle",
      "--status-danger",
    ]) {
      expect(css, `Missing legacy alias: ${legacyAlias}`).toContain(
        `${legacyAlias}:`
      );
    }

    for (const themeToken of [
      "--color-canvas",
      "--color-surface",
      "--color-surface-elevated",
      "--color-surface-tinted",
      "--color-subtle",
      "--color-ink",
      "--color-muted",
      "--color-primary",
      "--color-primary-hover",
      "--color-primary-fg",
      "--color-accent-soft",
      "--color-terracotta",
      "--color-warm-soft",
      "--color-brass",
      "--color-border-subtle",
      "--color-focus-ring",
      "--color-status-ok",
      "--color-status-ok-bg",
      "--color-status-ok-border",
      "--color-status-warn",
      "--color-danger",
      "--font-display",
      "--font-sans",
      "--font-mono",
    ]) {
      expect(css, `Missing @theme token: ${themeToken}`).toContain(
        `${themeToken}:`
      );
    }
  });

  it("never uses bare outline-none in FOCUS_RING_CLASS and exposes accessible Forma i Światło primitives", () => {
    expect(FOCUS_RING_CLASS).not.toContain("outline-none");
    expect(FOCUS_RING_CLASS).toContain("focus-visible:outline");
    expect(FOCUS_RING_CLASS).toContain("focus-visible:outline-focus-ring");

    const onClose = vi.fn();

    render(
      createElement(
        "div",
        null,
        createElement(
          EditorialSurface,
          { variant: "slab" },
          createElement(EditorialHeader, {
            eyebrow: "Dziedziniec światła",
            title: "Forma i Światło",
            lead: "Spokojny rytm ruchu bez presji.",
          }),
          createElement(EditorialInput, {
            "aria-label": "Wpisz ciężar",
            defaultValue: "40",
          }),
          createElement(
            EditorialSelect,
            { "aria-label": "Wybierz wzorzec" },
            createElement("option", { value: "A" }, "Góra A")
          ),
          createElement(ActionButton, { variant: "primary" }, "Zapisz serię"),
          createElement(EditorialBadge, { tone: "ok" }, "Ukończono"),
          createElement(
            StatusBanner,
            { tone: "success" },
            "Zapisano pomyślnie."
          ),
          createElement(StatFigure, {
            value: "1 250",
            unit: "ml",
            label: "Cysterna wody",
          })
        ),
        createElement(
          SheetDialog,
          { open: true, onClose, title: "Zamiana ćwiczenia" },
          createElement("p", null, "Treść panelu")
        )
      )
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "Forma i Światło" })
    ).toBeTruthy();
    const input = screen.getByLabelText("Wpisz ciężar");
    expect(input.className).toContain("min-h-11");
    expect(input.className).toContain("text-base");
    expect(input.className).not.toContain("outline-none");

    const select = screen.getByLabelText("Wybierz wzorzec");
    expect(select.className).toContain("min-h-11");
    expect(select.className).toContain("text-base");

    const btn = screen.getByRole("button", { name: "Zapisz serię" });
    expect(btn.className).toContain("min-h-11");

    expect(screen.getByText("1 250").className).toContain("tabular-nums");
    expect(screen.getByRole("status").textContent).toContain(
      "Zapisano pomyślnie."
    );

    expect(
      screen.getByRole("dialog", { name: "Zamiana ćwiczenia" })
    ).toBeTruthy();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("renders exactly one primary nav landmark and one quick shortcuts landmark with >=44px links", () => {
    render(
      createElement(TopQuickNav, {
        primarySlot: createElement(BottomTabBar, { nutritionEnabled: true }),
        userDisplayName: "Anna",
      })
    );

    expect(
      screen.getAllByRole("navigation", { name: "Nawigacja główna" })
    ).toHaveLength(1);
    expect(
      screen.getAllByRole("navigation", { name: "Szybkie skróty" })
    ).toHaveLength(1);

    for (const link of screen.getAllByRole("link")) {
      expect(link.className).toContain("min-h-11");
      expect(link.className).not.toContain("outline-none");
    }
  });
});
