# ADR-0004: Art-Directed Editorial Design System, OKLCH Theme Engine, and Responsive App Shell

- **Status**: Accepted
- **Date**: 2026-12-22
- **Related Spec**: `docs/specs/calm-editorial-ui-redesign.md`

## Context
ForFit already embodies a calm, recovery-aware Polish (`pl-PL`) domain model, yet its brownfield UI layer (`src/app/globals.css`, `src/app/layout.tsx`, `src/app/(app)/layout.tsx`, `src/components/nav/**`, and `src/features/*/components/**`) exhibits four structural visual debts:
1. **System-font uniformity**: OS sans-serif stacks (`-apple-system, BlinkMacSystemFont, "SF Pro Text"...`) with no editorial typographic contrast or self-hosted Polish (`latin-ext`) display pairing.
2. **"Card-in-card" Tailwind boilerplate**: All 11 routes render inside an identical centered `max-w-xl` column sandwiched between a 4-box top grid (`TopQuickNav`) and a 4–5-tab bottom bar (`BottomTabBar`), with 38 `STRIPPED_FOCUS_OUTLINE` (`outline-none` without `focus-visible:` replacement) blockers and 10 raw hex occurrences in metadata/icon files reported by `audit-ui-craft.mjs`.
3. **Unadapted tablet and desktop viewports**: `768x1024` and `1440x900` screens float a narrow mobile column in empty space instead of presenting an intentional multi-zone editorial composition.
4. **Flat sRGB tokens & basic primitives**: No perceptual OKLCH tonal layering, surface materiality, or unified accessible UI primitive layer (`src/components/ui/`), while `ExerciseIllustration.tsx` and `TrendSvgChart.tsx` rely on utilitarian line work.

At the same time, brownfield invariants strictly forbid changes to `src/db/**`, `drizzle/**`, `src/app/api/**`, `src/features/*/server/**`, `src/features/*/hooks/**`, `src/lib/**`, `public/sw.js`, and `next.config.ts` security headers.

## Decision
1. **Art Direction First Contract (`docs/design/DESIGN.md` v2) & Strangler-Fig OKLCH Token Layer (`src/app/globals.css`)**:
   - Adopt `docs/design/DESIGN.md` v2 (calibrated via `_style-tiles.html` covering three calm directions before `IMPLEMENTATION` and finalized at the stakeholder approval gate) as the single source of truth for palette, surface physics, typography scale, motion, and anti-cliché rules.
   - Define canonical Light (`:root, [data-theme="light"]`) and Dark (`[data-theme="dark"]`) semantic `--ui-*` tokens using perceptual OKLCH tinted neutrals and accents with verified WCAG 2.1 AA hex fallbacks (hex base declarations followed by `@supports (color: oklch(0 0 0))` progressive enhancement so jsdom, older WebViews, and modern Safari/Chromium all stay consistent).
   - Bridge `--ui-*` tokens into Tailwind CSS v4 via `@theme inline` while maintaining backward-compatible aliases for legacy variable names (`--bg-canvas`, `--bg-surface`, `--bg-subtle`, `--text-primary`, `--text-muted`, `--accent-primary`, `--accent-warm`, `--border-subtle`, `--status-danger` and Tailwind classes `bg-canvas`, `bg-surface`, `text-ink`, `text-muted`, `bg-sage`, `bg-clay`, `border-border-subtle`, `text-danger`) during incremental Wave 2 cutover.
   - Centralize static hex strings required by Next.js `viewport.themeColor`, `manifest.ts`, and Satori `ImageResponse` icons (`icon.tsx`, `apple-icon.tsx`) inside a single module `src/components/ui/theme-constants.ts` (keeping `src/lib/**` untouched). Synchronize `src/app/manifest.ts`, `src/features/today/__tests__/sw-and-pwa.test.ts`, and `e2e/auth-and-pwa.spec.ts` in lockstep when `DESIGN.md` establishes final Light canvas / primary theme hex values.

