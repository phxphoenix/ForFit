import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { eq } from "drizzle-orm";
import type { AppDb } from "@/db";
import {
  badges,
  bodyMetrics,
  exercises,
  gamificationState,
  hydrationLogs,
  nutritionLogs,
  rescueRoutines,
  scheduleEntries,
  userBadges,
  weeklyChallenges,
  workoutSessions,
  workoutSets,
  workoutTemplateItems,
  workoutTemplates,
  type EquipmentType,
  type MovementPattern,
  type PrimaryMuscle,
  type RescueStep,
  type SetType,
} from "@/db/schema";
import {
  getIsoWeekString,
  getLocalDateString,
  shiftLocalDateDays,
} from "@/lib/dates";

type SeedExercise = {
  id: string;
  slug: string;
  namePl: string;
  movementPattern: MovementPattern;
  primaryMuscle: PrimaryMuscle;
  equipment: EquipmentType;
  setType: SetType;
  cuesPl: string[];
  svgPoseKey: string;
  videoUrl: string | null;
};

type SeedRescueRoutine = {
  id: string;
  slug: string;
  titlePl: string;
  subtitlePl: string;
  durationMinutes: number;
  energyLevel: "LOW" | "MODERATE";
  stepsJson: RescueStep[];
};

type SeedBadge = {
  id: string;
  slug: string;
  titlePl: string;
  descriptionPl: string;
  iconKey: string;
};

