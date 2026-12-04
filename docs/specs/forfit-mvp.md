# Specification: ForFit — Calm Mobile-First Fitness Web App (iOS Home Screen PWA)

- **Slug**: `forfit-mvp`
- **Track**: `greenfield`
- **Status**: `Draft`
- **Date**: `2026-12-04`

## 1. Problem Statement & Goal

Many fitness applications overwhelm users with neon-heavy interfaces, punitive streak mechanics that break on rest days, rigid workout plans that fail when gym equipment is occupied, and rest timers that drift or reset when an iPhone screen locks. Users with fluctuating energy or busy schedules frequently abandon tracking altogether after a single missed session.

**Goal**: Deliver **ForFit**, a calm, recovery-aware, mobile-first fitness web application tailored for **iPhone Safari & "Add to Home Screen" (`standalone` PWA)** with all end-user UI copy, exercise library names/cues, rescue sessions, badges, and push notification texts in **Polish (`pl-PL`)**. ForFit must provide immediate iPhone testability without App Store packaging while enforcing clean Zod contracts and JSON Route Handler boundaries (`/api/**`) so a future native iOS client can reuse the backend directly.

Measurable MVP outcomes:
- Complete multi-modality workout logging, wall-clock screen-lock-resilient rest/interval timing, 1-tap quick exercise swap (`"Maszyna zajęta? Zamień"`), progress charts, flexible schedule rescheduling (`"Przesuń trening"`), recovery-aware streaks, toggleable nutrition/hydration, and 10–15 min Rescue Sessions (`"Sesje ratunkowe"`).
- Strict multi-user data isolation (`userId` ownership checks) with 60-day rolling cookie sessions and 1-tap Demo login for frictionless iPhone testing.
- Zero-Docker local persistence via Drizzle ORM + `@libsql/client` (`file:./data/forfit.db`) that is cloud Turso LibSQL-ready over HTTPS for Vercel deployment.

---

## 2. Scope Boundaries

### In Scope
1. **Target Platform & iOS Home Screen PWA Ergonomics**:
   - Next.js 16 (App Router) + React 19 + TypeScript 5 (`strict: true`, `noUncheckedIndexedAccess: true`) + Tailwind CSS v4 + Zod + Drizzle ORM (`@libsql/client`).
   - `app/manifest.ts` with `display: "standalone"`, `180x180` Apple touch icon, `appleWebApp` metadata, Dynamic Island & Home Indicator safe areas (`env(safe-area-inset-*)`), `100dvh` full-height layout, `>= 44px` interactive touch targets, `>= 16px` input font sizes (preventing iOS Safari focus auto-zoom), and `inputMode="decimal"` / `"numeric"` for gym set inputs.
   - Calm, dismissible Polish install guide (`"Dodaj do ekranu początkowego na iPhone"`) shown only when accessed in non-standalone iOS mobile Safari (`!standalone`).
   - Clean JSON API Route Handlers (`/api/**`) backed by shared Zod schemas so domain logic and contracts are portable to a future native iOS client.
2. **Calming Visual System & Localization (`pl-PL`)**:
   - Light theme *"Warm Stone & Eucalyptus"* (`#F7F6F2` canvas, `#4A7C6F` sage primary, `#C2845A` warm clay accent, `#24302C` soft ink) and Dark theme *"Evening Moss"* (`#161C1A` canvas, `#7BAE9F` soft sage).
   - `tabular-nums` for timers, weights, reps, and chart readouts; `prefers-reduced-motion: reduce` respected across transitions and SVG pose animations; bespoke accessible SVG charts.
   - 100% Polish (`pl-PL`) end-user copy, exercise names/cues, rescue session guides, badge/challenge copy, and push notification payloads.
3. **Authentication & Multi-User Isolation**:
   - Self-contained cookie session auth (`scrypt` password hashing + SHA-256 hashed tokens in `sessions` table, `HttpOnly`, `SameSite=Lax`, `Secure` in production, 60-day rolling expiry).
   - Registration, login, logout, and **1-tap Demo/Quick Test Account login** with realistic Polish sample data.
   - Strict `userId` ownership verification on every user-scoped read/write/delete.
