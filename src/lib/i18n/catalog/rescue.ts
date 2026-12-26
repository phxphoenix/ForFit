import type { RescueStepDto } from "@/features/rescue/contracts";
import type { Locale } from "@/lib/i18n/config";

export type RescueStepTranslation = {
  readonly title: string;
  readonly cue: string;
};

export type RescueRoutineTranslation = {
  readonly title: string;
  readonly subtitle: string;
  readonly steps: readonly RescueStepTranslation[];
};

/**
 * Idiomatic English translations for all 4 seeded rescue routines and all 26 steps (6 + 6 + 9 + 5)
 * in src/db/seed.ts, keyed strictly by canonical slug.
 */
export const RESCUE_CATALOG_EN: Readonly<
  Record<string, RescueRoutineTranslation>
> = {
  "poranne-rozruszanie": {
    title: "Equipment-Free Morning Wake-Up",
    subtitle:
      "Gently wake up your joints, spine, and circulation in 10 minutes — ideal for a low-energy morning.",
    steps: [
      {
        title: "Calm Diaphragmatic Breathing",
        cue: "Stand comfortably, inhale through your nose for 4 seconds, and take a long 6-second exhale.",
      },
      {
        title: "Kneeling Cat-Cow",
        cue: "Smoothly round and extend your spine in sync with your own breath.",
      },
      {
        title: "Short Pause & Sip of Water",
        cue: "Relax your shoulders and get ready for the next movement.",
      },
      {
        title: "90/90 Hip Mobility",
        cue: "Shift your knees slowly from side to side without forcing the range.",
      },
      {
        title: "Bodyweight Squats",
        cue: "Calm, fluid reps with a focus on joint comfort.",
      },
      {
        title: "Easy March in Place",
        cue: "Keep an even stride and let your heart rate settle to close the session.",
      },
    ],
  },

  "ulga-dla-kregoslupa": {
    title: "Spine & Hip Relief",
    subtitle:
      "A 12-minute session to unload your back after desk work and long hours of sitting.",
    steps: [
      {
        title: "Child's Pose with Deep Breathing",
        cue: "Sink your hips onto your heels, relax your neck, and breathe into your lower ribs.",
      },
      {
        title: "Side-Lying Chest Opener",
        cue: "Open your top arm on an exhale while keeping your knee resting on the floor.",
      },
      {
        title: "Transition to the Mat",
        cue: "Move calmly into lying on your back.",
      },
      {
        title: "Mat Glute Bridge",
        cue: "Lift your hips gently upward to wake up your glutes and take pressure off your lower back.",
      },
      {
        title: "Dead Bug — Gentle Stability",
        cue: "Move opposite arm and leg slowly while keeping your lower back gently pressed down.",
      },
      {
        title: "World's Greatest Stretch",
        cue: "Ease into a lunge with a gentle chest rotation on both the right and left sides.",
      },
    ],
  },

  "szybka-sila-15": {
    title: "15-Minute Quick Strength",
    subtitle:
      "A compact full-body bodyweight circuit that keeps your rhythm and energy alive on a busy day.",
    steps: [
      {
        title: "Joint Warm-Up & Marching Step",
        cue: "Arm circles and a steady march to warm up your body.",
      },
      {
        title: "Bodyweight Squat",
        cue: "Keep an even tempo and planted feet throughout the set.",
      },
      {
        title: "Rest",
        cue: "Catch your breath and shake out any tension in your legs.",
      },
      {
        title: "Classic or Wall Push-Ups",
        cue: "Adjust hand elevation to match your current energy and strength.",
      },
      {
        title: "Rest",
        cue: "Drop your shoulders and take two deep breaths.",
      },
      {
        title: "Glute Bridge",
        cue: "Smooth hip lifts with a brief pause at the top.",
      },
      {
        title: "Forearm Plank",
        cue: "Hold a calm, neutral line through your spine.",
      },
      {
        title: "Rest",
        cue: "Take a moment to settle your breathing.",
      },
      {
        title: "Pike Push-Ups + Spine Stretch",
        cue: "Close the circuit with steady reps followed by gentle cat-cow.",
      },
    ],
  },

  "wieczorne-wyciszenie": {
    title: "Evening Wind-Down & Breath",
    subtitle:
      "10 minutes of soothing movement to close the day without raising your heart rate.",
    steps: [
      {
        title: "Seated or Lying Wind-Down",
        cue: "Close your eyes, soften your jaw, and slowly lengthen each exhale.",
      },
      {
        title: "Gentle Cat-Cow",
        cue: "Move slowly without rushing, noticing each segment of your spine.",
      },
      {
        title: "Breathing Pause",
        cue: "Take three unhurried breaths with zero effort.",
      },
      {
        title: "90/90 Seated Hip Mobility",
        cue: "Open your hips gently within a comfortable range.",
      },
      {
        title: "Final Relaxation on Your Back",
        cue: "Let your body settle heavily into the mat and end the day in calm.",
      },
    ],
  },
};

export function localizeRescueTitle(
  slug: string,
  fallbackTitlePl: string,
  locale: Locale
): string {
  if (locale !== "en") {
    return fallbackTitlePl;
  }
  return RESCUE_CATALOG_EN[slug]?.title ?? fallbackTitlePl;
}

export function localizeRescueSteps(
  slug: string,
  steps: RescueStepDto[],
  locale: Locale
): RescueStepDto[] {
  if (locale !== "en") {
    return steps;
  }
  const entry = RESCUE_CATALOG_EN[slug];
  if (!entry) {
    return steps;
  }
  return steps.map((step, index) => {
    const tr = entry.steps[index];
    if (!tr) {
      return { ...step };
    }
    return {
      ...step,
      titlePl: tr.title,
      cuePl: tr.cue,
    };
  });
}

/**
 * Localizes a rescue routine DTO (title, subtitle, and per-step title/cue)
 * while strictly preserving durationSec, svgPoseKey, and kind without mutating input.
 */
export function localizeRescueRoutine<
  T extends {
    slug: string;
    titlePl: string;
    subtitlePl: string;
    steps: RescueStepDto[];
  },
>(dto: T, locale: Locale): T {
  if (locale !== "en") {
    return dto;
  }
  const entry = RESCUE_CATALOG_EN[dto.slug];
  if (!entry) {
    return dto;
  }
  return {
    ...dto,
    titlePl: entry.title,
    subtitlePl: entry.subtitle,
    steps: localizeRescueSteps(dto.slug, dto.steps, locale),
  };
}
