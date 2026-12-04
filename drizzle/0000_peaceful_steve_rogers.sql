CREATE TABLE `badges` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`title_pl` text NOT NULL,
	`description_pl` text NOT NULL,
	`icon_key` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `badges_slug_uidx` ON `badges` (`slug`);--> statement-breakpoint
CREATE TABLE `body_metrics` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`recorded_date` text NOT NULL,
	`weight_kg` real,
	`waist_cm` real,
	`chest_cm` real,
	`hips_cm` real,
	`arm_cm` real,
	`thigh_cm` real,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `body_metrics_user_date_idx` ON `body_metrics` (`user_id`,`recorded_date`);--> statement-breakpoint
CREATE TABLE `exercises` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`name_pl` text NOT NULL,
	`movement_pattern` text NOT NULL,
	`primary_muscle` text NOT NULL,
	`equipment` text NOT NULL,
	`set_type` text NOT NULL,
	`cues_pl` text NOT NULL,
	`svg_pose_key` text NOT NULL,
	`video_url` text,
	`is_system` integer DEFAULT true NOT NULL,
	`user_id` text,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `exercises_slug_uidx` ON `exercises` (`slug`);--> statement-breakpoint
CREATE INDEX `exercises_swap_idx` ON `exercises` (`movement_pattern`,`primary_muscle`,`equipment`);--> statement-breakpoint
CREATE TABLE `gamification_state` (
	`user_id` text PRIMARY KEY NOT NULL,
	`weekly_streak_count` integer DEFAULT 0 NOT NULL,
	`longest_weekly_streak` integer DEFAULT 0 NOT NULL,
	`current_iso_week` text NOT NULL,
	`current_week_sessions` integer DEFAULT 0 NOT NULL,
	`last_evaluated_week` text,
	`total_sessions_completed` integer DEFAULT 0 NOT NULL,
	`total_rescue_sessions` integer DEFAULT 0 NOT NULL,
	`total_quick_swaps` integer DEFAULT 0 NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `hydration_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`log_date` text NOT NULL,
	`water_ml` integer NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `hydration_logs_user_date_idx` ON `hydration_logs` (`user_id`,`log_date`);--> statement-breakpoint
CREATE TABLE `nutrition_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`log_date` text NOT NULL,
	`kcal` integer DEFAULT 0 NOT NULL,
	`protein_g` real DEFAULT 0 NOT NULL,
	`carbs_g` real DEFAULT 0 NOT NULL,
	`fat_g` real DEFAULT 0 NOT NULL,
	`note_pl` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `nutrition_logs_user_date_idx` ON `nutrition_logs` (`user_id`,`log_date`);--> statement-breakpoint
CREATE TABLE `push_subscriptions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`endpoint` text NOT NULL,
	`p256dh` text NOT NULL,
	`auth` text NOT NULL,
	`user_agent` text DEFAULT '' NOT NULL,
	`last_notified_date` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `push_subs_endpoint_uidx` ON `push_subscriptions` (`endpoint`);--> statement-breakpoint
CREATE INDEX `push_subs_user_idx` ON `push_subscriptions` (`user_id`);--> statement-breakpoint
CREATE TABLE `rescue_routines` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`title_pl` text NOT NULL,
	`subtitle_pl` text NOT NULL,
	`duration_minutes` integer NOT NULL,
	`energy_level` text NOT NULL,
	`steps_json` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `rescue_routines_slug_uidx` ON `rescue_routines` (`slug`);--> statement-breakpoint
CREATE TABLE `schedule_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`day_of_week` integer NOT NULL,
	`day_type` text NOT NULL,
	`template_id` text,
	`preferred_time` text DEFAULT '18:00' NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`template_id`) REFERENCES `workout_templates`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `schedule_entries_user_day_uidx` ON `schedule_entries` (`user_id`,`day_of_week`);--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`token_hash` text NOT NULL,
	`expires_at` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `sessions_token_hash_uidx` ON `sessions` (`token_hash`);--> statement-breakpoint
