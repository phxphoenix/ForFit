# Changelog

All notable changes to ForFit will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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
