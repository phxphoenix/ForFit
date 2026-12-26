import type { Locale } from "@/lib/i18n/config";

export type ExerciseTranslation = {
  readonly name: string;
  readonly cues: readonly string[];
};

/**
 * Idiomatic English translations for all 49 seeded system exercises in src/db/seed.ts,
 * keyed strictly by canonical slug.
 */
export const EXERCISE_CATALOG_EN: Readonly<
  Record<string, ExerciseTranslation>
> = {
  // HORIZONTAL_PUSH - CHEST (press)
  "wyciskanie-maszyna-siedzac": {
    name: "Seated Chest Press Machine",
    cues: [
      "Draw your shoulder blades gently together and rest your back firmly against the pad.",
      "Press the handles forward smoothly on an exhale without locking out your elbows.",
      "Return under control over about 2 seconds.",
    ],
  },
  "wyciskanie-hantli-lawka": {
    name: "Flat Dumbbell Bench Press",
    cues: [
      "Plant your feet firmly on the floor and keep your elbows at roughly a 45° angle to your torso.",
      "Lower the dumbbells calmly to chest level.",
      "Press upward along a steady path without clanking the weights together.",
    ],
  },
  "wyciskanie-brama-linki": {
    name: "Standing Cable Chest Press",
    cues: [
      "Take a staggered stance with one foot forward for a stable torso.",
      "Bring your hands in front of your chest along a smooth arc.",
    ],
  },
  "pompki-klasyczne": {
    name: "Classic Push-Ups",
    cues: [
      "Keep your body in one steady line from head to heels.",
      "Lower your chest close to the floor with your elbows angled slightly back.",
      "Elevate your hands on a bench or sturdy surface if needed.",
    ],
  },
  "pompka-z-pauza": {
    name: "Paused Push-Up",
    cues: [
      "Maintain one straight line from heels to the crown of your head with hands directly under your shoulders.",
      "Lower your chest just above the floor and pause for a full 1 second with your core braced.",
      "Press smoothly back up on an exhale without letting your hips sag.",
    ],
  },

  // HORIZONTAL_PUSH - CHEST (fly)
  "rozpietki-maszyna-butterfly": {
    name: "Pec Deck Fly (Butterfly)",
    cues: [
      "Adjust the seat height so your hands line up with the middle of your chest.",
      "Bring your arms together smoothly while keeping a soft bend in your elbows.",
    ],
  },
  "rozpietki-hantle-skos": {
    name: "Dumbbell Bench Fly",
    cues: [
      "Maintain a slight bend in your elbows throughout the entire range of motion.",
      "Open your arms out wide until you feel a comfortable stretch across your chest.",
    ],
  },
  "rozpietki-linki-brama": {
    name: "Cable Chest Fly",
    cues: [
      "Lean your torso slightly forward and brace your core.",
      "Sweep the handles together in front of you, focusing on squeezing your chest.",
    ],
  },

  // VERTICAL_PUSH - SHOULDERS
  "wyciskanie-barki-maszyna": {
    name: "Seated Overhead Press Machine",
    cues: [
      "Rest your back against the pad and keep your shoulders down away from your ears.",
      "Press the weight straight overhead and control the descent.",
    ],
  },
  "wyciskanie-hantli-nad-glowe": {
    name: "Seated Dumbbell Overhead Press",
    cues: [
      "Lightly brace your abs so your lower back does not arch excessively.",
      "Keep your elbows slightly in front of your torso line.",
    ],
  },
  "wyciskanie-hantli-nad-glowe-stojac": {
    name: "Standing Dumbbell Overhead Press",
    cues: [
      "Stand hip-width apart with your glutes and ribs braced and chin gently tucked.",
      "Press the dumbbells straight overhead above your ears on an exhale without overarching your lower back.",
      "Lower the weights calmly and under control back to shoulder level.",
    ],
  },
  "wyciskanie-wyciag-jednoracz": {
    name: "Single-Arm Low Cable Overhead Press",
    cues: [
      "Set the pulley low and stand facing away or slightly sideways to the cable.",
      "Press one arm smoothly overhead without leaning your torso to the side.",
    ],
  },
  "pompki-pike": {
    name: "Pike Push-Ups",
    cues: [
      "Lift your hips high into an inverted V shape.",
      "Lower the crown of your head between your hands and press smoothly back up.",
    ],
  },

  // HORIZONTAL_PULL - BACK
  "wioslowanie-maszyna-siedzac": {
    name: "Seated Row Machine",
    cues: [
      "Rest your chest against the pad and initiate the pull by retracting your shoulder blades.",
      "Drive your elbows close to your sides without jerking your torso.",
    ],
  },
  "wioslowanie-hantlem-opad": {
    name: "One-Arm Dumbbell Row on Bench",
    cues: [
      "Keep your back flat and roughly parallel to the bench.",
      "Pull the dumbbell back toward your hip rather than straight up to your shoulder.",
    ],
  },
  "wioslowanie-wyciag-dolny": {
    name: "Seated Cable Row",
    cues: [
      "Sit tall with a slight bend in your knees and an open chest.",
      "Pull the handle toward your lower ribs with a brief pause at the peak.",
    ],
  },
  "wioslowanie-australijskie": {
    name: "Inverted Row (Australian Pull-Up)",
    cues: [
      "Set the bar at waist height and hold your body in a straight line.",
      "Pull your chest up to the bar while squeezing your shoulder blades together.",
    ],
  },

  // VERTICAL_PULL - BACK
  "sciaganie-maszyna-lat": {
    name: "Lat Pulldown Machine",
    cues: [
      "Secure your thighs under the pads and maintain an upright posture.",
      "Pull the handles downward by driving your elbows toward your hips.",
    ],
  },
  "sciaganie-drazka-wyciag-gorny": {
    name: "Cable Lat Pulldown",
    cues: [
      "Grip the bar slightly wider than shoulder width.",
      "Pull the bar down to your upper chest without leaning far back.",
    ],
  },
  "podciaganie-nachwytem": {
    name: "Pull-Ups (or Band-Assisted)",
    cues: [
      "Start each rep from an active hang by drawing your shoulder blades down.",
      "Pull your chest toward the bar and lower yourself with smooth control.",
    ],
  },
  "narciarz-wyciag-gorny": {
    name: "Straight-Arm Cable Pulldown",
    cues: [
      "Hinge slightly forward at the hips and keep your elbows straight yet soft.",
      "Sweep the bar or rope down to your thighs using your lats.",
    ],
  },

  // KNEE_DOMINANT - QUADS
  "wypychanie-nog-suwnica": {
    name: "Leg Press Machine",
    cues: [
      "Place your feet hip-width apart and keep your lower back planted against the pad.",
      "Lower the sled under control and press back up without locking out your knees.",
    ],
  },
  "prostowanie-nog-maszyna": {
    name: "Seated Leg Extension",
    cues: [
      "Align the machine's pivot point with the height of your knees.",
      "Extend your legs smoothly and hold the contraction for 1 second at the top.",
    ],
  },
  "przysiad-kielichowy-hantel": {
    name: "Dumbbell Goblet Squat",
    cues: [
      "Hold the dumbbell close to your chest with your elbows pointing down.",
      "Sink calmly between your knees while keeping your entire feet grounded.",
    ],
  },
  "przysiad-ze-sztanga": {
    name: "Barbell Back Squat",
    cues: [
      "Rest the barbell securely across your upper back, balance weight over mid-foot, and brace your core.",
      "Track your knees in line with your toes as you descend smoothly below parallel on a diaphragmatic inhale.",
      "Stand up strongly on an exhale without rounding your lower back at the bottom.",
    ],
  },
  "wykroki-z-hantlami": {
    name: "Stationary Dumbbell Lunges",
    cues: [
      "Take a natural step forward or back and lower your rear knee toward the floor.",
      "Drive upward strongly through your entire front foot.",
    ],
  },
  "przysiad-wyciag-dolny": {
    name: "Low Cable Squat",
    cues: [
      "Hold the cable handle in front of you, using the light counterbalance to stay upright.",
      "Track your knees smoothly in the same direction as your toes.",
    ],
  },
  "przysiad-klasyczny-ciezar-ciala": {
    name: "Bodyweight Squat",
    cues: [
      "Set your feet slightly wider than hip width and lightly brace your core.",
      "Lower yourself calmly while keeping your breathing steady.",
    ],
  },

  // HIP_HINGE - HAMSTRINGS_GLUTES
  "uginanie-nog-maszyna": {
    name: "Lying Leg Curl Machine",
    cues: [
      "Keep your hips pressed gently into the bench throughout the entire movement.",
      "Curl your heels smoothly toward your glutes and lower slowly back to full extension.",
    ],
  },
  "rumunski-martwy-ciag-hantle": {
    name: "Dumbbell Romanian Deadlift (RDL)",
    cues: [
      "Push your hips back as if closing a door behind you while keeping the dumbbells close to your thighs.",
      "Keep your spine neutral and lower until you feel a clear stretch in your hamstrings.",
    ],
  },
  "hip-thrust-sztanga": {
    name: "Barbell Hip Thrust",
    cues: [
      "Rest the lower edge of your shoulder blades against the bench and keep your gaze forward.",
      "Drive your hips up to full extension and squeeze your glutes for 1 second at the top.",
    ],
  },
  "przeciaganie-linki-miedzy-nogami": {
    name: "Cable Pull-Through",
    cues: [
      "Stand facing away from the low pulley while holding the rope between your legs.",
      "Hinge your hips back with a flat spine, then drive them forward smoothly.",
    ],
  },
  "mostek-biodrowy": {
    name: "Glute Bridge",
    cues: [
      "Lie on your back with your knees bent and heels planted close to your glutes.",
      "Lift your hips upward on an exhale without overarching your lower back.",
    ],
  },

  // ARMS (Biceps & Triceps)
  "uginanie-ramion-modlitewnik-maszyna": {
    name: "Preacher Curl Machine",
    cues: [
      "Rest the backs of your upper arms firmly against the angled pad.",
      "Curl the handles smoothly upward without lifting your elbows off the pad.",
    ],
  },
  "uginanie-ramion-hantle": {
    name: "Standing Dumbbell Biceps Curl",
    cues: [
      "Keep your elbows tucked close to your sides without swinging your torso.",
      "Lower the dumbbells slowly under control to full arm extension.",
    ],
  },
  "uginanie-ramion-wyciag": {
    name: "Low Cable Biceps Curl",
    cues: [
      "Stand steadily with a light core brace and fixed elbow position.",
      "Curl the bar toward your chest while keeping your breathing smooth.",
    ],
  },
  "prostowanie-ramion-wyciag-gorny": {
    name: "Cable Triceps Pushdown",
    cues: [
      "Pin your elbows to your sides and extend your forearms straight down.",
      "Return calmly to roughly a 90° bend at the elbow.",
    ],
  },

  // CORE - CORE
  "spiecia-brzucha-maszyna": {
    name: "Seated Crunch Machine",
    cues: [
      "Flex your spine using your abdominal muscles rather than pulling with your neck or arms.",
      "Exhale smoothly as you curl your torso forward.",
    ],
  },
  "allahy-brzuch-wyciag": {
    name: "Kneeling Cable Crunch",
    cues: [
      "Kneel in front of the high pulley and hold the rope steady beside your temples.",
      "Curl your torso downward by drawing your ribs toward your pelvis.",
    ],
  },
  "deska-plank": {
    name: "Forearm Plank",
    cues: [
      "Stack your elbows directly beneath your shoulders and gently engage your glutes and core.",
      "Breathe calmly through your nose for the entire hold.",
    ],
  },
  "dead-bug-mata": {
    name: "Dead Bug Core Stability",
    cues: [
      "Press your lower back gently into the mat before starting the movement.",
      "Lower the opposite arm and leg alternately on a slow exhale.",
    ],
  },

  // CARRY_CONDITIONING - FULL_BODY
  "spacer-farmera-hantle": {
    name: "Dumbbell Farmer's Carry",
    cues: [
      "Stand tall through the crown of your head and keep your shoulders away from your ears.",
      "Walk at a steady, controlled pace for the target duration.",
    ],
  },
  "ergometr-wioslarski": {
    name: "Rowing Ergometer",
    cues: [
      "Initiate each stroke with a leg drive, then lean back slightly and pull the handle to your lower ribs.",
      "Maintain an even, calm breathing rhythm.",
    ],
  },
  "marsz-na-biezni": {
    name: "Incline Treadmill Brisk Walk",
    cues: [
      "Set a gentle incline (4–8%) and a comfortable brisk walking pace.",
      "Swing your arms naturally without holding onto the handrails.",
    ],
  },
  "pajacyki-spokojne": {
    name: "Gentle March / Step-Touch",
    cues: [
      "Keep a smooth, easy rhythm matched to your energy level.",
      "Breathe evenly and land softly with each step.",
    ],
  },

  // MOBILITY
  "koci-grzbiet": {
    name: "Cat-Cow Spine Mobility",
    cues: [
      "Place your hands under your shoulders and knees under your hips.",
      "Gently round your spine on an exhale, then open your chest on an inhale.",
    ],
  },
  "otwieranie-klatki-piersiowej": {
    name: "Side-Lying Thoracic Open Book",
    cues: [
      "Lie on your side with your top knee bent and resting comfortably on the mat.",
      "Sweep your top arm open behind you on an exhale, following your hand with your eyes.",
    ],
  },
  "swiat-najlepsze-rozciaganie": {
    name: "World's Greatest Stretch",
    cues: [
      "Take a long lunge forward and plant the opposite hand on the mat beside your front foot.",
      "Rotate your chest toward your front leg while reaching the free arm up toward the ceiling.",
    ],
  },
  "mobilizacja-bioder-90-90": {
    name: "90/90 Hip Mobility Switches",
    cues: [
      "Sit on the floor with both legs bent at roughly 90° angles.",
      "Shift your knees slowly from one side to the other without rushing.",
    ],
  },
};

