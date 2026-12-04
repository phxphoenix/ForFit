# ADR-0001: Tech Stack, Zero-Docker Persistence, and iOS Standalone PWA Boundary

- **Status**: Accepted
- **Date**: 2026-12-04
- **Related Spec**: `docs/specs/forfit-mvp.md`

## Context
ForFit targets users who want a calm, responsive Polish (`pl-PL`) fitness tracker testable directly on iPhone Safari and via iOS Home Screen (`standalone` PWA) without App Store packaging, while preserving clean backend boundaries so a future native iOS client (Swift/Capacitor) can reuse the API. Additionally, the local developer and CI environment has `npm` and Node.js available, **without** Docker or `pnpm`, and must transition cleanly to hosted Vercel + Turso LibSQL production deployments.

## Decision
1. **Fullstack Web Stack**: Adopt **Next.js 16 (App Router)** + **React 19** + **TypeScript 5** (`strict: true`, `noUncheckedIndexedAccess: true`) + **Tailwind CSS v4** + **Zod** (`npm` package manager).
2. **Zero-Docker Persistence (`Drizzle ORM` + `@libsql/client`)**:
   - Use a single `@libsql/client` + `drizzle-orm/libsql` factory supporting local file-backed SQLite (`file:./data/forfit.db`) in development/E2E, `:memory:` / temp files in Vitest, and remote Turso LibSQL (`libsql://...` with `DATABASE_AUTH_TOKEN`) in production.
   - Apply `PRAGMA foreign_keys = ON;` on every connection and `PRAGMA journal_mode = WAL;` + `PRAGMA busy_timeout = 5000;` for local file-backed SQLite.
   - Wrap multi-table writes in `db.transaction(..., { behavior: "immediate" })`.
3. **Portable `/api/**` + Zod Contract Boundary**:
   - Expose all domain operations via version-ready JSON Route Handlers (`/api/**`) returning a uniform `{ ok: true, data } | { ok: false, code, message, fieldErrors }` envelope backed by shared Zod schemas in `src/lib/contracts.ts` and feature `contracts.ts` modules.
   - Server Components read directly from feature server services (via DTO projections, never raw DB rows), while interactive mutations and future native clients consume `/api/**`.
4. **Self-Contained Cookie Auth**:
   - Implement `crypto.scrypt` (16-byte salt, `timingSafeEqual`) password hashing and 32-byte CSPRNG session tokens stored as SHA-256 digests in `sessions` with 60-day rolling `HttpOnly`, `SameSite=Lax` cookies (`Secure` in production), plus a 1-tap Demo login (`/api/auth/demo`).
5. **iOS Home Screen Standalone PWA Ergonomics**:
   - Configure `src/app/manifest.ts` (`display: "standalone"`), `180x180` Apple touch icon, `appleWebApp` metadata, `viewportFit: "cover"`, `100dvh` layouts, `env(safe-area-inset-*)` padding, `>= 44px` hit targets, `>= 16px` input font sizes (to prevent Safari auto-zoom), and a dismissible Polish install banner visible only in non-standalone iOS Safari.

## Alternatives Considered
1. **PostgreSQL + Docker Compose + Prisma**:
   - *Pros*: Mature relational ecosystem.
   - *Cons*: Violates zero-Docker local requirement; heavier runtime footprint in serverless functions than `@libsql/client`. Rejected.
2. **Next.js Server Actions Exclusively (No `/api/**` JSON Endpoints)**:
   - *Pros*: Slightly less boilerplate for web-only forms.
   - *Cons*: Couples mutations to Next.js RSC wire format, blocking straightforward reuse by a future native iOS client and HTTP contract testing. Rejected.
3. **Supabase / Clerk External Auth**:
   - *Pros*: Managed UI.
   - *Cons*: Adds external service keys/dependencies for local zero-config iPhone testing and complicates deterministic 1-tap isolated Demo account seeding. Rejected.

## Consequences
- **Positive**: Zero-Docker `npm run dev` startup; identical SQLite/LibSQL schema across local tests and Turso production; native-ready JSON + Zod API layer; frictionless iPhone Safari Home Screen installation.
- **Trade-offs & Risks**: SQLite single-writer concurrency requires `{ behavior: "immediate" }` transactions and short non-I/O transactions; local `./data/forfit.db` is single-node only (production scales via Turso).
- **Compliance / Guardrails**: Enforce `strict: true` and `noUncheckedIndexedAccess: true` in `tsconfig.json`; validate all `/api/**` inputs with Zod; enforce `session.userId` ownership on every user-scoped query/mutation; never cache `/api/**` or authenticated HTML in `public/sw.js`.
