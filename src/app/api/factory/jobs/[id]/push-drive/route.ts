import { NextRequest, NextResponse } from 'next/server';
import { getGrowthStore } from '@/db/store';
import { verifyFactoryAdmin } from '@/lib/automation/auth-guard';
import { pushJobManifestToDrive } from '@/lib/automation/drive-bridge';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!verifyFactoryAdmin(req)) {
    return NextResponse.json(
      { error: { code: 'FORBIDDEN_ADMIN', message_vi: 'Cần quyền Admin để đẩy Job lên Google Drive.' } },
      { status: 403 },
    );
  }

  const { id } = await context.params;
  const store = getGrowthStore();
  const job = store.jobs.get(id);
  if (!job) {
    return NextResponse.json(
      { error: { code: 'JOB_NOT_FOUND', message_vi: 'Không tìm thấy Video Job.' } },
      { status: 404 },
    );
  }

  const driveResult = await pushJobManifestToDrive(job.jobManifest);
  job.status = 'DRIVE_QUEUED';
  job.driveFolderPath = driveResult.folderPath;
  job.updatedAt = new Date().toISOString();

  return NextResponse.json({ job, drive: driveResult });
}
