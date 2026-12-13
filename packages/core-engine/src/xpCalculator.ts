import { SkillTag } from '@steamverse/shared';

export interface XpCalculationInput {
  userId: string;
  sourceType: 'lesson_pass' | 'step_gate_pass' | 'bug_fix' | 'comprehension_check';
  sourceRefId: string;
  baseXp: number;
  hintTierUsed: number;
  passedTests: boolean;
  bugFixed: boolean;
  primarySkill: SkillTag;
}

export interface XpAwardItem {
  type: 'lesson_pass' | 'step_gate_pass' | 'bug_fix' | 'independent_bonus' | 'comprehension_check';
  xp: number;
  skillTag: SkillTag;
  idempotencyKey: string;
}

export interface XpCalculationOutput {
  totalXp: number;
  awards: XpAwardItem[];
}

/**
 * Server-only deterministic XP calculator with idempotency keys (FR-09, AC-05.2).
 * Prevents duplicate XP farming and rewards independent problem solving (hintTierUsed <= 1).
 */
export function calculateVerifiedXp(
  input: XpCalculationInput,
  existingIdempotencyKeys: Set<string>,
): XpCalculationOutput {
  const awards: XpAwardItem[] = [];

  if (input.sourceType === 'lesson_pass' && !input.passedTests) {
    return { totalXp: 0, awards: [] };
  }

  const mainKey = `${input.userId}:${input.sourceType}:${input.sourceRefId}`;
  if (!existingIdempotencyKeys.has(mainKey)) {
    awards.push({
      type: input.sourceType,
      xp: input.baseXp,
      skillTag: input.primarySkill,
      idempotencyKey: mainKey,
    });
  }

  // Independent Mastery Bonus when completing a lesson/bug fix with low AI hand-holding
  if (input.sourceType === 'lesson_pass' && input.passedTests && input.hintTierUsed <= 1) {
    const bonusKey = `${input.userId}:independent_bonus:${input.sourceRefId}`;
    if (!existingIdempotencyKeys.has(bonusKey)) {
      awards.push({
        type: 'independent_bonus',
        xp: Math.round(input.baseXp * 0.3),
        skillTag: 'kiem_tra_cai_tien',
        idempotencyKey: bonusKey,
      });
    }
  }

  // Self-debug bonus
  if (input.bugFixed && input.passedTests) {
    const bugKey = `${input.userId}:bug_fix:${input.sourceRefId}`;
    if (!existingIdempotencyKeys.has(bugKey)) {
      awards.push({
        type: 'bug_fix',
        xp: 15,
        skillTag: 'kiem_tra_cai_tien',
        idempotencyKey: bugKey,
      });
    }
  }

  const totalXp = awards.reduce((sum, item) => sum + item.xp, 0);
  return { totalXp, awards };
}
