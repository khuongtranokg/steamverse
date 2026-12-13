export const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export async function apiFetch<T>(
  path: string,
  options?: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
    userId?: string | null;
  },
): Promise<{ ok: boolean; status: number; data?: T; errorMessage?: string; errorCode?: string }> {
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (options?.userId) {
      headers['X-Dev-User-Id'] = options.userId;
    }

    const res = await fetch(`${API_BASE}${path}`, {
      method: options?.method ?? 'GET',
      headers,
      body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
      cache: 'no-store',
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        errorMessage: json?.error?.message_vi ?? 'Có lỗi xảy ra khi kết nối máy chủ.',
        errorCode: json?.error?.code,
      };
    }
    return { ok: true, status: res.status, data: json as T };
  } catch {
    return {
      ok: false,
      status: 0,
      errorMessage: 'Không thể kết nối API backend (chạy ở chế độ Guest/Offline).',
      errorCode: 'NETWORK_OFFLINE',
    };
  }
}