export const SYSTEM_EXERCISES: SeedExercise[] = [
  // HORIZONTAL_PUSH - CHEST (press)
  {
    id: "ex-wyciskanie-maszyna-siedzac",
    slug: "wyciskanie-maszyna-siedzac",
    namePl: "Wyciskanie na maszynie siedząc",
    movementPattern: "HORIZONTAL_PUSH",
    primaryMuscle: "CHEST",
    equipment: "MACHINE",
    setType: "STRENGTH",
    cuesPl: [
      "Ściągnij łopatki delikatnie do siebie i oprzyj plecy stabilnie o oparcie.",
      "Wypchnij uchwyty płynnie z wydechem, bez przeprostu w łokciach.",
      "Wracaj kontrolowanym ruchem przez około 2 sekundy.",
    ],
    svgPoseKey: "chest-press",
    videoUrl: null,
  },
  {
    id: "ex-wyciskanie-hantli-lawka",
    slug: "wyciskanie-hantli-lawka",
    namePl: "Wyciskanie hantli na ławce poziomej",
    movementPattern: "HORIZONTAL_PUSH",
    primaryMuscle: "CHEST",
    equipment: "FREE_WEIGHT",
    setType: "STRENGTH",
    cuesPl: [
      "Ustaw stopy stabilnie na podłodze, a łokcie prowadź pod kątem ~45° od tułowia.",
      "Opuść hantle spokojnie do linii klatki piersiowej.",
      "Wypchnij w górę spokojnym torem bez zderzania ciężarów.",
    ],
    svgPoseKey: "chest-press",
    videoUrl: null,
  },
  {
    id: "ex-wyciskanie-brama-linki",
    slug: "wyciskanie-brama-linki",
    namePl: "Wyciskanie na wyciągu stojąc",
    movementPattern: "HORIZONTAL_PUSH",
    primaryMuscle: "CHEST",
    equipment: "CABLE",
    setType: "STRENGTH",
    cuesPl: [
      "Zrób wykrok jedną nogą dla stabilnej pozycji tułowia.",
      "Prowadź dłonie przed klatkę piersiową po łagodnym łuku.",
    ],
    svgPoseKey: "chest-press",
    videoUrl: null,
  },
  {
    id: "ex-pompki-klasyczne",
    slug: "pompki-klasyczne",
    namePl: "Pompki klasyczne",
    movementPattern: "HORIZONTAL_PUSH",
    primaryMuscle: "CHEST",
    equipment: "BODYWEIGHT",
    setType: "BODYWEIGHT",
    cuesPl: [
      "Utrzymuj ciało w jednej spokojnej linii od głowy do pięt.",
      "Opuść klatkę blisko podłoża, prowadząc łokcie lekko pod kątem.",
      "W razie potrzeby oprzyj dłonie wyżej (np. o ławkę).",
    ],
    svgPoseKey: "pushup",
    videoUrl: null,
  },
  {
    id: "ex-pompka-z-pauza",
    slug: "pompka-z-pauza",
    namePl: "Pompka z pauzą przy podłożu",
    movementPattern: "HORIZONTAL_PUSH",
    primaryMuscle: "CHEST",
    equipment: "BODYWEIGHT",
    setType: "BODYWEIGHT",
    cuesPl: [
      "Utrzymuj jedną linię od pięt do czubka głowy, dłonie ustaw pod barkami.",
      "Opuść klatkę tuż nad podłogę i zatrzymaj ruch na pełną 1 sekundę z napiętym brzuchem.",
      "Wypchnij się płynnie w górę z wydechem, nie pozwalając biodrom opadać.",
    ],
    svgPoseKey: "pushup",
    videoUrl: null,
  },

  // HORIZONTAL_PUSH - CHEST (fly)
  {
    id: "ex-rozpietki-maszyna-butterfly",
    slug: "rozpietki-maszyna-butterfly",
    namePl: "Rozpiętki na maszynie (Butterfly)",
    movementPattern: "HORIZONTAL_PUSH",
    primaryMuscle: "CHEST",
    equipment: "MACHINE",
    setType: "STRENGTH",
    cuesPl: [
      "Ustaw siedzisko tak, aby dłonie znajdowały się na wysokości środka klatki.",
      "Złącz ramiona płynnie, utrzymując miękkie łokcie.",
    ],
    svgPoseKey: "chest-fly",
    videoUrl: null,
  },
  {
    id: "ex-rozpietki-hantle-skos",
    slug: "rozpietki-hantle-skos",
    namePl: "Rozpiętki z hantlami na ławce",
    movementPattern: "HORIZONTAL_PUSH",
    primaryMuscle: "CHEST",
    equipment: "FREE_WEIGHT",
    setType: "STRENGTH",
    cuesPl: [
      "Utrzymuj lekkie ugięcie w łokciach przez cały zakres ruchu.",
      "Rozkładaj ramiona na boki do przyjemnego rozciągnięcia klatki.",
    ],
    svgPoseKey: "chest-fly",
    videoUrl: null,
  },
  {
    id: "ex-rozpietki-linki-brama",
    slug: "rozpietki-linki-brama",
    namePl: "Rozpiętki na linkach wyciągu",
    movementPattern: "HORIZONTAL_PUSH",
    primaryMuscle: "CHEST",
    equipment: "CABLE",
    setType: "STRENGTH",
    cuesPl: [
      "Pochyl tułów lekko w przód i ustabilizuj brzuch.",
      "Przyciągnij uchwyty przed siebie, skupiając się na pracy klatki.",
    ],
    svgPoseKey: "chest-fly",
    videoUrl: null,
  },

  // VERTICAL_PUSH - SHOULDERS
  {
    id: "ex-wyciskanie-barki-maszyna",
    slug: "wyciskanie-barki-maszyna",
    namePl: "Wyciskanie nad głowę na maszynie",
    movementPattern: "VERTICAL_PUSH",
    primaryMuscle: "SHOULDERS",
    equipment: "MACHINE",
    setType: "STRENGTH",
    cuesPl: [
      "Oprzyj plecy o siedzisko i nie unoś barków do uszu.",
      "Wyciśnij ciężar pionowo w górę, kontrolując opuszczanie.",
    ],
    svgPoseKey: "overhead-press",
    videoUrl: null,
  },
  {
    id: "ex-wyciskanie-hantli-nad-glowe",
    slug: "wyciskanie-hantli-nad-glowe",
    namePl: "Wyciskanie hantli nad głowę siedząc",
    movementPattern: "VERTICAL_PUSH",
    primaryMuscle: "SHOULDERS",
    equipment: "FREE_WEIGHT",
    setType: "STRENGTH",
    cuesPl: [
      "Napnij lekko brzuch, aby nie wyginać dolnego odcinka pleców.",
      "Prowadź łokcie delikatnie przed linią tułowia.",
    ],
    svgPoseKey: "overhead-press",
    videoUrl: null,
  },
  {
    id: "ex-wyciskanie-hantli-nad-glowe-stojac",
    slug: "wyciskanie-hantli-nad-glowe-stojac",
    namePl: "Wyciskanie hantli nad głowę stojąc",
    movementPattern: "VERTICAL_PUSH",
    primaryMuscle: "SHOULDERS",
    equipment: "FREE_WEIGHT",
    setType: "STRENGTH",
    cuesPl: [
      "Stań stabilnie na szerokość bioder, napnij pośladki i żebra, delikatnie schowaj brodę.",
      "Wyciskaj hantle pionowo w górę nad linię uszu z wydechem, bez przeprostu w lędźwiach.",
      "Opuszczaj ciężar spokojnie i kontrolowanie do linii barków.",
    ],
    svgPoseKey: "overhead-press",
    videoUrl: null,
  },
  {
    id: "ex-wyciskanie-wyciag-jednoracz",
    slug: "wyciskanie-wyciag-jednoracz",
    namePl: "Wyciskanie jednorącz na wyciągu dolnym",
    movementPattern: "VERTICAL_PUSH",
    primaryMuscle: "SHOULDERS",
    equipment: "CABLE",
    setType: "STRENGTH",
    cuesPl: [
      "Ustaw wyciąg nisko i stań przodem lub lekko bokiem.",
      "Wyciskaj ramię płynnie nad głowę bez pochylania tułowia.",
    ],
    svgPoseKey: "overhead-press",
    videoUrl: null,
  },
  {
    id: "ex-pompki-pike",
    slug: "pompki-pike",
    namePl: "Pompki w skłonie (Pike)",
    movementPattern: "VERTICAL_PUSH",
    primaryMuscle: "SHOULDERS",
    equipment: "BODYWEIGHT",
    setType: "BODYWEIGHT",
    cuesPl: [
      "Unieś biodra wysoko w kształt odwróconej litery V.",
      "Opuść czubek głowy między dłonie i wypchnij się płynnie w górę.",
    ],
    svgPoseKey: "overhead-press",
    videoUrl: null,
  },

  // HORIZONTAL_PULL - BACK
  {
    id: "ex-wioslowanie-maszyna-siedzac",
    slug: "wioslowanie-maszyna-siedzac",
    namePl: "Wiosłowanie na maszynie siedząc",
    movementPattern: "HORIZONTAL_PULL",
    primaryMuscle: "BACK",
    equipment: "MACHINE",
    setType: "STRENGTH",
    cuesPl: [
      "Oprzyj klatkę o poduszkę i zacznij ruch od cofnięcia łopatek.",
      "Prowadź łokcie blisko ciała bez szarpania tułowiem.",
    ],
    svgPoseKey: "row",
    videoUrl: null,
  },
  {
    id: "ex-wioslowanie-hantlem-opad",
    slug: "wioslowanie-hantlem-opad",
    namePl: "Wiosłowanie hantlem w oparciu o ławkę",
    movementPattern: "HORIZONTAL_PULL",
    primaryMuscle: "BACK",
    equipment: "FREE_WEIGHT",
    setType: "STRENGTH",
    cuesPl: [
      "Utrzymuj proste plecy równolegle do ławki.",
      "Przyciągaj hantel w stronę biodra, a nie do barku.",
    ],
    svgPoseKey: "row",
    videoUrl: null,
  },
  {
    id: "ex-wioslowanie-wyciag-dolny",
    slug: "wioslowanie-wyciag-dolny",
    namePl: "Przyciąganie linki wyciągu dolnego do brzucha",
    movementPattern: "HORIZONTAL_PULL",
    primaryMuscle: "BACK",
    equipment: "CABLE",
    setType: "STRENGTH",
    cuesPl: [
      "Usiądź prosto, lekko ugnij kolana i otwórz klatkę piersiową.",
      "Przyciągnij uchwyt do dolnej części brzucha z krótką pauzą.",
    ],
    svgPoseKey: "row",
    videoUrl: null,
  },
  {
    id: "ex-wioslowanie-australijskie",
    slug: "wioslowanie-australijskie",
    namePl: "Podciąganie australijskie pod drążkiem",
    movementPattern: "HORIZONTAL_PULL",
    primaryMuscle: "BACK",
    equipment: "BODYWEIGHT",
    setType: "BODYWEIGHT",
    cuesPl: [
      "Ustaw drążek na wysokości pasa i utrzymuj ciało w jednej linii.",
      "Przyciągnij klatkę piersiową do drążka, ściągając łopatki.",
    ],
    svgPoseKey: "row",
    videoUrl: null,
  },

  // VERTICAL_PULL - BACK
  {
    id: "ex-sciaganie-maszyna-lat",
    slug: "sciaganie-maszyna-lat",
    namePl: "Ściąganie ramion na maszynie (Lat Pulldown)",
    movementPattern: "VERTICAL_PULL",
    primaryMuscle: "BACK",
    equipment: "MACHINE",
    setType: "STRENGTH",
    cuesPl: [
      "Zablokuj uda pod wałkami i utrzymuj wyprostowaną sylwetkę.",
      "Pociągnij uchwyty w dół, kierując łokcie w stronę bioder.",
    ],
    svgPoseKey: "lat-pulldown",
    videoUrl: null,
  },
  {
    id: "ex-sciaganie-drazka-wyciag-gorny",
    slug: "sciaganie-drazka-wyciag-gorny",
    namePl: "Ściąganie drążka wyciągu górnego do klatki",
    movementPattern: "VERTICAL_PULL",
    primaryMuscle: "BACK",
    equipment: "CABLE",
    setType: "STRENGTH",
    cuesPl: [
      "Chwyć drążek nieco szerzej niż szerokość barków.",
      "Ściągnij drążek do górnej części klatki bez odchylania się mocno w tył.",
    ],
    svgPoseKey: "lat-pulldown",
    videoUrl: null,
  },
  {
    id: "ex-podciaganie-nachwytem",
    slug: "podciaganie-nachwytem",
    namePl: "Podciąganie na drążku (lub z gumą)",
    movementPattern: "VERTICAL_PULL",
    primaryMuscle: "BACK",
    equipment: "BODYWEIGHT",
    setType: "BODYWEIGHT",
    cuesPl: [
      "Zacznij ruch z aktywnego zwisu, obniżając łopatki.",
      "Podciągaj klatkę w kierunku drążka z płynnym zejściem w dół.",
    ],
    svgPoseKey: "lat-pulldown",
    videoUrl: null,
  },
  {
    id: "ex-narciarz-wyciag-gorny",
    slug: "narciarz-wyciag-gorny",
    namePl: "Ściąganie prostych rąk na wyciągu górnym",
    movementPattern: "VERTICAL_PULL",
    primaryMuscle: "BACK",
    equipment: "CABLE",
    setType: "STRENGTH",
    cuesPl: [
      "Pochyl tułów lekko w przód i zachowaj proste, lecz luźne łokcie.",
      "Prowadź drążek lub linki do ud ruchem mięśni najszerszych grzbietu.",
    ],
    svgPoseKey: "lat-pulldown",
    videoUrl: null,
  },

  // KNEE_DOMINANT - QUADS
  {
    id: "ex-wypychanie-nog-suwnica",
    slug: "wypychanie-nog-suwnica",
    namePl: "Wypychanie nóg na suwnicy (Leg Press)",
    movementPattern: "KNEE_DOMINANT",
    primaryMuscle: "QUADS",
    equipment: "MACHINE",
    setType: "STRENGTH",
    cuesPl: [
      "Ustaw stopy na szerokość bioder i utrzymuj cały odcinek lędźwiowy na oparciu.",
      "Opuść platformę kontrolowanie i wypchnij bez blokowania kolan.",
    ],
    svgPoseKey: "squat",
    videoUrl: null,
  },
  {
    id: "ex-prostowanie-nog-maszyna",
    slug: "prostowanie-nog-maszyna",
    namePl: "Prostowanie nóg siedząc na maszynie",
    movementPattern: "KNEE_DOMINANT",
    primaryMuscle: "QUADS",
    equipment: "MACHINE",
    setType: "STRENGTH",
    cuesPl: [
      "Dopasuj oś obrotu maszyny do wysokości kolan.",
      "Wyprostuj nogi płynnie i przytrzymaj napięcie przez 1 sekundę.",
    ],
    svgPoseKey: "squat",
    videoUrl: null,
  },
  {
    id: "ex-przysiad-kielichowy-hantel",
    slug: "przysiad-kielichowy-hantel",
    namePl: "Przysiad kielichowy z hantlem (Goblet Squat)",
    movementPattern: "KNEE_DOMINANT",
    primaryMuscle: "QUADS",
    equipment: "FREE_WEIGHT",
    setType: "STRENGTH",
    cuesPl: [
      "Trzymaj hantel blisko klatki piersiowej, łokcie skieruj w dół.",
      "Zejdź spokojnie między kolana, utrzymując całe stopy na ziemi.",
    ],
    svgPoseKey: "squat",
    videoUrl: null,
  },
  {
    id: "ex-przysiad-ze-sztanga",
    slug: "przysiad-ze-sztanga",
    namePl: "Przysiad ze sztangą na plecach",
    movementPattern: "KNEE_DOMINANT",
    primaryMuscle: "QUADS",
    equipment: "FREE_WEIGHT",
    setType: "STRENGTH",
    cuesPl: [
      "Ułóż sztangę stabilnie na górnej części pleców, rozłóż ciężar równomiernie na środku stopy i napnij brzuch.",
      "Prowadź kolana w linii palców stóp, schodząc płynnie poniżej równoległości z wdechem przeponowym.",
      "Wstań dynamicznie z wydechem, nie zaokrąglając odcinka lędźwiowego w dolnej pozycji.",
    ],
    svgPoseKey: "squat",
    videoUrl: null,
  },
  {
    id: "ex-wykroki-z-hantlami",
    slug: "wykroki-z-hantlami",
    namePl: "Wykroki z hantlami w miejscu",
    movementPattern: "KNEE_DOMINANT",
    primaryMuscle: "QUADS",
    equipment: "FREE_WEIGHT",
    setType: "STRENGTH",
    cuesPl: [
      "Zrób naturalny krok w przód lub w tył i opuść tylne kolano w stronę maty.",
      "Odpychaj się mocno całą przednią stopą.",
    ],
    svgPoseKey: "lunge",
    videoUrl: null,
  },
  {
    id: "ex-przysiad-wyciag-dolny",
    slug: "przysiad-wyciag-dolny",
    namePl: "Przysiad z linką wyciągu dolnego",
    movementPattern: "KNEE_DOMINANT",
    primaryMuscle: "QUADS",
    equipment: "CABLE",
    setType: "STRENGTH",
    cuesPl: [
      "Trzymaj uchwyt wyciągu przed sobą, wykorzystując lekki przeciwciężar.",
      "Prowadź kolana zgodnie z kierunkiem palców stóp.",
    ],
    svgPoseKey: "squat",
    videoUrl: null,
  },
  {
    id: "ex-przysiad-klasyczny-ciezar-ciala",
    slug: "przysiad-klasyczny-ciezar-ciala",
    namePl: "Przysiad klasyczny bez obciążenia",
    movementPattern: "KNEE_DOMINANT",
    primaryMuscle: "QUADS",
    equipment: "BODYWEIGHT",
    setType: "BODYWEIGHT",
    cuesPl: [
      "Rozstaw stopy nieco szerzej niż biodra i napnij delikatnie brzuch.",
      "Zejdź spokojnie w dół, oddychając równomiernie.",
    ],
    svgPoseKey: "squat",
    videoUrl: null,
  },

  // HIP_HINGE - HAMSTRINGS_GLUTES
  {
    id: "ex-uginanie-nog-maszyna",
    slug: "uginanie-nog-maszyna",
    namePl: "Uginanie nóg leżąc na maszynie",
    movementPattern: "HIP_HINGE",
    primaryMuscle: "HAMSTRINGS_GLUTES",
    equipment: "MACHINE",
    setType: "STRENGTH",
    cuesPl: [
      "Przyciśnij biodra łagodnie do ławki podczas całego ruchu.",
      "Zginaj kolana płynnie, wracając powoli do pełnego wyprostu.",
    ],
    svgPoseKey: "hinge",
    videoUrl: null,
  },
  {
    id: "ex-rumunski-martwy-ciag-hantle",
    slug: "rumunski-martwy-ciag-hantle",
    namePl: "Rumuński martwy ciąg z hantlami (RDL)",
    movementPattern: "HIP_HINGE",
    primaryMuscle: "HAMSTRINGS_GLUTES",
    equipment: "FREE_WEIGHT",
    setType: "STRENGTH",
    cuesPl: [
      "Cofaj biodra w tył jak przy zamykaniu drzwi, trzymając hantle blisko ud.",
      "Zachowaj proste plecy i zejdź do momentu rozciągnięcia tyłu ud.",
    ],
    svgPoseKey: "hinge",
    videoUrl: null,
  },
  {
    id: "ex-hip-thrust-sztanga",
    slug: "hip-thrust-sztanga",
    namePl: "Unoszenie bioder ze sztangą (Hip Thrust)",
    movementPattern: "HIP_HINGE",
    primaryMuscle: "HAMSTRINGS_GLUTES",
    equipment: "FREE_WEIGHT",
    setType: "STRENGTH",
    cuesPl: [
      "Oprzyj dolną krawędź łopatek o ławkę, a wzrok skieruj przed siebie.",
      "Unieś biodra do pełnego wyprostu i napnij pośladki na 1 sekundę.",
    ],
    svgPoseKey: "glute-bridge",
    videoUrl: null,
  },
  {
    id: "ex-przeciaganie-linki-miedzy-nogami",
    slug: "przeciaganie-linki-miedzy-nogami",
    namePl: "Przeciąganie linki wyciągu dolnego (Pull-Through)",
    movementPattern: "HIP_HINGE",
    primaryMuscle: "HAMSTRINGS_GLUTES",
    equipment: "CABLE",
    setType: "STRENGTH",
    cuesPl: [
      "Stań tyłem do wyciągu, trzymając sznur między nogami.",
      "Cofnij biodra w tył z prostymi plecami, a następnie wypchnij je w przód.",
    ],
    svgPoseKey: "hinge",
    videoUrl: null,
  },
  {
    id: "ex-mostek-biodrowy",
    slug: "mostek-biodrowy",
    namePl: "Mostek biodrowy na macie (Glute Bridge)",
    movementPattern: "HIP_HINGE",
    primaryMuscle: "HAMSTRINGS_GLUTES",
    equipment: "BODYWEIGHT",
    setType: "BODYWEIGHT",
    cuesPl: [
      "Połóż się na plecach, ugnij kolana i oprzyj pięty blisko pośladków.",
      "Unieś biodra w górę z wydechem bez nadmiernego wyginania lędźwi.",
    ],
    svgPoseKey: "glute-bridge",
    videoUrl: null,
  },

  // ARMS (Biceps & Triceps)
  {
    id: "ex-uginanie-ramion-modlitewnik-maszyna",
    slug: "uginanie-ramion-modlitewnik-maszyna",
    namePl: "Uginanie ramion na maszynie (Modlitewnik)",
    movementPattern: "HORIZONTAL_PULL",
    primaryMuscle: "ARMS",
    equipment: "MACHINE",
    setType: "STRENGTH",
    cuesPl: [
      "Oprzyj tylną część ramion stabilnie o poduszkę.",
      "Unieś uchwyty płynnie bez odrywania łokci.",
    ],
    svgPoseKey: "arm-curl",
    videoUrl: null,
  },
  {
    id: "ex-uginanie-ramion-hantle",
    slug: "uginanie-ramion-hantle",
    namePl: "Uginanie ramion z hantlami stojąc",
    movementPattern: "HORIZONTAL_PULL",
    primaryMuscle: "ARMS",
    equipment: "FREE_WEIGHT",
    setType: "STRENGTH",
    cuesPl: [
      "Trzymaj łokcie blisko boków ciała i nie kołysz tułowiem.",
      "Kontroluj powolne opuszczanie hantli do pełnego wyprostu.",
    ],
    svgPoseKey: "arm-curl",
    videoUrl: null,
  },
  {
    id: "ex-uginanie-ramion-wyciag",
    slug: "uginanie-ramion-wyciag",
    namePl: "Uginanie ramion na wyciągu dolnym",
    movementPattern: "HORIZONTAL_PULL",
    primaryMuscle: "ARMS",
    equipment: "CABLE",
    setType: "STRENGTH",
    cuesPl: [
      "Stań spokojnie z lekkim napięciem brzucha i stałą pozycją łokci.",
      "Przyciągnij drążek do klatki, utrzymując płynny oddech.",
    ],
    svgPoseKey: "arm-curl",
    videoUrl: null,
  },
  {
    id: "ex-prostowanie-ramion-wyciag-gorny",
    slug: "prostowanie-ramion-wyciag-gorny",
    namePl: "Prostowanie ramion na wyciągu górnym (Triceps)",
    movementPattern: "VERTICAL_PUSH",
    primaryMuscle: "ARMS",
    equipment: "CABLE",
    setType: "STRENGTH",
    cuesPl: [
      "Przyklej łokcie do boków tułowia i wyprostuj przedramiona w dół.",
      "Wróć spokojnie do kąta około 90° w stawie łokciowym.",
    ],
    svgPoseKey: "triceps-pushdown",
    videoUrl: null,
  },

  // CORE - CORE
  {
    id: "ex-spiecia-brzucha-maszyna",
    slug: "spiecia-brzucha-maszyna",
    namePl: "Spięcia brzucha na maszynie siedząc",
    movementPattern: "CORE",
    primaryMuscle: "CORE",
    equipment: "MACHINE",
    setType: "STRENGTH",
    cuesPl: [
      "Zginaj kręgosłup mięśniami brzucha, nie ciągnąc szyją ani rękami.",
      "Wykonaj spokojny wydech podczas zgięcia tułowia.",
    ],
    svgPoseKey: "plank",
    videoUrl: null,
  },
  {
    id: "ex-allahy-brzuch-wyciag",
    slug: "allahy-brzuch-wyciag",
    namePl: "Skłony tułowia na wyciągu górnym (Allahy)",
    movementPattern: "CORE",
    primaryMuscle: "CORE",
    equipment: "CABLE",
    setType: "STRENGTH",
    cuesPl: [
      "Uklęknij przed wyciągiem i przytrzymaj sznur przy skroniach.",
      "Zroluj tułów w dół, kierując żebra w stronę miednicy.",
    ],
    svgPoseKey: "plank",
    videoUrl: null,
  },
  {
    id: "ex-deska-plank",
    slug: "deska-plank",
    namePl: "Deska (Plank) na przedramionach",
    movementPattern: "CORE",
    primaryMuscle: "CORE",
    equipment: "BODYWEIGHT",
    setType: "TIMED",
    cuesPl: [
      "Ustaw łokcie pod barkami i napnij delikatnie pośladki oraz brzuch.",
      "Oddychaj spokojnie nosem przez cały czas trwania serii.",
    ],
    svgPoseKey: "plank",
    videoUrl: null,
  },
  {
    id: "ex-dead-bug-mata",
    slug: "dead-bug-mata",
    namePl: "Martwy robak (Dead Bug) — stabilizacja",
    movementPattern: "CORE",
    primaryMuscle: "CORE",
    equipment: "BODYWEIGHT",
    setType: "BODYWEIGHT",
    cuesPl: [
      "Dociśnij łagodnie dolne plecy do maty przed rozpoczęciem ruchu.",
      "Opuszczaj naprzemiennie rękę i przeciwną nogę z wydechem.",
    ],
    svgPoseKey: "dead-bug",
    videoUrl: null,
  },

  // CARRY_CONDITIONING - FULL_BODY
  {
    id: "ex-spacer-farmera-hantle",
    slug: "spacer-farmera-hantle",
    namePl: "Spacer farmera z hantlami",
    movementPattern: "CARRY_CONDITIONING",
    primaryMuscle: "FULL_BODY",
    equipment: "FREE_WEIGHT",
    setType: "TIMED",
    cuesPl: [
      "Wyciągnij czubek głowy w górę i trzymaj barki z dala od uszu.",
      "Maszeruj równym, spokojnym krokiem przez wyznaczony czas.",
    ],
    svgPoseKey: "carry",
    videoUrl: null,
  },
  {
    id: "ex-ergometr-wioslarski",
    slug: "ergometr-wioslarski",
    namePl: "Wiosłowanie na ergometrze",
    movementPattern: "CARRY_CONDITIONING",
    primaryMuscle: "FULL_BODY",
    equipment: "MACHINE",
    setType: "CARDIO",
    cuesPl: [
      "Zacznij odepchnięciem nóg, następnie lekko odchyl tułów i dociągnij rączkę.",
      "Utrzymuj równy, spokojny rytm oddechu.",
    ],
    svgPoseKey: "cardio-row",
    videoUrl: null,
  },
  {
    id: "ex-marsz-na-biezni",
    slug: "marsz-na-biezni",
    namePl: "Szybki marsz pod górę na bieżni",
    movementPattern: "CARRY_CONDITIONING",
    primaryMuscle: "FULL_BODY",
    equipment: "MACHINE",
    setType: "CARDIO",
    cuesPl: [
      "Ustaw łagodne nachylenie (4–8%) i komfortowe tempo marszu.",
      "Poruszaj naturalnie ramionami bez trzymania poręczy.",
    ],
    svgPoseKey: "walk",
    videoUrl: null,
  },
  {
    id: "ex-pajacyki-spokojne",
    slug: "pajacyki-spokojne",
    namePl: "Spokojny krok marszowy / step-touch",
    movementPattern: "CARRY_CONDITIONING",
    primaryMuscle: "FULL_BODY",
    equipment: "BODYWEIGHT",
    setType: "CARDIO",
    cuesPl: [
      "Utrzymuj płynne, łagodne tempo dostosowane do poziomu energii.",
      "Oddychaj równomiernie i miękko stawiaj stopy.",
    ],
    svgPoseKey: "walk",
    videoUrl: null,
  },

  // MOBILITY
  {
    id: "ex-koci-grzbiet",
    slug: "koci-grzbiet",
    namePl: "Koci grzbiet — mobilizacja kręgosłupa",
    movementPattern: "MOBILITY",
    primaryMuscle: "BACK",
    equipment: "MOBILITY",
    setType: "TIMED",
    cuesPl: [
      "Ustaw dłonie pod barkami i kolana pod biodrami.",
      "Z wydechem zaokrąglij łagodnie plecy, z wdechem otwórz klatkę.",
    ],
    svgPoseKey: "mobility-spine",
    videoUrl: null,
  },
  {
    id: "ex-otwieranie-klatki-piersiowej",
    slug: "otwieranie-klatki-piersiowej",
    namePl: "Otwieranie klatki piersiowej w leżeniu bokiem",
    movementPattern: "MOBILITY",
    primaryMuscle: "CHEST",
    equipment: "MOBILITY",
    setType: "TIMED",
    cuesPl: [
      "Połóż się na boku ze zgiętym górnym kolanem opartym na macie.",
      "Otwieraj ramię za siebie na wydechu, podążając wzrokiem za dłonią.",
    ],
    svgPoseKey: "mobility-open",
    videoUrl: null,
  },
  {
    id: "ex-swiat-najlepsze-rozciaganie",
    slug: "swiat-najlepsze-rozciaganie",
    namePl: "Najlepsze rozciąganie świata (World's Greatest Stretch)",
    movementPattern: "MOBILITY",
    primaryMuscle: "FULL_BODY",
    equipment: "MOBILITY",
    setType: "TIMED",
    cuesPl: [
      "Zrób duży wykrok i oprzyj przeciwną dłoń na macie obok stopy.",
      "Rotuj klatkę w stronę wykrocznej nogi, wyciągając ramię ku górze.",
    ],
    svgPoseKey: "mobility-stretch",
    videoUrl: null,
  },
  {
    id: "ex-mobilizacja-bioder-90-90",
    slug: "mobilizacja-bioder-90-90",
    namePl: "Mobilizacja bioder w siadzie 90/90",
    movementPattern: "MOBILITY",
    primaryMuscle: "HAMSTRINGS_GLUTES",
    equipment: "MOBILITY",
    setType: "TIMED",
    cuesPl: [
      "Usiądź z obiema nogami ugiętymi pod kątem około 90°.",
      "Przenoś kolana powoli z jednej strony na drugą bez pośpiechu.",
    ],
    svgPoseKey: "mobility-hips",
    videoUrl: null,
  },
];

