# Specification: Calm & Unconventional UI/UX Redesign for ForFit

- **Slug**: `calm-editorial-ui-redesign`
- **Track**: `feature`
- **Context**: `brownfield`
- **Status**: `Draft`
- **Date**: `2026-12-22`
- **UI Surface Assessment**: `Visual UI In Scope: true`

---

## 1. Problem Statement & Goal

While ForFit's domain model already rejects punitive fitness mechanics (offering recovery-aware weekly rhythms, guilt-free rescheduling, and 10–15 minute Rescue Sessions), its current visual presentation relies on generic utility patterns:
- **System-Font Uniformity**: Every screen uses an undifferentiated OS sans-serif stack (`-apple-system, BlinkMacSystemFont, "SF Pro Text"...`) with uniform `font-semibold` weights and no editorial or expressive typographic hierarchy.
- **"Card-in-Card" Tailwind Boilerplate**: All 11 routes render inside an identical centered narrow column (`max-w-xl`), sandwiched between a 4-box top pill grid (`TopQuickNav`) and a 4–5-box bottom bar (`BottomTabBar`), where nearly every section repeats `rounded-3xl border bg-surface p-5 shadow-sm` wrapping `rounded-2xl border bg-canvas` sub-boxes and Lucide icons inside tinted square badges.
- **Unadapted Desktop & Tablet Spatiality**: Larger viewports (`768x1024`, `1440x900`) float the narrow mobile column in empty space rather than offering a composed editorial layout.
- **Generic Visual Primitives**: Flat sRGB hex tokens without perceptual OKLCH surface depth or tactile materiality, generic rounded progress bars, and basic stick-figure SVGs inside gray boxes (`ExerciseIllustration.tsx`).

**Goal**: Execute a comprehensive, art-directed visual and UX refactoring of ForFit that feels **unconventional and memorable** (*"nieszablonowo i interesująco"*), **calm and tasteful** (*"spokojna i zrobiona ze smakiem"*), and unmistakably distinct from both neon-aggressive gym trackers and generic SaaS/Tailwind card templates — backed by a durable `docs/design/DESIGN.md` (v2) contract and stakeholder-approved interactive design prototypes prior to production code implementation, while preserving **100% of existing Polish (`pl-PL`) domain functionality, API/DB contracts, iOS standalone PWA ergonomics, and automated test guarantees**.

---

## 2. Scope Boundaries

### In Scope
1. **Durable Art-Directed Design System (`docs/design/DESIGN.md` v2)**:
   - Establish an Art Direction First `docs/design/DESIGN.md` defining ForFit's bespoke aesthetic world, anti-cliché visual signature, spatial rhythm, expressive typography pairing (with full Polish `latin-ext` diacritic support via self-hosted `next/font`), perceptually uniform OKLCH Light & Dark color/surface physics, tactile materiality, motion choreography (`prefers-reduced-motion` safe), and Polish microcopy tone.
2. **Design Examples & Interactive Prototypes Before Coding**:
   - Calibrate visual direction via Style Tiles / visual explorations and interactive HTML5 UI prototypes across ForFit's core surfaces for explicit stakeholder approval at the human gate before `IMPLEMENTATION`.
3. **Global Token, Typography & Responsive App Shell Refactor**:
   - Upgrade `src/app/globals.css` (`@theme` semantic tokens, OKLCH Light & Dark palettes synced via `data-theme="light" | "dark"`, tactile surface treatments, focus-visible rings, and numeric `tabular-nums` discipline) and `src/app/layout.tsx` (`next/font` self-hosted font variables, aligned `viewport.themeColor`, `manifest.ts`, `icon.tsx`, and `apple-icon.tsx`).
   - Redesign `src/app/(app)/layout.tsx`, `TopQuickNav.tsx`, `BottomTabBar.tsx`, and `IosInstallBanner.tsx` to eliminate the double-boxed utility header clutter: deliver a thumb-ergonomic mobile PWA shell on `390x844` (preserving safe-area insets) and an intentional, asymmetric/editorial multi-zone composition on `768x1024` and `1440x900` viewports.
4. **Full Visual & Spatial Refactor Across All 11 User-Facing Routes**:
   - Refactor layout composition, typographic hierarchy, interactive states, empty/status/alert feedback, and bespoke visual craft across Auth (`/login`, `/register`), Today (`/`), Workout Studio & Rest Timer & Quick Swap (`/trening`), Rescue Sessions (`/ratunkowe`), Exercise Library (`/cwiczenia`), Weekly Schedule (`/plan`), Progress & Metrics (`/postepy`), Rhythm & Badges (`/rytm`), Nutrition & Hydration (`/zywienie`), and Settings (`/ustawienia`).
