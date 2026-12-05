# ADR-0003: Recovery-Aware Gamification, Biomechanical Swap Taxonomy, and Toggleable Nutrition Boundary

- **Status**: Accepted
- **Date**: 2026-12-04
- **Related Spec**: `docs/specs/forfit-mvp.md`

## Context
Conventional fitness trackers cause user churn through three design flaws: (1) punitive daily streaks that reset to zero on rest days or busy workdays, (2) rigid workout templates that stall when gym equipment is occupied, and (3) forced calorie tracking that overwhelms users focused solely on training consistency. ForFit needs domain models that bake recovery-first flexibility, biomechanical exercise equivalence, and optional nutrition visibility into the core schema and service layer.

## Decision
1. **Recovery-Aware Weekly Rhythm & Rescue Credit**:
   - Enforce `targetSessionsPerWeek` in `[1..6]` via both Zod schema validation and DB check/service guards—guaranteeing at least 1 recovery/rest day per 7-day ISO week.
   - Evaluate streaks at **weekly rhythm granularity** (`gamification_state`), supplemented by same-week guilt-free rescheduling (`schedule_entries` `"Przesuń trening"`):
     - Scheduled `REST` and `RECOVERY` days never break streaks.
     - Both `STANDARD` workouts and 10–15 min `RESCUE` sessions (`"Sesje ratunkowe"`) credit the current ISO week's session count toward `targetSessionsPerWeek`.
     - Single missed scheduled days made up later in the same ISO week preserve streak continuity.
   - Keep badge (`user_badges`) and weekly challenge (`weekly_challenges`) awards strictly **idempotent** via unique composite DB indexes (`(userId, badgeId)` and `(userId, isoWeek, challengeSlug)`).
2. **Biomechanical Exercise Swap Taxonomy (`"Maszyna zajęta? Zamień"`)**:
   - Model every exercise in `exercises` with canonical biomechanical attributes: `movementPattern` (`HORIZONTAL_PUSH`, `VERTICAL_PUSH`, `HORIZONTAL_PULL`, `VERTICAL_PULL`, `KNEE_DOMINANT`, `HIP_HINGE`, `CORE`, `CARRY_CONDITIONING`, `MOBILITY`), `primaryMuscle` (`CHEST`, `BACK`, `SHOULDERS`, `QUADS`, `HAMSTRINGS_GLUTES`, `ARMS`, `CORE`, `FULL_BODY`), `equipment` (`MACHINE`, `FREE_WEIGHT`, `CABLE`, `BODYWEIGHT`, `MOBILITY`), and `setType` (`STRENGTH`, `BODYWEIGHT`, `TIMED`, `CARDIO`).
   - Quick Swap queries alternatives matching `eq(movementPattern, current.movementPattern)` AND `eq(primaryMuscle, current.primaryMuscle)` AND `ne(equipment, current.equipment)` (prioritizing user-accessible equipment), preserving all already-logged sets in the active workout session and prefilling previous performance for the swapped exercise.
3. **Toggleable Nutrition & Hydration Module (`nutritionEnabled`)**:
   - Gate all nutrition UI (`"Żywienie"` tab in Bottom Tab Bar, Today nutrition/hydration summary card, `/zywienie` route links) behind `user_settings.nutritionEnabled`.
   - Separate lightweight `hydration_logs` (`+250 ml`, `+500 ml` quick-adds) and `nutrition_logs` (`kcal`, `proteinG`, `carbsG`, `fatG`) tables without a complex food/barcode catalog.
   - Toggling `nutritionEnabled = false` hides the UI immediately while **retaining** historical records non-destructively in SQLite/LibSQL.

## Alternatives Considered
1. **Daily Consecutive Streak Counter with Paid "Streak Freezes"**:
   - *Pros*: Common in consumer apps.
   - *Cons*: Punishes biological recovery and creates anxiety; contradicts ForFit's core product thesis. Rejected.
2. **Manual Ad-Hoc Alternative Lists (`alternativesJson` per exercise)**:
   - *Pros*: Explicit hand-picked pairs.
   - *Cons*: O(N²) curation burden and brittle when users add custom exercises. Biomechanical indexing scales automatically across all 36+ seeded and user-created exercises. Rejected.
3. **Deleting Nutrition Rows on Toggle-Off**:
   - *Pros*: Saves negligible storage.
   - *Cons*: Destroys user history if toggled off temporarily; non-destructive UI gating is safer and reversible. Rejected.

## Consequences
- **Positive**: Domain logic directly enforces guilt-free recovery, instant equipment fallback in crowded gyms, and calm progressive disclosure of nutrition tracking.
- **Trade-offs & Risks**: Weekly ISO boundary calculations (`Europe/Warsaw` or user's configured IANA timezone) require careful handling around Sunday/Monday transitions and year rollovers (`YYYY-Www`).
- **Compliance / Guardrails**: Test ISO-week rollover, single-missed-day recovery, and idempotent badge awards in `S8`; test biomechanical swap matching and set preservation in `S3`/`S4`; test non-destructive toggle visibility in `S9`/`S10`.
