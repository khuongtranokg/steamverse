import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getGrowthStore } from '@/db/store';
import { verifyFactoryAdmin, verifyFactoryWebhook } from '@/lib/automation/auth-guard';
import { PublishModeSchema, VideoJobStatusSchema } from '@/lib/automation/contracts';

const QaResultSchema = z.object({
  jobId: z.string().min(6),
  status: VideoJobStatusSchema,
  qaNotes: z.string().max(600).optional(),
  approvedBy: z.string().max(80).optional(),
  publishMode: PublishModeSchema.optional(),
  socialPostUrls: z
    .object({
      tiktok: z.string().url().optional(),
      youtubeShorts: z.string().url().optional(),
      fbReels: z.string().url().optional(),
      threads: z.string().url().optional(),
    })
    .optional(),
  socialMetrics: z
    .object({
      views: z.number().int().min(0),
      retention3s: z.number().min(0).max(1),
      completionRate: z.number().min(0).max(1),
      comments: z.number().int().min(0),
    })
    .optional(),
});

export async function POST(req: NextRequest) {
  if (!verifyFactoryWebhook(req) && !verifyFactoryAdmin(req)) {
    return NextResponse.json(
      { error: { code: 'UNAUTHORIZED', message_vi: 'Cần Webhook Secret hoặc quyền Admin.' } },
      { status: 401 },
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = QaResultSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: 'INVALID_QA_RESULT', message_vi: 'Payload kết quả QA không hợp lệ.' } },
      { status: 400 },
    );
  }

  const store = getGrowthStore();
  const job = store.jobs.get(parsed.data.jobId);
  if (!job) {
    return NextResponse.json(
      { error: { code: 'JOB_NOT_FOUND', message_vi: 'Không tìm thấy Video Job.' } },
      { status: 404 },
    );
  }

  const now = new Date().toISOString();
  job.status = parsed.data.status;
  if (parsed.data.qaNotes !== undefined) job.qaNotes = parsed.data.qaNotes;
  if (parsed.data.publishMode) job.publishMode = parsed.data.publishMode;
  if (parsed.data.status === 'APPROVED') {
    job.approvedBy = parsed.data.approvedBy ?? 'human_gatekeeper';
    job.approvedAt = now;
  }
  if (parsed.data.status === 'PUBLISHED') {
    job.publishedAt = now;
  }
  if (parsed.data.socialPostUrls) {
    job.socialPostUrls = { ...job.socialPostUrls, ...parsed.data.socialPostUrls };
  }
  if (parsed.data.socialMetrics) {
    job.socialMetrics = parsed.data.socialMetrics;
  }
  job.updatedAt = now;
  store.recomputeJobScore(job.id);

  return NextResponse.json({ ok: true, job });
}