5. **Bespoke Visual & Data Primitives Elevation**:
   - Elevate `ExerciseIllustration.tsx` (all 21 seeded `svgPoseKey` poses + default fallback) from basic stick-figures in gray boxes into cohesive, art-directed botanical/architectural movement figures matching `DESIGN.md`.
   - Elevate `TrendSvgChart.tsx`, `RestTimerBar.tsx`, and `QuickSwapSheet.tsx` into signature tactile instruments (editorial chart typography/gridlines, calm physical timer dial/bar presence, and refined bottom-sheet/dialog choreography).

### Out of Scope (Non-Goals)
- Modifying database tables, columns, or Drizzle migrations (`src/db/schema.ts`, `drizzle/*`) — `userSettings.theme` (`"light" | "dark"`) already persists theme preference.
- Changing existing `/api/**` `GET`/`POST`/`PUT`/`PATCH` Route Handler URLs, status codes, or Zod request/response schemas (with the single stakeholder-approved UX addition of `DELETE /api/nutrition` to undo/delete a single user-owned hydration or nutrition entry — see `AC-12`).
- Changing core domain math or persistence rules (Epley `e1RM`, 7-day rolling body trend math, wall-clock `Date.now()` timer reconciliation math, `localStorage` draft/timer schema keys, recovery-aware streak evaluation, or VAPID Web Push eligibility rules).
- Native iOS wrapper (Swift/Capacitor), social features, barcode/food databases, or wearable hardware integrations.
- Introducing runtime third-party CDN scripts or runtime external font fetches that weaken offline/isolated local execution or security headers.

---

### Brownfield Reconnaissance

#### Module Dependency Map

| Layer | Files / Modules | Upstream Callers | Downstream Dependencies |
| :--- | :--- | :--- | :--- |
| **Root & Theme Foundation** | `src/app/globals.css`, `src/app/layout.tsx`, `src/app/manifest.ts`, `src/app/icon.tsx`, `src/app/apple-icon.tsx` | Next.js App Router, Browser / iOS Home Screen PWA | `getSessionUser`, `userSettings.theme` (`drizzle-orm`), `next/font` |
| **Authenticated App Shell** | `src/app/(app)/layout.tsx`, `src/components/nav/{TopQuickNav,BottomTabBar,IosInstallBanner,SwAndThemeSync}.tsx` | All 9 authenticated routes under `src/app/(app)/**` | `getSessionUser`, `getUserSettings`, `localStorage["forfit.iosInstallDismissed"]`, `/sw.js` |
| **Auth Views** | `src/app/(auth)/{login,register}/page.tsx`, `src/features/auth/components/AuthFormCard.tsx` | Unauthenticated visitors & `/login` redirects | `POST /api/auth/{login,register,demo}` |
| **Today Surface** | `src/app/(app)/page.tsx`, `src/features/today/components/TodayClient.tsx` | `/` route | `getTodayDashboard`, `POST /api/schedule/reschedule`, `POST /api/nutrition` |
| **Workout Studio & Timer** | `src/app/(app)/trening/page.tsx`, `src/features/workouts/components/{WorkoutLoggerClient,RestTimerBar}.tsx` | `/trening` route | `useWorkoutDraft`, `useWallClockTimer`, `QuickSwapSheet`, `ExerciseIllustration`, `/api/workouts/{sessions,templates,previous}` |
| **Rescue Interval Player** | `src/app/(app)/ratunkowe/page.tsx`, `src/features/rescue/components/RescueClient.tsx` | `/ratunkowe` route (and `?slug=` deep links from `/`) | `useRescueIntervalPlayer`, `ExerciseIllustration`, `formatMmSs`, `POST /api/rescue/complete` |
| **Exercise Library & Swap** | `src/app/(app)/cwiczenia/page.tsx`, `src/features/exercises/components/{ExerciseLibraryClient,ExerciseIllustration,QuickSwapSheet}.tsx` | `/cwiczenia`, `/trening`, `/ratunkowe` | `GET /api/exercises/swap`, `isSafeVideoUrl`, ` contracts.ts` Polish enum label maps |
| **Weekly Schedule & Push** | `src/app/(app)/plan/page.tsx`, `src/features/schedule/components/ScheduleClient.tsx` | `/plan` route | `PUT /api/schedule`, `POST /api/schedule/reschedule`, `/api/push/{subscribe,test}`, `PATCH /api/settings` |
| **Progress & Body Metrics** | `src/app/(app)/postepy/page.tsx`, `src/features/progress/components/{ProgressClient,TrendSvgChart}.tsx` | `/postepy` route | `GET /api/progress`, `GET/POST /api/metrics`, `DELETE /api/metrics/[id]` |
| **Rhythm & Gamification** | `src/app/(app)/rytm/page.tsx`, `src/features/gamification/components/GamificationClient.tsx` | `/rytm` route | `GET /api/gamification` |
| **Nutrition & Hydration** | `src/app/(app)/zywienie/page.tsx`, `src/features/nutrition/components/NutritionClient.tsx` | `/zywienie` route | `POST /api/nutrition` |
| **Settings Studio** | `src/app/(app)/ustawienia/page.tsx`, `src/features/settings/components/SettingsClient.tsx` | `/ustawienia` route | `PATCH /api/settings`, `POST /api/auth/logout`, `document.documentElement.dataset.theme` |

