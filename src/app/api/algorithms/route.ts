import { NextRequest, NextResponse } from 'next/server';
import { ALGORITHM_LIST } from '@/lib/algorithms/registry';

export async function GET(req: NextRequest) {
  const category = req.nextUrl.searchParams.get('category');
  const mode = req.nextUrl.searchParams.get('mode');

  const items = ALGORITHM_LIST.filter((a) => {
    if (category && category !== 'all' && a.category !== category) return false;
    if (mode && !a.supportedModes.includes(mode as never)) return false;
    return true;
  });

  return NextResponse.json({ algorithms: items, total: items.length });
}
