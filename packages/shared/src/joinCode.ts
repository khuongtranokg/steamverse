// Excludes ambiguous characters: 0, O, 1, I, L
const SAFE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/**
 * Isomorphic cryptographically-secure 6-char classroom join code generator
 * (uses standard Web Crypto API available in both Node.js 20+ and browsers).
 */
export function generateClassroomJoinCode(length = 6): string {
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  let code = '';
  for (let i = 0; i < length; i++) {
    code += SAFE_ALPHABET[bytes[i] % SAFE_ALPHABET.length];
  }
  return code;
}

export function isValidJoinCodeFormat(code: string): boolean {
  const clean = code.trim().toUpperCase();
  if (clean.length !== 6) return false;
  for (const ch of clean) {
    if (!SAFE_ALPHABET.includes(ch)) return false;
  }
  return true;
}