#### Blast Radius
- **Directly Modified Layers**: `docs/design/DESIGN.md` (new), `src/app/globals.css`, `src/app/layout.tsx`, `src/app/manifest.ts`, `src/app/icon.tsx`, `src/app/apple-icon.tsx`, `src/app/(auth)/**`, `src/app/(app)/layout.tsx`, `src/components/nav/**`, and all UI presentation components under `src/features/*/components/*.tsx` (plus optional shared UI layout/typography primitives under `src/components/ui/`).
- **Synchronized Test Files (Only Where Palette Hexes Are Hardcoded)**: `src/features/today/__tests__/sw-and-pwa.test.ts` and `e2e/auth-and-pwa.spec.ts` currently assert exact hex strings `background_color: "#F7F6F2"` and `theme_color: "#4A7C6F"` on `manifest.webmanifest`. If `DESIGN.md` establishes new canonical Light canvas / primary theme hex values in `manifest.ts`, those manifest color assertions must be updated in lockstep with `DESIGN.md`.
- **Untouched Layers**: `src/db/**`, `drizzle/**`, `src/app/api/**`, `src/features/*/server/**`, `src/features/*/hooks/**`, `src/lib/**`, `public/sw.js`, and `next.config.ts` security headers.

#### Existing Contracts & Protected Invariants
1. **100% Polish (`pl-PL`) End-User Copy & Diacritics**: Every visible label, heading, cue, empty state, validation alert, status message, and aria-label must remain in natural, calm Polish with proper Polish glyphs (`ą, ć, ę, ł, ń, ó, ś, ź, ż`).
2. **Strict iOS Safari & Automated Mobile Ergonomics (`e2e/helpers.ts` -> `assertMobileErgonomics` + Vitest UI assertions)**:
   - **Zero Horizontal Overflow**: `document.documentElement.scrollWidth - document.documentElement.clientWidth <= 0` on every route at `390x844` (and `768x1024`, `1440x900`).
   - **`>= 16px` Form Controls**: Every visible `input`, `select`, and `textarea` must compute `font-size >= 16px` (`>= 15.9px` in Chromium) AND include `text-base` in `className` (asserted in Vitest unit tests) with preserved `inputMode="decimal"` / `"numeric"` attributes.
   - **`>= 44px` Interactive Hit Targets**: Every visible `button` AND `a` element on the page (including secondary/inline links!) must render with bounding-box height `>= 44px` (`>= 43.5px` in `assertMobileErgonomics`) AND include `min-h-11` (or larger, e.g., `min-h-12`) in `className` where asserted by Vitest component tests.
   - **Tabular Figures**: Numeric timers, weights, reps, dates, streak counters, PR metrics, hydration readouts, and tables must preserve the `tabular-nums` class (`font-variant-numeric: tabular-nums`).
   - **Viewport & Safe Areas**: `min-h-[100dvh]` layouts and `env(safe-area-inset-top)` / `env(safe-area-inset-bottom)` clearance so Dynamic Island and iPhone Home Indicator never clip sticky bars or bottom sheets.
