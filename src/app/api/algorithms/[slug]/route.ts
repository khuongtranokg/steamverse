import { NextRequest, NextResponse } from 'next/server';
import { ALGORITHM_REGISTRY } from '@/lib/algorithms/registry';
import { AlgoSlug } from '@/lib/automation/contracts';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const algo = ALGORITHM_REGISTRY[slug.toLowerCase() as AlgoSlug];
  if (!algo) {
    return NextResponse.json(
      { error: { code: 'ALGORITHM_NOT_FOUND', message_vi: 'Không tìm thấy thuật toán.' } },
      { status: 404 },
    );
  }
  return NextResponse.json({ algorithm: algo });
}
