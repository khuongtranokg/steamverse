import { NextRequest, NextResponse } from 'next/server';
import { getGrowthStore } from '@/db/store';
import { verifyFactoryWebhook } from '@/lib/automation/auth-guard';
import { QaManifestSchema } from '@/lib/automation/contracts';

export async function POST(req: NextRequest) {
  if (!verifyFactoryWebhook(req)) {
    return NextResponse.json(
      { error: { code: 'INVALID_WEBHOOK_SECRET', message_vi: 'Webhook secret không hợp lệ.' } },
      { status: 401 },
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = QaManifestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: 'INVALID_QA_MANIFEST',
          message_vi: 'qa_manifest.json không đúng chuẩn Zod Contract.',
          issues: parsed.error.flatten(),
        },
      },
      { status: 400 },
    );
  }

  const manifest = parsed.data;
  const store = getGrowthStore();
  const dedupKey = `colab_done:${manifest.job_id}:${manifest.idempotency_key}`;
  if (store.processedWebhookKeys.has(dedupKey)) {
    return NextResponse.json({ ok: true, idempotentDuplicate: true, jobId: manifest.job_id });
  }

  const job = store.jobs.get(manifest.job_id);
  if (!job) {
    return NextResponse.json(
      { error: { code: 'JOB_NOT_FOUND', message_vi: `Không tìm thấy job ${manifest.job_id}.` } },
      { status: 404 },
    );
  }

  store.processedWebhookKeys.add(dedupKey);
  job.qaManifest = manifest;
  job.status = 'QA_CHECKING';
  job.driveFolderPath = manifest.drive_ready_path;
  job.updatedAt = new Date().toISOString();

  return NextResponse.json({
    ok: true,
    idempotentDuplicate: false,
    jobId: job.id,
    status: job.status,
  });
}
