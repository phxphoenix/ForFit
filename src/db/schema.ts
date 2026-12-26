import {
  index,
  integer,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export type MovementPattern =
  | "HORIZONTAL_PUSH"
  | "VERTICAL_PUSH"
  | "HORIZONTAL_PULL"
  | "VERTICAL_PULL"
  | "KNEE_DOMINANT"
  | "HIP_HINGE"
  | "CORE"
  | "CARRY_CONDITIONING"
  | "MOBILITY";

export type PrimaryMuscle =
  | "CHEST"
  | "BACK"
  | "SHOULDERS"
  | "QUADS"
  | "HAMSTRINGS_GLUTES"
  | "ARMS"
  | "CORE"
  | "FULL_BODY";

export type EquipmentType =
  | "MACHINE"
  | "FREE_WEIGHT"
  | "CABLE"
  | "BODYWEIGHT"
  | "MOBILITY";

export type SetType = "STRENGTH" | "BODYWEIGHT" | "TIMED" | "CARDIO";

export type DayType = "TRAINING" | "RECOVERY" | "REST";

export type RescueStep = {
  titlePl: string;
  cuePl: string;
  durationSec: number;
  svgPoseKey: string;
  kind?: "WORK" | "REST";
};

// 1. users
export const users = sqliteTable(
  "users",
  {
    id: text("id").primaryKey(),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    displayName: text("display_name").notNull(),
    isDemo: integer("is_demo", { mode: "boolean" }).notNull().default(false),
    createdAt: text("created_at").notNull(),
  },
  (table) => [uniqueIndex("users_email_uidx").on(table.email)]
);

// 2. sessions
export const sessions = sqliteTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    expiresAt: text("expires_at").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    uniqueIndex("sessions_token_hash_uidx").on(table.tokenHash),
    index("sessions_user_id_idx").on(table.userId),
  ]
);

// 3. user_settings
export const userSettings = sqliteTable("user_settings", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  theme: text("theme").$type<"light" | "dark">().notNull().default("light"),
  locale: text("locale").$type<"pl" | "en">().notNull().default("pl"),
  targetSessionsPerWeek: integer("target_sessions_per_week").notNull().default(3),
  nutritionEnabled: integer("nutrition_enabled", { mode: "boolean" })
    .notNull()
    .default(true),
  waterGoalMl: integer("water_goal_ml").notNull().default(2000),
  proteinGoalG: integer("protein_goal_g").notNull().default(120),
  quietHoursStart: text("quiet_hours_start").notNull().default("22:00"),
  quietHoursEnd: text("quiet_hours_end").notNull().default("07:30"),
  timezone: text("timezone").notNull().default("Europe/Warsaw"),
  remindersEnabled: integer("reminders_enabled", { mode: "boolean" })
    .notNull()
    .default(false),
  updatedAt: text("updated_at").notNull(),
});

// 4. exercises
export const exercises = sqliteTable(
  "exercises",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull(),
    namePl: text("name_pl").notNull(),
    movementPattern: text("movement_pattern").$type<MovementPattern>().notNull(),
    primaryMuscle: text("primary_muscle").$type<PrimaryMuscle>().notNull(),
    equipment: text("equipment").$type<EquipmentType>().notNull(),
    setType: text("set_type").$type<SetType>().notNull(),
    cuesPl: text("cues_pl", { mode: "json" }).$type<string[]>().notNull(),
    svgPoseKey: text("svg_pose_key").notNull(),
    videoUrl: text("video_url"),
    isSystem: integer("is_system", { mode: "boolean" }).notNull().default(true),
    userId: text("user_id").references(() => users.id, { onDelete: "cascade" }),
  },
  (table) => [
    uniqueIndex("exercises_slug_uidx").on(table.slug),
    index("exercises_swap_idx").on(
      table.movementPattern,
      table.primaryMuscle,
      table.equipment
    ),
  ]
);