4. **Module 1 — Workout Logger & Rest/Interval Timer**:
   - Four set modalities: strength (`reps` + `weightKg`), bodyweight (`reps`), timed (`durationSec`), and cardio (`durationSec` + `distanceMeters`).
   - Prefilled previous performance per exercise.
   - Wall-clock timestamp timer (`targetEndAtMs - Date.now()`) persisted in `localStorage` and reconciled on `document.visibilitychange` so iPhone screen lock causes zero timer drift.
   - Screen Wake Lock API (`navigator.wakeLock`) with graceful fallback + gentle Web Audio completion chime.
   - `localStorage` active-workout draft recovery across reloads/tab kills.
5. **Module 2 — Exercise Library & Quick Exercise Swap**:
   - Curated Polish seed library (`>= 36` exercises across gym machines, free weights, cables, bodyweight, and mobility) with `movementPattern`, `primaryMuscle`, `equipment`, `setType`, concise Polish form cues, calm multi-pose/animated SVG vector illustrations, and optional validated external `videoUrl` (MP4/WebM).
   - 1-tap Quick Swap (`"Maszyna zajęta? Zamień"`) inside active workouts filtering alternatives by matching `movementPattern` + `primaryMuscle` across different `equipment`.
6. **Module 3 — Progress Tracking**:
   - Bespoke accessible SVG charts and PR / Epley `e1RM` (`weightKg * (1 + reps / 30)`) summaries for exercise load, volume, duration, and distance.
   - Body weight (`weightKg`) and circumference (`waistCm`, `chestCm`, `hipsCm`, `armCm`, `thighCm`) logging and charts with a 7-day rolling smoothed trend line.
7. **Module 4 — Flexible Schedule & Non-Intrusive Reminders**:
   - Weekly training / recovery / rest planner with guilt-free 1-tap `"Przesuń trening"` rescheduling within the week.
   - Web Push (`web-push` VAPID + `public/sw.js`) opted in strictly via explicit user tap (iOS 16.4+ standalone requirement), quiet hours enforcement, and automatic suppression on rest/recovery days or once a workout/rescue session is logged that day.
8. **Module 5 — Smart, Recovery-Aware Gamification**:
   - Weekly consistency rhythm (`targetSessionsPerWeek` 1–6, enforcing `>= 1` recovery day per week).
   - Scheduled rest/recovery days never break streaks; 10–15 min Rescue Sessions count toward maintaining rhythm; single missed days can be calmly made up within the same week.
   - Calm badges and gentle weekly challenges with idempotent award logic.
9. **Module 6 — Optional Calm Nutrition & Hydration Module**:
   - Toggleable via `nutritionEnabled` user setting (when `false`, completely hidden from Today screen and navigation).
   - Lightweight daily water quick-add (`+250 ml` / `+500 ml`), daily protein goal bar, and optional fast `kcal` / `proteinG` / `carbsG` / `fatG` entry without a massive food database.
10. **Module 7 — 10–15 Min "Rescue" Sessions (`"Sesje ratunkowe"`)**:
    - Prominent 1-tap low-time/low-energy flow on the Today screen.
    - Curated 10–15 min guided Polish routines running on the wall-clock interval player and persisted as completed sessions that maintain weekly rhythm/streaks and suppress same-day reminders.

### Out of Scope (Non-Goals)
- App Store binary submission, Xcode/Swift/Capacitor native iOS wrapper in MVP (API/domain designed to enable it later).
- Barcode scanning or multi-thousand-item nutrition/recipe database.
- Social feeds, friend leaderboards, public profiles, or coach/client billing portals.
- Apple HealthKit, Garmin, Fitbit, or Bluetooth heart-rate hardware integrations in MVP.
- Docker-dependent local database setups (must run via `npm` + zero-Docker SQLite/LibSQL).

---

## 3. Actors, Permissions & Security Boundaries

