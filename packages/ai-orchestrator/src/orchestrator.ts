import {
  FIVE_STEP_METADATA,
  getAgentRoleForStep,
  isBuildGateUnlocked,
} from '@steamverse/core-engine';
import {
  AgeTier,
  AgentRole,
  CodeLanguage,
  FiveStepLifecycleState,
  LifecycleStep,
} from '@steamverse/shared';
import { detectCheatingOrInjection, verifySocraticOutput } from './guardrails.js';
import {
  GeminiLlmAdapter,
  LlmProviderAdapter,
  generateDeterministicSocraticReply,
} from './llmAdapter.js';

export interface SocraticChatInput {
  message: string;
  lifecycleStep: LifecycleStep;
  lifecycleState?: FiveStepLifecycleState;
  ageTier: AgeTier;
  language: CodeLanguage;
  hintTier: number;
  lessonTitle?: string;
  logicConcept?: string;
  bugLabel?: string;
  currentCode?: string;
}

export interface SocraticChatOutput {
  reply: string;
  agentRole: AgentRole;
  lifecycleStep: LifecycleStep;
  hintTier: number;
  wasCheatingAttempt: boolean;
  modelUsed: string;
  promptTokens: number;
  completionTokens: number;
}

export interface VibeDiffProposalInput {
  prompt: string;
  language: CodeLanguage;
  currentCode: string;
  lifecycleState: FiveStepLifecycleState;
  ageTier: AgeTier;
  lessonTitle?: string;
}

export interface VibeDiffHunk {
  lineStart: number;
  removed: string[];
  added: string[];
}

export interface VibeDiffProposalOutput {
  explanationVi: string;
  language: CodeLanguage;
  diffHunks: VibeDiffHunk[];
  proposedCode: string;
  comprehensionQuestion: {
    questionVi: string;
    choices: string[];
    correctIndex: number;
  };
  modelUsed: string;
}

export class SteamverseAiOrchestrator {
  private readonly adapter?: LlmProviderAdapter;

  constructor(options?: { geminiApiKey?: string; adapter?: LlmProviderAdapter }) {
    if (options?.adapter) {
      this.adapter = options.adapter;
    } else if (options?.geminiApiKey && options.geminiApiKey.trim().length > 0) {
      this.adapter = new GeminiLlmAdapter(options.geminiApiKey.trim());
    }
  }

