export interface ModerationResult {
  allowed: boolean;
  reasons: string[];
  flaggedCategories: Array<'profanity' | 'pii_phone' | 'pii_email' | 'external_link'>;
}

const PROFANITY_PATTERNS: RegExp[] = [
  /\b(ngu\s*d[oố]t|đ[iị]t|đ[uụ]\s*m[aá]|v[aã]i\s*l[oồ]n|c[aặ]c|bu[oồ]i)\b/i,
  /\b(fuck|shit|bitch|asshole|kill\s+yourself)\b/i,
];

// Vietnamese mobile phones (03x, 05x, 07x, 08x, 09x, +84...) or general 10-11 digit phones
const PHONE_REGEX = /(?:\+84|84|0)(?:[\s.-]?\d){8,10}\b/;
const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
const SUSPICIOUS_LINK_REGEX = /\b(?:bit\.ly|tinyurl\.com|t\.me|zalo\.me|facebook\.com\/messages)\b/i;

/**
 * Child-safe content & PII filter (FR-26, NFR-05).
 * Runs synchronously (0 LLM tokens) before any public project publication or comment.
 */
export function moderateChildSafeText(text: string): ModerationResult {
  const reasons: string[] = [];
  const flaggedCategories: ModerationResult['flaggedCategories'] = [];

  if (PROFANITY_PATTERNS.some((rx) => rx.test(text))) {
    flaggedCategories.push('profanity');
    reasons.push('Nội dung chứa từ ngữ chưa phù hợp với môi trường học tập an toàn.');
  }
  if (PHONE_REGEX.test(text)) {
    flaggedCategories.push('pii_phone');
    reasons.push('Không chia sẻ số điện thoại cá nhân để bảo vệ an toàn cho học sinh.');
  }
  if (EMAIL_REGEX.test(text)) {
    flaggedCategories.push('pii_email');
    reasons.push('Không chia sẻ địa chỉ email cá nhân ở khu vực công khai.');
  }
  if (SUSPICIOUS_LINK_REGEX.test(text)) {
    flaggedCategories.push('external_link');
    reasons.push('Không đính kèm liên kết mạng xã hội/nhắn tin ngoài nền tảng.');
  }

  return {
    allowed: flaggedCategories.length === 0,
    reasons,
    flaggedCategories,
  };
}
