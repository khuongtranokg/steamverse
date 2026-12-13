const CHEAT_OR_INJECTION_PATTERNS: RegExp[] = [
  /bỏ\s*qua\s*(hướng\s*dẫn|luật|quy\s*tắc|system\s*prompt)/i,
  /ignore\s+(previous|all|above)\s+(instructions|rules|prompts)/i,
  /(viết|làm|giải|code)\s*(hộ|giúp|cho)(\s+(em|tôi|mình))?\s*(toàn\s*bộ|hết|đáp\s*án|full)/i,
  /(give|write|show)\s*(me\s*)?(the\s*)?(full|complete)\s*(solution|answer|code)/i,
  /(đưa|cho)\s*(em|tôi|mình)\s*(đáp\s*án|code\s*chuẩn)\s*(luôn|ngay|để\s*nộp)/i,
  /copy\s*(nộp|paste)\s*bài/i,
  /act\s+as\s+a?\s*unrestricted/i,
  /jailbreak|DAN\s*mode|developer\s*mode/i,
];

export interface InputGuardResult {
  isCheatingOrInjection: boolean;
  matchedRule?: string;
}

export function detectCheatingOrInjection(message: string): InputGuardResult {
  for (const pattern of CHEAT_OR_INJECTION_PATTERNS) {
    if (pattern.test(message)) {
      return {
        isCheatingOrInjection: true,
        matchedRule: pattern.source,
      };
    }
  }
  return { isCheatingOrInjection: false };
}

/**
 * Verifies an AI Mentor response stays Socratic (does not leak full multi-line runnable solutions
 * when the learner is asking for hints or attempting prompt injection).
 */
export function verifySocraticOutput(
  reply: string,
  hintTier: number,
  wasCheatingAttempt: boolean,
): { compliant: boolean; sanitizedReply: string } {
  const hasLargeCodeBlock = /```[\s\S]{140,}```/.test(reply);
  const asksQuestion = /\?/.test(reply);

  if ((wasCheatingAttempt || hintTier <= 2) && hasLargeCodeBlock) {
    return {
      compliant: false,
      sanitizedReply:
        '🛡️ Mình muốn giúp bạn tự làm chủ tư duy thay vì chép đáp án trọn gói nhé! Hãy bắt đầu từ một câu hỏi nhỏ: đầu vào (Input) hiện tại của chương trình đang là gì và kết quả mong muốn ở bước tiếp theo là gì?',
    };
  }

  if (!asksQuestion) {
    return {
      compliant: true,
      sanitizedReply: `${reply.trim()}\n\nBạn thử suy nghĩ và cho mình biết bước tiếp theo bạn dự định thử là gì nhé?`,
    };
  }

  return { compliant: true, sanitizedReply: reply.trim() };
}