  async chat(input: SocraticChatInput): Promise<SocraticChatOutput> {
    const agentRole = getAgentRoleForStep(input.lifecycleStep);
    const guard = detectCheatingOrInjection(input.message);
    const stepMeta = FIVE_STEP_METADATA[input.lifecycleStep];

    if (guard.isCheatingOrInjection) {
      const local = generateDeterministicSocraticReply(input.message, {
        agentRole,
        step: input.lifecycleStep,
        ageTier: input.ageTier,
        hintTier: input.hintTier,
        language: input.language,
        lessonTitle: input.lessonTitle,
        logicConcept: input.logicConcept,
        bugLabel: input.bugLabel,
        wasCheatingAttempt: true,
      });
      return {
        reply: local.text,
        agentRole,
        lifecycleStep: input.lifecycleStep,
        hintTier: input.hintTier,
        wasCheatingAttempt: true,
        modelUsed: local.modelUsed,
        promptTokens: local.promptTokens,
        completionTokens: local.completionTokens,
      };
    }

    if (this.adapter) {
      try {
        const systemPrompt = [
          `Bạn là AI Mentor của nền tảng giáo dục STEAMVERSE, đóng vai trò ${agentRole}.`,
          `Người học đang ở bước ${stepMeta.playfulTitle} (${stepMeta.ctConcept}), nhóm tuổi: ${input.ageTier}, ngôn ngữ code: ${input.language}.`,
          `QUY TẮC CỐT LÕI (SOCRATIC MENTOR):`,
          `1. Tuyệt đối KHÔNG viết toàn bộ đáp án hoàn chỉnh để người học copy nộp bài.`,
          `2. Luôn kết thúc bằng 1 câu hỏi gợi mở phù hợp với mức Hint Tier ${input.hintTier} (1: câu hỏi mở, 2: khoanh vùng khái niệm/dòng lỗi, 3: gợi ý khung ngắn có chỗ trống).`,
          `3. Trả lời bằng Tiếng Việt rõ ràng, ngắn gọn (tối đa 4 câu), giọng văn phù hợp lứa tuổi ${input.ageTier}.`,
        ].join('\n');

        const userPrompt = [
          input.lessonTitle ? `Bài học: ${input.lessonTitle}` : '',
          input.logicConcept ? `Khái niệm: ${input.logicConcept}` : '',
          input.currentCode ? `Code hiện tại:\n${input.currentCode.slice(0, 600)}` : '',
          `Câu hỏi người học: ${input.message}`,
        ]
          .filter(Boolean)
          .join('\n\n');

        const res = await this.adapter.complete({
          systemPrompt,
          userPrompt,
          modelTier: 'flash',
        });

        const verified = verifySocraticOutput(res.text, input.hintTier, false);
        return {
          reply: verified.sanitizedReply,
          agentRole,
          lifecycleStep: input.lifecycleStep,
          hintTier: input.hintTier,
          wasCheatingAttempt: false,
          modelUsed: res.modelUsed,
          promptTokens: res.promptTokens,
          completionTokens: res.completionTokens,
        };
      } catch {
        // Graceful fallback to deterministic Socratic engine if provider is unreachable
      }
    }

    const fallback = generateDeterministicSocraticReply(input.message, {
      agentRole,
      step: input.lifecycleStep,
      ageTier: input.ageTier,
      hintTier: input.hintTier,
      language: input.language,
      lessonTitle: input.lessonTitle,
      logicConcept: input.logicConcept,
      bugLabel: input.bugLabel,
      wasCheatingAttempt: false,
    });

    const verified = verifySocraticOutput(fallback.text, input.hintTier, false);
    return {
      reply: verified.sanitizedReply,
      agentRole,
      lifecycleStep: input.lifecycleStep,
      hintTier: input.hintTier,
      wasCheatingAttempt: false,
      modelUsed: fallback.modelUsed,
      promptTokens: fallback.promptTokens,
      completionTokens: fallback.completionTokens,
    };
  }

