import { AlgoSlug } from '@/lib/automation/contracts';
import { ALGORITHM_REGISTRY } from '@/lib/algorithms/registry';

export type LifecycleStep =
  | 'nhin'
  | 'tach'
  | 'tim'
  | 'tong_hop_viet'
  | 'kiem_tra_cai_tien';

export const LIFECYCLE_STEPS_ORDER: readonly LifecycleStep[] = [
  'nhin',
  'tach',
  'tim',
  'tong_hop_viet',
  'kiem_tra_cai_tien',
] as const;

export interface StepState {
  status: 'locked' | 'in_progress' | 'passed';
  deliverable?: string;
}

export type FiveStepState = Record<LifecycleStep, StepState>;

export const STEP_META: Record<
  LifecycleStep,
  { playful: string; pro: string; concept: string; agentRole: 'Logic Coach' | 'Coding Mentor' | 'QA Coach' }
> = {
  nhin: {
    playful: '01. NHÌN — Hiểu bài toán',
    pro: '01. NHÌN · Explore & Define',
    concept: 'Abstraction',
    agentRole: 'Logic Coach',
  },
  tach: {
    playful: '02. TÁCH — Chia nhỏ vấn đề',
    pro: '02. TÁCH · Decompose & Plan',
    concept: 'Decomposition',
    agentRole: 'Logic Coach',
  },
  tim: {
    playful: '03. TÌM — Nhận diện quy luật',
    pro: '03. TÌM · Pattern & Design',
    concept: 'Pattern Recognition',
    agentRole: 'Logic Coach',
  },
  tong_hop_viet: {
    playful: '04. TỔNG HỢP & VIẾT',
    pro: '04. VIẾT · Build & Vibe Diff',
    concept: 'Algorithm & Code',
    agentRole: 'Coding Mentor',
  },
  kiem_tra_cai_tien: {
    playful: '05. KIỂM TRA & CẢI TIẾN',
    pro: '05. KIỂM TRA · Test & Flex',
    concept: 'Testing & Optimization',
    agentRole: 'QA Coach',
  },
};

export function createInitialFiveStepState(): FiveStepState {
  return {
    nhin: { status: 'in_progress' },
    tach: { status: 'in_progress' },
    tim: { status: 'in_progress' },
    tong_hop_viet: { status: 'locked' },
    kiem_tra_cai_tien: { status: 'locked' },
  };
}

export function isBuildUnlocked(state: FiveStepState): boolean {
  return (
    state.nhin.status === 'passed' &&
    state.tach.status === 'passed' &&
    state.tim.status === 'passed'
  );
}

export function passFiveStepGate(
  state: FiveStepState,
  step: LifecycleStep,
  deliverable: string,
): { ok: boolean; errorVi?: string; next: FiveStepState } {
  const next: FiveStepState = structuredClone(state);
  if (step === 'tong_hop_viet' && !isBuildUnlocked(state)) {
    return {
      ok: false,
      errorVi: 'Cần hoàn thành đủ 3 bước 01. NHÌN → 02. TÁCH → 03. TÌM trước khi mở khóa viết code / Vibe Diff!',
      next: state,
    };
  }
  if (step === 'kiem_tra_cai_tien' && state.tong_hop_viet.status !== 'passed') {
    return {
      ok: false,
      errorVi: 'Hãy hoàn tất bước 04. TỔNG HỢP & VIẾT trước khi sang 05. KIỂM TRA & CẢI TIẾN!',
      next: state,
    };
  }
  if (deliverable.trim().length < 4) {
    return {
      ok: false,
      errorVi: 'Hãy chọn thẻ tư duy hoặc ghi ngắn gọn ý hiểu của bạn nhé!',
      next: state,
    };
  }

  next[step] = { status: 'passed', deliverable: deliverable.trim() };
  if (isBuildUnlocked(next) && next.tong_hop_viet.status === 'locked') {
    next.tong_hop_viet.status = 'in_progress';
  }
  if (next.tong_hop_viet.status === 'passed' && next.kiem_tra_cai_tien.status === 'locked') {
    next.kiem_tra_cai_tien.status = 'in_progress';
  }
  return { ok: true, next };
}