3. **Preserved Accessible Landmarks, Roles, Element IDs & Copy Hooks**:
   - Shell & PWA: `<nav aria-label="Nawigacja główna">` (`"Dziś"`, `"Trening"`, `"Plan"`, `"Postępy"`, conditional `"Żywienie"`), `<nav aria-label="Szybkie skróty">` (`"Ratunkowe"`, `"Ćwiczenia"`, `"Rytm"`, `"Ustawienia"`), iOS banner heading `"Dodaj do ekranu początkowego na iPhone"` + dismiss button `aria-label="Zamknij wskazówkę instalacji"` + `localStorage["forfit.iosInstallDismissed"] = "1"`.
   - Auth: `#auth-display-name` (`Imię lub pseudonim`), `#auth-email` (`Adres e-mail`), `#auth-password` (`Hasło`), submit `"Zaloguj się"` / `"Utwórz konto"`, demo button `"Wypróbuj konto Demo"`, `role="alert"`.
   - Today: `<h1>` greeting containing user `displayName`, Rescue prompt `"Brak czasu lub energii? Sesja ratunkowa (10–15 min)"` + link `aria-label="Uruchom sesję ratunkową"`, `"Przesuń trening"`, conditional `"Nawodnienie i białko"` + `"+250 ml"` / `"+500 ml"` (omitted completely when `nutritionEnabled === false`).
   - Workout Studio: `"Rozpocznij pusty trening"`, `"Rozpocznij trening: <tpl.namePl>"`, `#active-workout-title` (`Nazwa treningu`), `"Dodaj ćwiczenie do treningu"`, `"Szukaj ćwiczenia do dodania"`, set input `aria-label`s (`"Ciężar w kg, seria X, <namePl>"`, `"Powtórzenia, seria X, <namePl>"`, `"Czas w sekundach, seria X, <namePl>"`, `"Dystans w metrach, seria X, <namePl>"`), set completion button `aria-label="Oznacz serię X jako ukończoną, <namePl>"`, Quick Swap button `aria-label="Maszyna zajęta? Zamień ćwiczenie <namePl>"`, Quick Swap `role="dialog"` (`Maszyna zajęta? Wybierz zamiennik`), `<section aria-label="Timer przerwy między seriami">` (`"Przerwa trwa"`, `"-15s"`, `"+15s"`, `"60 s"`, `"90 s"`, `"120 s"`, `aria-label="Dodaj 15 sekund przerwy"`), `"Porzuć trening"`, `"Zakończ trening"`, `"Ostatnie ukończone sesje"`.
   - Rescue & Exercises: `"Sesje ratunkowe"`, region `Wybrana sesja: <titlePl>`, `"Rozpocznij sesję ratunkową"`, `"Krok X z Y"`, `"Pomiń krok"`, `"Zakończ i zalicz rytm"`, `"Brawo! Sesja ratunkowa zaliczona"`, `"Zobacz Twój rytm"`; `"Baza ćwiczeń"`, searchbox `"Szukaj ćwiczenia"`, muscle/equipment filter buttons (`"Wszystkie"`, `"Cały sprzęt"`, Polish enum labels), `ExerciseIllustration` `svg[role="img"][aria-label="Ilustracja techniki: <titlePl>"]` for all 21 `svgPoseKey`s + fallback, `isSafeVideoUrl` XSS protection.
   - Schedule, Progress, Rhythm, Nutrition & Settings: `"Plan tygodnia"`, Mon–Sun day labels, `role="group"` `Typ dnia dla <Day>`, `"Przesuń trening"`, `<Day> (<DayType>)`, `"Zapisz plan tygodnia"`, `"Włącz łagodne przypomnienia"`; `"Postępy i pomiary"`, `"Wybierz ćwiczenie"`, `TrendSvgChart` `svg[role="img"]` with descriptive `aria-label`, `#metric-weight` (`Masa ciała (kg)`), `#metric-waist` (`Talia (cm)`), `"Zapisz pomiar"`, `aria-label="Usuń pomiar z dnia <YYYY-MM-DD>"`; `"Twój rytm i odznaki"`, regions `"Rytm tego tygodnia"` & `"Spokojne odznaki"`, `aria-label="Odśwież rytm"`; `"Żywienie i nawodnienie"` enabled/disabled states; `"Ustawienia"` Light (`Jasny`) & Dark (`Ciemny`) theme buttons updating `document.documentElement.dataset.theme` + `PATCH /api/settings`, weekly target buttons `"1".."6"`, switches `"Moduł żywienia i nawodnienia"` & `"Przypomnienia o treningu"`, `"Cel wody (ml)"`, `"Cel białka (g)"`, `"Zapisz ustawienia"`, `"Wyloguj się"`.

#### Characterization Test Plan
The codebase already contains comprehensive characterization coverage across **9 Vitest UI test suites** (`auth-ui`, `today-and-nav-ui`, `sw-and-pwa`, `workouts-ui`, `rescue-ui`, `exercises-ui`, `schedule-ui`, `progress-ui`, `gamification-ui`, `nutrition-ui`, `settings-ui`) and **4 Playwright E2E suites** (`auth-and-pwa`, `workout-swap-timer`, `rescue-schedule-progress`, `nutrition-and-isolation`).
- **Pre-Refactor Baseline**: Run `npm test` and `npm run typecheck` before modifying UI slices to confirm a 100% green characterization baseline.
- **New Visual & Accessibility Verification**: Add automated verification for Light/Dark theme token parity, responsive desktop (`1440x900`) + mobile (`390x844`) zero-overflow geometry, and WCAG 2.1 AA contrast compliance across redesigned views.

