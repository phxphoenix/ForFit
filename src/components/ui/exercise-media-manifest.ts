export type ExerciseMediaEntry = {
  readonly id: string;
  readonly videoSrc: string;
  readonly posterSrc: string;
  readonly titlePl: string;
  readonly altPl: string;
  readonly poseKey: string;
  readonly slugs: readonly string[];
};

/**
 * Approved Forma i Światło architectural photographs copied into public/assets/generated/.
 * All paths are root-relative local assets — zero external runtime URLs.
 */
export const GENERATED_ASSETS = {
  chamberDzisiaj: "/assets/generated/forma-chamber-dzisiaj.jpg",
  oculusTimer: "/assets/generated/forma-oculus-timer.jpg",
  sanctuaryRescue: "/assets/generated/forma-sanctuary-rescue.jpg",
  colonnadeRhythm: "/assets/generated/forma-colonnade-rhythm.jpg",
  scarpaArtifacts: "/assets/generated/forma-scarpa-artifacts.jpg",
  scarpaCisternBasin: "/assets/generated/scarpa-cistern-basin.jpg",
  monolithDone: "/assets/generated/monolith-done.jpg",
  monolithStrength: "/assets/generated/monolith-strength.jpg",
  monolithRecovery: "/assets/generated/monolith-recovery.jpg",
  monolithRest: "/assets/generated/monolith-rest.jpg",
  proteinStoneChannel: "/assets/generated/protein-stone-channel.jpg",
} as const;

/**
 * Strict 1:1 mapping between each produced HD exercise demonstration loop and
 * its exact canonical exercise slug in SYSTEM_EXERCISES.
 *
 * IMPORTANT: Never add generic svgPoseKey fallbacks or fuzzy name keywords here —
 * unmapped exercises must render their architectural Modulor SVG until a dedicated
 * animation is produced for that exact exercise.
 */
const MEDIA_ENTRIES: readonly ExerciseMediaEntry[] = [
  {
    id: "goblet-squat",
    videoSrc: "/assets/generated/goblet-squat-flow-opt.mp4",
    posterSrc: "/assets/generated/goblet-squat-poster.jpg",
    titlePl: "Przysiad kielichowy z hantlem (Goblet Squat)",
    altPl:
      "Animacja techniki: Przysiad kielichowy (Goblet Squat) w pawilonie Forma i Światło",
    poseKey: "squat",
    slugs: ["przysiad-kielichowy-hantel"],
  },
  {
    id: "pushup-pause",
    videoSrc: "/assets/generated/pushup-pause-flow-opt.mp4",
    posterSrc: "/assets/generated/02-pushup-pause-woman-keyframe.jpg",
    titlePl: "Pompka z pauzą przy podłożu",
    altPl:
      "Animacja techniki: Pompka z pauzą przy podłożu w pawilonie Forma i Światło",
    poseKey: "pushup",
    slugs: ["pompka-z-pauza"],
  },
  {
    id: "db-bench",
    videoSrc: "/assets/generated/db-bench-flow-opt.mp4",
    posterSrc: "/assets/generated/03-db-bench-woman-keyframe.jpg",
    titlePl: "Wyciskanie hantli na ławce poziomej",
    altPl:
      "Animacja techniki: Wyciskanie hantli na ławce poziomej w pawilonie Forma i Światło",
    poseKey: "chest-press",
    slugs: ["wyciskanie-hantli-lawka"],
  },
  {
    id: "bb-squat",
    videoSrc: "/assets/generated/bb-squat-flow-opt.mp4",
    posterSrc: "/assets/generated/04-bb-squat-woman-keyframe.jpg",
    titlePl: "Przysiad ze sztangą na plecach",
    altPl:
      "Animacja techniki: Przysiad ze sztangą na plecach w pawilonie Forma i Światło",
    poseKey: "squat",
    slugs: ["przysiad-ze-sztanga"],
  },
  {
    id: "plank-hold",
    videoSrc: "/assets/generated/plank-hold-flow-opt.mp4",
    posterSrc: "/assets/generated/05-breathing-plank-woman-keyframe.jpg",
    titlePl: "Deska (Plank) na przedramionach",
    altPl:
      "Animacja techniki: Deska (Plank) na przedramionach w pawilonie Forma i Światło",
    poseKey: "plank",
    slugs: ["deska-plank"],
  },
  {
    id: "ohp-db",
    videoSrc: "/assets/generated/ohp-db-flow-opt.mp4",
    posterSrc: "/assets/generated/06-ohp-db-woman-keyframe.jpg",
    titlePl: "Wyciskanie hantli nad głowę stojąc",
    altPl:
      "Animacja techniki: Wyciskanie hantli nad głowę stojąc w pawilonie Forma i Światło",
    poseKey: "overhead-press",
    slugs: ["wyciskanie-hantli-nad-glowe-stojac"],
  },
  {
    id: "db-row",
    videoSrc: "/assets/generated/db-row-flow-opt.mp4",
    posterSrc: "/assets/generated/07-db-row-woman-keyframe.jpg",
    titlePl: "Wiosłowanie hantlem w oparciu o ławkę",
    altPl:
      "Animacja techniki: Wiosłowanie hantlem w oparciu o ławkę w pawilonie Forma i Światło",
    poseKey: "row",
    slugs: ["wioslowanie-hantlem-opad"],
  },
  {
    id: "cable-row",
    videoSrc: "/assets/generated/cable-row-flow-opt.mp4",
    posterSrc: "/assets/generated/08-cable-row-woman-keyframe.jpg",
    titlePl: "Przyciąganie linki wyciągu dolnego do brzucha",
    altPl:
      "Animacja techniki: Przyciąganie linki wyciągu dolnego do brzucha w pawilonie Forma i Światło",
    poseKey: "row",
    slugs: ["wioslowanie-wyciag-dolny"],
  },
];

