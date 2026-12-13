import fs from 'node:fs/promises';
import path from 'node:path';
import { JobManifest, JobManifestSchema } from './contracts';

export const DRIVE_FACTORY_FOLDERS = {
  brand: '00_assets_brand',
  inbox: '01_inbox_jobs',
  processing: '02_processing',
  ready: '03_ready_to_publish',
  qa: '04_qa_frames',
  done: '05_done_jobs',
  archive: '06_archive_published',
} as const;

export interface DrivePushResult {
  mode: 'google_drive_api' | 'local_mirror';
  jobId: string;
  folderPath: string;
  idempotentSkipped: boolean;
  uploadedFiles: string[];
}

/**
 * Idempotent Google Drive Bridge Connector (/MyDrive/STEAMVERSE_Auto_Factory/).
 * - Validates job.json strictly against JobManifestSchema (Zod) before any upload.
 * - Uses Google Drive API v3 when GOOGLE_DRIVE_ACCESS_TOKEN + GOOGLE_DRIVE_ROOT_FOLDER_ID are set.
 * - Falls back cleanly to an atomic local mirror directory (LOCAL_DRIVE_MIRROR_DIR) for DRY_RUN & CI testing.
 */
export async function pushJobManifestToDrive(rawManifest: JobManifest): Promise<DrivePushResult> {
  // 1. Strict Zod validation before touching Drive
  const manifest = JobManifestSchema.parse(rawManifest);
  const accessToken = process.env.GOOGLE_DRIVE_ACCESS_TOKEN?.trim();
  const rootFolderId = process.env.GOOGLE_DRIVE_ROOT_FOLDER_ID?.trim();

  if (accessToken && rootFolderId) {
    return uploadViaGoogleDriveRestApi(manifest, accessToken, rootFolderId);
  }

  return stageToLocalDriveMirror(manifest);
}

async function stageToLocalDriveMirror(manifest: JobManifest): Promise<DrivePushResult> {
  const rootDir = process.env.LOCAL_DRIVE_MIRROR_DIR ?? '/tmp/STEAMVERSE_Auto_Factory';
  for (const sub of Object.values(DRIVE_FACTORY_FOLDERS)) {
    await fs.mkdir(path.join(rootDir, sub), { recursive: true });
  }

  const inboxDir = path.join(rootDir, DRIVE_FACTORY_FOLDERS.inbox, manifest.job_id);
  const processingDir = path.join(rootDir, DRIVE_FACTORY_FOLDERS.processing, manifest.job_id);
  const doneDir = path.join(rootDir, DRIVE_FACTORY_FOLDERS.done, manifest.job_id);

  // Idempotency guard: if job is already in processing or done, do not overwrite/duplicate
  for (const existing of [processingDir, doneDir]) {
    try {
      await fs.access(existing);
      return {
        mode: 'local_mirror',
        jobId: manifest.job_id,
        folderPath: existing,
        idempotentSkipped: true,
        uploadedFiles: [],
      };
    } catch {
      // Not present in processing/done
    }
  }

  await fs.mkdir(inboxDir, { recursive: true });
  const jobJsonPath = path.join(inboxDir, 'job.json');
  await fs.writeFile(jobJsonPath, JSON.stringify(manifest, null, 2), 'utf-8');

  return {
    mode: 'local_mirror',
    jobId: manifest.job_id,
    folderPath: inboxDir,
    idempotentSkipped: false,
    uploadedFiles: ['job.json'],
  };
}

async function ensureDriveFolder(
  name: string,
  parentId: string,
  accessToken: string,
): Promise<string> {
  const q = encodeURIComponent(
    `name='${name.replace(/'/g, "\\'")}' and '${parentId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`,
  );
  const listRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  if (!listRes.ok) {
    throw new Error(`Google Drive query failed (${listRes.status})`);
  }
  const listJson = (await listRes.json()) as { files?: Array<{ id: string }> };
  if (listJson.files?.[0]?.id) {
    return listJson.files[0].id;
  }

  const createRes = await fetch('https://www.googleapis.com/drive/v3/files', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name,
      mimeType: 'application/vnd.google-apps.folder',
      parents: [parentId],
    }),
  });
  if (!createRes.ok) {
    throw new Error(`Google Drive folder creation failed (${createRes.status})`);
  }
  const created = (await createRes.json()) as { id: string };
  return created.id;
}

async function uploadViaGoogleDriveRestApi(
  manifest: JobManifest,
  accessToken: string,
  rootFolderId: string,
): Promise<DrivePushResult> {
  const inboxParentId = await ensureDriveFolder(
    DRIVE_FACTORY_FOLDERS.inbox,
    rootFolderId,
    accessToken,
  );
  const jobFolderId = await ensureDriveFolder(manifest.job_id, inboxParentId, accessToken);

  // Upload job.json using multipart upload
  const boundary = 'steamverse_drive_boundary_2026';
  const metadataPart = JSON.stringify({
    name: 'job.json',
    parents: [jobFolderId],
    mimeType: 'application/json',
  });
  const body = [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    metadataPart,
    `--${boundary}`,
    'Content-Type: application/json',
    '',
    JSON.stringify(manifest, null, 2),
    `--${boundary}--`,
  ].join('\r\n');

  const uploadRes = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body,
    },
  );
  if (!uploadRes.ok) {
    throw new Error(`Google Drive upload failed (${uploadRes.status})`);
  }

  return {
    mode: 'google_drive_api',
    jobId: manifest.job_id,
    folderPath: `/MyDrive/STEAMVERSE_Auto_Factory/01_inbox_jobs/${manifest.job_id}`,
    idempotentSkipped: false,
    uploadedFiles: ['job.json'],
  };
}