---

### UI Surface Assessment
- **Visual UI In Scope**: `true`
- **Candidate UI Modules (`requiredModules` candidates covering all 11 routes)**:
  1. `auth-welcome` (**Calm Editorial Entry & Onboarding** — covers `/login`, `/register`, `AuthFormCard.tsx`)
  2. `app-shell-and-today` (**Responsive App Shell & "Dzisiaj" Daily Journal** — covers `(app)/layout.tsx`, `TopQuickNav.tsx`, `BottomTabBar.tsx`, `IosInstallBanner.tsx`, `/`, `TodayClient.tsx`)
  3. `active-workout-and-swap` (**Active Workout Studio, Tactile Wall-Clock Rest Timer & 1-Tap Quick Swap** — covers `/trening`, `WorkoutLoggerClient.tsx`, `RestTimerBar.tsx`, `QuickSwapSheet.tsx`)
  4. `rescue-and-exercises` (**Guided Rescue Interval Player & Exercise Atelier** — covers `/ratunkowe`, `RescueClient.tsx`, `/cwiczenia`, `ExerciseLibraryClient.tsx`, `ExerciseIllustration.tsx`)
  5. `weekly-plan-and-rhythm` (**Weekly Schedule Balance, Guilt-Free Reschedule & Recovery-Aware Rhythm** — covers `/plan`, `ScheduleClient.tsx`, `/rytm`, `GamificationClient.tsx`)
  6. `progress-nutrition-and-settings` (**Editorial Progress Charts, Calm Hydration/Nutrition & Appearance Settings** — covers `/postepy`, `ProgressClient.tsx`, `TrendSvgChart.tsx`, `/zywienie`, `NutritionClient.tsx`, `/ustawienia`, `SettingsClient.tsx`)

---

## 3. Actors, Permissions & Security Boundaries

No actor or permission boundaries change during this redesign. Existing security invariants remain strictly enforced:
- **Unauthenticated Visitor**: Can view redesigned `/login` and `/register`, trigger 1-tap Demo login, and fetch `/manifest.webmanifest` and icons. All protected routes under `(app)` redirect to `/login`; protected `/api/**` endpoints return `401`.
- **Authenticated / Demo User**: Interacts with own workouts, templates, rescue routines, weekly schedule, progress metrics, rhythm/badges, nutrition logs, and settings (`theme: "light" | "dark"`). Every data read/mutation remains isolated by `session.userId`.
- **Client-Side Security & CSP Hygiene**:
  - `ExerciseLibraryClient` must continue filtering `videoUrl` through `isSafeVideoUrl` (`http://` or `https://` only, blocking `javascript:` / `data:` URIs).
  - Fonts and visual/SVG assets must be self-hosted (`next/font` or local static/inline SVG assets) with zero untrusted external scripts, preserving `next.config.ts` security headers and `public/sw.js` origin guards.

---

## 4. User Journeys / Functional Flows

1. **Design Approval Gate Journey (Stakeholder Pre-Implementation Review)**:
   - Stakeholder reviews calibrated visual directions / Style Tiles and interactive HTML5 prototypes for ForFit's candidate UI modules (`390x844` mobile & `1440x900` desktop, Light & Dark modes) before any production React code is refactored.
2. **Calm Editorial Entry (`/login`, `/register`) -> Daily Movement Journal (`/`)**:
   - Visitor lands on an unconventional, tranquil editorial welcome screen (distinct from standard centered SaaS login boxes), signs in or taps **"Wypróbuj konto Demo"**, and enters **"Dzisiaj"** (`/`).
   - Instead of a stack of identical white bordered boxes, **"Dzisiaj"** reads like a composed daily movement journal: expressive Polish date & greeting typography, clear primary focus for today's training or rest day (with inline guilt-free **"Przesuń trening"**), an inviting tactile **"Sesja ratunkowa (10–15 min)"** block for low-energy days, a quiet 7-day weekly rhythm strip, and (when enabled) effortless `+250 ml` / `+500 ml` hydration tracking.