export const SYSTEM_RESCUE_ROUTINES: SeedRescueRoutine[] = [
  {
    id: "rescue-poranne-rozruszanie",
    slug: "poranne-rozruszanie",
    titlePl: "Poranne rozruszanie bez sprzętu",
    subtitlePl:
      "Delikatne obudzenie stawów, kręgosłupa i krążenia w 10 minut — w sam raz na słabszy poranek.",
    durationMinutes: 10,
    energyLevel: "LOW",
    stepsJson: [
      {
        titlePl: "Spokojny oddech przeponowy",
        cuePl: "Stań wygodnie, wdech nosem przez 4 sekundy, długi wydech przez 6 sekund.",
        durationSec: 90,
        svgPoseKey: "mobility-open",
        kind: "WORK",
      },
      {
        titlePl: "Koci grzbiet w klęku",
        cuePl: "Płynnie zaokrąglaj i prostuj kręgosłup w rytmie własnego oddechu.",
        durationSec: 120,
        svgPoseKey: "mobility-spine",
        kind: "WORK",
      },
      {
        titlePl: "Chwila odpoczynku i łyk wody",
        cuePl: "Rozluźnij ramiona i przygotuj się do kolejnego ruchu.",
        durationSec: 30,
        svgPoseKey: "walk",
        kind: "REST",
      },
      {
        titlePl: "Mobilizacja bioder 90/90",
        cuePl: "Przenoś kolana powoli na boki, bez wymuszania zakresu.",
        durationSec: 120,
        svgPoseKey: "mobility-hips",
        kind: "WORK",
      },
      {
        titlePl: "Przysiady bez obciążenia",
        cuePl: "Spokojne, płynne powtórzenia z naciskiem na komfort stawów.",
        durationSec: 120,
        svgPoseKey: "squat",
        kind: "WORK",
      },
      {
        titlePl: "Spokojny marsz w miejscu",
        cuePl: "Równy krok i wyciszenie tętna na zakończenie sesji.",
        durationSec: 120,
        svgPoseKey: "walk",
        kind: "WORK",
      },
    ],
  },
  {
    id: "rescue-ulga-dla-kregoslupa",
    slug: "ulga-dla-kregoslupa",
    titlePl: "Ulga dla kręgosłupa i bioder",
    subtitlePl:
      "12-minutowa sesja odciążająca plecy po pracy przy biurku i długim siedzeniu.",
    durationMinutes: 12,
    energyLevel: "LOW",
    stepsJson: [
      {
        titlePl: "Pozycja dziecka z głębokim oddechem",
        cuePl: "Opuść biodra na pięty, rozluźnij kark i oddychaj do dolnych żeber.",
        durationSec: 120,
        svgPoseKey: "mobility-spine",
        kind: "WORK",
      },
      {
        titlePl: "Otwieranie klatki piersiowej na boku",
        cuePl: "Otwieraj górne ramię na wydechu, utrzymując kolano na podłodze.",
        durationSec: 150,
        svgPoseKey: "mobility-open",
        kind: "WORK",
      },
      {
        titlePl: "Przejście na matę",
        cuePl: "Zmień spokojnie pozycję na leżenie na plecach.",
        durationSec: 30,
        svgPoseKey: "glute-bridge",
        kind: "REST",
      },
      {
        titlePl: "Mostek biodrowy na macie",
        cuePl: "Unieś biodra łagodnie w górę, aktywując pośladki i odciążając lędźwie.",
        durationSec: 150,
        svgPoseKey: "glute-bridge",
        kind: "WORK",
      },
      {
        titlePl: "Martwy robak — łagodna stabilizacja",
        cuePl: "Powolne ruchy naprzemienne przy spokojnie dociśniętych lędźwiach.",
        durationSec: 150,
        svgPoseKey: "dead-bug",
        kind: "WORK",
      },
      {
        titlePl: "Najlepsze rozciąganie świata",
        cuePl: "Delikatny wykrok z rotacją klatki na prawą i lewą stronę.",
        durationSec: 120,
        svgPoseKey: "mobility-stretch",
        kind: "WORK",
      },
    ],
  },
  {
    id: "rescue-szybka-sila-15",
    slug: "szybka-sila-15",
    titlePl: "Szybka siła w 15 minut",
    subtitlePl:
      "Kompaktowy obwód całego ciała z masą ciała — podtrzymuje rytm i energię w napięty dzień.",
    durationMinutes: 15,
    energyLevel: "MODERATE",
    stepsJson: [
      {
        titlePl: "Rozgrzewka stawów i krok marszowy",
        cuePl: "Krążenia ramion i spokojny marsz, aby przygotować ciało.",
        durationSec: 120,
        svgPoseKey: "walk",
        kind: "WORK",
      },
      {
        titlePl: "Przysiad klasyczny",
        cuePl: "Równe tempo i stabilne stopy przez całą serię.",
        durationSec: 120,
        svgPoseKey: "squat",
        kind: "WORK",
      },
      {
        titlePl: "Odpoczynek",
        cuePl: "Złap oddech, strząśnij napięcie z nóg.",
        durationSec: 45,
        svgPoseKey: "walk",
        kind: "REST",
      },
      {
        titlePl: "Pompki klasyczne lub przy ścianie",
        cuePl: "Dostosuj wysokość podparcia do swojego aktualnego poziomu sił.",
        durationSec: 120,
        svgPoseKey: "pushup",
        kind: "WORK",
      },
      {
        titlePl: "Odpoczynek",
        cuePl: "Rozluźnij barki i weź dwa głębokie wdechy.",
        durationSec: 45,
        svgPoseKey: "walk",
        kind: "REST",
      },
      {
        titlePl: "Mostek biodrowy",
        cuePl: "Płynne uniesienia bioder z pauzą na górze.",
        durationSec: 120,
        svgPoseKey: "glute-bridge",
        kind: "WORK",
      },
      {
        titlePl: "Deska na przedramionach",
        cuePl: "Utrzymuj spokojną, neutralną linię kręgosłupa.",
        durationSec: 90,
        svgPoseKey: "plank",
        kind: "WORK",
      },
      {
        titlePl: "Odpoczynek",
        cuePl: "Chwila na wyrównanie oddechu.",
        durationSec: 45,
        svgPoseKey: "walk",
        kind: "REST",
      },
      {
        titlePl: "Pompki w skłonie + rozciąganie kręgosłupa",
        cuePl: "Domknij obwód spokojnymi powtórzeniami i kocim grzbietem.",
        durationSec: 195,
        svgPoseKey: "mobility-spine",
        kind: "WORK",
      },
    ],
  },
  {
    id: "rescue-wieczorne-wyciszenie",
    slug: "wieczorne-wyciszenie",
    titlePl: "Wieczorne wyciszenie i oddech",
    subtitlePl:
      "10 minut kojącego ruchu na zakończenie dnia, bez podnoszenia tętna.",
    durationMinutes: 10,
    energyLevel: "LOW",
    stepsJson: [
      {
        titlePl: "Wyciszenie w siadzie lub leżeniu",
        cuePl: "Zamknij oczy, rozluźnij żuchwę i wydłużaj powoli wydech.",
        durationSec: 120,
        svgPoseKey: "mobility-open",
        kind: "WORK",
      },
      {
        titlePl: "Delikatny koci grzbiet",
        cuePl: "Powolne ruchy bez pośpiechu, z uwagą na każdy kręg.",
        durationSec: 120,
        svgPoseKey: "mobility-spine",
        kind: "WORK",
      },
      {
        titlePl: "Pauza oddechowa",
        cuePl: "Trzy spokojne oddechy bez żadnego wysiłku.",
        durationSec: 30,
        svgPoseKey: "mobility-open",
        kind: "REST",
      },
      {
        titlePl: "Biodra w siadzie 90/90",
        cuePl: "Łagodne otwieranie bioder w komfortowym zakresie.",
        durationSec: 150,
        svgPoseKey: "mobility-hips",
        kind: "WORK",
      },
      {
        titlePl: "Końcowy relaks na plecach",
        cuePl: "Pozwól ciału opaść ciężko na matę i zakończ dzień ze spokojem.",
        durationSec: 180,
        svgPoseKey: "dead-bug",
        kind: "WORK",
      },
    ],
  },
];