CREATE INDEX `sessions_user_id_idx` ON `sessions` (`user_id`);--> statement-breakpoint
CREATE TABLE `user_badges` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`badge_id` text NOT NULL,
	`awarded_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`badge_id`) REFERENCES `badges`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `user_badges_uidx` ON `user_badges` (`user_id`,`badge_id`);--> statement-breakpoint
CREATE TABLE `user_settings` (
	`user_id` text PRIMARY KEY NOT NULL,
	`theme` text DEFAULT 'light' NOT NULL,
	`target_sessions_per_week` integer DEFAULT 3 NOT NULL,
	`nutrition_enabled` integer DEFAULT true NOT NULL,
	`water_goal_ml` integer DEFAULT 2000 NOT NULL,
	`protein_goal_g` integer DEFAULT 120 NOT NULL,
	`quiet_hours_start` text DEFAULT '22:00' NOT NULL,
	`quiet_hours_end` text DEFAULT '07:30' NOT NULL,
	`timezone` text DEFAULT 'Europe/Warsaw' NOT NULL,
	`reminders_enabled` integer DEFAULT false NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`password_hash` text NOT NULL,
	`display_name` text NOT NULL,
	`is_demo` integer DEFAULT false NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_uidx` ON `users` (`email`);--> statement-breakpoint
CREATE TABLE `weekly_challenges` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`iso_week` text NOT NULL,
	`challenge_slug` text NOT NULL,
	`title_pl` text NOT NULL,
	`description_pl` text NOT NULL,
	`target_count` integer NOT NULL,
	`current_count` integer DEFAULT 0 NOT NULL,
	`completed_at` text,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `weekly_challenges_uidx` ON `weekly_challenges` (`user_id`,`iso_week`,`challenge_slug`);--> statement-breakpoint
CREATE TABLE `workout_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`template_id` text,
	`rescue_routine_id` text,
	`session_type` text NOT NULL,
	`status` text DEFAULT 'COMPLETED' NOT NULL,
	`title_pl` text NOT NULL,
	`local_date` text NOT NULL,
	`started_at` text NOT NULL,
	`completed_at` text NOT NULL,
	`duration_sec` integer NOT NULL,
	`notes_pl` text DEFAULT '' NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`template_id`) REFERENCES `workout_templates`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`rescue_routine_id`) REFERENCES `rescue_routines`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `workout_sessions_user_date_idx` ON `workout_sessions` (`user_id`,`local_date`,`completed_at`);--> statement-breakpoint
CREATE TABLE `workout_sets` (
	`id` text PRIMARY KEY NOT NULL,
	`session_id` text NOT NULL,
	`user_id` text NOT NULL,
	`exercise_id` text NOT NULL,
	`set_order` integer NOT NULL,
	`reps` integer,
	`weight_kg` real,
	`duration_sec` integer,
	`distance_meters` real,
	`completed` integer DEFAULT true NOT NULL,
	FOREIGN KEY (`session_id`) REFERENCES `workout_sessions`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`exercise_id`) REFERENCES `exercises`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX `workout_sets_user_exercise_idx` ON `workout_sets` (`user_id`,`exercise_id`);--> statement-breakpoint
CREATE INDEX `workout_sets_session_idx` ON `workout_sets` (`session_id`,`set_order`);--> statement-breakpoint
CREATE TABLE `workout_template_items` (
	`id` text PRIMARY KEY NOT NULL,
	`template_id` text NOT NULL,
	`exercise_id` text NOT NULL,
	`sort_order` integer NOT NULL,
	`target_sets` integer DEFAULT 3 NOT NULL,
	`default_rest_sec` integer DEFAULT 90 NOT NULL,
	FOREIGN KEY (`template_id`) REFERENCES `workout_templates`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`exercise_id`) REFERENCES `exercises`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX `workout_template_items_tpl_idx` ON `workout_template_items` (`template_id`,`sort_order`);--> statement-breakpoint
CREATE TABLE `workout_templates` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name_pl` text NOT NULL,
	`description_pl` text DEFAULT '' NOT NULL,
	`estimated_minutes` integer DEFAULT 45 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `workout_templates_user_idx` ON `workout_templates` (`user_id`,`updated_at`);