3. **Focused Active Workout Studio, Tactile Timer & 1-Tap Swap (`/trening`)**:
   - Starting a template or empty workout transitions `/trening` into a calm, distraction-free logging studio.
   - Numeric weight/reps/time/distance inputs remain crisp (`>= 16px`, `tabular-nums`, `inputMode="decimal" | "numeric"`) alongside previous-session reference cues and refined movement illustrations.
   - Completing a set activates the redesigned wall-clock `RestTimerBar` with tactile `+15s` / `-15s` / preset controls; tapping **"Maszyna zajęta? Zamień"** opens an elevated `QuickSwapSheet` drawer/modal that swaps the exercise in 1 tap without losing entered sets.
4. **Guided 10–15 Min Rescue Session (`/ratunkowe`) & Exercise Atelier (`/cwiczenia`)**:
   - Low-energy users launch `/ratunkowe?slug=...` into a serene, breathable interval player featuring large tabular countdown typography, bespoke `ExerciseIllustration` movement art, calm Polish breathing/posture cues, and 1-tap rhythm completion.
   - Browsing `/cwiczenia` offers an editorial movement index with tactile filter pills for muscle group and equipment.
5. **Responsive Desktop & Mobile Adaptation + Light/Dark Theme Continuity**:
   - On iPhone (`390x844`), navigation sits comfortably within thumb reach respecting safe-area insets without top-header clutter. On desktop (`1440x900`), the app shell adapts into an intentional multi-column/rail layout with generous negative space.
   - Switching between Light and Dark themes in `/ustawienia` immediately updates `document.documentElement.dataset.theme`, persists via `PATCH /api/settings`, and maintains full perceptual contrast and mood across every chart, illustration, and surface.

---

## 5. Acceptance Criteria (Traceability Source)

- **AC-1 (Durable Art-Directed Design Contract & Approved Prototypes)**:
  - **Given** the `calm-editorial-ui-redesign` run completes `DESIGN_DISCOVERY` and `UI_PROTOTYPING`,
  - **When** inspecting `docs/design/DESIGN.md` and `.sdlc/runs/calm-editorial-ui-redesign/mockups/`,
  - **Then** `docs/design/DESIGN.md` defines an Art Direction First v2 contract (aesthetic world, anti-cliché rules, expressive Polish `latin-ext` typography scale, OKLCH Light & Dark token palettes, surface materiality, spatial rhythm, and motion rules), and interactive HTML prototypes exist for all required UI modules and have recorded stakeholder acceptance prior to `IMPLEMENTATION`.

- **AC-2 (Expressive Self-Hosted Polish Typography & Perceptual OKLCH Theme System)**:
  - **Given** the application renders any route in Light (`data-theme="light"`) or Dark (`data-theme="dark"`) mode,
  - **When** inspecting loaded fonts in `src/app/layout.tsx` and design tokens in `src/app/globals.css`,
  - **Then** expressive display/editorial and UI/numeric font families are self-hosted via `next/font` (including `latin-ext` Polish diacritics `ą, ć, ę, ł, ń, ó, ś, ź, ż` with zero runtime external font requests), semantic `@theme` tokens resolve distinct Light and Dark OKLCH/CSS variable palettes across canvas, elevated surfaces, borders, and accents, and all numeric timers, weights, reps, dates, and chart/metric values apply `tabular-nums`.

- **AC-3 (Responsive App Shell Refactor — Mobile Thumb Ergonomics & Desktop Spatial Composition)**:
  - **Given** an authenticated user views the app shell across `390x844` (mobile), `768x1024` (tablet), and `1440x900` (desktop) viewports,
  - **When** inspecting `<nav aria-label="Nawigacja główna">`, `<nav aria-label="Szybkie skróty">`, `IosInstallBanner`, and main content containers,
  - **Then** the layout exhibits zero horizontal overflow (`scrollWidth <= clientWidth`), eliminates the cramped double-grid mobile header feel while keeping all primary (`Dziś`, `Trening`, `Plan`, `Postępy`, conditional `Żywienie`) and secondary (`Ratunkowe`, `Ćwiczenia`, `Rytm`, `Ustawienia`) navigation landmarks accessible, adapts on `1440x900` desktop into an intentional multi-zone/rail spatial layout rather than floating an unadapted mobile column, and preserves `IosInstallBanner` non-standalone display and `localStorage["forfit.iosInstallDismissed"]` persistence.

- **AC-4 (Auth & Onboarding Redesign — `/login` & `/register`)**:
  - **Given** an unauthenticated visitor opens `/login` or `/register`,
  - **When** viewing the screen and submitting login, registration, invalid inputs, or 1-tap Demo login (`"Wypróbuj konto Demo"`),
  - **Then** the interface presents the redesigned editorial entry composition (replacing the generic centered SaaS card), preserves `#auth-display-name`, `#auth-email`, `#auth-password`, Polish validation `role="alert"` and field error messages, and successfully authenticates and redirects to `/`.

