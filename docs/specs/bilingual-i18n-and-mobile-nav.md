# Specification: Bilingual i18n Support & Compact Mobile Settings Navigation

- **Slug**: `bilingual-i18n-and-mobile-nav`
- **Track**: `feature`
- **Context**: `brownfield`
- **Status**: `Ready for Architecture`
- **Date**: `2026-12-26`
- **UI Surface Assessment**: `Visual UI In Scope: true` (inheriting `docs/design/DESIGN.md` v2.1.0; HTML mockups skipped per stakeholder decision)

## 1. Problem Statement & Goal

### Problem Statement
1. **Single-language limitation**: ForFit currently hardcodes all user-facing copy, `<html lang="pl">`, date/collation formatting (`pl-PL`), server-generated greetings/challenges, API validation errors, Web Push reminders, and seeded domain content (exercises, rescue routines, badges) exclusively in Polish. Users who prefer English (`en`) have no way to switch languages.
2. **Mobile quick-navigation horizontal overflow**: In `src/components/nav/TopQuickNav.tsx`, the mobile quick-links bar (`<nav aria-label="Szybkie skróty">`) renders four icon+text links (`Ratunkowe`, `Ćwiczenia`, `Rytm`, `Ustawienia`) inside a single horizontal row (`flex-nowrap overflow-x-auto`). On a standard mobile viewport (`390×844`, `358px` usable width inside `px-4`), the four pills total ~`424px`, clipping `Ustawienia` off the right edge and forcing horizontal scrolling to reach Settings.

### Goal
1. Introduce **full bilingual support** for **Polish (`pl`, default)** and **English (`en`)**, controlled via an accessible, convenient language switcher in **Settings (`/ustawienia`)** and a discreet `PL / EN` toggle on **`/login` and `/register`**, persisted per user in `user_settings.locale` and mirrored in a preference cookie across logout/SSR without hydration mismatches or layout breakage.
2. Refactor the mobile `< 1024px` **Settings** trigger in `TopQuickNav` into a compact **icon-only control** (`>= 44×44px` hit target with localized `aria-label` / `sr-only` text) so all four quick-navigation links fit on a single mobile screen (`390×844`) with **zero horizontal scrolling** in both `pl` and `en`, while retaining the full icon + label treatment on desktop (`>= 1024px`).

## 2. Scope Boundaries

### In Scope
- **Language Switcher in Settings (`/ustawienia`)**: Convenient, immediate two-option toggle/segmented control (`Polski` / `English`, matching the existing `Forma i Światło` theme switcher pattern in `SettingsClient.tsx`), persisted via `PATCH /api/settings` to `user_settings.locale` (`"pl" | "en"`) and mirrored to the `forfit_locale` cookie.
- **Discreet Language Toggle on Auth Screens (`/login`, `/register`)**: Discreet `PL / EN` toggle (`>= 44px` hit target, `FOCUS_RING_CLASS`) on `AuthFormCard` that persists the chosen language in the `forfit_locale` cookie, immediately switches `/login` and `/register` copy, and carries the selected locale cleanly across logout and unauthenticated reloads.
- **SSR + CSR Locale Synchronization**:
  - Persist `locale` in `user_settings` (new column with default `"pl"` via Drizzle migration) and mirror to a lightweight non-sensitive preference cookie (`forfit_locale`, `SameSite=Lax`, `Path=/`) so SSR (`src/app/layout.tsx`) renders the accurate `<html lang="pl|en">` on both authenticated and unauthenticated routes without flash or hydration mismatch.
  - Sync `document.documentElement.lang` on client-side switches via `SwAndThemeSync`, Settings handler, and Auth toggle handler.
- **Full Bilingual Localization (UI Chrome + Seeded System Catalog)**:
  - Translate all navigation shells (`TopQuickNav`, `BottomTabBar`, `IosInstallBanner`), all 9 authenticated feature views (`/`, `/trening`, `/ratunkowe`, `/cwiczenia`, `/plan`, `/rytm`, `/postepy`, `/zywienie`, `/ustawienia`), and auth views (`/login`, `/register`).
  - Localize `Intl.DateTimeFormat`, `localeCompare`, and `toLocaleLowerCase` calls (`pl-PL` vs `en-US` / `en-GB`).
  - Localize server-generated copy: Today dashboard greetings/subtitles (`today-service.ts`), day names (`schedule/contracts.ts`), weekly challenge titles/descriptions (`gamification-service.ts`), and Web Push notification titles/bodies (`push-service.ts`).
  - Localize API error messages (`src/lib/api.ts`) and validation feedback according to active locale (preserving stable machine-readable `code` and `fieldErrors` keys).
  - Translate the complete **seeded system domain catalog** keyed by canonical `slug`: all **49 system exercises + technique cues**, all **4 rescue routines + step titles/cues**, all **6 badges** (title + description), and all **weekly challenges**. User-authored free text (custom exercise names, custom workout templates, workout/nutrition notes) remains as entered.