// 5. rescue_routines
export const rescueRoutines = sqliteTable(
  "rescue_routines",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull(),
    titlePl: text("title_pl").notNull(),
    subtitlePl: text("subtitle_pl").notNull(),
    durationMinutes: integer("duration_minutes").notNull(),
    energyLevel: text("energy_level").$type<"LOW" | "MODERATE">().notNull(),
    stepsJson: text("steps_json", { mode: "json" }).$type<RescueStep[]>().notNull(),
  },
  (table) => [uniqueIndex("rescue_routines_slug_uidx").on(table.slug)]
);

// 6. workout_templates
export const workoutTemplates = sqliteTable(
  "workout_templates",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    namePl: text("name_pl").notNull(),
    descriptionPl: text("description_pl").notNull().default(""),
    estimatedMinutes: integer("estimated_minutes").notNull().default(45),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [index("workout_templates_user_idx").on(table.userId, table.updatedAt)]
);

// 7. workout_template_items
export const workoutTemplateItems = sqliteTable(
  "workout_template_items",
  {
    id: text("id").primaryKey(),
    templateId: text("template_id")
      .notNull()
      .references(() => workoutTemplates.id, { onDelete: "cascade" }),
    exerciseId: text("exercise_id")
      .notNull()
      .references(() => exercises.id, { onDelete: "restrict" }),
    sortOrder: integer("sort_order").notNull(),
    targetSets: integer("target_sets").notNull().default(3),
    defaultRestSec: integer("default_rest_sec").notNull().default(90),
  },
  (table) => [
    index("workout_template_items_tpl_idx").on(table.templateId, table.sortOrder),
  ]
);

// 8. workout_sessions
export const workoutSessions = sqliteTable(
  "workout_sessions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    templateId: text("template_id").references(() => workoutTemplates.id, {
      onDelete: "set null",
    }),
    rescueRoutineId: text("rescue_routine_id").references(() => rescueRoutines.id, {
      onDelete: "set null",
    }),
    sessionType: text("session_type").$type<"STANDARD" | "RESCUE">().notNull(),
    status: text("status").$type<"COMPLETED">().notNull().default("COMPLETED"),
    titlePl: text("title_pl").notNull(),
    localDate: text("local_date").notNull(),
    startedAt: text("started_at").notNull(),
    completedAt: text("completed_at").notNull(),
    durationSec: integer("duration_sec").notNull(),
    notesPl: text("notes_pl").notNull().default(""),
  },
  (table) => [
    index("workout_sessions_user_date_idx").on(
      table.userId,
      table.localDate,
      table.completedAt
    ),
  ]
);

// 9. workout_sets
export const workoutSets = sqliteTable(
  "workout_sets",
  {
    id: text("id").primaryKey(),
    sessionId: text("session_id")
      .notNull()
      .references(() => workoutSessions.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    exerciseId: text("exercise_id")
      .notNull()
      .references(() => exercises.id, { onDelete: "restrict" }),
    setOrder: integer("set_order").notNull(),
    reps: integer("reps"),
    weightKg: real("weight_kg"),
    durationSec: integer("duration_sec"),
    distanceMeters: real("distance_meters"),
    completed: integer("completed", { mode: "boolean" }).notNull().default(true),
  },
  (table) => [
    index("workout_sets_user_exercise_idx").on(table.userId, table.exerciseId),
    index("workout_sets_session_idx").on(table.sessionId, table.setOrder),
  ]
);

// 10. body_metrics
export const bodyMetrics = sqliteTable(
  "body_metrics",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    recordedDate: text("recorded_date").notNull(),
    weightKg: real("weight_kg"),
    waistCm: real("waist_cm"),
    chestCm: real("chest_cm"),
    hipsCm: real("hips_cm"),
    armCm: real("arm_cm"),
    thighCm: real("thigh_cm"),
    createdAt: text("created_at").notNull(),
  },
  (table) => [index("body_metrics_user_date_idx").on(table.userId, table.recordedDate)]
);