- **AC-5 ("Dzisiaj" Daily Journal Redesign & Conditional Nutrition Visibility — `/`)**:
  - **Given** an authenticated user views `/` (`TodayClient`) across training, recovery, and rest days with `nutritionEnabled` toggled `true` or `false`,
  - **When** inspecting the visual hierarchy and triggering inline `"Przesuń trening"`, Rescue Session launch (`aria-label="Uruchom sesję ratunkową"`), or `+250 ml` / `+500 ml` water quick-adds,
  - **Then** the view renders with distinct focal hierarchy (differentiating the primary daily focus, tactile Rescue invitation, 7-day rhythm strip, and templates list rather than uniform card boxes), executes inline rescheduling and hydration updates without regression, and completely hides all nutrition/hydration UI and the `"Żywienie"` nav item when `nutritionEnabled === false`.

- **AC-6 (Active Workout Studio, Tactile Rest Timer & 1-Tap Quick Swap — `/trening`)**:
  - **Given** an authenticated user opens `/trening` (`WorkoutLoggerClient`), starts a template or empty workout, logs sets across `STRENGTH`, `BODYWEIGHT`, `TIMED`, or `CARDIO` exercises, triggers `RestTimerBar`, and invokes `"Maszyna zajęta? Zamień"`,
  - **When** interacting with set fields, timer controls (`-15s`, `+15s`, `60 s`, `90 s`, `120 s`, pause/resume/reset), `QuickSwapSheet` (`role="dialog"`), page reload draft recovery, and `"Zakończ trening"`,
  - **Then** the active session renders as a calm, high-clarity logging studio matching `DESIGN.md`, preserves previous-performance prefill, wall-clock timer accuracy, in-place 1-tap exercise swap with zero lost sets, `localStorage` draft recovery, and atomic `POST /api/workouts/sessions` persistence.

- **AC-7 (Guided Rescue Interval Player & Bespoke Exercise Atelier — `/ratunkowe` & `/cwiczenia`)**:
  - **Given** an authenticated user browses `/cwiczenia` or runs a 10–15 minute routine on `/ratunkowe` (including `?slug=` deep links),
  - **When** filtering exercises by Polish search/muscle/equipment, inspecting `ExerciseIllustration`, or stepping through and completing a Rescue Session (`"Zakończ i zalicz rytm"`),
  - **Then** `ExerciseIllustration` renders cohesive, redesigned accessible SVG artwork (`role="img"`, `aria-label="Ilustracja techniki: <titlePl>"`, `prefers-reduced-motion` compliant) for all 21 seeded `svgPoseKey`s plus fallback, unsafe `videoUrl` schemes (`javascript:`, `data:`) remain blocked, and the Rescue player displays serene step-by-step countdowns and persists `RESCUE` completion cleanly.

- **AC-8 (Weekly Schedule Balance & Recovery-Aware Rhythm Redesign — `/plan` & `/rytm`)**:
  - **Given** an authenticated user opens `/plan` (`ScheduleClient`) or `/rytm` (`GamificationClient`),
  - **When** editing Mon–Sun `TRAINING` / `RECOVERY` / `REST` assignments, triggering 1-tap `"Przesuń trening"`, managing Web Push reminders, or inspecting weekly consistency (`"Rytm tego tygodnia"`), challenges, and `"Spokojne odznaki"`,
  - **Then** both views embody the redesigned editorial aesthetic and calm non-punitive Polish microcopy while preserving `PUT /api/schedule`, `POST /api/schedule/reschedule`, explicit-tap Web Push subscription/test flows, and recovery-aware badge/rhythm rendering.

- **AC-9 (Editorial Progress Charts, Body Metrics, Nutrition & Settings Studio — `/postepy`, `/zywienie`, `/ustawienia`)**:
  - **Given** an authenticated user inspects `/postepy` (`ProgressClient` + `TrendSvgChart`), `/zywienie` (`NutritionClient`), or `/ustawienia` (`SettingsClient`),
  - **When** switching exercises/metrics on SVG trend charts, logging or deleting body measurements, logging water/macros, or switching Light (`Jasny`) / Dark (`Ciemny`) themes and saving user settings,
  - **Then** `TrendSvgChart` renders redesigned accessible SVG data visualizations (`role="img"`, descriptive `aria-label`, theme-adaptive stroke/area/grid tokens) for both exercise PR/e1RM series and 7-day smoothed body trends, `/zywienie` supports both enabled logging and calm disabled guidance, and `/ustawienia` updates `document.documentElement.dataset.theme` immediately and persists all settings via `PATCH /api/settings`.