- **Compact Mobile Settings Icon (`TopQuickNav`)**:
  - On viewports `< 1024px` (`lg`), render the `/ustawienia` link as an icon-only `Settings` gear control (`min-h-11 min-w-11`, `>= 44×44px`, visible `3px` `--ui-focus-ring`, accessible localized `aria-label` + `sr-only` label) so all 4 quick-nav items (`Ratunkowe`/`Rescue`, `Ćwiczenia`/`Exercises`, `Rytm`/`Rhythm`, and Settings icon) fit inside `390px` width without horizontal overflow (`scrollWidth <= clientWidth`).
  - On desktop (`>= 1024px`), retain the full icon + text label in the cobalt monolith sidebar.
- **Documentation Update**: Update `AGENTS.md` Language Policy section to document bilingual `pl-PL` (default) + `en` end-user copy support.

### Out of Scope (Non-Goals)
- URL-prefixed locale routing (e.g. `/en/workouts`, `/pl/trening`). Existing canonical routes (`/`, `/trening`, `/ratunkowe`, `/cwiczenia`, `/plan`, `/rytm`, `/postepy`, `/zywienie`, `/ustawienia`, `/login`, `/register`) remain unchanged to preserve bookmarks, PWA `start_url`, push click URLs, and existing test links.
- Support for more than 2 languages or RTL scripts.
- Machine-translating user-authored free-text content (custom exercise names, custom workout template titles, workout/nutrition notes).
- Redesigning the overall `Forma i Światło` visual system (`docs/design/DESIGN.md` v2.1.0 tokens, typography, photography, and spatial paradigm are inherited intact).

### Brownfield Reconnaissance

#### Module Dependency Map
- **Root & App Shell**:
  - `src/app/layout.tsx` (SSR `<html lang="pl">`, `data-theme`, Google Fonts `Bricolage Grotesque`, `Plus Jakarta Sans`, `IBM Plex Mono` with `latin` + `latin-ext` subsets — already supports both Polish diacritics and English).
  - `src/app/(app)/layout.tsx` -> loads `getUserSettings(db, user.id)` -> renders `SwAndThemeSync`, `TopQuickNav`, `BottomTabBar`, `IosInstallBanner`.
  - `src/components/nav/TopQuickNav.tsx` -> defines `QUICK_LINKS` (including `/ustawienia`), renders mobile masthead + quick-nav strip and desktop monolith rail.
  - `src/components/nav/BottomTabBar.tsx` -> renders primary navigation (`Dziś`, `Trening`, `Plan`, `Postępy`, optional `Żywienie`).
- **Settings & Persistence**:
  - `src/db/schema.ts` -> `userSettings` table (10 columns currently; no `locale` column).
  - `drizzle/0000_peaceful_steve_rogers.sql` -> initial schema snapshot; new additive migration required via `npm run db:generate`.
  - `src/lib/contracts.ts` -> `UserSettingsValuesSchema`, `UpdateSettingsSchema`, `UserSettingsDto`, plus all Zod schemas with hardcoded Polish messages.
  - `src/features/settings/server/settings-service.ts` -> `getUserSettings`, `updateUserSettings`.
  - `src/app/api/settings/route.ts` -> `GET` / `PATCH /api/settings`.
  - `src/features/settings/components/SettingsClient.tsx` -> immediate theme switcher pattern (`handleThemeSwitch` -> optimistic DOM update + `PATCH /api/settings` + `router.refresh()`).