| Actor | Capabilities | Restrictions & Enforcement |
| :--- | :--- | :--- |
| **Unauthenticated Visitor** | View `/login` and `/register` (Polish UI), trigger 1-tap Demo login, inspect `/api/health`, read PWA manifest/icons. | All protected pages redirect to `/login`; all `/api/**` routes except `/api/auth/*`, `/api/health`, and secret-authenticated `/api/push/dispatch` return `401 Unauthorized`. |
| **Authenticated User (`user`)** | Full CRUD on own templates, workout sessions, sets, body metrics, weekly schedule, nutrition logs, push subscriptions, and user settings; read-only access to global seeded `exercises` and `rescueRoutines`; trigger own test push notification. | Every DB query and mutation filters by `session.userId`. Accessing or mutating another user's ID returns `403` or `404`. Cannot alter or delete global system exercises (`isSystem = true`). |
| **Demo User (`demo`)** | Identical isolated permissions to an Authenticated User, pre-seeded with representative Polish fitness data for instant iPhone evaluation. | Isolated to the dedicated demo account `userId`; cannot read or affect any other user's data. |
| **Push Dispatch Caller** | Invokes `POST /api/push/dispatch` to evaluate due reminders and send Web Push notifications. | Requires valid `Authorization: Bearer <CRON_SECRET>` header; missing/invalid secret returns `401 Unauthorized`. |

### Security Controls
- **Password Storage**: Node `crypto.scrypt` with 16-byte random salt per user; comparison via `crypto.timingSafeEqual`. Passwords and password hashes are never returned in any API payload or log.
- **Session Tokens**: 32-byte CSPRNG token (`crypto.randomBytes(32).toString("hex")`) sent in cookie (`HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` when `NODE_ENV === "production"`), stored strictly as a SHA-256 hash in `sessions` with `expiresAt = now + 60 days` (rolling renewal when `< 30` days remain or on active session check).
- **Input Validation & XSS/Injection Prevention**: All API request bodies and query parameters validated via Zod schemas; Drizzle ORM parameterized queries prevent SQL injection; optional `videoUrl` fields restricted to `https://` or `http://` schemes (rejecting `javascript:`, `data:`, `vbscript:`).
- **VAPID Secrets**: `VAPID_PRIVATE_KEY` and `CRON_SECRET` read strictly from server environment variables and never exposed to client bundles or responses.

---

## 4. User Journeys / Functional Flows

1. **First Launch on iPhone Safari -> Home Screen PWA -> Instant Demo or Sign-Up**:
   - User opens ForFit in iPhone Safari. Non-standalone iOS browser displays a subtle, dismissible Polish card: *"Dodaj do ekranu początkowego na iPhone"* with 2-step Safari Share-sheet guidance.
   - User taps **"Wypróbuj konto demo (1 kliknięcie)"** or registers with email/password. Session cookie (60-day rolling) is set and user lands on **"Dzisiaj" (Today)** screen.
2. **Active Workout Logging, Quick Exercise Swap & Screen-Locked Rest Timer**:
   - User starts a planned workout or template on **"Dzisiaj"** -> **"Trening"**.
   - Each exercise displays Polish form cues, calm multi-pose SVG vector illustration, optional `videoUrl`, and prefilled previous set values (`weightKg`, `reps`, `durationSec`, `distanceMeters`).
   - If a gym machine is occupied, user taps **"Maszyna zajęta? Zamień"**, sees compatible alternatives matching `movementPattern` + `primaryMuscle` on other `equipment`, and swaps in 1 tap.
   - After logging a set, the rest timer starts using `targetEndAtMs = Date.now() + restSec * 1000` saved in `localStorage`. If the user locks their iPhone for 75 seconds and unlocks it, `visibilitychange` reconciles `targetEndAtMs - Date.now()` to the exact remaining seconds and plays a gentle Web Audio chime at `0s`.
   - Unfinished sets stay buffered in `localStorage` draft storage until **"Zakończ trening"** persists the session or **"Porzuć"** discards it.
3. **Low-Energy Day -> 10–15 Min Rescue Session (`"Sesje ratunkowe"`)**:
   - On **"Dzisiaj"**, user taps a prominent calm card **"Brak czasu lub energii? Sesja ratunkowa (10–15 min)"**, selects a routine (e.g., *Poranne rozruszanie 10 min*, *Ekspresowa siła całego ciała 12 min*, *Regeneracja kręgosłupa 15 min*), and runs the guided interval player. Completion saves a `RESCUE` session, preserves the weekly streak, and suppresses remaining reminders for the day.
