# Project Engineering Context — ForFit

## Stack & Domain Overview
- **Primary stack**: Next.js 16 (App Router) + React 19 + TypeScript 5 (`strict: true`, `noUncheckedIndexedAccess: true`) + Tailwind CSS v4 + Zod + Drizzle ORM (`@libsql/client`) + `web-push`
- **Database**: Zero-Docker local SQLite (`file:./data/forfit.db`) and Turso LibSQL (`libsql://...`)
- **Language Policy**: End-user UI copy, seeded domain catalog (49 system exercises + cues, 4 rescue routines + steps, 6 badges, weekly challenges), API error messages, and Web Push notifications support bilingual **Polish (`pl-PL`, default)** and **English (`en`)** via slug-keyed dictionaries in `src/lib/i18n/`. Locale is persisted per user in `user_settings.locale` and mirrored in the `forfit_locale` cookie (`SameSite=Lax`, `Path=/`, preserved across logout). User-authored free text (custom exercises, templates, notes) remains untouched as entered. Code, symbols, commits, specs, ADRs, and `.sdlc/` artifacts MUST be in **English**.

## Canonical Verification Commands
- Install: `npm install`
- Typecheck: `npm run typecheck`
- Lint: `npm run lint`
- Unit & Integration Tests: `npm test`
- E2E Tests: `npm run test:e2e`
- Build: `npm run build`
- DB Generate / Migrate / Seed: `npm run db:generate`, `npm run db:migrate`, `npm run db:seed`

## Architecture & Module Boundaries
- Vertical slices under `src/features/<feature>/` (`contracts.ts`, `server/`, `components/`, `hooks/`, `__tests__/`)
- Shared primitives & contracts: `src/lib/` (`env.ts`, `api.ts`, `logger.ts`, `contracts.ts`, `dates.ts`)
- Database schema & migrations: `src/db/schema.ts`, `src/db/index.ts`, `src/db/migrate.ts`, `drizzle/` (never hand-edit generated snapshots)
- API transport: `src/app/api/**/route.ts` (thin Route Handlers validating via Zod and filtering every user query/mutation by `session.userId`)

## Drizzle / LibSQL & iOS PWA Rules
- Enable `PRAGMA foreign_keys = ON;` on all connections; use `WAL` + `busy_timeout = 5000` for local non-memory `file:` SQLite; wrap multi-table writes in `db.transaction(..., { behavior: "immediate" })`.
- Never project `passwordHash` or `tokenHash` into DTOs or logs.
- iOS Safari ergonomics: `100dvh`, `env(safe-area-inset-*)`, `>= 44px` hit targets (`min-h-11`), `>= 16px` (`text-base`) inputs, `tabular-nums`, `prefers-reduced-motion: reduce`, wall-clock `Date.now()` timers reconciled on `visibilitychange`.
- Service Worker (`public/sw.js`): never cache `/api/**` or authenticated HTML; validate `notificationclick` URLs against `self.location.origin`.

## Release Conventions
- Branching: `feat/<slug>`, `fix/<slug>` -> PR into `main`
- Versioning: SemVer in `CHANGELOG.md`