- **Feature Modules & Domain Services**:
  - `src/features/today/` (`TodayClient.tsx`, `today-service.ts` with `buildGreetingPl` / `buildSubtitlePl`)
  - `src/features/workouts/` (`WorkoutLoggerClient.tsx`, `RestTimerBar.tsx`, `workouts-service.ts`)
  - `src/features/exercises/` (`ExerciseLibraryClient.tsx`, `QuickSwapSheet.tsx`, `ExerciseIllustration.tsx`, `exercises-service.ts`)
  - `src/features/rescue/` (`RescueClient.tsx`, `rescue-service.ts`)
  - `src/features/schedule/` (`ScheduleClient.tsx`, `schedule-service.ts`, `push-service.ts`, `DAY_NAMES_PL`)
  - `src/features/gamification/` (`GamificationClient.tsx`, `gamification-service.ts` with `DAY_LABELS_PL`, `formatSessionsDescriptionPl`, `weeklyChallenges`)
  - `src/features/progress/` (`ProgressClient.tsx`, `TrendSvgChart.tsx`, `progress-service.ts`)
  - `src/features/nutrition/` (`NutritionClient.tsx`, `nutrition-service.ts`)
  - `src/features/auth/` (`AuthFormCard.tsx`, `auth-service.ts`)
- **Seed & PWA**:
  - `src/db/seed.ts` -> 49 `SYSTEM_EXERCISES`, 4 `RESCUE_ROUTINES`, 6 `BADGES`, plus demo/default templates.
  - `public/sw.js` -> fallback push notification `DEFAULT_TITLE` / `DEFAULT_BODY`.
  - `src/app/manifest.ts` -> static PWA manifest (`lang: "pl"`).

#### Blast Radius
| Layer | Affected Files / Entities | Impact Summary |
| :--- | :--- | :--- |
| **Database & Migrations** | `src/db/schema.ts`, `drizzle/0001_*.sql`, `src/db/seed.ts` | Add `locale` column (`text`, default `"pl"`) to `user_settings`. Optionally add localized system catalog lookup (code-level dictionary keyed by canonical `slug`, avoiding breaking existing `*Pl` DB columns). |
| **Shared Contracts & API** | `src/lib/contracts.ts`, `src/lib/api.ts`, `src/app/api/settings/route.ts`, `src/features/*/contracts.ts` | Add `LocaleSchema = z.enum(["pl", "en"])`, include `locale` in `UserSettingsDto` / `UpdateSettingsSchema`, localize API error & Zod validation messages per request locale. |
| **App Shell & Navigation** | `src/app/layout.tsx`, `src/app/(app)/layout.tsx`, `TopQuickNav.tsx`, `BottomTabBar.tsx`, `SwAndThemeSync.tsx`, `IosInstallBanner.tsx` | Dynamic `<html lang>`, locale provider/context, icon-only `/ustawienia` on `< 1024px` in `TopQuickNav`, localized nav labels & `aria-label`s. |
| **Feature UI (11 pages)** | All `src/features/*/components/*.tsx` and `src/app/**/page.tsx` | Replace hardcoded Polish UI strings and `pl-PL` `Intl.DateTimeFormat` / `localeCompare` calls with locale-aware dictionary & formatters. |
| **Server Copy & Push** | `today-service.ts`, `gamification-service.ts`, `schedule-service.ts`, `push-service.ts` | Localize greetings, subtitles, day names, weekly challenges, and Web Push notification payloads using `userSettings.locale`. |
| **Tests & Docs** | `src/features/*/__tests__/*`, `e2e/*.spec.ts`, `AGENTS.md` | Keep default `"pl"` so existing tests remain green; add unit/integration/E2E coverage for `en` switching, persistence, and mobile nav non-overflow. |

#### Existing Contracts & Invariants
1. **Default Locale Backward Compatibility**: Existing database rows, newly registered users, and tests that do not specify `locale` MUST default to `"pl"` so all existing Polish unit tests, E2E assertions (e.g., `e2e/editorial-redesign.spec.ts` landmark checks), and existing users experience zero regression.
2. **Existing DTO Field Stability**: Existing `*Pl` field names in API DTOs (e.g., `namePl`, `titlePl`, `dayLabelPl`) are consumed across tests and components; any refactor must preserve backward compatibility or update all internal callers and tests atomically.
3. **iOS PWA & Design System Invariants (`docs/design/DESIGN.md` & `AGENTS.md`)**:
   - `100dvh`, `env(safe-area-inset-*)`, `>= 44px` (`min-h-11`, `min-w-11`) hit targets on all buttons/links, `>= 16px` (`text-base`) inputs, `tabular-nums`, `3px` `--ui-focus-ring`, `prefers-reduced-motion: reduce`.
   - Single `<nav>` landmark for primary nav and single `<nav>` landmark for quick nav in the DOM (verified by `e2e/editorial-redesign.spec.ts`).
   - Zero external runtime font requests (`fonts.googleapis.com` / `fonts.gstatic.com` forbidden in production).
   - Service Worker (`public/sw.js`) must continue to never cache `/api/**` or authenticated HTML and must validate `notificationclick` URLs against `self.location.origin`.