4. **Flexible Weekly Planning, Guilt-Free Reschedule & Web Push Reminders**:
   - In **"Plan"**, user assigns `TRAINING`, `RECOVERY`, or `REST` to days of the week (`targetSessionsPerWeek` 1–6).
   - If life interferes, user taps **"Przesuń trening"** on today's planned training slot and picks another day in the same week—moving it cleanly with zero penalty.
   - In **"Ustawienia"**, user explicitly taps **"Włącz przypomnienia"** (triggering `Notification.requestPermission()` + `pushManager.subscribe` via `public/sw.js`), sets quiet hours (e.g., `22:00–07:30`), and never receives notifications on rest days or after logging a session.
5. **Progress & Body Metrics Inspection**:
   - In **"Postępy"**, user selects an exercise to inspect calm SVG trend charts (load/volume/time/distance), PRs, and Epley `e1RM`, or logs body weight and circumferences (`waistCm`, `chestCm`, `hipsCm`, `armCm`, `thighCm`) and inspects the 7-day smoothed trend line.
6. **Optional Calm Nutrition & Hydration**:
   - When `nutritionEnabled` is `true`, **"Dzisiaj"** shows a calm hydration/protein card (`+250 ml`, `+500 ml`, protein goal progress bar, optional fast `kcal`/macro drawer). When toggled `false` in **"Ustawienia"**, all nutrition UI disappears from **"Dzisiaj"** and navigation while keeping past data intact.

---

## 5. Acceptance Criteria (Traceability Source)

### Authentication, Security & Multi-User Isolation
- **AC-1 (Happy Path — Email Registration, Login & 60-Day Rolling Session)**:
  - **Given** an unauthenticated user submits valid registration (`email`, `password >= 8 chars`, `displayName`) or login credentials to `/api/auth/register` or `/api/auth/login`,
  - **When** the server validates input via Zod and verifies/stores the `scrypt`-salted password hash,
  - **Then** the server stores a SHA-256 digest of a 32-byte random token in `sessions` with `expiresAt` 60 days ahead, sets an `HttpOnly`, `SameSite=Lax` cookie, returns HTTP `201`/`200` with safe user metadata (no `passwordHash`), and `POST /api/auth/logout` deletes the session row and clears the cookie.
- **AC-2 (Happy Path — 1-Tap Demo Account Login)**:
  - **Given** a visitor on `/login` taps the Polish 1-tap Demo login button (`"Wypróbuj konto demo"`),
  - **When** `POST /api/auth/demo` executes,
  - **Then** the server ensures the seeded demo user (`demo@forfit.app`) and representative Polish sample workouts, metrics, schedule, and badges exist, issues a 60-day `HttpOnly` session cookie for the demo account, and redirects/navigates to the Today screen with HTTP `200`.
- **AC-3 (AuthZ / Security Boundary — Unauthenticated & Cross-User Isolation)**:
  - **Given** an unauthenticated request targets any protected `/api/**` endpoint (other than `/api/auth/*`, `/api/health`, `/api/push/dispatch`), OR User A sends a `GET`/`PATCH`/`DELETE` request referencing a resource ID (`workoutSession`, `workoutTemplate`, `bodyMetric`, `scheduleDay`, `nutritionLog`, `pushSubscription`) owned by User B,
  - **When** the Route Handler enforces authentication and `userId` ownership,
  - **Then** unauthenticated requests return `401 Unauthorized` (and protected SSR routes redirect to `/login`), and cross-user requests return `403` or `404` without exposing or mutating User B's records.
- **AC-4 (Validation / Error — Auth Payloads & Duplicate Email)**:
  - **Given** a registration or login request has an invalid email format, password shorter than 8 characters, or an already-registered email,
  - **When** `/api/auth/register` or `/api/auth/login` processes the request,
  - **Then** it returns `400` (validation) or `409` (duplicate email) or `401` (invalid credentials) with a Polish user-facing error message and zero internal stack traces.

