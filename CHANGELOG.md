# Changelog

All notable changes to ForFit will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.3.0] - 2026-12-26

### Added
- **Bilingual Polish & English (`pl-PL` default / `en`) Support**: Added slug-keyed i18n dictionaries under `src/lib/i18n/` (`config.ts`, `server.ts`, `client.tsx`, `format.ts`, `messages/`, and `catalog/`) covering all 9 authenticated routes, navigation shells, auth views, API error envelopes, and Web Push notifications (`dispatchScheduledReminders`, `sendTestPushNotification`).
- **System Catalog Translations**: Localized all 49 system exercises and cues, 4 rescue routines and steps, 6 badges, and weekly challenges in English while preserving user-authored free text (custom exercises, templates, notes) verbatim.
- **Locale Persistence & API**: Added additive migration `drizzle/0001_eminent_raider.sql` (`user_settings.locale` defaulting to `'pl'`), `POST /api/locale` for unauthenticated cookie persistence (`forfit_locale`, `SameSite=Lax`, `Path=/`, preserved across logout), and `PATCH /api/settings` locale updates.
- **Language Switchers & Docs**: Added `Polski` / `English` language switcher in Settings, discreet `PL / EN` toggle on `/login` & `/register`, `docs/specs/bilingual-i18n-and-mobile-nav.md`, and `docs/adr/0005-bilingual-i18n-and-mobile-nav.md`.
- **E2E & Unit Coverage**: Added `e2e/bilingual-i18n.spec.ts` and bilingual test suites covering catalog parity, locale API/cookie sync, auth/settings UI, nav accessibility, and push localization (37 Vitest files / 191 tests, 12 Playwright E2E tests).

### Changed
- **Compact Mobile Quick-Nav Settings Icon (`TopQuickNav`)**: Refactored `/ustawienia` in the mobile/tablet `< 1024px` quick-nav bar to an icon-only `>= 44x44px` (`min-h-11 min-w-11`) control with a localized accessible name (`sr-only`), preventing horizontal overflow down to `375x667` in both `pl` and `en`. Desktop `>= 1024px` sidebar keeps the icon + visible label.
- **Locale-Aware Formatting & Collation**: Updated date formatting, pluralization, search matching, and alphabetical sorting to follow the active locale (`pl-PL` / `en-GB`).
- **Repository Context (`AGENTS.md`)**: Documented the bilingual i18n policy and `forfit_locale` persistence rules.

### Security
- Enforced strict Zod `z.enum(["pl", "en"])` validation on `POST /api/locale`, `PATCH /api/settings`, and cookie parsing (`readLocaleCookieFromHeader`), failing closed to `"pl"` on malformed or unknown values.
- Verified `0` branch-introduced `CRITICAL` or `HIGH` defects in the independent SecOps audit (2 pre-existing upstream advisories in `drizzle-orm` and `zod` remain tracked as `MED-1`/`MED-2` baseline debt).

## [0.2.1] - 2026-12-25

### Added
- **Missing Mockup Exercises in System Catalog (`src/db/seed.ts`)**: Added `Pompka z pauzą przy podłożu` (`pompka-z-pauza`), `Przysiad ze sztangą na plecach` (`przysiad-ze-sztanga`), and `Wyciskanie hantli nad głowę stojąc` (`wyciskanie-hantli-nad-glowe-stojac`) to `SYSTEM_EXERCISES` (idempotently seeded on startup with full Polish cues and Quick Swap coverage).

### Fixed
- **Strict 1:1 Exercise Animation Mapping (`src/components/ui/exercise-media-manifest.ts`)**: Removed generic `svgPoseKey` fallback and fuzzy `nameKeywords` matching from `resolveExerciseMedia()` so each of the 8 produced HD Flow loops binds strictly 1:1 to its exact canonical exercise slug. Unmapped exercises (`Pompki klasyczne`, `Pompki w skłonie (Pike)`, `Wyciskanie hantli nad głowę siedząc`, machines, cables, etc.) now cleanly fall back to their Modulor SVG illustration until dedicated animations are produced.
- **Catalog Mapping Regression Guard (`src/components/ui/__tests__/theme-tokens.test.ts`)**: Added automated tests verifying all 8 animations match strictly 1:1 against `SYSTEM_EXERCISES` and unrelated exercises return `null`.