export const SYSTEM_BADGES: SeedBadge[] = [
  {
    id: "badge-pierwszy-krok",
    slug: "pierwszy-krok",
    titlePl: "Pierwszy spokojny krok",
    descriptionPl: "Ukończono pierwszą sesję treningową lub ratunkową w ForFit.",
    iconKey: "sprout",
  },
  {
    id: "badge-tydzien-w-rytmie",
    slug: "tydzien-w-rytmie",
    titlePl: "Tydzień w rytmie",
    descriptionPl: "Zrealizowano tygodniowy cel sesji przy zachowaniu dnia regeneracji.",
    iconKey: "calendar-check",
  },
  {
    id: "badge-plan-awaryjny",
    slug: "plan-awaryjny",
    titlePl: "Mistrz planu awaryjnego",
    descriptionPl: "Wybrano 10–15 minutową sesję ratunkową w dniu o niższej energii.",
    iconKey: "heart-handshake",
  },
  {
    id: "badge-elastycznosc",
    slug: "elastycznosc",
    titlePl: "Bez presji — zmiana terminu",
    descriptionPl: "Przesunięto trening w planie tygodnia zgodnie z realiami dnia.",
    iconKey: "refresh-cw",
  },
  {
    id: "badge-odwaga-zmiany",
    slug: "odwaga-zmiany",
    titlePl: "Zwinna zamiana",
    descriptionPl: "Skorzystano z szybkiej zamiany ćwiczenia przy zajętym sprzęcie.",
    iconKey: "arrow-left-right",
  },
  {
    id: "badge-konsekwencja-4",
    slug: "konsekwencja-4",
    titlePl: "4 tygodnie równowagi",
    descriptionPl: "Utrzymano spokojny rytm treningów i regeneracji przez 4 tygodnie.",
    iconKey: "award",
  },
];

