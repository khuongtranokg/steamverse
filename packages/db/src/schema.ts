import {
  boolean,
  char,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const userRoleEnum = pgEnum('user_role', ['learner', 'educator', 'moderator', 'admin']);
export const ageTierEnum = pgEnum('age_tier', ['explorer', 'creator', 'builder', 'innovator']);
export const uiThemeEnum = pgEnum('ui_theme', ['playful', 'pro']);
export const parentalConsentStatusEnum = pgEnum('parental_consent_status', [
  'not_required',
  'pending',
  'verified',
]);
export const consentTokenStatusEnum = pgEnum('consent_token_status', [
  'pending',
  'verified',
  'expired',
  'revoked',
]);
export const lifecycleStepEnum = pgEnum('lifecycle_step', [
  'nhin',
  'tach',
  'tim',
  'tong_hop_viet',
  'kiem_tra_cai_tien',
]);
export const codingModeEnum = pgEnum('coding_mode', ['visual', 'code', 'vibe']);
export const codeLanguageEnum = pgEnum('code_language', ['python', 'javascript']);
export const visibilityEnum = pgEnum('visibility', ['private', 'classroom', 'public']);
export const moderationStatusEnum = pgEnum('moderation_status', ['approved', 'flagged', 'hidden']);
export const skillTagEnum = pgEnum('skill_tag', [
  'nhin',
  'tach',
  'tim',
  'tong_hop_viet',
  'kiem_tra_cai_tien',
  'creativity',
  'collaboration',
  'product',
]);
export const xpSourceTypeEnum = pgEnum('xp_source_type', [
  'lesson_pass',
  'step_gate_pass',
  'bug_fix',
  'independent_bonus',
  'comprehension_check',
]);
export const agentRoleEnum = pgEnum('agent_role', ['logic_coach', 'coding_mentor', 'qa_coach']);
export const reportTargetTypeEnum = pgEnum('report_target_type', ['project', 'comment']);
export const reportStatusEnum = pgEnum('report_status', ['open', 'resolved', 'dismissed']);

// 1. Users
export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  firebaseUid: text('firebase_uid').notNull().unique(),
  displayName: varchar('display_name', { length: 80 }).notNull(),
  email: text('email').notNull().unique(),
  avatarUrl: text('avatar_url'),
  role: userRoleEnum('role').notNull().default('learner'),
  ageTier: ageTierEnum('age_tier').notNull().default('creator'),
  uiTheme: uiThemeEnum('ui_theme').notNull().default('playful'),
  parentalConsentStatus: parentalConsentStatusEnum('parental_consent_status')
    .notNull()
    .default('not_required'),
  xpTotal: integer('xp_total').notNull().default(0),
  streakDays: integer('streak_days').notNull().default(0),
  lastActiveDate: date('last_active_date'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// 2. Parental Consents (COPPA / GDPR-K / VN ND 13/2023)
export const parentalConsents = pgTable('parental_consents', {
  id: uuid('id').defaultRandom().primaryKey(),
  childUserId: uuid('child_user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  parentEmail: text('parent_email').notNull(),
  tokenHash: text('token_hash').notNull(),
  status: consentTokenStatusEnum('status').notNull().default('pending'),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  verifiedAt: timestamp('verified_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// 3. Algorithms & Lessons (Evergreen Algorithm Catalog — replaces day-based backlog)
export const lessons = pgTable('lessons', {
  id: uuid('id').defaultRandom().primaryKey(),
  slug: varchar('slug', { length: 100 }).notNull().unique(),
  category: varchar('category', { length: 60 }).notNull(),
  difficulty: varchar('difficulty', { length: 24 }).notNull().default('beginner'),
  timeComplexity: varchar('time_complexity', { length: 32 }).notNull().default('O(n)'),
  title: varchar('title', { length: 200 }).notNull(),
  ageTiers: text('age_tiers').array().notNull(),
  logicConcept: varchar('logic_concept', { length: 160 }).notNull(),
  hook3s: text('hook_3s').notNull(),
  captureTarget: varchar('capture_target', { length: 24 }).notNull().default('playground'),
  socialHashtags: text('social_hashtags').array().notNull().default([]),
  starterBlocksJson: jsonb('starter_blocks_json').notNull(),
  starterCodePy: text('starter_code_py').notNull(),
  starterCodeJs: text('starter_code_js').notNull(),
  bugMetadataJson: jsonb('bug_metadata_json').notNull(),
  testCasesJson: jsonb('test_cases_json').notNull(),
  fiveStepConfigJson: jsonb('five_step_config_json').notNull(),
  videoUrl: text('video_url'),
  videoChaptersJson: jsonb('video_chapters_json').notNull(),
  xpReward: integer('xp_reward').notNull().default(50),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// 4. Projects (5-Step Lifecycle + Protected Remix lineage)
export const projects = pgTable(
  'projects',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    ownerId: uuid('owner_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    lessonId: uuid('lesson_id').references(() => lessons.id, { onDelete: 'set null' }),
    title: varchar('title', { length: 160 }).notNull(),
    description: text('description').notNull().default(''),
    visibility: visibilityEnum('visibility').notNull().default('private'),
    moderationStatus: moderationStatusEnum('moderation_status').notNull().default('approved'),
    mode: codingModeEnum('mode').notNull().default('visual'),
    language: codeLanguageEnum('language').notNull().default('python'),
    currentVersion: integer('current_version').notNull().default(1),
    remixedFromProjectId: uuid('remixed_from_project_id'),
    remixedFromVersion: integer('remixed_from_version'),
    lifecycleStateJson: jsonb('lifecycle_state_json').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('idx_projects_owner_updated').on(table.ownerId, table.updatedAt),
    index('idx_projects_public_mod').on(table.visibility, table.moderationStatus, table.updatedAt),
    index('idx_projects_remix_source').on(table.remixedFromProjectId),
  ],
);

// 5. Project Versions (Immutable snapshots)
export const projectVersions = pgTable(
  'project_versions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    versionNumber: integer('version_number').notNull(),
    blocksJson: jsonb('blocks_json').notNull(),
    codePy: text('code_py').notNull(),
    codeJs: text('code_js').notNull(),
    lifecycleSnapshotJson: jsonb('lifecycle_snapshot_json').notNull(),
    commitNote: varchar('commit_note', { length: 240 }).notNull().default('Snapshot'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex('uq_project_version').on(table.projectId, table.versionNumber)],
);

// 6. Classrooms (6-char unique join code)
export const classrooms = pgTable('classrooms', {
  id: uuid('id').defaultRandom().primaryKey(),
  teacherId: uuid('teacher_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 140 }).notNull(),
  description: text('description').notNull().default(''),
  joinCode: char('join_code', { length: 6 }).notNull().unique(),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// 7. Classroom Members
export const classroomMembers = pgTable(
  'classroom_members',
  {
    classroomId: uuid('classroom_id')
      .notNull()
      .references(() => classrooms.id, { onDelete: 'cascade' }),
    studentId: uuid('student_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    joinedAt: timestamp('joined_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.classroomId, table.studentId] })],
);

// 8. Classroom Assignments
export const classroomAssignments = pgTable('classroom_assignments', {
  id: uuid('id').defaultRandom().primaryKey(),
  classroomId: uuid('classroom_id')
    .notNull()
    .references(() => classrooms.id, { onDelete: 'cascade' }),
  title: varchar('title', { length: 160 }).notNull(),
  lessonId: uuid('lesson_id').references(() => lessons.id, { onDelete: 'set null' }),
  templateProjectId: uuid('template_project_id').references(() => projects.id, {
    onDelete: 'set null',
  }),
  templateVersion: integer('template_version').notNull().default(1),
  constraintsJson: jsonb('constraints_json').notNull().default({}),
  dueAt: timestamp('due_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// 9. Execution Traces (Learning Engine — Thinking Process Analytics)
export const executionTraces = pgTable(
  'execution_traces',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    projectId: uuid('project_id').references(() => projects.id, { onDelete: 'set null' }),
    lessonId: uuid('lesson_id').references(() => lessons.id, { onDelete: 'set null' }),
    assignmentId: uuid('assignment_id').references(() => classroomAssignments.id, {
      onDelete: 'set null',
    }),
    lifecycleStep: lifecycleStepEnum('lifecycle_step').notNull().default('kiem_tra_cai_tien'),
    attemptNumber: integer('attempt_number').notNull().default(1),
    mode: codingModeEnum('mode').notNull(),
    language: codeLanguageEnum('language').notNull(),
    blocksOrLinesCount: integer('blocks_or_lines_count').notNull().default(0),
    bugsEncounteredJson: jsonb('bugs_encountered_json').notNull().default([]),
    bugFixed: boolean('bug_fixed').notNull().default(false),
    hintTierUsed: smallint('hint_tier_used').notNull().default(0),
    passedTests: boolean('passed_tests').notNull().default(false),
    durationMs: integer('duration_ms').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('idx_traces_assignment_user').on(table.assignmentId, table.userId, table.createdAt),
    index('idx_traces_user_lesson').on(table.userId, table.lessonId),
  ],
);

// 10. XP Transactions (Server-verified, Idempotent)
export const xpTransactions = pgTable('xp_transactions', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  sourceType: xpSourceTypeEnum('source_type').notNull(),
  sourceRefId: varchar('source_ref_id', { length: 120 }).notNull(),
  idempotencyKey: varchar('idempotency_key', { length: 200 }).notNull().unique(),
  xpDelta: integer('xp_delta').notNull(),
  skillTag: skillTagEnum('skill_tag').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// 11. User Skills (8 measurable STEAMVERSE skills including the 5 TTNV+ steps)
export const userSkills = pgTable(
  'user_skills',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    skillTag: skillTagEnum('skill_tag').notNull(),
    score: integer('score').notNull().default(0),
    level: integer('level').notNull().default(1),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.skillTag] })],
);

// 12. AI Mentor Sessions & Messages (FinOps + Socratic Audit)
export const aiMentorSessions = pgTable('ai_mentor_sessions', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  projectId: uuid('project_id').references(() => projects.id, { onDelete: 'set null' }),
  agentRole: agentRoleEnum('agent_role').notNull(),
  lifecycleStep: lifecycleStepEnum('lifecycle_step').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const aiMentorMessages = pgTable('ai_mentor_messages', {
  id: uuid('id').defaultRandom().primaryKey(),
  sessionId: uuid('session_id')
    .notNull()
    .references(() => aiMentorSessions.id, { onDelete: 'cascade' }),
  sender: varchar('sender', { length: 16 }).notNull(), // 'user' | 'assistant'
  content: text('content').notNull(),
  hintTier: smallint('hint_tier').notNull().default(0),
  promptTokens: integer('prompt_tokens').notNull().default(0),
  completionTokens: integer('completion_tokens').notNull().default(0),
  modelUsed: varchar('model_used', { length: 80 }).notNull().default('socratic-local'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// 13. Moderated Project Comments & Moderation Reports (Zero 1-1 DM!)
export const projectComments = pgTable('project_comments', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  authorId: uuid('author_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  content: text('content').notNull(),
  moderationStatus: moderationStatusEnum('moderation_status').notNull().default('approved'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const moderationReports = pgTable('moderation_reports', {
  id: uuid('id').defaultRandom().primaryKey(),
  reporterId: uuid('reporter_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  targetType: reportTargetTypeEnum('target_type').notNull(),
  targetId: uuid('target_id').notNull(),
  reason: text('reason').notNull(),
  status: reportStatusEnum('status').notNull().default('open'),
  moderatorId: uuid('moderator_id').references(() => users.id, { onDelete: 'set null' }),
  resolvedAt: timestamp('resolved_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});
