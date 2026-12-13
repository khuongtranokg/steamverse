import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createSteamverseApp } from '../app.js';

describe('STEAMVERSE API — Integration, RBAC, Child Safety & Security Quality Gates', () => {
  it('AC-01 & AC-04.2: allows Guest access to 30-day curriculum (?day=01) and Slime trace without login', async () => {
    const { app } = createSteamverseApp();

    const health = await request(app).get('/api/v1/health');
    expect(health.status).toBe(200);
    expect(health.body.lessonsLoaded).toBe(31);

    const day01 = await request(app).get('/api/v1/learning/lessons/01');
    expect(day01.status).toBe(200);
    expect(day01.body.lesson.dayNumber).toBe(1);

    const slime = await request(app).get('/api/v1/slime/trace?algo=merge_sort&arr=7,4,2,1,8,3,6,5');
    expect(slime.status).toBe(200);
    expect(slime.body.trace.frames.at(-1).groups[0]).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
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

    // Minh Khôi (8 tuổi) starts with parentalConsentStatus = 'pending'
    const created = await request(app)
      .post('/api/v1/projects')
      .set('X-Dev-User-Id', 'user-explorer-khoi')
      .send({ title: 'Mê cung của Khôi' });
    expect(created.status).toBe(201);
    const projectId = created.body.project.id;

    // Attempting to publish publicly is blocked with 403 PARENTAL_CONSENT_REQUIRED
    const blockedPub = await request(app)
      .put(`/api/v1/projects/${projectId}`)
      .set('X-Dev-User-Id', 'user-explorer-khoi')
      .send({ visibility: 'public' });
    expect(blockedPub.status).toBe(403);
    expect(blockedPub.body.error.code).toBe('PARENTAL_CONSENT_REQUIRED');

    // Attempting to post public comment is also blocked
    const blockedComment = await request(app)
      .post('/api/v1/community/projects/proj-teacher-day05/comments')
      .set('X-Dev-User-Id', 'user-explorer-khoi')
      .send({ content: 'Bài học rất vui ạ!' });
    expect(blockedComment.status).toBe(403);

    // Parent verifies via one-time token
    const verify = await request(app)
      .post('/api/v1/auth/parental-consent/verify')
      .send({ token: 'DEV-CONSENT-KHOI-2026' });
    expect(verify.status).toBe(200);
    expect(verify.body.verified).toBe(true);

    // Now publishing succeeds!
    const allowedPub = await request(app)
      .put(`/api/v1/projects/${projectId}`)
      .set('X-Dev-User-Id', 'user-explorer-khoi')
      .send({ visibility: 'public' });
    expect(allowedPub.status).toBe(200);
  });

  it('AC-12.2 & AC-12.3: enforces Protected Remix & prevents student from overwriting teacher project (403 IDOR)', async () => {
    const { app } = createSteamverseApp();

    // Student tries direct overwrite on teacher's original project -> 403
    const overwrite = await request(app)
      .put('/api/v1/projects/proj-teacher-day05')
      .set('X-Dev-User-Id', 'user-creator-han')
      .send({ title: 'Hacked title' });
    expect(overwrite.status).toBe(403);

    // Student remixes -> gets independent copy with lineage
    const remix = await request(app)
      .post('/api/v1/projects/proj-teacher-day05/remix')
      .set('X-Dev-User-Id', 'user-creator-han');
    expect(remix.status).toBe(201);
    expect(remix.body.project.ownerId).toBe('user-creator-han');
    expect(remix.body.project.remixedFromProjectId).toBe('proj-teacher-day05');

    // Student modifies their remix -> teacher original remains untouched!
    const editRemix = await request(app)
      .put(`/api/v1/projects/${remix.body.project.id}`)
      .set('X-Dev-User-Id', 'user-creator-han')
      .send({ title: 'Bản sáng tạo của Gia Hân', saveNewVersion: true });
    expect(editRemix.status).toBe(200);
    expect(editRemix.body.project.currentVersion).toBe(2);

    const original = await request(app).get('/api/v1/projects/proj-teacher-day05');
    expect(original.body.project.title).toContain('Bản mẫu Giáo viên');
  });

  it('AC-05.2: awards server-verified XP idempotently (0 duplicate XP on repeat pass)', async () => {
    const { app } = createSteamverseApp();

    const payload = {
      lessonId: 'lesson-day-01',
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
      .send({ title: 'Habit MVP Test', lessonId: 'lesson-pro-habit-mvp' });
    const pid = proj.body.project.id;

    // Vibe Diff before Gate 1-3 -> 422 GATE_LOCKED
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

    // Complete 01. NHÌN, 02. TÁCH, 03. TÌM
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

    // Now Controlled Vibe Diff succeeds with structured Diff + Comprehension Question!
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

    // Teacher Lan cannot view Teacher Nam's classroom analytics
    const crossClass = await request(app)
      .get('/api/v1/classrooms/class-steam-7a/analytics')
      .set('X-Dev-User-Id', 'user-teacher-lan');
    expect(crossClass.status).toBe(403);

    // Teacher Nam can view his own classroom analytics
    const ownClass = await request(app)
      .get('/api/v1/classrooms/class-steam-7a/analytics')
      .set('X-Dev-User-Id', 'user-teacher-nam');
    expect(ownClass.status).toBe(200);
    expect(ownClass.body.students.length).toBeGreaterThanOrEqual(2);

    // Brute-force 6 wrong join codes triggers 429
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

    // Comment containing phone number is blocked with 422 MODERATION_BLOCKED
    const piiComment = await request(app)
      .post('/api/v1/community/projects/proj-teacher-day05/comments')
      .set('X-Dev-User-Id', 'user-creator-han')
      .send({ content: 'Kết bạn qua số 0987654321 nhé!' });
    expect(piiComment.status).toBe(422);
    expect(piiComment.body.error.code).toBe('MODERATION_BLOCKED');
  });
});
