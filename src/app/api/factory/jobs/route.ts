import { NextRequest, NextResponse } from 'next/server';
import { getGrowthStore } from '@/db/store';
import { verifyFactoryAdmin } from '@/lib/automation/auth-guard';
import { CreateVideoJobSchema } from '@/lib/automation/contracts';

export async function GET(req: NextRequest) {
  if (!verifyFactoryAdmin(req)) {
    return NextResponse.json(
      { error: { code: 'FORBIDDEN_ADMIN', message_vi: 'Cần quyền Admin (X-Factory-Admin-Key) để truy cập Growth Factory.' } },
      { status: 403 },
    );
  }

  const store = getGrowthStore();
  const algoFilter = req.nextUrl.searchParams.get('algo_slug');
  const angleFilter = req.nextUrl.searchParams.get('hook_angle');
  const statusFilter = req.nextUrl.searchParams.get('status');

  const jobs = Array.from(store.jobs.values())
    .filter((j) => {
      if (algoFilter && algoFilter !== 'all' && j.algoSlug !== algoFilter) return false;
      if (angleFilter && angleFilter !== 'all' && j.hookAngle !== angleFilter) return false;
      if (statusFilter && statusFilter !== 'all' && j.status !== statusFilter) return false;
      return true;
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((j) => ({
      ...j,
      funnel: store.getJobFunnel(j.id),
    }));

  return NextResponse.json({ jobs, total: jobs.length });
}

export async function POST(req: NextRequest) {
  if (!verifyFactoryAdmin(req)) {
    return NextResponse.json(
      { error: { code: 'FORBIDDEN_ADMIN', message_vi: 'Cần quyền Admin để tạo Video Job.' } },
      { status: 403 },
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = CreateVideoJobSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: 'INVALID_VIDEO_JOB',
          message_vi: 'Cấu hình Video Job không hợp lệ.',
          issues: parsed.error.flatten(),
        },
      },
      { status: 400 },
    );
  }

  const store = getGrowthStore();
  const baseUrl = req.nextUrl.origin || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3010';
  const job = store.createVideoJob(parsed.data, baseUrl);
  return NextResponse.json({ job }, { status: 201 });
}
