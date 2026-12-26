import { describe, expect, it } from "vitest";
import {
  SYSTEM_BADGES,
  SYSTEM_EXERCISES,
  SYSTEM_RESCUE_ROUTINES,
} from "@/db/seed";
import { EXERCISE_MEDIA_MAP } from "@/components/ui/exercise-media-manifest";
import {
  EQUIPMENT_LABELS_PL,
  MOVEMENT_PATTERN_LABELS_PL,
  PRIMARY_MUSCLE_LABELS_PL,
  SET_TYPE_LABELS_PL,
  type ExerciseDto,
} from "@/features/exercises/contracts";
import {
  RESCUE_ENERGY_LABELS_PL,
  type RescueRoutineDto,
} from "@/features/rescue/contracts";
import type {
  BadgeDto,
  WeeklyChallengeDto,
} from "@/features/gamification/contracts";
import {
  DAY_NAMES_PL,
  DAY_SHORT_LABELS_PL,
  DAY_TYPE_LABELS_PL,
} from "@/features/schedule/contracts";
import { BODY_METRIC_LABELS_PL } from "@/features/progress/contracts";
import {
  BADGE_CATALOG_EN,
  BODY_METRIC_LABELS,
  CHALLENGE_CATALOG_EN,
  DAY_NAMES,
  DAY_SHORT_LABELS,
  DAY_TYPE_LABELS,
  EQUIPMENT_LABELS,
  EXERCISE_CATALOG_EN,
  MOVEMENT_PATTERN_LABELS,
  PRIMARY_MUSCLE_LABELS,
  RESCUE_CATALOG_EN,
  RESCUE_ENERGY_LABELS,
  SET_TYPE_LABELS,
  getBodyMetricLabel,
  getDayName,
  getDayShortLabel,
  getDayTypeLabel,
  getEquipmentLabel,
  getMovementPatternLabel,
  getPrimaryMuscleLabel,
  getRescueEnergyLabel,
  getSetTypeLabel,
  localizeBadge,
  localizeExercise,
  localizeExerciseCues,
  localizeExerciseMediaAlt,
  localizeExerciseName,
  localizeRescueRoutine,
  localizeRescueTitle,
  localizeWeeklyChallenge,
} from "@/lib/i18n/catalog";

