import {
  AgeTier,
  AgentRole,
  FiveStepLifecycleState,
  LIFECYCLE_STEPS_ORDER,
  LifecycleStep,
  UiTheme,
} from '@steamverse/shared';

export interface LifecycleStepMeta {
  step: LifecycleStep;
  order: number;
  playfulTitle: string;
  proTitle: string;
  ctConcept: string;
  descriptionVi: string;
  agentRole: AgentRole;
}

export const FIVE_STEP_METADATA: Record<LifecycleStep, LifecycleStepMeta> = {
  nhin: {
    step: 'nhin',
    order: 1,
    playfulTitle: '01. NHÌN — Hiểu bài toán',
    proTitle: '01. NHÌN · Explore & Define',
    ctConcept: 'Abstraction (Trừu tượng hóa)',
    descriptionVi: 'Quan sát đề bài, xác định mục tiêu, dữ liệu Input/Output và bỏ chi tiết thừa.',
    agentRole: 'logic_coach',
  },
  tach: {
    step: 'tach',
    order: 2,
    playfulTitle: '02. TÁCH — Chia nhỏ vấn đề',
    proTitle: '02. TÁCH · Decompose & Plan',
    ctConcept: 'Decomposition (Phân rã)',
    descriptionVi: 'Chia bài toán lớn thành các nhiệm vụ hoặc module nhỏ độc lập.',
    agentRole: 'logic_coach',
  },
  tim: {
    step: 'tim',
    order: 3,
    playfulTitle: '03. TÌM — Nhận diện quy luật',
    proTitle: '03. TÌM · Pattern & Design',
    ctConcept: 'Pattern Recognition (Quy luật)',
    descriptionVi: 'Tìm điểm chung, vòng lặp, điều kiện rẽ nhánh và trường hợp biên.',
    agentRole: 'logic_coach',
  },
  tong_hop_viet: {
    step: 'tong_hop_viet',
    order: 4,
    playfulTitle: '04. TỔNG HỢP & VIẾT — Thuật toán',
    proTitle: '04. VIẾT · Build & Vibe Diff',
    ctConcept: 'Algorithm & Implementation',
    descriptionVi: 'Sắp xếp logic thành thuật toán và chuyển thành khối lệnh, Python/JS hoặc Vibe Diff.',
    agentRole: 'coding_mentor',
  },
  kiem_tra_cai_tien: {
    step: 'kiem_tra_cai_tien',
    order: 5,
    playfulTitle: '05. KIỂM TRA & CẢI TIẾN',
    proTitle: '05. KIỂM TRA · Test & Launch',
    ctConcept: 'Testing, Debugging & Optimization',
    descriptionVi: 'Chạy thử, tìm & sửa lỗi (Bug), tối ưu thuật toán và chia sẻ sản phẩm.',
    agentRole: 'qa_coach',
  },
};

export function createInitialLifecycleState(): FiveStepLifecycleState {
  return {
    nhin: { status: 'in_progress' },
    tach: { status: 'in_progress' },
    tim: { status: 'in_progress' },
    tong_hop_viet: { status: 'locked' },
    kiem_tra_cai_tien: { status: 'locked' },
  };
}

export function getStepLabel(step: LifecycleStep, theme: UiTheme): string {
  return theme === 'playful'
    ? FIVE_STEP_METADATA[step].playfulTitle
    : FIVE_STEP_METADATA[step].proTitle;
}

export function getAgentRoleForStep(step: LifecycleStep): AgentRole {
  return FIVE_STEP_METADATA[step].agentRole;
}

export function isBuildGateUnlocked(state: FiveStepLifecycleState): boolean {
  return (
    state.nhin.status === 'passed' &&
    state.tach.status === 'passed' &&
    state.tim.status === 'passed'
  );
}

export function getUnlockedSteps(state: FiveStepLifecycleState): LifecycleStep[] {
  const unlocked: LifecycleStep[] = ['nhin', 'tach', 'tim'];
  if (isBuildGateUnlocked(state)) {
    unlocked.push('tong_hop_viet');
  }
  if (state.tong_hop_viet.status === 'passed') {
    unlocked.push('kiem_tra_cai_tien');
  }
  return unlocked;
}

export interface GateSubmissionPayload {
  summary?: string;
  items?: string[];
  testsPassed?: boolean;
  comprehensionAnswered?: boolean;
}