### iOS Home Screen PWA & Visual System
- **AC-5 (iOS PWA Standalone Ergonomics & Install Guide)**:
  - **Given** the application is built and served in a mobile browser or standalone PWA context,
  - **When** inspecting `manifest.webmanifest` / `manifest.ts`, root metadata, and mobile viewport layout (`390x844` iPhone viewport),
  - **Then** `display` is `"standalone"`, a `180x180` Apple touch icon is configured, layout uses `100dvh` with `env(safe-area-inset-*)` padding, interactive controls have `>= 44px` hit targets, form inputs use `>= 16px` font size with `inputMode="decimal"`/`"numeric"` on numeric set fields, and non-standalone iOS Safari renders a dismissible Polish banner `"Dodaj do ekranu początkowego na iPhone"` that remains hidden once dismissed or in `standalone` mode.
- **AC-6 (Calming Theme, Reduced Motion & Polish Localization)**:
  - **Given** an authenticated user switches between Light (*"Warm Stone & Eucalyptus"*: `#F7F6F2` canvas, `#4A7C6F` sage primary, `#C2845A` clay accent, `#24302C` ink) and Dark (*"Evening Moss"*: `#161C1A` canvas, `#7BAE9F` soft sage) themes,
  - **When** the preference is saved via `PATCH /api/settings` and the app renders,
  - **Then** theme tokens update immediately and persist across reloads, numeric counters/timers/tables use `tabular-nums`, animations respect `prefers-reduced-motion: reduce`, and all visible UI strings, seed exercises, rescue routines, badges, and push messages are in Polish (`pl-PL`).

### Module 1: Workout Logger & Rest/Interval Timer
- **AC-7 (Happy Path — Multi-Modality Workout Logging & Previous Performance Prefill)**:
  - **Given** an authenticated user starts a workout containing strength (`reps` + `weightKg`), bodyweight (`reps`), timed (`durationSec`), and cardio (`durationSec` + `distanceMeters`) exercises,
  - **When** the active workout loads and the user logs sets and submits `POST /api/workouts/sessions`,
  - **Then** each exercise prefills default inputs from the user's most recent completed set for that exercise (when prior history exists), and saving persists the `workoutSession` (`status: "COMPLETED"`) and all `workoutSets` atomically in SQLite/LibSQL returning HTTP `201`.
- **AC-8 (Validation / Error — Workout Set Input Bounds)**:
  - **Given** a user or API client submits a workout set with `weightKg < 0` or `> 1000`, non-integer or `<= 0` `reps`, `durationSec <= 0` on a timed/cardio set, or `distanceMeters < 0`,
  - **When** Zod validation runs on the client form or `POST /api/workouts/sessions`,
  - **Then** the request is rejected with HTTP `400` and a clear Polish validation message without writing partial sets.
- **AC-9 (Resilience — Wall-Clock Rest/Interval Timer Across Screen Lock)**:
  - **Given** a rest or interval timer is running with `durationSec` (e.g., `90s`),
  - **When** `targetEndAtMs = Date.now() + 90_000` is stored in `localStorage`, the simulated clock advances by `65_000 ms` while the tab is hidden (`document.hidden = true`), and `visibilitychange` fires upon return,
  - **Then** the displayed countdown immediately reconciles to `25s` (`Math.max(0, Math.ceil((targetEndAtMs - Date.now()) / 1000))`) with zero drift, invokes `navigator.wakeLock` safely when available (no error if unsupported), and triggers a gentle Web Audio chime upon reaching `0s`.
- **AC-10 (Resilience — Active Workout Draft Recovery)**:
  - **Given** a user has logged at least 1 set in an active workout that has not yet been submitted,
  - **When** the page reloads or the iOS PWA restarts,
  - **Then** the active workout draft (selected exercises, logged sets, start timestamp, active rest timer state) is restored from `localStorage` so zero entered sets are lost, and cleared once the user finishes or discards the workout.

### Module 2: Exercise Library & Quick Exercise Swap
- **AC-11 (Happy Path — Polish Seed Library, Filters & Technique Media)**:
  - **Given** the database seed runs (`>= 36` curated Polish exercises spanning `MACHINE`, `FREE_WEIGHT`, `CABLE`, `BODYWEIGHT`, and `MOBILITY`),
  - **When** an authenticated user opens the Exercise Library (`/cwiczenia` or `GET /api/exercises?muscle=...&equipment=...&q=...`),
  - **Then** exercises display Polish names, concise Polish form cues, a calm multi-pose/animated SVG vector illustration, optional external `videoUrl` (MP4/WebM validated as `http:`/`https:`), and filter accurately by muscle group, equipment, and Polish search text.