const POLISH_DIACRITICS_RE = /[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/;

describe("System Domain Catalog Translations Parity (S3)", () => {
  describe("Exercises catalog (49 seeded system exercises)", () => {
    it("covers 100% of SYSTEM_EXERCISES slugs with matching cue counts and zero orphaned keys", () => {
      expect(SYSTEM_EXERCISES).toHaveLength(49);

      const seededSlugs = SYSTEM_EXERCISES.map((ex) => ex.slug).sort();
      const catalogSlugs = Object.keys(EXERCISE_CATALOG_EN).sort();
      expect(catalogSlugs).toEqual(seededSlugs);

      for (const exercise of SYSTEM_EXERCISES) {
        const entry = EXERCISE_CATALOG_EN[exercise.slug];
        expect(entry, `Missing translation for ${exercise.slug}`).toBeDefined();
        if (!entry) continue;

        expect(entry.name.trim().length).toBeGreaterThan(2);
        expect(entry.name).not.toMatch(POLISH_DIACRITICS_RE);
        expect(entry.cues).toHaveLength(exercise.cuesPl.length);

        for (const cue of entry.cues) {
          expect(cue.trim().length).toBeGreaterThan(5);
          expect(cue).not.toMatch(POLISH_DIACRITICS_RE);
        }
      }
    });

    it("localizes system exercises in 'en' without mutating input and preserves 'pl'", () => {
      const sample = SYSTEM_EXERCISES[0]!;
      const dto: ExerciseDto = {
        id: sample.id,
        slug: sample.slug,
        namePl: sample.namePl,
        movementPattern: sample.movementPattern,
        primaryMuscle: sample.primaryMuscle,
        equipment: sample.equipment,
        setType: sample.setType,
        cuesPl: [...sample.cuesPl],
        svgPoseKey: sample.svgPoseKey,
        videoUrl: sample.videoUrl,
        isSystem: true,
      };
      const originalCuesSnapshot = [...dto.cuesPl];

      const inPl = localizeExercise(dto, "pl");
      expect(inPl).toBe(dto);
      expect(inPl.namePl).toBe(sample.namePl);
      expect(inPl.cuesPl).toEqual(originalCuesSnapshot);

      const inEn = localizeExercise(dto, "en");
      expect(inEn).not.toBe(dto);
      expect(inEn.namePl).toBe(EXERCISE_CATALOG_EN[sample.slug]?.name);
      expect(inEn.cuesPl).toEqual(EXERCISE_CATALOG_EN[sample.slug]?.cues);
      expect(inEn.id).toBe(dto.id);
      expect(inEn.slug).toBe(dto.slug);
      expect(inEn.isSystem).toBe(true);
      // Original DTO was not mutated
      expect(dto.namePl).toBe(sample.namePl);
      expect(dto.cuesPl).toEqual(originalCuesSnapshot);
    });

    it("returns custom user-owned exercises (isSystem === false) verbatim without mutation", () => {
      const customDto: ExerciseDto = {
        id: "custom-ex-1",
        // Even if slug matches a system exercise slug, isSystem === false MUST remain verbatim
        slug: "pompki-klasyczne",
        namePl: "Moje własne pompki na poręczach",
        movementPattern: "HORIZONTAL_PUSH",
        primaryMuscle: "CHEST",
        equipment: "BODYWEIGHT",
        setType: "BODYWEIGHT",
        cuesPl: ["Trzymaj łopatki nisko.", "Spokojny oddech."],
        svgPoseKey: "pushup",
        videoUrl: null,
        isSystem: false,
      };

      const inEn = localizeExercise(customDto, "en");
      expect(inEn).toBe(customDto);
      expect(inEn.namePl).toBe("Moje własne pompki na poręczach");
      expect(inEn.cuesPl).toEqual(["Trzymaj łopatki nisko.", "Spokojny oddech."]);

      expect(
        localizeExerciseName(customDto.slug, customDto.namePl, false, "en")
      ).toBe("Moje własne pompki na poręczach");
      expect(
        localizeExerciseCues(customDto.slug, customDto.cuesPl, false, "en")
      ).toBe(customDto.cuesPl);

      // Unknown system slug falls back safely
      expect(
        localizeExerciseName("unknown-slug", "Ćwiczenie testowe", true, "en")
      ).toBe("Ćwiczenie testowe");
    });
  });

  describe("Rescue routines catalog (4 routines, 26 steps)", () => {
    it("covers 100% of SYSTEM_RESCUE_ROUTINES slugs and all 26 steps with zero orphaned keys", () => {
      expect(SYSTEM_RESCUE_ROUTINES).toHaveLength(4);
      const totalSteps = SYSTEM_RESCUE_ROUTINES.reduce(
        (sum, r) => sum + r.stepsJson.length,
        0
      );
      expect(totalSteps).toBe(26);

      const seededSlugs = SYSTEM_RESCUE_ROUTINES.map((r) => r.slug).sort();
      const catalogSlugs = Object.keys(RESCUE_CATALOG_EN).sort();
      expect(catalogSlugs).toEqual(seededSlugs);

      for (const routine of SYSTEM_RESCUE_ROUTINES) {
        const entry = RESCUE_CATALOG_EN[routine.slug];
        expect(entry, `Missing rescue translation for ${routine.slug}`).toBeDefined();
        if (!entry) continue;

        expect(entry.title.trim().length).toBeGreaterThan(2);
        expect(entry.title).not.toMatch(POLISH_DIACRITICS_RE);
        expect(entry.subtitle.trim().length).toBeGreaterThan(10);
        expect(entry.subtitle).not.toMatch(POLISH_DIACRITICS_RE);
        expect(entry.steps).toHaveLength(routine.stepsJson.length);

        for (const step of entry.steps) {
          expect(step.title.trim().length).toBeGreaterThan(2);
          expect(step.title).not.toMatch(POLISH_DIACRITICS_RE);
          expect(step.cue.trim().length).toBeGreaterThan(5);
          expect(step.cue).not.toMatch(POLISH_DIACRITICS_RE);
        }
      }
    });

    it("localizes rescue routine title, subtitle, and steps while preserving durationSec, svgPoseKey, and kind", () => {
      const sample = SYSTEM_RESCUE_ROUTINES[2]!; // szybka-sila-15 (9 steps with WORK/REST)
      const dto: RescueRoutineDto = {
        id: sample.id,
        slug: sample.slug,
        titlePl: sample.titlePl,
        subtitlePl: sample.subtitlePl,
        durationMinutes: sample.durationMinutes,
        energyLevel: sample.energyLevel,
        steps: sample.stepsJson.map((s) => ({ ...s })),
      };

      expect(localizeRescueRoutine(dto, "pl")).toBe(dto);

      const inEn = localizeRescueRoutine(dto, "en");
      const entry = RESCUE_CATALOG_EN[sample.slug]!;
      expect(inEn.titlePl).toBe(entry.title);
      expect(inEn.subtitlePl).toBe(entry.subtitle);
      expect(inEn.durationMinutes).toBe(dto.durationMinutes);
      expect(inEn.energyLevel).toBe(dto.energyLevel);
      expect(inEn.steps).toHaveLength(dto.steps.length);

      inEn.steps.forEach((step, idx) => {
        const orig = dto.steps[idx]!;
        const tr = entry.steps[idx]!;
        expect(step.titlePl).toBe(tr.title);
        expect(step.cuePl).toBe(tr.cue);
        expect(step.durationSec).toBe(orig.durationSec);
        expect(step.svgPoseKey).toBe(orig.svgPoseKey);
        expect(step.kind).toBe(orig.kind);
      });

      expect(localizeRescueTitle(sample.slug, sample.titlePl, "en")).toBe(
        entry.title
      );
      expect(localizeRescueTitle(sample.slug, sample.titlePl, "pl")).toBe(
        sample.titlePl
      );
      expect(localizeRescueTitle("unknown-rescue", "Custom rescue", "en")).toBe(
        "Custom rescue"
      );
    });
  });

  describe("Gamification catalog (6 badges & weekly challenges)", () => {
    it("covers 100% of SYSTEM_BADGES slugs with zero orphaned keys", () => {
      expect(SYSTEM_BADGES).toHaveLength(6);

      const seededSlugs = SYSTEM_BADGES.map((b) => b.slug).sort();
      const catalogSlugs = Object.keys(BADGE_CATALOG_EN).sort();
      expect(catalogSlugs).toEqual(seededSlugs);

      for (const badge of SYSTEM_BADGES) {
        const entry = BADGE_CATALOG_EN[badge.slug];
        expect(entry, `Missing badge translation for ${badge.slug}`).toBeDefined();
        if (!entry) continue;

        expect(entry.title.trim().length).toBeGreaterThan(2);
        expect(entry.title).not.toMatch(POLISH_DIACRITICS_RE);
        expect(entry.description.trim().length).toBeGreaterThan(10);
        expect(entry.description).not.toMatch(POLISH_DIACRITICS_RE);
      }
    });

    it("localizes BadgeDto cleanly in 'en' and preserves 'pl'", () => {
      const sample = SYSTEM_BADGES[0]!;
      const dto: BadgeDto = {
        id: sample.id,
        slug: sample.slug,
        titlePl: sample.titlePl,
        descriptionPl: sample.descriptionPl,
        iconKey: sample.iconKey,
        earned: true,
        awardedAt: "2026-05-04T10:00:00.000Z",
      };

      expect(localizeBadge(dto, "pl")).toBe(dto);

      const inEn = localizeBadge(dto, "en");
      expect(inEn.titlePl).toBe(BADGE_CATALOG_EN[sample.slug]?.title);
      expect(inEn.descriptionPl).toBe(BADGE_CATALOG_EN[sample.slug]?.description);
      expect(inEn.earned).toBe(true);
      expect(inEn.awardedAt).toBe(dto.awardedAt);
      expect(inEn.iconKey).toBe(dto.iconKey);
    });

    it("localizes weekly challenges including singular/plural target counts", () => {
      expect(Object.keys(CHALLENGE_CATALOG_EN).sort()).toEqual([
        "dzien-regeneracji",
        "tygodniowy-rytm",
      ]);

      const rhythmSingle: WeeklyChallengeDto = {
        id: "ch-1",
        isoWeek: "2026-W19",
        challengeSlug: "tygodniowy-rytm",
        titlePl: "Spokojny rytm tygodnia",
        descriptionPl: "Wykonaj 1 sesję treningową lub ratunkową w tym tygodniu.",
        targetCount: 1,
        currentCount: 0,
        completedAt: null,
      };
      const rhythmMulti: WeeklyChallengeDto = {
        ...rhythmSingle,
        id: "ch-2",
        targetCount: 3,
        descriptionPl: "Wykonaj 3 sesje treningowe lub ratunkowe w tym tygodniu.",
      };
      const recovery: WeeklyChallengeDto = {
        id: "ch-3",
        isoWeek: "2026-W19",
        challengeSlug: "dzien-regeneracji",
        titlePl: "Czas na regenerację",
        descriptionPl:
          "Zaplanuj co najmniej jeden dzień odpoczynku lub mobilizacji.",
        targetCount: 1,
        currentCount: 1,
        completedAt: "2026-05-04T10:00:00.000Z",
      };

      expect(localizeWeeklyChallenge(rhythmSingle, "pl")).toBe(rhythmSingle);

      const enSingle = localizeWeeklyChallenge(rhythmSingle, "en");
      expect(enSingle.titlePl).not.toMatch(POLISH_DIACRITICS_RE);
      expect(enSingle.descriptionPl).toContain("1 training or rescue session");
      expect(enSingle.descriptionPl).not.toContain("1 training or rescue sessions");

      const enMulti = localizeWeeklyChallenge(rhythmMulti, "en");
      expect(enMulti.descriptionPl).toContain("3 training or rescue sessions");

      const enRecovery = localizeWeeklyChallenge(recovery, "en");
      expect(enRecovery.titlePl).not.toMatch(POLISH_DIACRITICS_RE);
      expect(enRecovery.descriptionPl).not.toMatch(POLISH_DIACRITICS_RE);
    });
  });

  describe("Bilingual enum labels parity", () => {
    it("maintains exact Polish parity with existing feature contracts and complete English coverage", () => {
      expect(DAY_NAMES.pl).toEqual(DAY_NAMES_PL);
      expect(DAY_NAMES.en).toHaveLength(7);
      expect(DAY_SHORT_LABELS.pl).toEqual(DAY_SHORT_LABELS_PL);
      expect(DAY_SHORT_LABELS.en).toHaveLength(7);

      expect(DAY_TYPE_LABELS.pl).toEqual(DAY_TYPE_LABELS_PL);
      expect(Object.keys(DAY_TYPE_LABELS.en).sort()).toEqual(
        Object.keys(DAY_TYPE_LABELS.pl).sort()
      );

      expect(PRIMARY_MUSCLE_LABELS.pl).toEqual(PRIMARY_MUSCLE_LABELS_PL);
      expect(Object.keys(PRIMARY_MUSCLE_LABELS.en).sort()).toEqual(
        Object.keys(PRIMARY_MUSCLE_LABELS.pl).sort()
      );

      expect(EQUIPMENT_LABELS.pl).toEqual(EQUIPMENT_LABELS_PL);
      expect(Object.keys(EQUIPMENT_LABELS.en).sort()).toEqual(
        Object.keys(EQUIPMENT_LABELS.pl).sort()
      );

      expect(MOVEMENT_PATTERN_LABELS.pl).toEqual(MOVEMENT_PATTERN_LABELS_PL);
      expect(Object.keys(MOVEMENT_PATTERN_LABELS.en).sort()).toEqual(
        Object.keys(MOVEMENT_PATTERN_LABELS.pl).sort()
      );

      expect(SET_TYPE_LABELS.pl).toEqual(SET_TYPE_LABELS_PL);
      expect(Object.keys(SET_TYPE_LABELS.en).sort()).toEqual(
        Object.keys(SET_TYPE_LABELS.pl).sort()
      );

      expect(RESCUE_ENERGY_LABELS.pl).toEqual(RESCUE_ENERGY_LABELS_PL);
      expect(Object.keys(RESCUE_ENERGY_LABELS.en).sort()).toEqual(
        Object.keys(RESCUE_ENERGY_LABELS.pl).sort()
      );

      for (const [field, meta] of Object.entries(BODY_METRIC_LABELS_PL)) {
        const plEntry =
          BODY_METRIC_LABELS.pl[field as keyof typeof BODY_METRIC_LABELS_PL];
        const enEntry =
          BODY_METRIC_LABELS.en[field as keyof typeof BODY_METRIC_LABELS_PL];
        expect(plEntry.label).toBe(meta.labelPl);
        expect(plEntry.unit).toBe(meta.unit);
        expect(enEntry.label.trim().length).toBeGreaterThan(1);
        expect(enEntry.label).not.toMatch(POLISH_DIACRITICS_RE);
        expect(enEntry.unit).toBe(meta.unit);
      }

      // Spot check getter helpers
      expect(getDayName(0, "en")).toBe("Monday");
      expect(getDayName(6, "pl")).toBe("Niedziela");
      expect(getDayShortLabel(0, "en")).toBe("Mon");
      expect(getDayShortLabel(2, "pl")).toBe("Śr");
      expect(getDayTypeLabel("RECOVERY", "en")).toBe("Recovery");
      expect(getPrimaryMuscleLabel("HAMSTRINGS_GLUTES", "en")).toBe(
        "Glutes & Hamstrings"
      );
      expect(getEquipmentLabel("FREE_WEIGHT", "en")).toBe("Free weights");
      expect(getMovementPatternLabel("HIP_HINGE", "en")).toBe("Hip hinge");
      expect(getSetTypeLabel("STRENGTH", "en")).toBe("Strength (kg × reps)");
      expect(getRescueEnergyLabel("LOW", "en")).toBe("Low energy");
      expect(getBodyMetricLabel("weightKg", "en")).toEqual({
        label: "Body weight",
        unit: "kg",
      });
    });
  });

  describe("Exercise media alt text localization (28 HD loops)", () => {
    it("localizes alt text for all 28 entries in EXERCISE_MEDIA_MAP", () => {
      const entries = Object.values(EXERCISE_MEDIA_MAP);
      expect(entries).toHaveLength(28);

      for (const entry of entries) {
        const primarySlug = entry.slugs[0];
        expect(primarySlug).toBeDefined();
        const enAlt = localizeExerciseMediaAlt(primarySlug, entry.altPl, "en");
        const plAlt = localizeExerciseMediaAlt(primarySlug, entry.altPl, "pl");

        expect(plAlt).toBe(entry.altPl);
        expect(enAlt).toContain("Technique animation:");
        expect(enAlt).toContain(EXERCISE_CATALOG_EN[primarySlug!]?.name ?? "");
        expect(enAlt).not.toContain("Animacja techniki:");
      }

      expect(localizeExerciseMediaAlt(null, "Fallback alt", "en")).toBe(
        "Fallback alt"
      );
      expect(
        localizeExerciseMediaAlt("custom-unmapped-slug", "Fallback alt", "en")
      ).toBe("Fallback alt");
    });
  });
});