export interface GateValidationResult {
  valid: boolean;
  errorVi?: string;
  nextState: FiveStepLifecycleState;
  unlockedSteps: LifecycleStep[];
}

/**
 * Validates and transitions a project's 5-Step Computational Thinking Lifecycle.
 * Enforces Think Before Code: cannot submit `tong_hop_viet` until `nhin`, `tach`, `tim` are passed.
 */
export function submitLifecycleDeliverable(
  currentState: FiveStepLifecycleState,
  step: LifecycleStep,
  payload: GateSubmissionPayload,
  ageTier: AgeTier = 'creator',
): GateValidationResult {
  const nextState: FiveStepLifecycleState = structuredClone(currentState);
  const now = new Date().toISOString();

  if (step === 'tong_hop_viet' && !isBuildGateUnlocked(currentState)) {
    const missing = (['nhin', 'tach', 'tim'] as LifecycleStep[])
      .filter((s) => currentState[s].status !== 'passed')
      .map((s) => FIVE_STEP_METADATA[s].playfulTitle);
    return {
      valid: false,
      errorVi: `Cần hoàn thành đủ 3 bước tư duy trước khi viết code/Vibe Coding. Còn thiếu: ${missing.join(', ')}.`,
      nextState: currentState,
      unlockedSteps: getUnlockedSteps(currentState),
    };
  }

  if (step === 'kiem_tra_cai_tien' && currentState.tong_hop_viet.status !== 'passed') {
    return {
      valid: false,
      errorVi: 'Hãy hoàn thành bước 04. TỔNG HỢP & VIẾT trước khi chuyển sang Kiểm tra & Cải tiến.',
      nextState: currentState,
      unlockedSteps: getUnlockedSteps(currentState),
    };
  }

  // Age-adaptive minimum deliverable requirement:
  // Kids (6-13) can pass steps 1-3 via quick selection cards (>= 1 item OR >= 6 chars summary).
  // Builders/Innovators (14+/18+) need >= 12 chars summary OR >= 2 structured items.
  const summaryLen = (payload.summary ?? '').trim().length;
  const itemsCount = (payload.items ?? []).filter((x) => x.trim().length > 0).length;
  const isYoung = ageTier === 'explorer' || ageTier === 'creator';

  if (step === 'nhin' || step === 'tach' || step === 'tim') {
    const ok = isYoung
      ? summaryLen >= 6 || itemsCount >= 1
      : summaryLen >= 12 || itemsCount >= 2;
    if (!ok) {
      return {
        valid: false,
        errorVi: isYoung
          ? 'Hãy chọn ít nhất 1 thẻ tư duy hoặc ghi ngắn gọn ý hiểu của bạn nhé!'
          : 'Vui lòng mô tả rõ hơn (ít nhất 12 ký tự hoặc chọn 2 ý phân tích) để mở khóa bước tiếp theo.',
        nextState: currentState,
        unlockedSteps: getUnlockedSteps(currentState),
      };
    }
  }

  if (step === 'kiem_tra_cai_tien' && payload.testsPassed === false) {
    return {
      valid: false,
      errorVi: 'Vẫn còn Test Case chưa đạt — hãy dùng QA Coach để kiểm tra và sửa Bug trước nhé!',
      nextState: currentState,
      unlockedSteps: getUnlockedSteps(currentState),
    };
  }

  nextState[step] = {
    status: 'passed',
    summary: payload.summary?.trim(),
    items: payload.items,
    updatedAt: now,
  };

  // Unlock downstream gates automatically
  if (isBuildGateUnlocked(nextState) && nextState.tong_hop_viet.status === 'locked') {
    nextState.tong_hop_viet.status = 'in_progress';
  }
  if (nextState.tong_hop_viet.status === 'passed' && nextState.kiem_tra_cai_tien.status === 'locked') {
    nextState.kiem_tra_cai_tien.status = 'in_progress';
  }

  return {
    valid: true,
    nextState,
    unlockedSteps: getUnlockedSteps(nextState),
  };
}

export function getLifecycleProgressPercent(state: FiveStepLifecycleState): number {
  const passed = LIFECYCLE_STEPS_ORDER.filter((s) => state[s].status === 'passed').length;
  return Math.round((passed / LIFECYCLE_STEPS_ORDER.length) * 100);
}