2. **Self-Hosted Expressive Polish (`latin-ext`) Typography via `next/font`**:
   - Load three semantic font roles (`--font-display` expressive editorial serif/grotesque, `--font-sans` calm legible UI sans, `--font-mono` crisp tabular mono for timers/weights/reps/dates) in `src/app/layout.tsx` via `next/font/google` with `subsets: ["latin", "latin-ext"]` and `display: "swap"` — bundling WOFF2 assets at build time into `.next/static/media/` with **zero runtime external requests** to Google Fonts CDN.
   - Verify Polish glyph fidelity (`ą, ć, ę, ł, ń, ó, ś, ź, ż`) across all three font roles. If an offline build environment prevents build-time fetching, fall back cleanly to `next/font/local` with committed WOFF2 files under `src/app/fonts/` while preserving the exact same CSS variable contract (`--font-display`, `--font-sans`, `--font-mono`).
   - Enforce `font-variant-numeric: tabular-nums` (`tabular-nums` utility) across all timers, weights, reps, dates, streaks, PRs, chart axes, and hydration readouts.

3. **Responsive Dual-Posture App Shell (`390x844` Thumb-Native PWA vs. `768x1024` / `1440x900` Editorial Multi-Zone Rail)**:
   - Keep `src/app/(app)/layout.tsx` as the thin authenticated Server Component shell fetching `session` and `settings` and rendering `<SwAndThemeSync theme={settings.theme} />` + `<IosInstallBanner />`.
   - **Mobile (`< 768px`, `390x844`)**: Eliminate the double-boxed 4-cell header grid clutter. Present a calm, low-height editorial masthead (`ForFit` mark + subtle secondary `<nav aria-label="Szybkie skróty">` horizontal links/drawer or streamlined single-row rail with `min-h-11` hit targets and zero horizontal overflow) paired with the fixed safe-area thumb-zone `<nav aria-label="Nawigacja główna">` bottom bar (`pb-[env(safe-area-inset-bottom)]`).
   - **Tablet & Desktop (`>= 768px` / `>= 1024px`, `1440x900`)**: Pivot cleanly via responsive CSS grid (`lg:grid-cols-[16.5rem_minmax(0,1fr)]` or `lg:grid-cols-[17rem_minmax(0,1fr)]`) into an editorial left rail housing the brand wordmark, primary `<nav aria-label="Nawigacja główna">`, and grouped secondary `<nav aria-label="Szybkie skróty">`, paired with an expansive asymmetric canvas stage (`max-w-5xl` / `max-w-6xl`, generous vertical rhythm, `7/5` or `8/4` editorial grids on desktop).
   - Strictly preserve one DOM instance of `<nav aria-label="Nawigacja główna">` and `<nav aria-label="Szybkie skróty">` (re-laid out via CSS responsive utilities rather than duplicating hidden nav landmarks) so Playwright strict-mode role locators and screen-reader landmark navigation never encounter duplicate regions.
   - Preserve `IosInstallBanner` non-standalone display behavior, heading `"Dodaj do ekranu początkowego na iPhone"`, dismiss button `aria-label="Zamknij wskazówkę instalacji"`, and `localStorage["forfit.iosInstallDismissed"] = "1"`.

4. **Shared Bespoke UI Primitives & Zero-Regression Ergonomics (`src/components/ui/`)**:
   - Introduce lightweight, zero-dependency React 19 primitives (`src/components/ui/editorial-primitives.tsx`) during Wave 1 (`S1`): `EditorialSurface`, `SectionHeading`, `EditorialRule`, `ActionButton`, `EditorialLinkButton`, `EditorialInput`, `EditorialSelect`, `StatusBanner`, `SheetDialog`, `EditorialBadge`, `StatFigure`, and `FOCUS_RING_CLASS`.
   - Enforce `min-h-11` (`>= 44px`) on all visible buttons/links, `text-base` (`>= 16px`) on all form inputs/selects/textareas, high-contrast `:focus-visible` outlines (`>= 3:1`, fixing all 38 `STRIPPED_FOCUS_OUTLINE` audit blockers), `min-h-[100dvh]`, `env(safe-area-inset-*)`, and `prefers-reduced-motion: reduce` globally.
   - Keep `ExerciseIllustration.tsx` (all 21 `svgPoseKey`s + fallback) and `TrendSvgChart.tsx` as zero-dependency inline React/SVG components consuming CSS custom properties (`var(--ui-*)`) for seamless Light/Dark adaptation.