- **AC-12 (Happy Path — 1-Tap Quick Exercise Swap `"Maszyna zajęta? Zamień"`)**:
  - **Given** an exercise in an active workout (e.g., `"Wyciskanie na maszynie siedząc"`, `movementPattern: "HORIZONTAL_PUSH"`, `primaryMuscle: "CHEST"`, `equipment: "MACHINE"`),
  - **When** the user taps `"Maszyna zajęta? Zamień"`,
  - **Then** the UI presents alternative exercises from the library sharing the exact `movementPattern` and `primaryMuscle` with different `equipment` (e.g., `"Wyciskanie hantli na ławce poziomej"` or `"Pompki klasyczne"`), and selecting an alternative replaces the active slot in 1 tap, loads prior history for the new exercise, and preserves all other exercises and already-logged sets in the session.

### Module 3: Progress Tracking
- **AC-13 (Happy Path — Exercise Charts, PR/e1RM & 7-Day Smoothed Body Trend)**:
  - **Given** an authenticated user has completed workouts across multiple dates and logged body metrics (`weightKg`, `waistCm`, `chestCm`, `hipsCm`, `armCm`, `thighCm`),
  - **When** the user opens Progress (`GET /api/progress?exerciseId=...` and `GET /api/metrics`),
  - **Then** the server/UI computes exercise PRs (max weight, max volume, best time/distance) and Epley `e1RM = weightKg * (1 + reps / 30)` for strength sets, computes a 7-day rolling smoothed trend for body weight, and renders accessible bespoke SVG charts with `aria-label` / tabular data readouts.
- **AC-14 (Validation / Error — Body Metrics Input Bounds)**:
  - **Given** a user submits `POST /api/metrics` with `weightKg <= 0` or `> 400`, any circumference `<= 0` or `> 300`, or an invalid ISO date,
  - **When** Zod validation runs,
  - **Then** the API returns HTTP `400` with a Polish error message and persists nothing.

### Module 4: Flexible Schedule & Non-Intrusive Reminders
- **AC-15 (Happy Path — Weekly Planner & Guilt-Free `"Przesuń trening"`)**:
  - **Given** an authenticated user has a weekly schedule assigning days (`0..6` Mon–Sun) as `TRAINING`, `RECOVERY`, or `REST`,
  - **When** the user taps `"Przesuń trening"` on a scheduled `TRAINING` day and selects an available target day in the same week (`POST /api/schedule/reschedule`),
  - **Then** the training slot and linked template move atomically to the target day, the source day becomes `REST` or `RECOVERY`, and no streak penalty or negative warning is created.
- **AC-16 (Happy Path & Suppression — Web Push Opt-In, Quiet Hours & Auto-Suppression)**:
  - **Given** a user explicitly taps `"Włącz przypomnienia"` to register a Web Push subscription (`POST /api/push/subscribe`) and configures `quietHoursStart` / `quietHoursEnd` and `timezone`,
  - **When** the reminder evaluator (`evaluatePushEligibility` / `POST /api/push/dispatch`) runs for that user,
  - **Then** notifications are dispatched via `web-push` (VAPID) ONLY when the local time is outside quiet hours, the current day is scheduled as `TRAINING`, AND the user has NOT already completed a workout or Rescue Session on that local calendar day; otherwise dispatch is cleanly suppressed.
- **AC-17 (Security — Push Dispatch Auth & Subscription Ownership)**:
  - **Given** a caller invokes `POST /api/push/dispatch` without a valid `Authorization: Bearer <CRON_SECRET>` header, OR User A tries to delete User B's push subscription via `DELETE /api/push/subscribe`,
  - **When** the Route Handler checks credentials/ownership,
  - **Then** it returns `401` (invalid dispatch secret) or `403`/`404` (subscription ownership mismatch) and sends zero notifications.