## [0.2.0] - 2026-12-24

### Added
- **Forma i Światło Design System & Responsive Shell**: Added durable `docs/design/DESIGN.md` (v2.1.0), `docs/specs/calm-editorial-ui-redesign.md`, and `docs/adr/0004-editorial-design-system-and-responsive-shell.md`, self-hosted Polish `latin-ext` typography (`Cormorant Garamond`, `Plus Jakarta Sans`, `JetBrains Mono`), OKLCH Light (Travertine & Deep Cobalt) and Dark (Obsidian Basalt & Antique Brass) `--ui-*` tokens, editorial primitives (`src/components/ui/editorial-primitives.tsx`), and single-DOM responsive navigation (`TopQuickNav`, `BottomTabBar`, `IosInstallBanner`) across mobile (`390x844`), tablet (`768x1024`), and desktop (`1440x900`).
- **Nutrition & Hydration Undo/Delete (`AC-12`)**: Added `DELETE /api/nutrition` (`NutritionDeleteInputSchema` + `deleteNutritionOrHydrationEntry`) and inline `"Cofnij"` / `"Usuń"` controls in `NutritionClient` for removing hydration or nutrition log entries.
- **Bespoke Visual & Motion Media**: Added 28 local media assets under `public/assets/generated/` (20 architectural/keyframe `.jpg` images and 8 `.mp4` technique loops) via `src/components/ui/exercise-media-manifest.ts` and 21 Modulor exercise pose SVGs in `ExerciseIllustration`.
- **Multi-Viewport Visual & E2E Coverage**: Added `e2e/editorial-redesign.spec.ts` and `src/components/ui/__tests__/theme-tokens.test.ts` covering Light/Dark WCAG contrast, self-hosted font loading, mobile touch targets (`>= 44px`), `>= 16px` inputs, reduced-motion Cinema Lightbox behavior, and `AC-12` undo/delete.

### Changed
- **Editorial Auth & Daily Movement Journal**: Redesigned `/login` and `/register` (`AuthFormCard`) and the `"Dzisiaj"` view (`TodayClient`) with architectural monoliths, a 7-pillar weekly colonnade, and the stepped hydration cistern.
- **Active Workout Studio & Turrell Oculus Timer**: Redesigned `WorkoutLoggerClient`, `RestTimerBar` (Oculus aperture with dark basalt scrim and accessible `aria-live="polite"` status strip), and `QuickSwapSheet`, plus a `prefers-reduced-motion`-safe Cinema Lightbox modal.
- **Rescue Sanctuary, Exercises, Weekly Plan, Rhythm, Progress & Settings**: Redesigned `RescueClient`, `ExerciseLibraryClient`, `ScheduleClient`, `GamificationClient`, `ProgressClient` (`TrendSvgChart` with `>= 44px` HTML point selector chips), `NutritionClient` (Polish pluralization `formatEntryCountPl`), and `SettingsClient`.
- **PWA Manifest & Icons**: Updated `src/app/manifest.ts`, `src/app/icon.tsx`, and `src/app/apple-icon.tsx` to align with the Forma i Światło palette.

### Security
- Enforced server-side `requireSessionUser(req)` (`401`), strict `userId` ownership scoping (`404` on missing or cross-user records), and `NutritionDeleteInputSchema.id` `.max(128)` length validation (`400`) on `DELETE /api/nutrition`.
- Verified `0` `CRITICAL`, `0` `HIGH`, and `0` open `LOW` findings in the independent SecOps audit (`src/db/`, `drizzle/`, `public/sw.js`, `next.config.ts`, `src/lib/`, `src/features/*/hooks/`, and lockfiles remained unmodified).

## [0.1.0] - 2026-12-05

