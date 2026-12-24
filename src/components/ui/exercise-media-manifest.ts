export type ExerciseMediaEntry = {
  readonly id: string;
  readonly videoSrc: string;
  readonly posterSrc: string;
  readonly titlePl: string;
  readonly altPl: string;
  readonly poseKey: string;
  readonly slugs: readonly string[];
  readonly nameKeywords: readonly string[];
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

const MEDIA_ENTRIES: readonly ExerciseMediaEntry[] = [
  {
    id: "goblet-squat",
    videoSrc: "/assets/generated/goblet-squat-flow-opt.mp4",
    posterSrc: "/assets/generated/goblet-squat-poster.jpg",
    titlePl: "Przysiad kielichowy (Goblet Squat)",
    altPl:
      "Animacja techniki: Przysiad kielichowy (Goblet Squat) w pawilonie Forma i Światło",
    poseKey: "squat",
    slugs: ["przysiad-kielichowy-hantel", "goblet-squat"],
    nameKeywords: ["przysiad kielichowy", "goblet squat"],
  },
  {
    id: "pushup-pause",
    videoSrc: "/assets/generated/pushup-pause-flow-opt.mp4",
    posterSrc: "/assets/generated/02-pushup-pause-woman-keyframe.jpg",
    titlePl: "Pompki klasyczne z pauzą",
    altPl:
      "Animacja techniki: Pompka z pauzą przy podłożu w pawilonie Forma i Światło",
    poseKey: "pushup",
    slugs: ["pompki-klasyczne", "pushup-pause"],
    nameKeywords: ["pompki klasyczne", "pompka z pauzą"],
  },
  {
    id: "db-bench",
    videoSrc: "/assets/generated/db-bench-flow-opt.mp4",
    posterSrc: "/assets/generated/03-db-bench-woman-keyframe.jpg",
    titlePl: "Wyciskanie hantli na ławce poziomej",
    altPl:
      "Animacja techniki: Wyciskanie hantli na ławce poziomej w pawilonie Forma i Światło",
    poseKey: "chest-press",
    slugs: ["wyciskanie-hantli-lawka", "db-bench"],
    nameKeywords: ["wyciskanie hantli na ławce"],
  },
  {
    id: "bb-squat",
    videoSrc: "/assets/generated/bb-squat-flow-opt.mp4",
    posterSrc: "/assets/generated/04-bb-squat-woman-keyframe.jpg",
    titlePl: "Przysiad ze sztangą na plecach",
    altPl:
      "Animacja techniki: Przysiad ze sztangą na plecach w pawilonie Forma i Światło",
    poseKey: "squat",
    slugs: ["bb-squat", "przysiad-ze-sztanga"],
    nameKeywords: ["przysiad ze sztangą", "barbell squat"],
  },
  {
    id: "plank-hold",
    videoSrc: "/assets/generated/plank-hold-flow-opt.mp4",
    posterSrc: "/assets/generated/05-breathing-plank-woman-keyframe.jpg",
    titlePl: "Deska (Plank) na przedramionach",
    altPl:
      "Animacja techniki: Deska oddechowa z napięciem brzucha w pawilonie Forma i Światło",
    poseKey: "plank",
    slugs: ["deska-plank", "plank-hold"],
    nameKeywords: ["deska", "plank"],
  },
  {
    id: "ohp-db",
    videoSrc: "/assets/generated/ohp-db-flow-opt.mp4",
    posterSrc: "/assets/generated/06-ohp-db-woman-keyframe.jpg",
    titlePl: "Wyciskanie hantli nad głowę",
    altPl:
      "Animacja techniki: Wyciskanie hantli nad głowę w pawilonie Forma i Światło",
    poseKey: "overhead-press",
    slugs: ["wyciskanie-hantli-nad-glowe", "ohp-db"],
    nameKeywords: ["wyciskanie hantli nad głowę", "nad głowę"],
  },
  {
    id: "db-row",
    videoSrc: "/assets/generated/db-row-flow-opt.mp4",
    posterSrc: "/assets/generated/07-db-row-woman-keyframe.jpg",
    titlePl: "Wiosłowanie hantlem w oparciu o ławkę",
    altPl:
      "Animacja techniki: Wiosłowanie hantlem w opadzie w pawilonie Forma i Światło",
    poseKey: "row",
    slugs: ["wioslowanie-hantlem-opad", "db-row"],
    nameKeywords: ["wiosłowanie hantlem"],
  },
  {
    id: "cable-row",
    videoSrc: "/assets/generated/cable-row-flow-opt.mp4",
    posterSrc: "/assets/generated/08-cable-row-woman-keyframe.jpg",
    titlePl: "Przyciąganie linki wyciągu dolnego do brzucha",
    altPl:
      "Animacja techniki: Przyciąganie linki wyciągu dolnego w pawilonie Forma i Światło",
    poseKey: "row",
    slugs: ["wioslowanie-wyciag-dolny", "cable-row"],
    nameKeywords: ["wyciągu dolnego", "linki wyciągu dolnego"],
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

const POSE_FALLBACK_LOOKUP: Readonly<Record<string, ExerciseMediaEntry>> = {
  squat: EXERCISE_MEDIA_MAP["goblet-squat"]!,
  pushup: EXERCISE_MEDIA_MAP["pushup-pause"]!,
  "chest-press": EXERCISE_MEDIA_MAP["db-bench"]!,
  plank: EXERCISE_MEDIA_MAP["plank-hold"]!,
  "overhead-press": EXERCISE_MEDIA_MAP["ohp-db"]!,
  row: EXERCISE_MEDIA_MAP["db-row"]!,
};

/**
 * Resolves a local compressed demonstration loop and poster image for an exercise.
 * Priority: exact slug match -> Polish name keyword match -> svgPoseKey fallback.
 */
export function resolveExerciseMedia(input: {
  slug?: string | null;
  namePl?: string | null;
  svgPoseKey?: string | null;
}): ExerciseMediaEntry | null {
  const normalizedSlug = input.slug?.trim().toLowerCase();
  if (normalizedSlug) {
    const bySlug = SLUG_LOOKUP.get(normalizedSlug);
    if (bySlug) {
      return bySlug;
    }
  }

  const normalizedName = input.namePl?.trim().toLowerCase();
  if (normalizedName) {
    const byName = MEDIA_ENTRIES.find((entry) =>
      entry.nameKeywords.some((kw) => normalizedName.includes(kw))
    );
    if (byName) {
      return byName;
    }
  }

  const normalizedPose = input.svgPoseKey?.trim().toLowerCase();
  if (normalizedPose) {
    const byPose = POSE_FALLBACK_LOOKUP[normalizedPose];
    if (byPose) {
      return byPose;
    }
  }

  return null;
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
