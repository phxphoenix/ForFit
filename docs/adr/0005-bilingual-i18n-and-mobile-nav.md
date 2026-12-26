# ADR-0005: Bilingual i18n Architecture (`pl`/`en`) and Compact Mobile Settings Navigation

- **Status**: Accepted
- **Date**: 2026-12-26
- **Related Spec**: `docs/specs/bilingual-i18n-and-mobile-nav.md`

## Context
ForFit currently serves all UI chrome, `<html lang="pl">`, `Intl.DateTimeFormat` / `localeCompare` formatting, server-generated greetings and weekly challenges, API error envelopes, Web Push notification payloads, and seeded domain content strictly in Polish (`pl`). Users who prefer English (`en`) have no way to switch languages, and adding a heavy URL-prefixed i18n framework would break existing bookmarks, PWA `start_url`, Web Push `notificationclick` targets, and existing routes (`/`, `/trening`, `/ratunkowe`, `/cwiczenia`, `/plan`, `/rytm`, `/postepy`, `/zywienie`, `/ustawienia`, `/login`, `/register`).

In addition, the mobile quick-navigation bar (`src/components/nav/TopQuickNav.tsx`) currently renders four icon+label links (`Ratunkowe`, `Ćwiczenia`, `Rytm`, `Ustawienia`) inside a horizontal row on `< 1024px`. At `390×844` (`358px` usable width inside `px-4`), the links exceed the container width (~`424px`), clipping `Ustawienia` and forcing horizontal scrolling to reach Settings.

## Decision
1. **Zero-Dependency Typed Bilingual Engine (`src/lib/i18n/`)**:
   - Implement a statically bundled, dependency-free `pl`/`en` localization module under `src/lib/i18n/` with zero external runtime fetches and zero URL-prefix routing changes.
   - Enforce compile-time structural parity by typing every English namespace dictionary as `typeof pl` inside feature-scoped modules (`src/lib/i18n/messages/<namespace>.ts`) so parallel slices never conflict on a shared barrel file.
   - Provide `LocaleProvider` and `useLocale()` for client components, defaulting to `DEFAULT_LOCALE = "pl"` when mounted outside a provider so existing standalone component unit tests remain green.

2. **Dual-Layer Locale Persistence & SSR/CSR Synchronization**:
   - Add `locale: text("locale").$type<"pl" | "en">().notNull().default("pl")` to `user_settings` via an additive Drizzle migration (`drizzle/0001_*.sql`), preserving `"pl"` as default for all existing and newly created rows.
   - Mirror the active locale into a non-sensitive preference cookie `forfit_locale` (`SameSite=Lax`, `Path=/`, `Secure` in production, `maxAge: 31536000`). Always validate cookie values strictly against `LocaleSchema = z.enum(["pl", "en"])` and fall back to `"pl"` on any missing or invalid value.
   - **Resolution Precedence**: `user_settings.locale` (authenticated DB record) > validated `forfit_locale` cookie (unauthenticated `/login`, `/register`) > `"pl"` default.
   - **SSR Root Layout**: `src/app/layout.tsx` resolves `{ theme, locale }` server-side in a single lookup and renders `<html lang={locale} data-theme={theme}>` plus `<LocaleProvider initialLocale={locale}>`, preventing flash of wrong language and React hydration mismatches. `SwAndThemeSync` keeps `document.documentElement.lang` synchronized across client navigations.
   - **Auth & Settings Transitions**:
     - `PATCH /api/settings` persists `user_settings.locale` (scoped to `session.userId`) and mirrors `forfit_locale` on the response.
     - Lightweight `POST /api/locale` validates `{ locale }` against `LocaleSchema` and sets `forfit_locale` for the discreet `PL / EN` toggle on `/login` and `/register`.
     - `POST /api/auth/logout` intentionally **preserves** `forfit_locale` so returning to `/login` keeps the user's chosen language.
     - `POST /api/auth/login` and `POST /api/auth/demo` sync `forfit_locale` to the authenticated user's persisted `user_settings.locale`.
     - `POST /api/auth/register` initializes `user_settings.locale` from the validated `forfit_locale` cookie when present (otherwise `"pl"`).

3. **Canonical Slug-Keyed Seeded System Catalog (`src/lib/i18n/catalog/`)**:
   - Store English translations for all **49 system exercises + technique cues**, all **4 rescue routines + all 26 steps**, all **6 badges**, weekly challenges (`tygodniowy-rytm`, `dzien-regeneracji`), and domain enum labels in strongly typed dictionaries keyed by canonical `slug`.
   - Keep existing `*Pl` database column names and DTO property names (`namePl`, `titlePl`, `cuesPl`, `dayLabelPl`) intact for backward compatibility with existing tests and queries.
   - Translate strictly records with `isSystem === true` (and canonical seeded routine/badge/challenge slugs). User-authored custom exercises, custom workout templates, and free-text notes remain untouched as entered.
   - A parity unit test (`src/lib/i18n/__tests__/catalog-parity.test.ts`) verifies 100% slug coverage and matching step counts against `SYSTEM_EXERCISES`, `SYSTEM_RESCUE_ROUTINES`, and `SYSTEM_BADGES` in `src/db/seed.ts`.