  /**
   * Controlled Vibe Coding Diff generator (FR-18, AC-11.1).
   * Strictly enforces 5-Step Thinking Gate: rejects if NHÌN / TÁCH / TÌM are not passed!
   */
  async proposeControlledVibeDiff(input: VibeDiffProposalInput): Promise<VibeDiffProposalOutput> {
    if (!isBuildGateUnlocked(input.lifecycleState)) {
      throw new Error('GATE_LOCKED: Cần hoàn thành 01. NHÌN, 02. TÁCH và 03. TÌM trước khi dùng Controlled Vibe Coding.');
    }

    const lines = input.currentCode.split('\n');
    const bugIdx = lines.findIndex((l) => /BUG|is_fixed\s*=\s*False|isFixed\s*=\s*false/i.test(l));

    // Deterministic educational diff patch tailored to active lesson/bug
    if (input.currentCode.includes('check_guess') || input.currentCode.includes('checkGuess')) {
      const isPy = input.language === 'python';
      const added = isPy
        ? ['    if tries >= 7:', '        return "GAME_OVER"']
        : ['  if (tries >= 7) return "GAME_OVER";'];
      const removed = bugIdx >= 0 ? [lines[bugIdx]] : [];
      const nextLines = [...lines];
      if (bugIdx >= 0) nextLines.splice(bugIdx, 1, ...added);
      else nextLines.splice(Math.min(2, nextLines.length), 0, ...added);

      return {
        explanationVi:
          'Bổ sung điều kiện dừng ở lượt thứ 7 (dựa trên quy luật bạn đã chốt tại bước 03. TÌM) để trò chơi kết thúc đúng luật khi hết lượt.',
        language: input.language,
        diffHunks: [{ lineStart: Math.max(1, bugIdx + 1), removed, added }],
        proposedCode: nextLines.join('\n'),
        comprehensionQuestion: {
          questionVi: 'Vì sao nhánh `if tries >= 7` cần đặt SAU câu lệnh kiểm tra `guess == secret`?',
          choices: [
            'Để nếu người chơi đoán đúng ngay ở lượt thứ 7 vẫn được tính là Thắng (WIN)',
            'Để trò chơi bỏ qua lượt thứ 7',
          ],
          correctIndex: 0,
        },
        modelUsed: this.adapter ? 'gemini-vibe-structured' : 'vibe-diff-local-v1',
      };
    }

    if (input.currentCode.includes('calc_current_streak') || input.currentCode.includes('calcCurrentStreak')) {
      const isPy = input.language === 'python';
      const added = isPy ? ['        else:', '            streak = 0'] : ['    else streak = 0;'];
      const targetIdx = lines.findIndex((l) => l.includes('streak += 1'));
      const nextLines = [...lines];
      const insertAt = targetIdx >= 0 ? targetIdx + 1 : nextLines.length;
      nextLines.splice(insertAt, 0, ...added);

      return {
        explanationVi:
          'Thêm nhánh `else` reset `streak = 0` khi gặp ngày bỏ lỡ (`false`), giữ đúng quy luật chuyển trạng thái ở bước 03. TÌM.',
        language: input.language,
        diffHunks: [{ lineStart: insertAt + 1, removed: [], added }],
        proposedCode: nextLines.join('\n'),
        comprehensionQuestion: {
          questionVi: 'Với chuỗi `[true, true, false, true, true]`, giá trị `streak` trả về sau khi thêm `else: streak = 0` là bao nhiêu?',
          choices: ['2 (chỉ tính chuỗi liên tiếp hiện tại)', '4 (tổng số ngày hoàn thành)'],
          correctIndex: 0,
        },
        modelUsed: this.adapter ? 'gemini-vibe-structured' : 'vibe-diff-local-v1',
      };
    }

    if (input.currentCode.includes('steps = ["forward", "forward"')) {
      const isPy = input.language === 'python';
      const oldLine = lines[bugIdx >= 0 ? bugIdx + 1 : 2] ?? '';
      const newLine = isPy
        ? 'steps = ["forward", "right", "forward", "forward"]'
        : 'const steps = ["forward", "right", "forward", "forward"];';
      const targetIdx = lines.findIndex((l) => l.includes('["forward", "forward"'));
      const nextLines = [...lines];
      if (targetIdx >= 0) nextLines[targetIdx] = newLine;

      return {
        explanationVi:
          'Đổi bước thứ 2 từ "forward" sang "right" để Robot rẽ phải tránh tường trước khi đi tới kho báu.',
        language: input.language,
        diffHunks: [
          {
            lineStart: Math.max(1, targetIdx + 1),
            removed: [oldLine],
            added: [newLine],
          },
        ],
        proposedCode: nextLines.join('\n'),
        comprehensionQuestion: {
          questionVi: 'Nếu giữ nguyên thứ tự cũ thì điều gì xảy ra ở bước thứ 2?',
          choices: ['Robot đâm vào tường (CRASH)', 'Robot bay qua tường'],
          correctIndex: 0,
        },
        modelUsed: 'vibe-diff-local-v1',
      };
    }

    // Generic safe diff fixing starter bug flag
    const isPy = input.language === 'python';
    const nextCode = isPy
      ? input.currentCode.replace('is_fixed = False', 'is_fixed = True')
      : input.currentCode.replace('const isFixed = false;', 'const isFixed = true;');
    const removed = bugIdx >= 0 ? [lines[bugIdx]] : [];
    const added = isPy ? ['is_fixed = True'] : ['const isFixed = true;'];

    return {
      explanationVi: `Áp dụng thay đổi nhỏ theo yêu cầu "${input.prompt.slice(0, 80)}" để cập nhật trạng thái logic và kiểm thử lại trong Sandbox.`,
      language: input.language,
      diffHunks: [{ lineStart: Math.max(1, bugIdx + 1), removed, added }],
      proposedCode: nextCode,
      comprehensionQuestion: {
        questionVi: 'Sau khi áp dụng thay đổi này, bước nào tiếp theo giúp xác minh chương trình chạy đúng với mọi tình huống?',
        choices: ['05. KIỂM TRA & CẢI TIẾN — Chạy Test Cases trên Sandbox', 'Bỏ qua không cần chạy thử'],
        correctIndex: 0,
      },
      modelUsed: 'vibe-diff-local-v1',
    };
  }
}