/**
 * Localizes a single exercise name when locale === "en" and the exercise is a seeded system record.
 * Custom user-owned exercises (isSystem === false) are always returned verbatim.
 */
export function localizeExerciseName(
  slug: string,
  fallbackNamePl: string,
  isSystem: boolean,
  locale: Locale
): string {
  if (locale !== "en" || !isSystem) {
    return fallbackNamePl;
  }
  return EXERCISE_CATALOG_EN[slug]?.name ?? fallbackNamePl;
}

/**
 * Localizes technique cues when locale === "en" and the exercise is a seeded system record.
 * Custom user-owned exercises (isSystem === false) are always returned verbatim.
 */
export function localizeExerciseCues(
  slug: string,
  fallbackCuesPl: string[],
  isSystem: boolean,
  locale: Locale
): string[] {
  if (locale !== "en" || !isSystem) {
    return fallbackCuesPl;
  }
  const entry = EXERCISE_CATALOG_EN[slug];
  return entry ? [...entry.cues] : fallbackCuesPl;
}

/**
 * Localizes an exercise DTO without mutating the input object.
 * Translates strictly when locale === "en" && dto.isSystem === true;
 * custom user exercises (isSystem === false) are returned untouched.
 */
export function localizeExercise<
  T extends {
    slug: string;
    namePl: string;
    cuesPl: string[];
    isSystem: boolean;
  },
>(dto: T, locale: Locale): T {
  if (locale !== "en" || !dto.isSystem) {
    return dto;
  }
  const entry = EXERCISE_CATALOG_EN[dto.slug];
  if (!entry) {
    return dto;
  }
  return {
    ...dto,
    namePl: entry.name,
    cuesPl: [...entry.cues],
  };
}