/**
 * Idempotently seeds the global Polish exercise catalog, 4 rescue routines, and calm badges.
 */
export async function seedSystemCatalog(db: AppDb): Promise<{
  exercisesCount: number;
  rescueRoutinesCount: number;
  badgesCount: number;
}> {
  for (const exercise of SYSTEM_EXERCISES) {
    await db
      .insert(exercises)
      .values({
        id: exercise.id,
        slug: exercise.slug,
        namePl: exercise.namePl,
        movementPattern: exercise.movementPattern,
        primaryMuscle: exercise.primaryMuscle,
        equipment: exercise.equipment,
        setType: exercise.setType,
        cuesPl: exercise.cuesPl,
        svgPoseKey: exercise.svgPoseKey,
        videoUrl: exercise.videoUrl,
        isSystem: true,
        userId: null,
      })
      .onConflictDoNothing();
  }

  for (const routine of SYSTEM_RESCUE_ROUTINES) {
    await db
      .insert(rescueRoutines)
      .values({
        id: routine.id,
        slug: routine.slug,
        titlePl: routine.titlePl,
        subtitlePl: routine.subtitlePl,
        durationMinutes: routine.durationMinutes,
        energyLevel: routine.energyLevel,
        stepsJson: routine.stepsJson,
      })
      .onConflictDoNothing();
  }

  for (const badge of SYSTEM_BADGES) {
    await db
      .insert(badges)
      .values({
        id: badge.id,
        slug: badge.slug,
        titlePl: badge.titlePl,
        descriptionPl: badge.descriptionPl,
        iconKey: badge.iconKey,
      })
      .onConflictDoNothing();
  }

  return {
    exercisesCount: SYSTEM_EXERCISES.length,
    rescueRoutinesCount: SYSTEM_RESCUE_ROUTINES.length,
    badgesCount: SYSTEM_BADGES.length,
  };
}