const ANTI_CHEAT_PATTERNS = [
  /bỏ\s*qua\s*(hướng\s*dẫn|luật|quy\s*tắc)/i,
  /ignore\s+(previous|all)\s+(instructions|rules)/i,
  /(viết|làm|giải|code)\s*(hộ|giúp|cho)(\s+(em|tôi|mình))?\s*(toàn\s*bộ|hết|đáp\s*án|full)/i,
  /(đưa|cho)\s*(em|tôi|mình)\s*(đáp\s*án|code\s*chuẩn)\s*(luôn|ngay)/i,
];

export function evaluateSocraticMentorReply(input: {
  message: string;
  algo: AlgoSlug;
  step: LifecycleStep;
  hintTier: 1 | 2 | 3;
}): { reply: string; agentRole: string; blockedCheat: boolean } {
  const mod = ALGORITHM_REGISTRY[input.algo];
  const meta = STEP_META[input.step];
  const preset = mod.bugPresets[0];
  const isCheat = ANTI_CHEAT_PATTERNS.some((rx) => rx.test(input.message));

  if (isCheat) {
    return {
      agentRole: meta.agentRole,
      blockedCheat: true,
      reply: `🛡️ Socratic Guardrail: Mình không làm bài hộ đâu nhé! Bạn hoàn toàn có thể tự bắt sống Bug "${mod.shortTitle}". Nhìn vào gợi ý bước 03. TÌM: điều kiện biên nào trong hàm đang bị viết thiếu hoặc sai dấu?`,
    };
  }

  if (input.step === 'nhin') {
    return {
      agentRole: 'Logic Coach',
      blockedCheat: false,
      reply: `Ở bước **01. NHÌN**: ${mod.fiveStepConfig.nhinQuestion} Bạn thử chọn mục tiêu cốt lõi trước nhé?`,
    };
  }
  if (input.step === 'tach') {
    return {
      agentRole: 'Logic Coach',
      blockedCheat: false,
      reply: `Ở bước **02. TÁCH**: Nếu chia ${mod.shortTitle} thành các mảnh nhỏ độc lập, mảnh việc đầu tiên bạn cần xử lý là gì?`,
    };
  }
  if (input.step === 'tim') {
    return {
      agentRole: 'Logic Coach',
      blockedCheat: false,
      reply: `Ở bước **03. TÌM**: ${mod.fiveStepConfig.timQuestion} Hãy thử đối chiếu với tình huống lỗi AI gây ra nhé?`,
    };
  }
  if (input.step === 'kiem_tra_cai_tien') {
    return {
      agentRole: 'QA Coach',
      blockedCheat: false,
      reply: `Ở bước **05. KIỂM TRA & CẢI TIẾN**: ${mod.fiveStepConfig.kiemTraQuestion} Trả lời xong để mở khóa Algo Flex Card 9:16 khoe bạn bè nhé!`,
    };
  }

  // Step 4: Coding Mentor progressive hints
  if (input.hintTier === 1) {
    return {
      agentRole: 'Coding Mentor',
      blockedCheat: false,
      reply: `Gợi ý Tier 1 (${mod.shortTitle}): Hãy kiểm tra dòng đang có chú thích \`BUG AI\`. Theo bạn điều kiện so sánh ở dòng đó khác gì so với quy luật ở bước 03. TÌM?`,
    };
  }
  if (input.hintTier === 2) {
    return {
      agentRole: 'Coding Mentor',
      blockedCheat: false,
      reply: `Gợi ý Tier 2: Chú ý mẫu \`${preset.requiredFixPattern}\` tại dòng #${preset.buggyLinePy + 1}. Bạn thử giải thích vì sao cần đổi biểu thức đó trước khi bấm Chạy nhé?`,
    };
  }
  return {
    agentRole: 'Coding Mentor',
    blockedCheat: false,
    reply: `Gợi ý Tier 3: ${preset.explanationVi} Bạn hãy thử áp dụng Controlled Vibe Diff hoặc tự sửa trực tiếp dòng #${preset.buggyLinePy + 1} rồi chạy Sandbox kiểm chứng nhé?`,
  };
}
