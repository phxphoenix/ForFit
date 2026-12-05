# ADR-0002: Screen-Lock-Resilient Wall-Clock Timer, Draft Sync, and iOS Web Push Architecture

- **Status**: Accepted
- **Date**: 2026-12-04
- **Related Spec**: `docs/specs/forfit-mvp.md`

## Context
Gym users frequently lock their iPhone or switch apps between sets. On iOS Safari and iOS `standalone` PWAs, JavaScript `setInterval` timers are aggressively throttled or suspended when the page enters `hidden` state, causing traditional tick-counting timers to drift or freeze. Furthermore, accidental PWA termination or tab reloads during a 45-minute session can wipe unsaved sets, and iOS 16.4+ enforces strict rules for Web Push (`standalone` mode only, explicit user gesture, visible notification per push).

## Decision
1. **Wall-Clock Timestamp Timer (`targetEndAtMs - Date.now()`)**:
   - Never track countdowns by decrementing `setInterval` ticks.
   - Store `{ active: boolean, targetEndAtMs: number, durationSec: number, labelPl: string }` in `localStorage` under a user-scoped key (`forfit:timer:<userId>`).
   - Compute remaining seconds at any moment via `Math.max(0, Math.ceil((targetEndAtMs - Date.now()) / 1000))`.
   - Reconcile immediately on `document.visibilitychange` (`visibilityState === "visible"`), `window` `focus`, and `pageshow` events.
   - Use `navigator.wakeLock?.request("screen")` and Web `AudioContext` gentle chime strictly as `try/catch` progressive enhancements, releasing wake locks on unmount/completion and re-acquiring on visibility return.
2. **Active Workout Draft Recovery**:
   - Persist in-progress workout drafts (`templateId`, `titlePl`, `startedAt`, `exercises` including swapped slots, logged `sets`, and timer state) to `localStorage` (`forfit:draft:<userId>`) on every edit.
   - Restore the draft automatically on `/trening` mount, and clear it atomically only after `POST /api/workouts/sessions` succeeds (`201`) or the user explicitly confirms `"Porzuć trening"`.
3. **VAPID Web Push & Non-Intrusive Suppression (`public/sw.js`)**:
   - Serve `public/sw.js` at root scope with `Cache-Control: no-cache, no-store, must-revalidate` and zero caching of `/api/**` or authenticated HTML.
   - Require explicit user button click (`"Włącz przypomnienia"`) to invoke `Notification.requestPermission()` and `pushManager.subscribe(...)` using `NEXT_PUBLIC_VAPID_PUBLIC_KEY`.
   - Authenticate `POST /api/push/dispatch` with constant-time verification of `Authorization: Bearer <CRON_SECRET>`.
   - Enforce `evaluatePushEligibility()` before dispatching:
     1. User has `remindersEnabled = true` and >= 1 subscription.
     2. Current local time in `userSettings.timezone` is **outside** `[quietHoursStart, quietHoursEnd]` (supporting overnight wrap-around such as `22:00`–`07:30`).
     3. Today's local weekday (`0..6`) in `schedule_entries` is `TRAINING` (never `REST` or `RECOVERY`).
     4. User has **not** completed a `STANDARD` or `RESCUE` workout session on that local calendar date and has not already received a reminder (`lastNotifiedDate === todayLocal`).
   - Delete stale push subscriptions automatically on `web-push` HTTP `404` or `410` responses.
   - In `public/sw.js`, always display a visible notification on `push` (`event.waitUntil(self.registration.showNotification(...))`) and validate `notificationclick` URLs against `self.location.origin`.

## Alternatives Considered
1. **Background Web Worker `setInterval` Countdown**:
   - *Pros*: Off main thread.
   - *Cons*: Still suspended by iOS OS-level process freezing when screen is locked; does not survive PWA termination. Rejected.
2. **Server-Sent Timers / Frequent Polling**:
   - *Pros*: Server authoritative.
   - *Cons*: Wastes battery in gyms with poor cellular reception and still fails offline between sets. Rejected.
3. **Unconditional Daily Cron Push**:
   - *Pros*: Simpler dispatcher.
   - *Cons*: Violates ForFit's calm, non-punitive product goal by nagging users on rest days or after completed workouts. Rejected.

## Consequences
- **Positive**: Zero timer drift across iPhone screen locks; zero lost sets on reload/app switch; calm, respectful notifications compliant with Apple Web Push rules.
- **Trade-offs & Risks**: Web Push on iOS requires iOS 16.4+ and installation to Home Screen (`standalone`); desktop/non-standalone Safari users see clear Polish guidance rather than failed permission prompts.
- **Compliance / Guardrails**: Unit-test wall-clock reconciliation with Vitest fake timers + simulated `visibilitychange`; unit-test midnight-wrapping quiet hours and suppression rules; never expose `VAPID_PRIVATE_KEY` or `CRON_SECRET` to client bundles.