4. **Drizzle / SQLite Rules**: `PRAGMA foreign_keys = ON;`, `db.transaction(..., { behavior: "immediate" })` for multi-table writes, never project `passwordHash` or `tokenHash`, never hand-edit generated Drizzle snapshots.

#### Characterization Test Plan
Before refactoring `TopQuickNav` and `SettingsClient`:
1. Add a characterization test for `TopQuickNav` verifying its current 4 quick links (`/ratunkowe`, `/cwiczenia`, `/rytm`, `/ustawienia`), active `aria-current="page"` state, `min-h-11` hit targets, and single `<nav>` landmark behavior.
2. Verify existing test suites (`npm test`, `npm run typecheck`, `npm run lint`) pass as baseline before any code edits.

### UI Surface Assessment
- **Visual UI In Scope**: `true` (fast-track inheritance of `docs/design/DESIGN.md` v2.1.0; HTML mockups skipped per stakeholder confirmation)
- **Candidate UI Modules**:
  - `mobile-quick-nav` (`TopQuickNav Mobile Compact Settings Icon & Desktop Rail`)
  - `settings-language-switcher` (`Settings Language Switcher Section in /ustawienia`)
  - `auth-language-toggle` (`Discreet PL / EN Toggle on /login & /register`)

## 3. Actors, Permissions & Security Boundaries
- **Authenticated User**: Can read and update their own `locale` preference via `GET` / `PATCH /api/settings` (scoped strictly to `session.userId`). Cannot read or modify another user's locale.
- **Unauthenticated Visitor (`/login`, `/register`)**: Receives default `"pl"` or the value from a validated non-sensitive `forfit_locale` cookie (`"pl" | "en"` only; any invalid cookie value safely falls back to `"pl"`).
- **Security Constraints**:
  - Strictly validate `locale` against `z.enum(["pl", "en"])` on API inputs and cookie reads to prevent injection or arbitrary attribute values in `<html lang={locale}>`.
  - No `dangerouslySetInnerHTML` or unescaped HTML interpolation in translation strings; use React JSX / safe parameterized interpolation only.
  - Setting `forfit_locale` cookie uses `SameSite=Lax`, `Path=/`, and `Secure` in production (not `HttpOnly` only if client needs read, or `HttpOnly: false` with strict enum validation since it stores non-sensitive UI language `"pl" | "en"`).

## 4. User Journeys / Functional Flows

1. **Primary Flow — Switching Language in Settings**:
   - User navigates to `/ustawienia` (on mobile, by tapping the compact Settings gear icon in the top quick-nav row without scrolling horizontally).
   - User sees a dedicated **Language / Język** section with a convenient two-option toggle (`Polski` / `English`), styled consistently with the existing Theme polarity cards in `SettingsClient`.
   - User clicks `English`.
   - App sends `PATCH /api/settings` with `{ "locale": "en" }`, updates `user_settings.locale` in SQLite/LibSQL, sets the `forfit_locale` cookie, updates `document.documentElement.lang = "en"`, and refreshes the view (`router.refresh()`).
   - All navigation items, headings, labels, dates, and content render immediately in English. Reloading the page or navigating to any other route (`/`, `/trening`, `/plan`, `/cwiczenia`, `/ratunkowe`, `/rytm`, `/postepy`, `/zywienie`) keeps English active with zero flash of Polish text.
2. **Primary Flow — Mobile Quick Navigation Without Overflow**:
   - User opens ForFit on a mobile viewport (`390×844`).
   - Top quick-nav bar displays `Ratunkowe`, `Ćwiczenia`, `Rytm`, and a compact `44×44px` **Settings gear icon** (`aria-label="Ustawienia"` in Polish / `"Settings"` in English).
   - All four items are fully visible simultaneously within the `390px` viewport without horizontal scrolling (`scrollWidth <= clientWidth`).
   - On desktop (`1440×900`), the Settings link in the left cobalt monolith sidebar continues to display both the gear icon and the full text label (`Ustawienia` / `Settings`).
