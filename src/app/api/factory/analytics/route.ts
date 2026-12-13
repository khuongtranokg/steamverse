import { NextRequest, NextResponse } from 'next/server';
import { getGrowthStore } from '@/db/store';
import { verifyFactoryAdmin, verifyFactoryWebhook } from '@/lib/automation/auth-guard';

export async function GET(req: NextRequest) {
  if (!verifyFactoryAdmin(req) && !verifyFactoryWebhook(req)) {
    return NextResponse.json(
      { error: { code: 'FORBIDDEN_ANALYTICS', message_vi: 'Cần quyền Admin hoặc Webhook Secret để đọc Analytics.' } },
      { status: 403 },
    );
  }

  const store = getGrowthStore();
  return NextResponse.json(store.getAnalyticsSummary());
}
