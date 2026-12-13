import { NextRequest, NextResponse } from 'next/server';
import { getGrowthStore } from '@/db/store';
import { MarketingEventInputSchema } from '@/lib/automation/contracts';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = MarketingEventInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: 'INVALID_MARKETING_EVENT',
          message_vi: 'Sự kiện attribution không hợp lệ.',
          issues: parsed.error.flatten(),
        },
      },
      { status: 400 },
    );
  }

  const store = getGrowthStore();
  const event = store.recordMarketingEvent(parsed.data);
  return NextResponse.json({ recorded: true, eventId: event.id }, { status: 201 });
}