3. **Edge & Error Flows**:
   - **Invalid locale payload**: `PATCH /api/settings` with `{ "locale": "de" }` returns `400 VALIDATION_ERROR` with localized validation error and leaves stored locale unchanged.
   - **Network failure during language switch**: Optimistic/pending state reverts cleanly to previous locale and shows a clear status error banner in the current locale without losing unsaved form inputs.
   - **Unauthenticated access to `/api/settings`**: Returns `401 UNAUTHORIZED`.
   - **Existing user rows before migration**: Existing rows automatically receive default `"pl"` via SQLite column `DEFAULT 'pl'`.

## 5. Acceptance Criteria (Traceability Source)

- **AC-1 (Happy Path — Settings Language Switcher & Persistence)**:
  Given an authenticated user with `locale = "pl"` on `/ustawienia`,
  When the user activates the `English` option in the Language switcher,
  Then `PATCH /api/settings` is called with `{ "locale": "en" }` returning `200`, `user_settings.locale` is persisted as `"en"`, `document.documentElement.lang` updates to `"en"`, and the Settings page plus navigation chrome immediately render in English and remain in English after a full page reload.
- **AC-2 (Happy Path — Switching Back to Polish)**:
  Given an authenticated user with `locale = "en"`,
  When the user switches back to `Polski` in `/ustawienia`,
  Then `user_settings.locale` is persisted as `"pl"`, `document.documentElement.lang` updates to `"pl"`, and all views return to Polish with proper diacritics (`ą, ć, ę, ł, ń, ó, ś, ź, ż`).
- **AC-3 (Happy Path — Cross-App UI & Locale Formatting Coverage)**:
  Given an authenticated user with `locale = "en"`,
  When the user navigates across `/`, `/trening`, `/ratunkowe`, `/cwiczenia`, `/plan`, `/rytm`, `/postepy`, `/zywienie`, and `/ustawienia`,
  Then all primary/quick navigation labels, page headers, buttons, form labels, empty/error states, date/weekday labels, and server-generated greetings render in English with zero missing translation keys or untranslated Polish UI chrome.
- **AC-4 (Happy Path — Full Seeded Domain Catalog Bilingualism & User Free-Text Preservation)**:
  Given an authenticated user with `locale = "en"`,
  When the user views `/cwiczenia` (exercise library & Quick Swap sheet), `/ratunkowe` (rescue routines & guided steps), and `/rytm` (badges & weekly challenges),
  Then all 49 system exercises and their technique cues, all 4 rescue routines and step titles/cues, all 6 badges, and all weekly challenges render in English (and search/sorting in `/cwiczenia` and `/trening` matches the localized exercise names), while any user-authored custom exercises, custom template names, or personal notes remain untouched as entered.
- **AC-5 (Happy Path — Auth Screens Discreet Toggle & Cookie Persistence Across Logout)**:
  Given an authenticated user with `locale = "en"` who logs out to `/login`,
  When `/login` or `/register` loads,
  Then the `forfit_locale=en` cookie preserves English on `/login` and `/register` (`<html lang="en">`), and clicking the discreet `PL / EN` toggle (`>= 44px` hit target) on `/login` or `/register` updates `forfit_locale`, updates `document.documentElement.lang`, and immediately switches the auth screen copy and validation errors between Polish and English.
- **AC-6 (Happy Path — Mobile Quick-Nav Icon-Only Settings & Zero Horizontal Scroll)**:
  Given an authenticated user viewing the app on a `390×844` mobile viewport in either `pl` or `en`,
  When the header quick-navigation bar renders,
  Then the `/ustawienia` link renders as an icon-only control with hit target `>= 44×44px` (`min-h-11 min-w-11`), accessible name (`"Ustawienia"` in `pl` / `"Settings"` in `en`), visible `3px` `:focus-visible` ring, and the quick-nav `<nav>` container has `scrollWidth <= clientWidth` (all 4 links fit on one screen with zero horizontal scrolling).
- **AC-7 (Happy Path — Desktop Sidebar Label Preserved)**:
  Given an authenticated user viewing the app on a `1440×900` desktop viewport in either `pl` or `en`,
  When the left cobalt monolith navigation rail renders,
  Then the `/ustawienia` link displays both the Settings icon and the visible text label (`"Ustawienia"` in `pl` / `"Settings"` in `en`), and exactly 1 primary `<nav>` and 1 quick `<nav>` landmark exist in the DOM.