### Module 5: Smart, Recovery-Aware Gamification
- **AC-18 (Happy Path & Validation — Recovery-Aware Streaks & Weekly Rhythm)**:
  - **Given** a user configures `targetSessionsPerWeek` (`1..6`, rejecting `0` or `7` with `400` to enforce `>= 1` recovery day per week),
  - **When** a user completes workouts or Rescue Sessions across weeks (including scheduled `REST`/`RECOVERY` days and single missed days made up on a later day within the same ISO week),
  - **Then** scheduled `REST`/`RECOVERY` days never break the streak, a single missed training day made up within the same week preserves streak continuity, and completing `>= targetSessionsPerWeek` increments the weekly streak counter.
- **AC-19 (Happy Path — Calm Badges & Gentle Weekly Challenges)**:
  - **Given** a user achieves milestone actions (first completed session, first quick swap, first Rescue Session, weekly rhythm met),
  - **When** gamification evaluation runs after session completion,
  - **Then** corresponding Polish badges and weekly challenge progress update idempotently (re-evaluating the same session never creates duplicate badge rows).

### Module 6: Optional Calm Nutrition & Hydration
- **AC-20 (Happy Path — Toggleable Module Visibility, Water Quick-Add & Protein/Macro Log)**:
  - **Given** a user toggles `nutritionEnabled` in `PATCH /api/settings`,
  - **When** `nutritionEnabled` is `false`,
  - **Then** all nutrition/hydration cards and nav links are hidden from the Today screen and navigation while historical records remain intact in the DB; when `nutritionEnabled` is `true`, the user can 1-tap add `+250 ml` or `+500 ml` water, track progress against `proteinGoalG`, and log optional `kcal`, `proteinG`, `carbsG`, and `fatG` entries via `POST /api/nutrition`.
- **AC-21 (Validation / Error — Nutrition Bounds)**:
  - **Given** a user submits `POST /api/nutrition` with negative `waterMl`, `waterMl > 5000` in a single quick-add, negative macros, or `kcal > 15000`,
  - **When** Zod validation runs,
  - **Then** the request fails with HTTP `400` and a Polish error message without modifying daily totals.

### Module 7: 10–15 Min "Rescue" Sessions (`"Sesje ratunkowe"`)
- **AC-22 (Happy Path — 1-Tap Rescue Session Player & Streak Integration)**:
  - **Given** an authenticated user is on the Today screen (`"Dzisiaj"`),
  - **When** the user taps a 10–15 min `"Sesja ratunkowa"` routine and completes its guided steps using the wall-clock interval player (`POST /api/rescue/complete`),
  - **Then** a `workoutSessions` record with `sessionType: "RESCUE"` is persisted, weekly rhythm progress increments, streak continuity is preserved, and same-day workout reminders are suppressed.

### Persistence & Runtime Readiness
- **AC-23 (Persistence & API Boundary — Zero-Docker SQLite/LibSQL & Health Check)**:
  - **Given** the app starts using local SQLite (`DATABASE_URL="file:./data/forfit.db"`) or remote Turso LibSQL (`DATABASE_URL="libsql://..."`),
  - **When** `GET /api/health` is requested and domain Route Handlers execute,
  - **Then** `/api/health` verifies database connectivity (`SELECT 1`) and returns HTTP `200` `{ ok: true, db: "connected" }` without requiring Docker or external services.

---

## 6. Data, Migration & Non-Functional Requirements

