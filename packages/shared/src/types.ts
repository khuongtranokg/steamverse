import { z } from 'zod';

export const UserRoleSchema = z.enum(['learner', 'educator', 'moderator', 'admin']);
export type UserRole = z.infer<typeof UserRoleSchema>;

export const AgeTierSchema = z.enum(['explorer', 'creator', 'builder', 'innovator']);
export type AgeTier = z.infer<typeof AgeTierSchema>;

export const UiThemeSchema = z.enum(['playful', 'pro']);
export type UiTheme = z.infer<typeof UiThemeSchema>;

export const ParentalConsentStatusSchema = z.enum(['not_required', 'pending', 'verified']);
export type ParentalConsentStatus = z.infer<typeof ParentalConsentStatusSchema>;

/**
 * 5-Step STEAMVERSE Computational Thinking Lifecycle (evolved from TTNV + mapped 1-1 to BMAD SDLC)
 * 01. nhin               -> NHÌN (Hiểu bài toán / Abstraction · Explore & Define)
 * 02. tach               -> TÁCH (Chia nhỏ vấn đề / Decomposition · Plan)
 * 03. tim                -> TÌM (Nhận diện quy luật / Pattern Recognition · Design)
 * 04. tong_hop_viet      -> TỔNG HỢP & VIẾT (Xây dựng thuật toán / Algorithm · Build & Vibe)
 * 05. kiem_tra_cai_tien  -> KIỂM TRA & CẢI TIẾN (Test, Debug & Reflect · Launch)
 */
export const LifecycleStepSchema = z.enum([
  'nhin',
  'tach',
  'tim',
  'tong_hop_viet',
  'kiem_tra_cai_tien',
]);
export type LifecycleStep = z.infer<typeof LifecycleStepSchema>;

export const LIFECYCLE_STEPS_ORDER: readonly LifecycleStep[] = [
  'nhin',
  'tach',
  'tim',
  'tong_hop_viet',
  'kiem_tra_cai_tien',
] as const;

export const CodingModeSchema = z.enum(['visual', 'code', 'vibe']);
export type CodingMode = z.infer<typeof CodingModeSchema>;

export const CodeLanguageSchema = z.enum(['python', 'javascript']);
export type CodeLanguage = z.infer<typeof CodeLanguageSchema>;

export const VisibilitySchema = z.enum(['private', 'classroom', 'public']);
export type Visibility = z.infer<typeof VisibilitySchema>;

export const ModerationStatusSchema = z.enum(['approved', 'flagged', 'hidden']);
export type ModerationStatus = z.infer<typeof ModerationStatusSchema>;

export const SkillTagSchema = z.enum([
  'nhin',
  'tach',
  'tim',
  'tong_hop_viet',
  'kiem_tra_cai_tien',
  'creativity',
  'collaboration',
  'product',
]);
export type SkillTag = z.infer<typeof SkillTagSchema>;

export const AgentRoleSchema = z.enum(['logic_coach', 'coding_mentor', 'qa_coach']);
export type AgentRole = z.infer<typeof AgentRoleSchema>;

export interface StepDeliverableState {
  status: 'locked' | 'in_progress' | 'passed';
  summary?: string;
  items?: string[];
  updatedAt?: string;
}

export type FiveStepLifecycleState = Record<LifecycleStep, StepDeliverableState>;

export interface PublicUserProfile {
  id: string;
  displayName: string;
  avatarUrl?: string | null;
  role: UserRole;
  ageTier: AgeTier;
  uiTheme: UiTheme;
  xpTotal: number;
  streakDays: number;
}

export interface PrivateUserProfile extends PublicUserProfile {
  email: string;
  parentalConsentStatus: ParentalConsentStatus;
}

export function defaultThemeForAgeTier(ageTier: AgeTier): UiTheme {
  return ageTier === 'explorer' || ageTier === 'creator' ? 'playful' : 'pro';
}

export function requiresParentalConsent(ageTier: AgeTier): boolean {
  return ageTier === 'explorer';
}

export function canPublishPublicly(user: {
  ageTier: AgeTier;
  parentalConsentStatus: ParentalConsentStatus;
}): boolean {
  if (user.ageTier === 'explorer' && user.parentalConsentStatus !== 'verified') {
    return false;
  }
  return true;
}

export const ExecutionTraceInputSchema = z.object({
  lessonId: z.string().min(1).optional(),
  projectId: z.string().min(1).optional(),
  assignmentId: z.string().min(1).optional(),
  lifecycleStep: LifecycleStepSchema.default('kiem_tra_cai_tien'),
  mode: CodingModeSchema,
  language: CodeLanguageSchema,
  blocksOrLinesCount: z.number().int().min(0).max(5000),
  bugsEncountered: z.array(z.string().max(120)).default([]),
  bugFixed: z.boolean().default(false),
  hintTierUsed: z.number().int().min(0).max(3).default(0),
  testResults: z
    .array(
      z.object({
        id: z.string(),
        passed: z.boolean(),
      }),
    )
    .default([]),
  durationMs: z.number().int().min(0).max(3600000).default(0),
});

export type ExecutionTraceInput = z.infer<typeof ExecutionTraceInputSchema>;