4. **Locale-Aware Formatting, API Errors & Web Push Payloads**:
   - Map `"pl"` -> `"pl-PL"` and `"en"` -> `"en-GB"` for `Intl.DateTimeFormat`, `localeCompare`, and `toLocaleLowerCase` (`en-GB` preserves European day-first ordering and 24-hour `HH:mm` schedule/quiet-hours conventions consistent with `Europe/Warsaw`).
   - Add a deterministic `pl -> en` error and Zod validation translation map (`src/lib/i18n/messages/errors.ts`) wired into `readJsonBody`, `errorResponse`, and `handleApiError` in `src/lib/api.ts`. Machine-readable `code` and `fieldErrors` keys remain invariant; Polish remains the default fallback when `locale === "pl"`.
   - Update `push-service.ts` (`dispatchScheduledReminders` and `sendTestPushNotification`) to resolve each user's `user_settings.locale` and send localized `title`/`body` payloads outside SQLite transactions. `src/app/manifest.ts` remains `lang: "pl"` and `public/sw.js` retains its existing origin-validated, no-cache behavior.

5. **Compact Mobile Icon-Only Settings Control (`TopQuickNav`)**:
   - On viewports `< 1024px` (`lg`), render the `/ustawienia` link inside `<nav aria-label={...}>` as a centered icon-only `Settings` gear control (`min-h-11 min-w-11` / `44×44px`, visible `3px` `--ui-focus-ring`, `aria-current="page"` when active) using `<span className="sr-only lg:not-sr-only">{label}</span>` so screen readers and tests resolve one clean localized accessible name without duplication.
   - Tighten mobile spacing across the remaining 3 quick-nav pills (`Ratunkowe`/`Rescue`, `Ćwiczenia`/`Exercises`, `Rytm`/`Rhythm`) so all 4 items fit comfortably on `390×844` and `375×667` with `scrollWidth <= clientWidth` in both languages.
   - Preserve the full icon + text label on desktop (`>= 1024px`) inside the Prussian-cobalt monolith rail, maintaining strictly 1 primary `<nav>` and 1 quick `<nav>` landmark in the DOM.

## Alternatives Considered
1. **External i18n library (`next-intl` or `react-i18next`) with URL prefixes (`/pl/...`, `/en/...`)**:
   - *Pros*: Industry-standard pluralization/ICU tooling and shareable localized URLs.
   - *Cons*: Adds new dependencies and lockfile churn; breaks canonical routes, PWA `start_url`, Web Push URLs, and existing E2E routes; overkill for two static languages with zero runtime message loading. Rejected.
2. **Duplicate `*En` columns in SQLite for exercises, rescue routines, and badges**:
   - *Pros*: Keeps all catalog text inside SQL tables.
   - *Cons*: Large schema expansion across 4 tables and nested JSON blobs (`steps_json`), higher migration complexity, and risk of drift during seeding. Rejected in favor of canonical slug-keyed TypeScript dictionaries guarded by an automated parity test against `src/db/seed.ts`.
3. **Keeping mobile `TopQuickNav` scrollable or moving Settings into `BottomTabBar`**:
   - *Pros*: Minimal markup change in `TopQuickNav`.
   - *Cons*: Scrollable bar hides Settings off-screen at `390px`; adding Settings to `BottomTabBar` creates a cramped 6-column mobile bar when Nutrition is enabled. Rejected in favor of the compact `44×44px` icon-only Settings button in `TopQuickNav`.
4. **Client-only `localStorage` locale storage**:
   - *Pros*: Zero DB migration needed.
   - *Cons*: Cannot sync across devices, unavailable to SSR (`<html lang>` flash/hydration mismatch), and unavailable to server-side Web Push dispatchers and API error handlers. Rejected in favor of `user_settings.locale` + `forfit_locale` cookie.

## Consequences
- **Positive**:
  - Zero new npm packages and zero external network dependencies.
  - Zero URL churn, full backward compatibility for `"pl"` default users and existing DTO `*Pl` field names/tests.
  - Instant SSR-safe `<html lang>` switching, cross-device persistence, auth-screen persistence across logout, localized API errors, and localized Web Push reminders.
  - All 4 mobile quick-nav links fit cleanly inside `390×844` (and `375×667`) with zero horizontal scroll in both `pl` and `en`.
- **Trade-offs & Risks**:
  - Existing DTO fields retain `*Pl` property names while holding localized values when `locale === "en"`; this is documented explicitly in `plan.md` to avoid confusion until a future major API cleanup.
  - Maintaining exact message parity between `src/db/seed.ts` and `src/lib/i18n/catalog/*.ts` depends on the CI parity test (`catalog-parity.test.ts`).
  - Additive `drizzle/0001_*.sql` migration and auth/cookie locale routes require `risk: "high"` review by `sdlc-secops` (`T3` + `high` effort floor).
- **Compliance / Guardrails**:
  - `LocaleSchema = z.enum(["pl", "en"])` strictly gates every API input, DB type, and cookie read; zero arbitrary values ever enter `<html lang>`.
  - No `dangerouslySetInnerHTML` or unescaped HTML inside translation strings; use React JSX and plain-text parameterized interpolation only.
  - `npm run typecheck` enforces `en: typeof pl` structural parity across every message namespace.
  - `catalog-parity.test.ts` enforces 100% slug coverage for all 49 exercises, 4 rescue routines, 26 steps, and 6 badges.
  - Playwright E2E verifies `scrollWidth <= clientWidth` on `390×844` and `375×667`, `>= 44×44px` hit targets, single nav landmarks, and zero hydration/console errors in both `pl` and `en`.