// 11. schedule_entries
export const scheduleEntries = sqliteTable(
  "schedule_entries",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    dayOfWeek: integer("day_of_week").notNull(),
    dayType: text("day_type").$type<DayType>().notNull(),
    templateId: text("template_id").references(() => workoutTemplates.id, {
      onDelete: "set null",
    }),
    preferredTime: text("preferred_time").notNull().default("18:00"),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    uniqueIndex("schedule_entries_user_day_uidx").on(table.userId, table.dayOfWeek),
  ]
);

// 12. push_subscriptions
export const pushSubscriptions = sqliteTable(
  "push_subscriptions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    endpoint: text("endpoint").notNull(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    userAgent: text("user_agent").notNull().default(""),
    lastNotifiedDate: text("last_notified_date"),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    uniqueIndex("push_subs_endpoint_uidx").on(table.endpoint),
    index("push_subs_user_idx").on(table.userId),
  ]
);

// 13. gamification_state
export const gamificationState = sqliteTable("gamification_state", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  weeklyStreakCount: integer("weekly_streak_count").notNull().default(0),
  longestWeeklyStreak: integer("longest_weekly_streak").notNull().default(0),
  currentIsoWeek: text("current_iso_week").notNull(),
  currentWeekSessions: integer("current_week_sessions").notNull().default(0),
  lastEvaluatedWeek: text("last_evaluated_week"),
  totalSessionsCompleted: integer("total_sessions_completed").notNull().default(0),
  totalRescueSessions: integer("total_rescue_sessions").notNull().default(0),
  totalQuickSwaps: integer("total_quick_swaps").notNull().default(0),
  updatedAt: text("updated_at").notNull(),
});

// 14. badges
export const badges = sqliteTable(
  "badges",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull(),
    titlePl: text("title_pl").notNull(),
    descriptionPl: text("description_pl").notNull(),
    iconKey: text("icon_key").notNull(),
  },
  (table) => [uniqueIndex("badges_slug_uidx").on(table.slug)]
);

// 15. user_badges
export const userBadges = sqliteTable(
  "user_badges",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    badgeId: text("badge_id")
      .notNull()
      .references(() => badges.id, { onDelete: "cascade" }),
    awardedAt: text("awarded_at").notNull(),
  },
  (table) => [uniqueIndex("user_badges_uidx").on(table.userId, table.badgeId)]
);

// 16. weekly_challenges
export const weeklyChallenges = sqliteTable(
  "weekly_challenges",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    isoWeek: text("iso_week").notNull(),
    challengeSlug: text("challenge_slug").notNull(),
    titlePl: text("title_pl").notNull(),
    descriptionPl: text("description_pl").notNull(),
    targetCount: integer("target_count").notNull(),
    currentCount: integer("current_count").notNull().default(0),
    completedAt: text("completed_at"),
  },
  (table) => [
    uniqueIndex("weekly_challenges_uidx").on(
      table.userId,
      table.isoWeek,
      table.challengeSlug
    ),
  ]
);

// 17. nutrition_logs
export const nutritionLogs = sqliteTable(
  "nutrition_logs",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    logDate: text("log_date").notNull(),
    kcal: integer("kcal").notNull().default(0),
    proteinG: real("protein_g").notNull().default(0),
    carbsG: real("carbs_g").notNull().default(0),
    fatG: real("fat_g").notNull().default(0),
    notePl: text("note_pl").notNull().default(""),
    createdAt: text("created_at").notNull(),
  },
  (table) => [index("nutrition_logs_user_date_idx").on(table.userId, table.logDate)]
);

// 18. hydration_logs
export const hydrationLogs = sqliteTable(
  "hydration_logs",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    logDate: text("log_date").notNull(),
    waterMl: integer("water_ml").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => [index("hydration_logs_user_date_idx").on(table.userId, table.logDate)]
);
