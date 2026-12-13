import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { AlgoSlugSchema } from '@/lib/automation/contracts';
import { evaluateSocraticMentorReply, LifecycleStep } from '@/lib/lifecycle/five-step';

const MentorRequestSchema = z.object({
  message: z.string().min(1).max(1000),
  algo: AlgoSlugSchema,
  step: z.enum(['nhin', 'tach', 'tim', 'tong_hop_viet', 'kiem_tra_cai_tien']),
  hintTier: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(1),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = MentorRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: 'INVALID_MENTOR_INPUT', message_vi: 'Câu hỏi gửi AI Mentor không hợp lệ.' } },
      { status: 400 },
    );
  }

  const res = evaluateSocraticMentorReply({
    message: parsed.data.message,
    algo: parsed.data.algo,
    step: parsed.data.step as LifecycleStep,
    hintTier: parsed.data.hintTier,
  });

  return NextResponse.json(res);
}
