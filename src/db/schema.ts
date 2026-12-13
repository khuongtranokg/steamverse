import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const algorithmCategoryEnum = pgEnum('algorithm_category', [
  'sorting',
  'searching',
  'pathfinding',
  'game_physics',
  'ai_bug_hunt',
]);

export const hookAngleEnum = pgEnum('hook_angle', [
  'slime_race',
  'ai_bug_trap',
  'comment_array',
  'visual_asmr',
]);

export const videoJobStatusEnum = pgEnum('video_job_status', [
  'DRAFT',
  'CAPTURED',
  'DRIVE_QUEUED',
  'COLAB_RENDERING',
  'QA_CHECKING',
  'QA_PASS',
  'QA_FAIL',
  'APPROVED',
  'PUBLISHED',
]);

export const publishModeEnum = pgEnum('publish_mode', [
  'DRY_RUN',
  'DRAFT_ONLY',
  'AUTO_LIVE',
]);

export const marketingEventTypeEnum = pgEnum('marketing_event_type', [
  'video_landing_view',
  'first_interaction_15s',
  'challenge_completed',
  'flex_card_shared',
  'remix_created',
]);

// 1. Algorithm Registry (Algorithm-First — ZERO day numbers)
export const algorithms = pgTable(
  'algorithms',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    slug: varchar('slug', { length: 80 }).notNull().unique(),
    category: algorithmCategoryEnum('category').notNull(),
    title: varchar('title', { length: 180 }).notNull(),
    taglineVi: text('tagline_vi').notNull(),
    timeComplexity: varchar('time_complexity', { length: 40 }).notNull(),
    spaceComplexity: varchar('space_complexity', { length: 40 }).notNull(),
    difficulty: varchar('difficulty', { length: 24 }).notNull().default('beginner'),
    ageTiers: text('age_tiers').array().notNull(),
    supportedModes: text('supported_modes').array().notNull(),
    defaultArrayJson: jsonb('default_array_json').$type<number[]>().notNull(),
    bugPresetsJson: jsonb('bug_presets_json').notNull(),
    fiveStepConfigJson: jsonb('five_step_config_json').notNull(),
    codePy: text('code_py').notNull(),
    codeJs: text('code_js').notNull(),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('idx_algorithms_category').on(table.category)],
);

// 2. Video Jobs ({algo_slug}__{hook_angle}__{short_hash})
export const videoJobs = pgTable(
  'video_jobs',
  {
    id: varchar('id', { length: 140 }).primaryKey(),
    algoSlug: varchar('algo_slug', { length: 80 })
      .notNull()
      .references(() => algorithms.slug, { onDelete: 'restrict' }),
    hookAngle: hookAngleEnum('hook_angle').notNull(),
    status: videoJobStatusEnum('status').notNull().default('DRAFT'),
    publishMode: publishModeEnum('publish_mode').notNull().default('DRY_RUN'),
    titleVi: varchar('title_vi', { length: 200 }).notNull(),
    hook3sVi: text('hook_3s_vi').notNull(),
    variantConfigJson: jsonb('variant_config_json').notNull(),
    deepLinkUrl: text('deep_link_url').notNull(),
    driveFolderPath: text('drive_folder_path'),
    driveFileIdsJson: jsonb('drive_file_ids_json'),
    qaManifestJson: jsonb('qa_manifest_json'),
    qaNotes: text('qa_notes'),
    socialPostUrlsJson: jsonb('social_post_urls_json'),
    socialMetricsJson: jsonb('social_metrics_json'),
    viralToPlayScore: doublePrecision('viral_to_play_score').notNull().default(0),
    approvedBy: varchar('approved_by', { length: 120 }),
    approvedAt: timestamp('approved_at', { withTimezone: true }),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('idx_video_jobs_status').on(table.status, table.updatedAt),
    index('idx_video_jobs_algo_hook').on(table.algoSlug, table.hookAngle),
    index('idx_video_jobs_viral_score').on(table.viralToPlayScore),
  ],
);

// 3. Anonymous Growth Attribution Events (ZERO PII)
export const marketingEvents = pgTable(
  'marketing_events',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    jobId: varchar('job_id', { length: 140 }).references(() => videoJobs.id, {
      onDelete: 'set null',
    }),
    algoSlug: varchar('algo_slug', { length: 80 }).notNull(),
    anonSessionId: varchar('anon_session_id', { length: 64 }).notNull(),
    utmSource: varchar('utm_source', { length: 40 }).notNull().default('direct'),
    utmMedium: varchar('utm_medium', { length: 40 }).notNull().default('short_video'),
    eventType: marketingEventTypeEnum('event_type').notNull(),
    metadataJson: jsonb('metadata_json').notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('idx_mkt_events_job_type').on(table.jobId, table.eventType, table.createdAt),
    index('idx_mkt_events_algo_source').on(table.algoSlug, table.utmSource),
  ],
);

// 4. Friend Challenge Rooms (6-char challenge room code linked from Algo Flex Card — ZERO PII)
export const challengeRooms = pgTable('challenge_rooms', {
  code: varchar('code', { length: 6 }).primaryKey(),
  algoSlug: varchar('algo_slug', { length: 80 })
    .notNull()
    .references(() => algorithms.slug, { onDelete: 'cascade' }),
  arrJson: jsonb('arr_json').$type<number[]>().notNull(),
  bestTimeMs: integer('best_time_ms').notNull(),
  bestSteps: integer('best_steps').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});
