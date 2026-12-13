import { NextRequest } from 'next/server';

export function verifyFactoryAdmin(req: NextRequest): boolean {
  const configured = process.env.FACTORY_ADMIN_KEY;
  const expected =
    configured && configured.trim().length > 0
      ? configured.trim()
      : process.env.NODE_ENV !== 'production'
        ? 'dev-admin-key-change-me'
        : '';

  if (!expected) return false;
  const provided =
    req.headers.get('x-factory-admin-key') ??
    req.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ??
    '';
  return provided === expected;
}

export function verifyFactoryWebhook(req: NextRequest): boolean {
  const configured = process.env.FACTORY_WEBHOOK_SECRET;
  const expected =
    configured && configured.trim().length > 0
      ? configured.trim()
      : process.env.NODE_ENV !== 'production'
        ? 'dev-webhook-secret-change-me'
        : '';

  if (!expected) return false;
  const provided =
    req.headers.get('x-webhook-secret') ??
    req.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ??
    '';
  return provided === expected;
}