- **AC-8 (Validation / Error — Invalid Locale Rejected)**:
  Given an authenticated user sending `PATCH /api/settings` with `{ "locale": "fr" }`,
  When the API processes the request,
  Then it responds with HTTP `400` and `{ ok: false, code: "VALIDATION_ERROR", fieldErrors: { locale: [...] } }`, and the user's persisted locale in `user_settings` remains unchanged.
- **AC-9 (AuthZ / Security Boundary — Unauthenticated & Cross-User Isolation)**:
  Given an unauthenticated request to `PATCH /api/settings` with `{ "locale": "en" }`,
  When the route handler executes,
  Then it returns HTTP `401` (`UNAUTHORIZED`). Furthermore, updating User A's locale never affects User B's `user_settings.locale`.
- **AC-10 (SSR & Hydration Integrity + Default Backward Compatibility)**:
  Given a newly registered or pre-existing user who has never changed language (and no `forfit_locale` cookie set),
  When they load `/`,
  Then `<html lang="pl">` is rendered on SSR, zero React hydration mismatch warnings or console errors occur, and all pre-existing Polish-default unit/integration/E2E expectations continue to pass.
- **AC-11 (Web Push & API Error Localization)**:
  Given an authenticated user with `locale = "en"` and an active push subscription,
  When `dispatchScheduledReminders` or `sendTestPushNotification` builds a reminder payload, or when a validated API endpoint returns an error,
  Then the notification `title`/`body` and API error `message`/`fieldErrors` are returned in English (and in Polish when `locale = "pl"`).

## 6. Data, Migration & Non-Functional Requirements

- **Data / Schema Impact**:
  - Add `locale: text("locale").$type<"pl" | "en">().notNull().default("pl")` to `user_settings` in `src/db/schema.ts`.
  - Generate an additive Drizzle SQL migration (`drizzle/0001_*.sql`) via `npm run db:generate` (`ALTER TABLE user_settings ADD locale text DEFAULT 'pl' NOT NULL;`). Zero destructive changes; backward-compatible with existing SQLite / Turso databases.
  - Seeded system content translations (49 system exercises + cues, 4 rescue routines + steps, 6 badges, and weekly challenges) are stored in a strongly typed translation map keyed by canonical `slug` (avoiding brittle DB column proliferation while keeping `seed.ts` idempotent and existing `*Pl` columns intact).
- **Performance / Reliability**:
  - Zero runtime external network fetches for translations or fonts; all dictionaries bundled statically.
  - Zero React hydration warnings between SSR and CSR (`<html lang>` and initial rendered text match on first byte).
  - Mobile quick-nav layout must incur zero CLS and zero horizontal overflow on `375×667` and `390×844` viewports in both languages.
- **Accessibility & iOS PWA Ergonomics**:
  - Mobile icon-only Settings link MUST have `min-h-11 min-w-11` (`>= 44×44px`), `aria-label` / `sr-only` text matching active locale, `aria-current="page"` when active, and `FOCUS_RING_CLASS` (`3px` `--ui-focus-ring`).
  - Language switcher buttons MUST have `min-h-11`, `aria-pressed`, and `>= 4.5:1` WCAG 2.1 AA contrast in both `light` (`Wapienny Dzień`) and `dark` (`Nocny Skyspace`) themes.
- **Observability**:
  - Structured server logs (`src/lib/logger.ts`) remain in English; never log sensitive fields or tokens.

## 7. Open Questions

None — all stakeholder decisions are resolved and locked:
1. **Supported Languages**: Polish (`pl`, default) and English (`en`).
2. **Domain Content Scope**: **Option A — Full Bilingual** (all UI chrome, dates, API errors, Web Push notifications, plus the complete seeded system catalog: 49 system exercises + cues, 4 rescue routines + steps, 6 badges, and weekly challenges; user-authored free text remains as typed).
3. **Unauthenticated Auth Screens (`/login`, `/register`)**: Persist selected language in the `forfit_locale` cookie across logout AND provide a discreet `PL / EN` toggle on `/login` and `/register` in addition to the Settings language switcher in `/ustawienia`.
4. **Design System & Prototyping**: Inherit existing `docs/design/DESIGN.md` v2.1.0 directly without generating new HTML mockups.