### Added
- **Foundation & Database**: Scaffolded Next.js 16 (App Router), React 19, TypeScript (`strict`, `noUncheckedIndexedAccess`), Tailwind CSS v4, and Drizzle ORM with `@libsql/client` supporting zero-Docker local SQLite (`file:./data/forfit.db`) and Turso LibSQL (`drizzle/0000_peaceful_steve_rogers.sql`), plus `GET /api/health` readiness check.
- **Polish Seed Catalog & Settings**: Added idempotent database seeding (`src/db/seed.ts`) with >= 36 Polish exercises across 5 equipment types, 1-tap demo user (`demo@forfit.app`), and user settings (`PATCH /api/settings`) supporting Warm Stone & Eucalyptus / Evening Moss themes and `targetSessionsPerWeek` (`1..6`).
- **Exercise Library & Quick Swap**: Added filterable Polish exercise catalog (`muscle`, `equipment`, `q`) with SVG pose illustrations and 1-tap Quick Swap (`"Maszyna zajęta? Zamień"`) matching `movementPattern` and `primaryMuscle` across alternative equipment while preserving logged sets.
- **Workout Logger & Wall-Clock Timer**: Added multi-modality workout tracking (`STRENGTH`, `BODYWEIGHT`, `TIMED`, `CARDIO`), previous performance prefill, atomic session logging (`POST /api/workouts/sessions`), per-user `localStorage` draft recovery, and wall-clock rest timers (`Date.now()`) with `visibilitychange` screen-lock reconciliation, Wake Lock, and Web Audio chime fallbacks.
- **Recovery-Aware Gamification**: Added rest-day-safe weekly rhythm tracking, same-week missed-day recovery, Polish badges, and weekly challenges evaluated automatically on workout, rescue, and swap completion.
- **Progress & Body Metrics**: Added exercise PR tracking, Epley `e1RM` progression, 7-day rolling smoothed body weight trends, and accessible SVG trend charts (`aria-label`, `tabular-nums`).
- **Flexible Schedule & Web Push**: Added Mon–Sun weekly planner (`TRAINING`/`RECOVERY`/`REST`) with atomic guilt-free `"Przesuń trening"` rescheduling (`POST /api/schedule/reschedule`), explicit Web Push opt-in, quiet hours (`22:00–07:30`), rest/completion suppression, and `POST /api/push/dispatch`.
- **Optional Nutrition & Hydration**: Added toggleable `nutritionEnabled` workflow with `+250/+500 ml` water quick-adds and protein/macro logging while hiding Today/navigation surfaces non-destructively when disabled.
- **Rescue Sessions**: Added 1-tap 10–15 minute `"Sesje ratunkowe"` with a guided wall-clock interval player persisting `sessionType: "RESCUE"` and suppressing duplicate reminders.
- **Today Dashboard & iOS Standalone PWA**: Added Today overview, conditional bottom tab bar (`min-h-11`), `100dvh` + `env(safe-area-inset-*)` layout, Web App Manifest, generated PNG/Apple icons (`180x180`), dismissible iOS install banner, and Service Worker (`public/sw.js`).

### Security
- Implemented self-contained `scrypt` password hashing (16-byte random salt + `crypto.timingSafeEqual` + dummy hash timing mitigation) and SHA-256 hashed 32-byte CSPRNG rolling 60-day sessions with `HttpOnly`, `SameSite=Lax`, and production `Secure` cookie attributes.
- Enforced server-side `requireSessionUser()` / `getSessionUser()` checks and strict `userId` ownership isolation across all protected API routes and `(app)` SSR pages.
- Protected `POST /api/push/dispatch` with constant-time `CRON_SECRET` Bearer authentication and validated `SafeVideoUrlSchema` (`http://`/`https://`) on both server and client.
- Hardened `next.config.ts` (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `poweredByHeader: false`) and ensured `public/sw.js` omits `fetch`/Cache API caching and validates `notificationclick` URLs against `self.location.origin`.
- Enforced SQLite `PRAGMA foreign_keys = ON`, `WAL` mode, `busy_timeout = 5000`, and `db.transaction(..., { behavior: "immediate" })` for multi-table writes.

### Tests
- Added 32 Vitest unit & integration test files covering 118 tests across domain math, Zod contracts, database seeding, service/API authorization, hooks, and UI components.
- Added 6 Playwright E2E tests (`e2e/`) targeting `iphone-chromium` (`390x844` touch viewport) covering auth/PWA shell, workout logging + quick swap + draft reload, rescue/schedule/progress, and nutrition toggle + user isolation.