### Data & Schema Impact (Drizzle ORM / SQLite + LibSQL)
All tables reside in Drizzle SQLite schema (`src/db/schema.ts`) and run cleanly on both local `file:./data/forfit.db` and cloud Turso LibSQL:
1. `users`: `id`, `email` (unique), `passwordHash`, `displayName`, `isDemo`, `createdAt`.
2. `sessions`: `id`, `userId` (FK -> `users.id`), `tokenHash` (unique SHA-256), `expiresAt`, `createdAt`.
3. `userSettings`: `userId` (PK/FK), `theme` (`"light" | "dark"`), `targetSessionsPerWeek` (`1..6`, default `3`), `nutritionEnabled` (boolean, default `true`), `waterGoalMl` (default `2000`), `proteinGoalG` (default `120`), `quietHoursStart` (`"22:00"`), `quietHoursEnd` (`"07:30"`), `timezone` (`"Europe/Warsaw"`), `remindersEnabled` (boolean).
4. `exercises`: `id`, `slug` (unique), `namePl`, `movementPattern`, `primaryMuscle`, `equipment`, `setType` (`"STRENGTH" | "BODYWEIGHT" | "TIMED" | "CARDIO"`), `cuesPl` (JSON array), `svgPoseKey`, `videoUrl` (nullable), `isSystem` (boolean), `userId` (nullable FK).
5. `workoutTemplates`: `id`, `userId` (FK), `namePl`, `descriptionPl`, `estimatedMinutes`, `createdAt`, `updatedAt`.
6. `workoutTemplateExercises`: `id`, `templateId` (FK), `exerciseId` (FK), `sortOrder`, `targetSets`, `defaultRestSec`.
7. `workoutSessions`: `id`, `userId` (FK), `templateId` (nullable FK), `rescueRoutineId` (nullable FK), `sessionType` (`"STANDARD" | "RESCUE"`), `titlePl`, `startedAt`, `completedAt`, `durationSec`, `notesPl`.
8. `workoutSets`: `id`, `sessionId` (FK), `exerciseId` (FK), `setOrder`, `reps` (nullable), `weightKg` (nullable), `durationSec` (nullable), `distanceMeters` (nullable), `completed` (boolean).
9. `bodyMetrics`: `id`, `userId` (FK), `recordedDate` (`YYYY-MM-DD`), `weightKg` (nullable), `waistCm` (nullable), `chestCm` (nullable), `hipsCm` (nullable), `armCm` (nullable), `thighCm` (nullable), `createdAt`.
10. `weeklyScheduleDays`: `id`, `userId` (FK), `dayOfWeek` (`0..6`), `dayType` (`"TRAINING" | "RECOVERY" | "REST"`), `templateId` (nullable FK), `preferredTime` (`HH:MM`), unique index on `(userId, dayOfWeek)`.
11. `pushSubscriptions`: `id`, `userId` (FK), `endpoint` (unique), `p256dh`, `auth`, `userAgent`, `createdAt`, `lastNotifiedDate` (nullable `YYYY-MM-DD`).
12. `rescueRoutines`: `id`, `slug` (unique), `titlePl`, `subtitlePl`, `durationMinutes` (`10..15`), `energyLevel` (`"LOW" | "MODERATE"`), `stepsJson` (JSON array of `{ titlePl, cuePl, durationSec, svgPoseKey }`).
13. `nutritionLogs`: `id`, `userId` (FK), `logDate` (`YYYY-MM-DD`), `waterMl`, `kcal`, `proteinG`, `carbsG`, `fatG`, `createdAt`.
14. `badges` & `userBadges`: `badges` (`id`, `slug`, `titlePl`, `descriptionPl`, `iconKey`) and `userBadges` (`id`, `userId`, `badgeId`, `awardedAt`, unique index on `(userId, badgeId)`).

### Performance & Reliability
- **Timer Precision**: Wall-clock `Date.now()` deadline calculation ensures `< 1s` accuracy regardless of iOS Safari background throttling or device sleep.
- **Draft Resilience**: Active workout state serialized to `localStorage` under a user-scoped key (`forfit:draft:<userId>`) after every set edit.
- **API Latency**: Local SQLite queries indexed on `(userId, ...)` targeting `< 150ms` p95 response time; lightweight client bundle avoiding heavy charting/UI libraries.
- **Browser Fallbacks**: Graceful degradation when `navigator.wakeLock`, `AudioContext`, or `Notification` / `PushManager` are unavailable (e.g., desktop browsers or non-standalone iOS Safari).

### Observability (Logs / Metrics / Traces)
- Structured JSON server logging (`{ level, requestId, route, userId, status, durationMs }`) on API Route Handlers and push dispatchers, strictly excluding passwords, session cookies, and VAPID keys.
- `/api/health` readiness endpoint verifying database connectivity.
- Polish client error boundaries and toast notifications preventing unhandled white-screen crashes.

---

## 7. Open Questions
- None (all resolved)