/**
 * Primary lookup table keyed by canonical media ID (8 optimized HD loops).
 */
export const EXERCISE_MEDIA_MAP: Readonly<Record<string, ExerciseMediaEntry>> =
  Object.fromEntries(MEDIA_ENTRIES.map((entry) => [entry.id, entry]));

const SLUG_LOOKUP: ReadonlyMap<string, ExerciseMediaEntry> = new Map(
  MEDIA_ENTRIES.flatMap((entry) =>
    entry.slugs.map((slug) => [slug.toLowerCase(), entry] as const)
  )
);

/**
 * Resolves a local compressed demonstration loop and poster image strictly by exact
 * canonical exercise slug. Returns null for exercises without a dedicated animation
 * so they cleanly render their architectural Modulor SVG illustration.
 */
export function resolveExerciseMedia(input: {
  slug?: string | null;
  namePl?: string | null;
  svgPoseKey?: string | null;
}): ExerciseMediaEntry | null {
  const normalizedSlug = input.slug?.trim().toLowerCase();
  if (!normalizedSlug) {
    return null;
  }
  return SLUG_LOOKUP.get(normalizedSlug) ?? null;
}

/**
 * Additional keyframe-only portraits available in public/assets/generated/.
 */
export const EXERCISE_KEYFRAMES = {
  squatWoman: "/assets/generated/01-squat-woman-keyframe.jpg",
  pushupPauseWoman: "/assets/generated/02-pushup-pause-woman-keyframe.jpg",
  dbBenchWoman: "/assets/generated/03-db-bench-woman-keyframe.jpg",
  bbSquatWoman: "/assets/generated/04-bb-squat-woman-keyframe.jpg",
  breathingPlankWoman: "/assets/generated/05-breathing-plank-woman-keyframe.jpg",
  ohpDbWoman: "/assets/generated/06-ohp-db-woman-keyframe.jpg",
  dbRowWoman: "/assets/generated/07-db-row-woman-keyframe.jpg",
  cableRowWoman: "/assets/generated/08-cable-row-woman-keyframe.jpg",
  gobletSquatPoster: "/assets/generated/goblet-squat-poster.jpg",
} as const;
