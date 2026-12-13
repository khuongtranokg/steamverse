import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createSteamverseApp } from '../app.js';

describe('STEAMVERSE API — Integration, Algorithm Social Factory, RBAC & Security Quality Gates', () => {
  it('AC-01: allows Guest access to evergreen Algorithm Catalog and Slime trace without login', async () => {
    const { app } = createSteamverseApp();

    const health = await request(app).get('/api/v1/health');
    expect(health.status).toBe(200);
    expect(health.body.algorithmsLoaded).toBeGreaterThanOrEqual(10);

    const list = await request(app).get('/api/v1/algorithms');
    expect(list.status).toBe(200);
    expect(list.body.algorithms.length).toBeGreaterThanOrEqual(10);

    const algo = await request(app).get('/api/v1/algorithms/merge-sort-slime');
    expect(algo.status).toBe(200);
    expect(algo.body.algorithm.slug).toBe('merge-sort-slime');

    const slime = await request(app).get('/api/v1/slime/trace?algo=merge_sort&arr=7,4,2,1,8,3,6,5');
    expect(slime.status).toBe(200);
    expect(slime.body.trace.frames.at(-1).groups[0]).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it('Social Factory API: serves next algorithm brief for n8n -> Google Drive -> Colab and syncs status callbacks', async () => {
    const { app } = createSteamverseApp();

    const next = await request(app).get('/api/v1/social/algorithms/next?webBaseUrl=https://steamverse.app');
    expect(next.status).toBe(200);
    expect(next.body.brief.algoSlug).toBe('merge-sort-slime');
    expect(next.body.brief.captureUrl).toContain('capture=916&autoplay=1');
    expect(next.body.brief.utmLinks.tiktok).toContain('utm_source=tiktok');

    // Simulate Colab GPU webhook marking rendered_qa_pending, then n8n marking published
    const cb = await request(app)
      .post('/api/v1/social/algorithms/merge-sort-slime/status')
      .send({
        status: 'published',
        youtubeShortsUrl: 'https://youtube.com/shorts/demo123',
      });
    expect(cb.status).toBe(200);
    expect(cb.body.pipeline.status).toBe('published');

    // Next pull advances automatically to the next queued algorithm (bubble-sort-slime)!
    const next2 = await request(app).get('/api/v1/social/algorithms/next');
    expect(next2.status).toBe(200);
    expect(next2.body.brief.algoSlug).toBe('bubble-sort-slime');
  });

  it('AC-02.3: enforces RBAC — learner receives 403 when attempting to create a classroom', async () => {
    const { app } = createSteamverseApp();

    const forbidden = await request(app)
      .post('/api/v1/classrooms')
      .set('X-Dev-User-Id', 'user-creator-han')
      .send({ name: 'Lớp lậu' });
    expect(forbidden.status).toBe(403);

    const allowed = await request(app)
      .post('/api/v1/classrooms')
      .set('X-Dev-User-Id', 'user-teacher-nam')
      .send({ name: 'CLB AI 9A', description: 'Học 5 bước tư duy' });
    expect(allowed.status).toBe(201);
    expect(allowed.body.classroom.joinCode).toHaveLength(6);
  });

  it('AC-03.1 & AC-03.2: blocks under-13 Explorer without Parental Consent from public publishing/comments, then unlocks after verification', async () => {
    const { app } = createSteamverseApp();

    const created = await request(app)
      .post('/api/v1/projects')
      .set('X-Dev-User-Id', 'user-explorer-khoi')
      .send({ title: 'Mê cung của Khôi' });
    expect(created.status).toBe(201);
    const projectId = created.body.project.id;

    const blockedPub = await request(app)
      .put(`/api/v1/projects/${projectId}`)
      .set('X-Dev-User-Id', 'user-explorer-khoi')
      .send({ visibility: 'public' });
    expect(blockedPub.status).toBe(403);
    expect(blockedPub.body.error.code).toBe('PARENTAL_CONSENT_REQUIRED');

    const blockedComment = await request(app)
      .post('/api/v1/community/projects/proj-teacher-conditional/comments')
      .set('X-Dev-User-Id', 'user-explorer-khoi')
      .send({ content: 'Bài học rất vui ạ!' });
    expect(blockedComment.status).toBe(403);

    const verify = await request(app)
      .post('/api/v1/auth/parental-consent/verify')
      .send({ token: 'DEV-CONSENT-KHOI-2026' });
    expect(verify.status).toBe(200);
    expect(verify.body.verified).toBe(true);

    const allowedPub = await request(app)
      .put(`/api/v1/projects/${projectId}`)
      .set('X-Dev-User-Id', 'user-explorer-khoi')
      .send({ visibility: 'public' });
    expect(allowedPub.status).toBe(200);
  });

  it('AC-12.2 & AC-12.3: enforces Protected Remix & prevents student from overwriting teacher project (403 IDOR)', async () => {
    const { app } = createSteamverseApp();

    const overwrite = await request(app)
      .put('/api/v1/projects/proj-teacher-conditional')
      .set('X-Dev-User-Id', 'user-creator-han')
      .send({ title: 'Hacked title' });
    expect(overwrite.status).toBe(403);

    const remix = await request(app)
      .post('/api/v1/projects/proj-teacher-conditional/remix')
      .set('X-Dev-User-Id', 'user-creator-han');
    expect(remix.status).toBe(201);
    expect(remix.body.project.ownerId).toBe('user-creator-han');
    expect(remix.body.project.remixedFromProjectId).toBe('proj-teacher-conditional');

    const editRemix = await request(app)
      .put(`/api/v1/projects/${remix.body.project.id}`)
      .set('X-Dev-User-Id', 'user-creator-han')
      .send({ title: 'Bản sáng tạo của Gia Hân', saveNewVersion: true });
    expect(editRemix.status).toBe(200);
    expect(editRemix.body.project.currentVersion).toBe(2);

    const original = await request(app).get('/api/v1/projects/proj-teacher-conditional');
    expect(original.body.project.title).toContain('Bản mẫu Giáo viên');
  });

  it('AC-05.2: awards server-verified XP idempotently (0 duplicate XP on repeat pass)', async () => {
    const { app } = createSteamverseApp();

    const payload = {
      lessonId: 'algo-sequence-maze',
      lifecycleStep: 'kiem_tra_cai_tien',
      mode: 'code',
      language: 'python',
      blocksOrLinesCount: 8,
      bugsEncountered: ['wrong_sequence_order'],
      bugFixed: true,
      hintTierUsed: 1,
      testResults: [{ id: 't1', passed: true }],
      durationMs: 12000,
    };

    const run1 = await request(app)
      .post('/api/v1/learning/executions')
      .set('X-Dev-User-Id', 'user-innovator-vy')
      .send(payload);
    expect(run1.status).toBe(201);
    expect(run1.body.xpAwarded).toBeGreaterThan(0);

    const run2 = await request(app)
      .post('/api/v1/learning/executions')
      .set('X-Dev-User-Id', 'user-innovator-vy')
      .send(payload);
    expect(run2.status).toBe(201);
    expect(run2.body.xpAwarded).toBe(0);
    expect(run2.body.idempotentDuplicate).toBe(true);
  });

  it('AC-09.1 & AC-11.1: locks Controlled Vibe Coding Diff (422 GATE_LOCKED) until NHÌN, TÁCH, TÌM are passed', async () => {
    const { app } = createSteamverseApp();

    const proj = await request(app)
      .post('/api/v1/projects')
      .set('X-Dev-User-Id', 'user-innovator-vy')
      .send({ title: 'Habit MVP Test', lessonId: 'state-streak-mvp' });
    const pid = proj.body.project.id;

    const lockedVibe = await request(app)
      .post('/api/v1/ai/vibe/propose-diff')
      .set('X-Dev-User-Id', 'user-innovator-vy')
      .send({
        projectId: pid,
        prompt: 'Sửa lỗi streak',
        language: 'python',
        currentCode: proj.body.project.codePy,
      });
    expect(lockedVibe.status).toBe(422);
    expect(lockedVibe.body.error.code).toBe('GATE_LOCKED');

    await request(app)
      .post(`/api/v1/projects/${pid}/lifecycle/nhin`)
      .set('X-Dev-User-Id', 'user-innovator-vy')
      .send({ summary: 'Input: danh sách boolean từng ngày; Output: số ngày liên tiếp' });
    await request(app)
      .post(`/api/v1/projects/${pid}/lifecycle/tach`)
      .set('X-Dev-User-Id', 'user-innovator-vy')
      .send({ items: ['Hàm tính streak', 'Test trường hợp biên'] });
    await request(app)
      .post(`/api/v1/projects/${pid}/lifecycle/tim`)
      .set('X-Dev-User-Id', 'user-innovator-vy')
      .send({ items: ['Done=true tăng 1', 'Done=false đặt lại 0'] });

    const unlockedVibe = await request(app)
      .post('/api/v1/ai/vibe/propose-diff')
      .set('X-Dev-User-Id', 'user-innovator-vy')
      .send({
        projectId: pid,
        prompt: 'Thêm nhánh else reset streak',
        language: 'python',
        currentCode: proj.body.project.codePy,
      });
    expect(unlockedVibe.status).toBe(200);
    expect(unlockedVibe.body.diffHunks.length).toBeGreaterThan(0);
    expect(unlockedVibe.body.comprehensionQuestion.questionVi).toBeTruthy();
  });

  it('AC-13.2 & AC-14.2: enforces cross-class analytics isolation (403) and join-code brute-force rate limit (429)', async () => {
    const { app } = createSteamverseApp();

    const crossClass = await request(app)
      .get('/api/v1/classrooms/class-steam-7a/analytics')
      .set('X-Dev-User-Id', 'user-teacher-lan');
    expect(crossClass.status).toBe(403);

    const ownClass = await request(app)
      .get('/api/v1/classrooms/class-steam-7a/analytics')
      .set('X-Dev-User-Id', 'user-teacher-nam');
    expect(ownClass.status).toBe(200);
    expect(ownClass.body.students.length).toBeGreaterThanOrEqual(2);

    for (let i = 0; i < 5; i++) {
      const bad = await request(app)
        .post('/api/v1/classrooms/join')
        .set('X-Dev-User-Id', 'user-innovator-vy')
        .send({ joinCode: 'AAAAAA' });
      expect(bad.status).toBe(404);
    }
    const rateLimited = await request(app)
      .post('/api/v1/classrooms/join')
      .set('X-Dev-User-Id', 'user-innovator-vy')
      .send({ joinCode: 'BBBBBB' });
    expect(rateLimited.status).toBe(429);
  });

  it('AC-15.1 & AC-16.1: hides author email PII in Community Showcase and blocks PII/profanity comments', async () => {
    const { app } = createSteamverseApp();

    const showcase = await request(app).get('/api/v1/community/showcase');
    expect(showcase.status).toBe(200);
    expect(showcase.body.projects.length).toBeGreaterThan(0);
    for (const p of showcase.body.projects) {
      expect(p.author?.email).toBeUndefined();
    }

    const piiComment = await request(app)
      .post('/api/v1/community/projects/proj-teacher-conditional/comments')
      .set('X-Dev-User-Id', 'user-creator-han')
      .send({ content: 'Kết bạn qua số 0987654321 nhé!' });
    expect(piiComment.status).toBe(422);
    expect(piiComment.body.error.code).toBe('MODERATION_BLOCKED');
  });
});
