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
  // Batch 1 (09–13) — Chest
  {
    id: "seated-chest-press-machine",
    videoSrc: "/assets/exercises/09-wyciskanie-maszyna-siedzac-flow-opt.mp4",
    posterSrc: "/assets/exercises/09-wyciskanie-maszyna-siedzac-keyframe.jpg",
    titlePl: "Wyciskanie na maszynie siedząc",
    altPl:
      "Animacja techniki: Wyciskanie na maszynie siedząc w pawilonie Forma i Światło",
    poseKey: "chest-press",
    slugs: ["wyciskanie-maszyna-siedzac"],
  },
  {
    id: "standing-cable-chest-press",
    videoSrc: "/assets/exercises/10-wyciskanie-brama-linki-flow-opt.mp4",
    posterSrc: "/assets/exercises/10-wyciskanie-brama-linki-keyframe.jpg",
    titlePl: "Wyciskanie na wyciągu stojąc",
    altPl:
      "Animacja techniki: Wyciskanie na wyciągu stojąc w pawilonie Forma i Światło",
    poseKey: "chest-press",
    slugs: ["wyciskanie-brama-linki"],
  },
  {
    id: "classic-pushup",
    videoSrc: "/assets/exercises/11-pompki-klasyczne-flow-opt.mp4",
    posterSrc: "/assets/exercises/11-pompki-klasyczne-keyframe.jpg",
    titlePl: "Pompki klasyczne",
    altPl:
      "Animacja techniki: Pompki klasyczne w pawilonie Forma i Światło",
    poseKey: "pushup",
    slugs: ["pompki-klasyczne"],
  },
  {
    id: "pec-deck-butterfly",
    videoSrc: "/assets/exercises/12-rozpietki-maszyna-butterfly-flow-opt.mp4",
    posterSrc: "/assets/exercises/12-rozpietki-maszyna-butterfly-keyframe.jpg",
    titlePl: "Rozpiętki na maszynie (Butterfly)",
    altPl:
      "Animacja techniki: Rozpiętki na maszynie (Butterfly) w pawilonie Forma i Światło",
    poseKey: "chest-fly",
    slugs: ["rozpietki-maszyna-butterfly"],
  },
  {
    id: "db-chest-fly",
    videoSrc: "/assets/exercises/13-rozpietki-hantle-skos-flow-opt.mp4",
    posterSrc: "/assets/exercises/13-rozpietki-hantle-skos-keyframe.jpg",
    titlePl: "Rozpiętki z hantlami na ławce",
    altPl:
      "Animacja techniki: Rozpiętki z hantlami na ławce w pawilonie Forma i Światło",
    poseKey: "chest-fly",
    slugs: ["rozpietki-hantle-skos"],
  },
  // Batch 2 (14–18) — Chest + Shoulders
  {
    id: "cable-chest-fly",
    videoSrc: "/assets/exercises/14-rozpietki-linki-brama-flow-opt.mp4",
    posterSrc: "/assets/exercises/14-rozpietki-linki-brama-keyframe.jpg",
    titlePl: "Rozpiętki na linkach wyciągu",
    altPl:
      "Animacja techniki: Rozpiętki na linkach wyciągu w pawilonie Forma i Światło",
    poseKey: "chest-fly",
    slugs: ["rozpietki-linki-brama"],
  },
  {
    id: "seated-shoulder-press-machine",
    videoSrc: "/assets/exercises/15-wyciskanie-barki-maszyna-flow-opt.mp4",
    posterSrc: "/assets/exercises/15-wyciskanie-barki-maszyna-keyframe.jpg",
    titlePl: "Wyciskanie nad głowę na maszynie",
    altPl:
      "Animacja techniki: Wyciskanie nad głowę na maszynie w pawilonie Forma i Światło",
    poseKey: "overhead-press",
    slugs: ["wyciskanie-barki-maszyna"],
  },
  {
    id: "seated-db-overhead-press",
    videoSrc: "/assets/exercises/16-wyciskanie-hantli-nad-glowe-flow-opt.mp4",
    posterSrc: "/assets/exercises/16-wyciskanie-hantli-nad-glowe-keyframe.jpg",
    titlePl: "Wyciskanie hantli nad głowę siedząc",
    altPl:
      "Animacja techniki: Wyciskanie hantli nad głowę siedząc w pawilonie Forma i Światło",
    poseKey: "overhead-press",
    slugs: ["wyciskanie-hantli-nad-glowe"],
  },
  {
    id: "single-arm-cable-shoulder-press",
    videoSrc: "/assets/exercises/17-wyciskanie-wyciag-jednoracz-flow-opt.mp4",
    posterSrc: "/assets/exercises/17-wyciskanie-wyciag-jednoracz-keyframe.jpg",
    titlePl: "Wyciskanie jednorącz na wyciągu dolnym",
    altPl:
      "Animacja techniki: Wyciskanie jednorącz na wyciągu dolnym w pawilonie Forma i Światło",
    poseKey: "overhead-press",
    slugs: ["wyciskanie-wyciag-jednoracz"],
  },
  {
    id: "pike-pushup",
    videoSrc: "/assets/exercises/18-pompki-pike-flow-opt.mp4",
    posterSrc: "/assets/exercises/18-pompki-pike-keyframe.jpg",
    titlePl: "Pompki w skłonie (Pike)",
    altPl:
      "Animacja techniki: Pompki w skłonie (Pike) w pawilonie Forma i Światło",
    poseKey: "overhead-press",
    slugs: ["pompki-pike"],
  },
  // Batch 3 (19–23) — Back
  {
    id: "seated-row-machine",
    videoSrc: "/assets/exercises/19-wioslowanie-maszyna-siedzac-flow-opt.mp4",
    posterSrc: "/assets/exercises/19-wioslowanie-maszyna-siedzac-keyframe.jpg",
    titlePl: "Wiosłowanie na maszynie siedząc",
    altPl:
      "Animacja techniki: Wiosłowanie na maszynie siedząc w pawilonie Forma i Światło",
    poseKey: "row",
    slugs: ["wioslowanie-maszyna-siedzac"],
  },
  {
    id: "australian-pullup",
    videoSrc: "/assets/exercises/20-wioslowanie-australijskie-flow-opt.mp4",
    posterSrc: "/assets/exercises/20-wioslowanie-australijskie-keyframe.jpg",
    titlePl: "Podciąganie australijskie pod drążkiem",
    altPl:
      "Animacja techniki: Podciąganie australijskie pod drążkiem w pawilonie Forma i Światło",
    poseKey: "row",
    slugs: ["wioslowanie-australijskie"],
  },
  {
    id: "lat-pulldown-machine",
    videoSrc: "/assets/exercises/21-sciaganie-maszyna-lat-flow-opt.mp4",
    posterSrc: "/assets/exercises/21-sciaganie-maszyna-lat-keyframe.jpg",
    titlePl: "Ściąganie ramion na maszynie (Lat Pulldown)",
    altPl:
      "Animacja techniki: Ściąganie ramion na maszynie (Lat Pulldown) w pawilonie Forma i Światło",
    poseKey: "lat-pulldown",
    slugs: ["sciaganie-maszyna-lat"],
  },
  {
    id: "cable-lat-pulldown",
    videoSrc: "/assets/exercises/22-sciaganie-drazka-wyciag-gorny-flow-opt.mp4",
    posterSrc: "/assets/exercises/22-sciaganie-drazka-wyciag-gorny-keyframe.jpg",
    titlePl: "Ściąganie drążka wyciągu górnego do klatki",
    altPl:
      "Animacja techniki: Ściąganie drążka wyciągu górnego do klatki w pawilonie Forma i Światło",
    poseKey: "lat-pulldown",
    slugs: ["sciaganie-drazka-wyciag-gorny"],
  },
  {
    id: "overhand-pullup",
    videoSrc: "/assets/exercises/23-podciaganie-nachwytem-flow-opt.mp4",
    posterSrc: "/assets/exercises/23-podciaganie-nachwytem-keyframe.jpg",
    titlePl: "Podciąganie na drążku (lub z gumą)",
    altPl:
      "Animacja techniki: Podciąganie na drążku (lub z gumą) w pawilonie Forma i Światło",
    poseKey: "lat-pulldown",
    slugs: ["podciaganie-nachwytem"],
  },
  // Batch 4 (24–28) — Back + Quads
  {
    id: "straight-arm-cable-pulldown",
    videoSrc: "/assets/exercises/24-narciarz-wyciag-gorny-flow-opt.mp4",
    posterSrc: "/assets/exercises/24-narciarz-wyciag-gorny-keyframe.jpg",
    titlePl: "Ściąganie prostych rąk na wyciągu górnym",
    altPl:
      "Animacja techniki: Ściąganie prostych rąk na wyciągu górnym w pawilonie Forma i Światło",
    poseKey: "lat-pulldown",
    slugs: ["narciarz-wyciag-gorny"],
  },
  {
    id: "leg-press-machine",
    videoSrc: "/assets/exercises/25-wypychanie-nog-suwnica-flow-opt.mp4",
    posterSrc: "/assets/exercises/25-wypychanie-nog-suwnica-keyframe.jpg",
    titlePl: "Wypychanie nóg na suwnicy (Leg Press)",
    altPl:
      "Animacja techniki: Wypychanie nóg na suwnicy (Leg Press) w pawilonie Forma i Światło",
    poseKey: "squat",
    slugs: ["wypychanie-nog-suwnica"],
  },
  {
    id: "seated-leg-extension-machine",
    videoSrc: "/assets/exercises/26-prostowanie-nog-maszyna-flow-opt.mp4",
    posterSrc: "/assets/exercises/26-prostowanie-nog-maszyna-keyframe.jpg",
    titlePl: "Prostowanie nóg siedząc na maszynie",
    altPl:
      "Animacja techniki: Prostowanie nóg siedząc na maszynie w pawilonie Forma i Światło",
    poseKey: "squat",
    slugs: ["prostowanie-nog-maszyna"],
  },
  {
    id: "stationary-db-lunges",
    videoSrc: "/assets/exercises/27-wykroki-z-hantlami-flow-opt.mp4",
    posterSrc: "/assets/exercises/27-wykroki-z-hantlami-keyframe.jpg",
    titlePl: "Wykroki z hantlami w miejscu",
    altPl:
      "Animacja techniki: Wykroki z hantlami w miejscu w pawilonie Forma i Światło",
    poseKey: "lunge",
    slugs: ["wykroki-z-hantlami"],
  },
  {
    id: "low-cable-squat",
    videoSrc: "/assets/exercises/28-przysiad-wyciag-dolny-flow-opt.mp4",
    posterSrc: "/assets/exercises/28-przysiad-wyciag-dolny-keyframe.jpg",
    titlePl: "Przysiad z linką wyciągu dolnego",
    altPl:
      "Animacja techniki: Przysiad z linką wyciągu dolnego w pawilonie Forma i Światło",
    poseKey: "squat",
    slugs: ["przysiad-wyciag-dolny"],
  },
];

/**
 * Primary lookup table keyed by canonical media ID (28 optimized HD loops).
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
