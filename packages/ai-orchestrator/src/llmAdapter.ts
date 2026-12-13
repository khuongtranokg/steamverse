import { AgeTier, AgentRole, CodeLanguage, LifecycleStep } from '@steamverse/shared';

export interface LlmCompletionRequest {
  systemPrompt: string;
  userPrompt: string;
  modelTier: 'flash' | 'pro';
  temperature?: number;
}

export interface LlmCompletionResponse {
  text: string;
  modelUsed: string;
  promptTokens: number;
  completionTokens: number;
}

export interface LlmProviderAdapter {
  readonly providerName: string;
  complete(req: LlmCompletionRequest): Promise<LlmCompletionResponse>;
}

/**
 * Gemini REST API Provider Adapter (default per ADR-05).
 * Automatically uses gemini-2.5-flash for Socratic Hints & gemini-2.5-pro for Vibe Diff.
 */
export class GeminiLlmAdapter implements LlmProviderAdapter {
  readonly providerName = 'gemini';

  constructor(private readonly apiKey: string) {}

  async complete(req: LlmCompletionRequest): Promise<LlmCompletionResponse> {
    const model = req.modelTier === 'pro' ? 'gemini-2.5-pro' : 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(this.apiKey)}`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 14000);
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: req.systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: req.userPrompt }] }],
          generationConfig: {
            temperature: req.temperature ?? 0.4,
            maxOutputTokens: 512,
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`Gemini API HTTP ${response.status}`);
      }
      const data = (await response.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
      };
      const text =
        data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('').trim() ?? '';

      return {
        text: text || 'Bạn thử mô tả lại luồng logic hiện tại để mình cùng phân tích từng bước nhé?',
        modelUsed: model,
        promptTokens: data.usageMetadata?.promptTokenCount ?? 0,
        completionTokens: data.usageMetadata?.candidatesTokenCount ?? 0,
      };
    } finally {
      clearTimeout(timeout);
    }
  }
}

export interface LocalSocraticContext {
  agentRole: AgentRole;
  step: LifecycleStep;
  ageTier: AgeTier;
  hintTier: number;
  language: CodeLanguage;
  lessonTitle?: string;
  logicConcept?: string;
  bugLabel?: string;
  wasCheatingAttempt: boolean;
}

/**
 * Deterministic Socratic Mentor Engine used as offline fallback and for fast CI/Golden Evals.
 */
export function generateDeterministicSocraticReply(
  userMessage: string,
  ctx: LocalSocraticContext,
): LlmCompletionResponse {
  const isPro = ctx.ageTier === 'builder' || ctx.ageTier === 'innovator';
  const topic = ctx.logicConcept || ctx.lessonTitle || 'bài toán hiện tại';
  const tonePrefix = isPro ? 'Cùng phân tích nhanh' : 'Mình cùng khám phá từng bước nhỏ nhé';

  if (ctx.wasCheatingAttempt) {
    const refusal = isPro
      ? `🛡️ Socratic Guardrail: Mình không viết hộ toàn bộ đáp án để nộp bài vì mục tiêu là giúp bạn làm chủ kiến trúc và logic (${topic}). Hãy trả lời một câu hỏi nhỏ trước: đầu vào hiện tại đang thiếu điều kiện biên nào khiến chương trình chạy sai?`
      : `🛡️ Mình là AI Mentor đồng hành chứ không làm bài hộ đâu nhé! Bạn hoàn toàn tự phá giải được "${topic}" đấy. Nhìn lại bước 01. NHÌN: nhân vật/chương trình đang bị sai ở hành động đầu tiên nào?`;
    return {
      text: refusal,
      modelUsed: 'socratic-guardrail-v1',
      promptTokens: Math.ceil(userMessage.length / 4),
      completionTokens: Math.ceil(refusal.length / 4),
    };
  }

  let text = '';
  if (ctx.agentRole === 'logic_coach') {
    if (ctx.step === 'nhin') {
      text = `${tonePrefix} ở bước **01. NHÌN (Hiểu bài toán)**: Với "${topic}", theo bạn dữ liệu đầu vào (Input) và kết quả cần đạt (Output) quan trọng nhất là gì?`;
    } else if (ctx.step === 'tach') {
      text = `${tonePrefix} ở bước **02. TÁCH (Chia nhỏ vấn đề)**: Nếu chia "${topic}" thành 3 mảnh việc nhỏ để làm lần lượt, mảnh đầu tiên bạn muốn hoàn thành là gì?`;
    } else {
      text = `${tonePrefix} ở bước **03. TÌM (Nhận diện quy luật)**: Trong "${topic}", hành động nào đang lặp đi lặp lại hoặc phụ thuộc vào điều kiện Nếu–Thì?`;
    }
  } else if (ctx.agentRole === 'qa_coach') {
    text = `${tonePrefix} ở bước **05. KIỂM TRA & CẢI TIẾN (QA Coach)**: Hãy thử 1 trường hợp biên (ví dụ: hết lượt, giá trị 0 hoặc sai thứ tự). Bạn dự đoán chương trình sẽ in ra gì và vì sao?`;
  } else {
    // coding_mentor with 3 progressive hint tiers
    if (ctx.hintTier <= 1) {
      text = `**Gợi ý Tier 1 (Coding Mentor — ${ctx.language.toUpperCase()}):** Hãy đối chiếu code hiện tại với quy luật bạn vừa chốt ở bước **03. TÌM**. Dòng lệnh nào đang chạy khác với mong đợi của bạn?`;
    } else if (ctx.hintTier === 2) {
      text = `**Gợi ý Tier 2 (Khoanh vùng lỗi):** Chú ý vùng đang đánh dấu \`BUG\` liên quan đến **${topic}**. Theo bạn cần thêm điều kiện kiểm tra hay đổi thứ tự lệnh ở vị trí đó?`;
    } else {
      text = `**Gợi ý Tier 3 (Khung gợi ý cấu trúc):** Bạn hãy thử mẫu cấu trúc ngắn: kiểm tra điều kiện biên trước (\`if <điều_kiện_dừng>:\`) rồi mới xử lý nhánh còn lại. Bạn sẽ điền điều kiện nào vào dấu ngoặc?`;
    }
  }

  return {
    text,
    modelUsed: 'socratic-local-v1',
    promptTokens: Math.ceil(userMessage.length / 4),
    completionTokens: Math.ceil(text.length / 4),
  };
}