5. **Strict Brownfield Isolation**:
   - Zero changes to `src/db/**`, `drizzle/**`, `src/app/api/**`, `src/features/*/server/**`, `src/features/*/hooks/**`, `src/lib/**`, `public/sw.js`, and `next.config.ts`.
   - Preserve `isSafeVideoUrl` XSS filtering on `/cwiczenia`, all existing Polish copy/IDs/ARIA labels asserted by the 11 Vitest UI suites and 4 Playwright E2E suites, and cross-slice React prop contracts (`QuickSwapSheetProps`, `ExerciseIllustrationProps`).

## Alternatives Considered
1. **Single Centered Mobile Column With New Colors Only (Level 1 Token Reskin)**:
   - *Pros*: Smallest diff.
   - *Cons*: Fails to solve the double-boxed header clutter, "card-in-card" Tailwind boilerplate, and unadapted `1440x900` desktop experience explicitly targeted by the stakeholder brief and `AC-3`. Rejected.
2. **Adopt Heavy External Component / Animation / Chart Libraries (e.g., Radix + Recharts + Framer Motion)**:
   - *Pros*: Pre-built widgets.
   - *Cons*: Expands JS bundle size on mobile Safari, violates the spec non-goal of zero-dependency inline SVG charts/artwork, risks breaking existing `className` and ARIA assertions in 11 Vitest suites, and adds unnecessary churn. Rejected.
3. **Duplicate Mobile Bottom Bar and Desktop Sidebar DOM Trees (`md:hidden` + `hidden md:flex`)**:
   - *Pros*: Slightly simpler Tailwind classes per breakpoint.
   - *Cons*: Creates duplicate `<nav aria-label="Nawigacja główna">` landmarks (breaking screen readers and Playwright `getByRole("navigation", { name: "Nawigacja główna" })` strict mode). Rejected in favor of a single responsive landmark styled across breakpoints.
4. **Runtime Google Fonts `<link>` CDN Stylesheet**:
   - *Pros*: Trivial markup.
   - *Cons*: Violates offline/isolated local execution and security/privacy goals (runtime external requests and potential CLS/FOUT). Rejected in favor of build-time self-hosted `next/font`.

## Consequences
- **Positive**:
  - Distinct, calm, editorial visual identity across all 11 routes in Light and Dark themes with authentic Polish `latin-ext` typography and perceptual OKLCH surface depth.
  - Zero regression to backend APIs, SQLite/LibSQL schema, wall-clock timers, `localStorage` draft recovery, Web Push, Service Worker non-caching security, or existing Vitest/Playwright selectors.
  - Eliminates all 38 `STRIPPED_FOCUS_OUTLINE` blockers and centralizes metadata hex constants in `src/components/ui/theme-constants.ts`.
  - Clean single-landmark responsive shell works naturally from `390x844` iPhone Safari to `1440x900` desktop with zero horizontal overflow.
- **Trade-offs & Risks**:
  - Single-DOM responsive `<nav>` requires careful CSS positioning (`fixed inset-x-0 bottom-0` on `< lg`, `lg:sticky lg:top-0 lg:h-[100dvh] lg:w-68` on desktop) and matching `pb-[calc(5.25rem+env(safe-area-inset-bottom))] lg:pb-0` clearance so sticky bars never overlap content.
  - `next/font/google` requires network access at compile time unless cached or swapped to `next/font/local` WOFF2 files; builds must be validated in CI/production.
  - Updating `manifest.ts` hexes requires lockstep updates in `sw-and-pwa.test.ts` and `e2e/auth-and-pwa.spec.ts` within Wave 1 (`S1`).
  - Parallel Wave 2 slices (`S4` and `S5`) touch `QuickSwapSheet.tsx` and `ExerciseIllustration.tsx` respectively across feature imports; prop contracts must remain frozen.
- **Compliance / Guardrails**:
  - Run `validate-design-contract.mjs --file docs/design/DESIGN.md` before `IMPLEMENTATION` and `audit-ui-craft.mjs --dir src --design-doc docs/design/DESIGN.md` before closing `S1` and `S8` (zero blockers).
  - Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, and `npm run test:e2e` (including new multi-viewport `390x844` / `768x1024` / `1440x900` Light/Dark/contrast/reduced-motion checks in `e2e/editorial-redesign.spec.ts`).
  - Verify `git diff --stat` confirms zero modifications to untouched layers (`src/db/**`, `drizzle/**`, `src/app/api/**`, `src/features/*/server/**`, `src/features/*/hooks/**`, `src/lib/**`, `public/sw.js`, `next.config.ts`).