/**
 * Idempotently seeds realistic Polish sample workouts, history, metrics, weekly schedule,
 * gamification badges/challenges, and today's nutrition/hydration for the Demo user.
 */
export async function ensureDemoSeeded(
  db: AppDb,
  demoUserId: string
): Promise<void> {
  await seedSystemCatalog(db);

  const existingTemplates = await db
    .select({ id: workoutTemplates.id })
    .from(workoutTemplates)
    .where(eq(workoutTemplates.userId, demoUserId))
    .limit(1);

  const existingSessions = await db
    .select({ id: workoutSessions.id })
    .from(workoutSessions)
    .where(eq(workoutSessions.userId, demoUserId))
    .limit(1);

  if (existingTemplates.length > 0 || existingSessions.length > 0) {
    return;
  }

  const now = new Date();
  const nowIso = now.toISOString();
  const tz = "Europe/Warsaw";
  const todayLocal = getLocalDateString(now, tz);
  const currentIsoWeek = getIsoWeekString(now, tz);

  // Resolve exercise IDs by slug cleanly (handles any pre-existing catalog IDs)
  const catalogExercises = await db
    .select({ id: exercises.id, slug: exercises.slug })
    .from(exercises)
    .where(eq(exercises.isSystem, true));
  const exBySlug = new Map(catalogExercises.map((e) => [e.slug, e.id]));

  const exId = (slug: string): string => {
    const found = exBySlug.get(slug);
    if (!found) {
      throw new Error(`Missing seeded exercise for slug: ${slug}`);
    }
    return found;
  };

  const catalogBadges = await db.select({ id: badges.id, slug: badges.slug }).from(badges);
  const badgeBySlug = new Map(catalogBadges.map((b) => [b.slug, b.id]));

  const catalogRescues = await db
    .select({ id: rescueRoutines.id, slug: rescueRoutines.slug })
    .from(rescueRoutines);
  const rescueBySlug = new Map(catalogRescues.map((r) => [r.slug, r.id]));

  // 1. Workout Templates (3 Polish templates)
  const tplUpperId = crypto.randomUUID();
  const tplLowerId = crypto.randomUUID();
  const tplConditionId = crypto.randomUUID();

  await db.insert(workoutTemplates).values([
    {
      id: tplUpperId,
      userId: demoUserId,
      namePl: "Góra ciała — spokojna siła",
      descriptionPl:
        "Zrównoważony trening klatki, pleców, barków i stabilizacji tułowia w komfortowym tempie.",
      estimatedMinutes: 45,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: tplLowerId,
      userId: demoUserId,
      namePl: "Dół ciała i stabilizacja",
      descriptionPl:
        "Przysiady, tylna taśma oraz wzmocnienie bioder i mięśni głębokich.",
      estimatedMinutes: 40,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: tplConditionId,
      userId: demoUserId,
      namePl: "Lekki ruch i kondycja",
      descriptionPl:
        "Delikatne cardio i mobilizacja na dni, gdy potrzebujesz ruchu bez dużego obciążenia.",
      estimatedMinutes: 30,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ]);

  await db.insert(workoutTemplateItems).values([
    {
      id: crypto.randomUUID(),
      templateId: tplUpperId,
      exerciseId: exId("wyciskanie-maszyna-siedzac"),
      sortOrder: 1,
      targetSets: 3,
      defaultRestSec: 90,
    },
    {
      id: crypto.randomUUID(),
      templateId: tplUpperId,
      exerciseId: exId("wioslowanie-maszyna-siedzac"),
      sortOrder: 2,
      targetSets: 3,
      defaultRestSec: 90,
    },
    {
      id: crypto.randomUUID(),
      templateId: tplUpperId,
      exerciseId: exId("wyciskanie-hantli-nad-glowe"),
      sortOrder: 3,
      targetSets: 3,
      defaultRestSec: 75,
    },
    {
      id: crypto.randomUUID(),
      templateId: tplUpperId,
      exerciseId: exId("deska-plank"),
      sortOrder: 4,
      targetSets: 2,
      defaultRestSec: 60,
    },
    {
      id: crypto.randomUUID(),
      templateId: tplLowerId,
      exerciseId: exId("wypychanie-nog-suwnica"),
      sortOrder: 1,
      targetSets: 3,
      defaultRestSec: 90,
    },
    {
      id: crypto.randomUUID(),
      templateId: tplLowerId,
      exerciseId: exId("rumunski-martwy-ciag-hantle"),
      sortOrder: 2,
      targetSets: 3,
      defaultRestSec: 90,
    },
    {
      id: crypto.randomUUID(),
      templateId: tplLowerId,
      exerciseId: exId("mostek-biodrowy"),
      sortOrder: 3,
      targetSets: 3,
      defaultRestSec: 60,
    },
    {
      id: crypto.randomUUID(),
      templateId: tplConditionId,
      exerciseId: exId("ergometr-wioslarski"),
      sortOrder: 1,
      targetSets: 1,
      defaultRestSec: 60,
    },
    {
      id: crypto.randomUUID(),
      templateId: tplConditionId,
      exerciseId: exId("swiat-najlepsze-rozciaganie"),
      sortOrder: 2,
      targetSets: 2,
      defaultRestSec: 30,
    },
  ]);

  // 2. Past 14 days of completed workout sessions + sets (for immediate PRs & Progress charts)
  const sessionDefs = [
    {
      id: crypto.randomUUID(),
      daysAgo: 12,
      templateId: tplUpperId,
      rescueRoutineId: null,
      sessionType: "STANDARD" as const,
      titlePl: "Góra ciała — spokojna siła",
      durationSec: 2520,
      notesPl: "Dobre tempo, spokojny oddech między seriami.",
      sets: [
        { slug: "wyciskanie-maszyna-siedzac", setOrder: 1, reps: 10, weightKg: 40 },
        { slug: "wyciskanie-maszyna-siedzac", setOrder: 2, reps: 10, weightKg: 42.5 },
        { slug: "wioslowanie-maszyna-siedzac", setOrder: 1, reps: 12, weightKg: 35 },
        { slug: "deska-plank", setOrder: 1, durationSec: 40 },
      ],
    },
    {
      id: crypto.randomUUID(),
      daysAgo: 9,
      templateId: tplLowerId,
      rescueRoutineId: null,
      sessionType: "STANDARD" as const,
      titlePl: "Dół ciała i stabilizacja",
      durationSec: 2340,
      notesPl: "Skupienie na technice przysiadu i pracy bioder.",
      sets: [
        { slug: "wypychanie-nog-suwnica", setOrder: 1, reps: 12, weightKg: 90 },
        { slug: "wypychanie-nog-suwnica", setOrder: 2, reps: 10, weightKg: 100 },
        { slug: "rumunski-martwy-ciag-hantle", setOrder: 1, reps: 10, weightKg: 24 },
        { slug: "mostek-biodrowy", setOrder: 1, reps: 15 },
      ],
    },
    {
      id: crypto.randomUUID(),
      daysAgo: 6,
      templateId: tplUpperId,
      rescueRoutineId: null,
      sessionType: "STANDARD" as const,
      titlePl: "Góra ciała — spokojna siła",
      durationSec: 2640,
      notesPl: "Płynny progres ciężaru na maszynie.",
      sets: [
        { slug: "wyciskanie-maszyna-siedzac", setOrder: 1, reps: 10, weightKg: 45 },
        { slug: "wyciskanie-maszyna-siedzac", setOrder: 2, reps: 9, weightKg: 47.5 },
        { slug: "wioslowanie-maszyna-siedzac", setOrder: 1, reps: 12, weightKg: 40 },
        { slug: "deska-plank", setOrder: 1, durationSec: 50 },
      ],
    },
    {
      id: crypto.randomUUID(),
      daysAgo: 4,
      templateId: null,
      rescueRoutineId: rescueBySlug.get("ulga-dla-kregoslupa") ?? null,
      sessionType: "RESCUE" as const,
      titlePl: "Sesja ratunkowa: Ulga dla kręgosłupa i bioder",
      durationSec: 720,
      notesPl: "Mniej czasu po pracy — krótka sesja bardzo pomogła.",
      sets: [],
    },
    {
      id: crypto.randomUUID(),
      daysAgo: 2,
      templateId: tplLowerId,
      rescueRoutineId: null,
      sessionType: "STANDARD" as const,
      titlePl: "Dół ciała i stabilizacja",
      durationSec: 2460,
      notesPl: "Pewne powtórzenia i krótki odcinek cardio na koniec.",
      sets: [
        { slug: "wypychanie-nog-suwnica", setOrder: 1, reps: 10, weightKg: 105 },
        { slug: "rumunski-martwy-ciag-hantle", setOrder: 1, reps: 10, weightKg: 28 },
        { slug: "ergometr-wioslarski", setOrder: 1, durationSec: 600, distanceMeters: 2100 },
      ],
    },
  ];

  for (const s of sessionDefs) {
    const localDate = shiftLocalDateDays(todayLocal, -s.daysAgo);
    const completedAt = new Date(
      now.getTime() - s.daysAgo * 86_400_000
    ).toISOString();
    const startedAt = new Date(
      now.getTime() - s.daysAgo * 86_400_000 - s.durationSec * 1000
    ).toISOString();

    await db.insert(workoutSessions).values({
      id: s.id,
      userId: demoUserId,
      templateId: s.templateId,
      rescueRoutineId: s.rescueRoutineId,
      sessionType: s.sessionType,
      status: "COMPLETED",
      titlePl: s.titlePl,
      localDate,
      startedAt,
      completedAt,
      durationSec: s.durationSec,
      notesPl: s.notesPl,
    });

    if (s.sets.length > 0) {
      await db.insert(workoutSets).values(
        s.sets.map((st) => ({
          id: crypto.randomUUID(),
          sessionId: s.id,
          userId: demoUserId,
          exerciseId: exId(st.slug),
          setOrder: st.setOrder,
          reps: "reps" in st ? (st.reps ?? null) : null,
          weightKg: "weightKg" in st ? (st.weightKg ?? null) : null,
          durationSec: "durationSec" in st ? (st.durationSec ?? null) : null,
          distanceMeters:
            "distanceMeters" in st ? (st.distanceMeters ?? null) : null,
          completed: true,
        }))
      );
    }
  }

  // 3. Body Metrics (6 entries over 14 days for 7-day rolling trend chart)
  const metricSamples = [
    { daysAgo: 13, weightKg: 74.8, waistCm: 82.5, chestCm: 98.0, hipsCm: 97.5 },
    { daysAgo: 10, weightKg: 74.5, waistCm: 82.2, chestCm: null, hipsCm: null },
    { daysAgo: 8, weightKg: 74.6, waistCm: null, chestCm: null, hipsCm: null },
    { daysAgo: 5, weightKg: 74.2, waistCm: 81.8, chestCm: 98.2, hipsCm: 97.2 },
    { daysAgo: 3, weightKg: 74.0, waistCm: null, chestCm: null, hipsCm: null },
    { daysAgo: 1, weightKg: 73.9, waistCm: 81.5, chestCm: 98.3, hipsCm: 97.0 },
  ];

  await db.insert(bodyMetrics).values(
    metricSamples.map((m) => ({
      id: crypto.randomUUID(),
      userId: demoUserId,
      recordedDate: shiftLocalDateDays(todayLocal, -m.daysAgo),
      weightKg: m.weightKg,
      waistCm: m.waistCm,
      chestCm: m.chestCm,
      hipsCm: m.hipsCm,
      armCm: null,
      thighCm: null,
      createdAt: new Date(now.getTime() - m.daysAgo * 86_400_000).toISOString(),
    }))
  );

  // 4. Weekly Schedule (Mon 0 .. Sun 6 with >= 1 recovery/rest day)
  const schedulePlan: Array<{
    dayOfWeek: number;
    dayType: "TRAINING" | "RECOVERY" | "REST";
    templateId: string | null;
    preferredTime: string;
  }> = [
    { dayOfWeek: 0, dayType: "TRAINING", templateId: tplUpperId, preferredTime: "18:00" },
    { dayOfWeek: 1, dayType: "RECOVERY", templateId: null, preferredTime: "18:00" },
    { dayOfWeek: 2, dayType: "TRAINING", templateId: tplLowerId, preferredTime: "18:00" },
    { dayOfWeek: 3, dayType: "REST", templateId: null, preferredTime: "18:00" },
    { dayOfWeek: 4, dayType: "TRAINING", templateId: tplUpperId, preferredTime: "17:30" },
    { dayOfWeek: 5, dayType: "RECOVERY", templateId: tplConditionId, preferredTime: "10:30" },
    { dayOfWeek: 6, dayType: "REST", templateId: null, preferredTime: "18:00" },
  ];

  await db
    .insert(scheduleEntries)
    .values(
      schedulePlan.map((entry) => ({
        id: crypto.randomUUID(),
        userId: demoUserId,
        dayOfWeek: entry.dayOfWeek,
        dayType: entry.dayType,
        templateId: entry.templateId,
        preferredTime: entry.preferredTime,
        updatedAt: nowIso,
      }))
    )
    .onConflictDoNothing();

  // 5. Gamification State + 2 Badges + Current Week Challenges
  await db
    .insert(gamificationState)
    .values({
      userId: demoUserId,
      weeklyStreakCount: 2,
      longestWeeklyStreak: 3,
      currentIsoWeek,
      currentWeekSessions: 2,
      lastEvaluatedWeek: null,
      totalSessionsCompleted: 5,
      totalRescueSessions: 1,
      totalQuickSwaps: 1,
      updatedAt: nowIso,
    })
    .onConflictDoUpdate({
      target: gamificationState.userId,
      set: {
        weeklyStreakCount: 2,
        longestWeeklyStreak: 3,
        currentIsoWeek,
        currentWeekSessions: 2,
        totalSessionsCompleted: 5,
        totalRescueSessions: 1,
        totalQuickSwaps: 1,
        updatedAt: nowIso,
      },
    });

  const firstBadgeId = badgeBySlug.get("pierwszy-krok");
  const rescueBadgeId = badgeBySlug.get("plan-awaryjny");
  const earnedBadgeIds = [firstBadgeId, rescueBadgeId].filter(
    (id): id is string => Boolean(id)
  );

  for (const badgeId of earnedBadgeIds) {
    await db
      .insert(userBadges)
      .values({
        id: crypto.randomUUID(),
        userId: demoUserId,
        badgeId,
        awardedAt: nowIso,
      })
      .onConflictDoNothing();
  }

  await db
    .insert(weeklyChallenges)
    .values([
      {
        id: crypto.randomUUID(),
        userId: demoUserId,
        isoWeek: currentIsoWeek,
        challengeSlug: "tygodniowy-rytm",
        titlePl: "Spokojny rytm tygodnia",
        descriptionPl: "Wykonaj 3 sesje treningowe lub ratunkowe w tym tygodniu.",
        targetCount: 3,
        currentCount: 2,
        completedAt: null,
      },
      {
        id: crypto.randomUUID(),
        userId: demoUserId,
        isoWeek: currentIsoWeek,
        challengeSlug: "dzien-regeneracji",
        titlePl: "Czas na regenerację",
        descriptionPl: "Zaplanuj co najmniej jeden dzień odpoczynku lub mobilizacji.",
        targetCount: 1,
        currentCount: 1,
        completedAt: nowIso,
      },
    ])
    .onConflictDoNothing();

  // 6. Today's sample Hydration & Nutrition entries
  await db.insert(hydrationLogs).values([
    {
      id: crypto.randomUUID(),
      userId: demoUserId,
      logDate: todayLocal,
      waterMl: 500,
      createdAt: nowIso,
    },
    {
      id: crypto.randomUUID(),
      userId: demoUserId,
      logDate: todayLocal,
      waterMl: 500,
      createdAt: nowIso,
    },
  ]);

  await db.insert(nutritionLogs).values([
    {
      id: crypto.randomUUID(),
      userId: demoUserId,
      logDate: todayLocal,
      kcal: 540,
      proteinG: 34,
      carbsG: 52,
      fatG: 18,
      notePl: "Owsianka z jogurtem naturalnym i owocami",
      createdAt: nowIso,
    },
    {
      id: crypto.randomUUID(),
      userId: demoUserId,
      logDate: todayLocal,
      kcal: 680,
      proteinG: 46,
      carbsG: 65,
      fatG: 22,
      notePl: "Obiad: kasza, warzywa i pieczony kurczak",
      createdAt: nowIso,
    },
  ]);
}

const isCliEntry =
  typeof process !== "undefined" &&
  Array.isArray(process.argv) &&
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]!) === fileURLToPath(import.meta.url);

if (isCliEntry) {
  import("@/db")
    .then(async ({ ensureDbReady }) => {
      const db = await ensureDbReady();
      const summary = await seedSystemCatalog(db);
      console.info(
        `Zasiano katalog systemowy ForFit: ${summary.exercisesCount} ćwiczeń, ${summary.rescueRoutinesCount} sesji ratunkowych, ${summary.badgesCount} odznak.`
      );
      process.exit(0);
    })
    .catch((err: unknown) => {
      console.error("Błąd seedowania bazy danych:", err);
      process.exit(1);
    });
}