- **AC-10 (iOS Standalone PWA Ergonomics, WCAG 2.1 AA Contrast & Reduced Motion)**:
  - **Given** any of the 11 application routes is rendered in Light or Dark mode at `390x844` mobile and `1440x900` desktop viewports,
  - **When** running automated ergonomics, accessibility, and motion checks,
  - **Then** every visible `input`, `select`, and `textarea` computes `font-size >= 16px` (`text-base`), every visible `button` and `a` computes hit-target height `>= 44px` (`min-h-11`), text and interactive controls meet WCAG 2.1 AA contrast (`>= 4.5:1` normal text, `>= 3:1` large text and UI components) in both Light and Dark themes, `100dvh` + `env(safe-area-inset-*)` and `manifest.webmanifest` (`display: "standalone"`, `lang: "pl"`, PNG icons `192`/`512`/`180`) remain intact, and `prefers-reduced-motion: reduce` disables non-essential animations.

- **AC-11 (Security Boundary & Full Regression Suite Green)**:
  - **Given** the complete visual refactoring is integrated,
  - **When** running `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, and `npm run test:e2e`,
  - **Then** all commands exit with code `0`, multi-user isolation (`401` unauthenticated, `403`/`404` cross-user) and `next.config.ts` / `public/sw.js` security headers remain completely unbroken, and zero console errors or unhandled runtime exceptions occur across E2E journeys.

- **AC-12 (Nutrition & Hydration Entry Undo / Deletion — `DELETE /api/nutrition`)**:
  - **Given** an authenticated user has logged one or more hydration (`hydrationEntries`) or nutrition/protein (`nutritionEntries`) entries on `/zywienie` (or quick-added water on `/`),
  - **When** the user clicks **"Cofnij"** (undoing the latest entry) or **"Usuń"** on a specific entry in the daily log list, invoking `DELETE /api/nutrition` with `{ kind: "hydration" | "nutrition", id, logDate? }` validated by Zod,
  - **Then** the server deletes **only** the matching entry owned by `session.userId` (returning `404` for unknown or cross-user IDs and `401` for unauthenticated callers), returns the recomputed `DailyNutritionSummaryDto`, updates the cistern water level, protein bar, and daily totals immediately, disables **"Cofnij"** when no entries remain, and displays a calm Polish confirmation message.

---

## 6. Data, Migration & Non-Functional Requirements

- **Data / Schema Impact**: **None**. Zero database schema changes or Drizzle migrations required. Existing `userSettings.theme` (`"light" | "dark"`) and `localStorage` draft/timer keys remain 100% compatible.
- **Performance & Bundle Discipline**:
  - Self-host fonts via `next/font` (`display: "swap"`, `subsets: ["latin", "latin-ext"]`) to avoid render-blocking external CSS/font requests and Cumulative Layout Shift (CLS).
  - Keep charts (`TrendSvgChart`) and exercise artwork (`ExerciseIllustration`) as zero-dependency inline React/SVG components — do not add heavy third-party charting or animation bundles.
  - Use subtle CSS/SVG surface textures (e.g., lightweight noise/paper grain or soft OKLCH tonal layering) that maintain `60fps` scrolling on iPhone Safari without expensive large-radius continuous `backdrop-filter` repaints on scrolling lists.
- **Accessibility & Localization**:
  - WCAG 2.1 AA contrast verified across both Light and Dark themes.
  - Keyboard `focus-visible` outlines styled intentionally to match `DESIGN.md` tokens (never `outline: none` without a high-contrast visible focus ring).
  - 100% Polish (`pl-PL`) end-user copy across every screen and accessible label.
- **Observability & Security**:
  - Preserve existing structured server logging (`src/lib/logger.ts`), `/api/health` DB readiness check, strict `next.config.ts` response headers, and non-caching `public/sw.js` Service Worker behavior.

---

## 7. Open Questions

- **Blocking Functional Questions**: **None** — all functional behaviors, routes, Polish localization rules, and brownfield invariants are fully determined from the codebase and stakeholder brief.
- **Design Calibration Items (Handled at the Immediate `DESIGN_DISCOVERY` & `UI_PROTOTYPING` Human Gates)**:
  - Selection of the specific calm & unconventional aesthetic direction / Style Tile composition (e.g., *Tactile Editorial Movement Journal / Warm Botanical Atelier* vs *Nordic Architectural Kinesthetic Studio* vs *Wabi-Sabi Paper & Ink Logbook*) and stakeholder approval of interactive HTML design prototypes before implementation begins.
