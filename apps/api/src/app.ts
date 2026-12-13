import crypto from 'node:crypto';
import cors from 'cors';
import express, { Express } from 'express';
import { z } from 'zod';
import { SteamverseAiOrchestrator } from '@steamverse/ai-orchestrator';
import {
  buildAlgorithmSocialBrief,
  calculateVerifiedXp,
  findAlgorithmBySlugOrId,
  generateSlimeTrace,
  isBuildGateUnlocked,
  SlimeAlgorithmId,
  submitLifecycleDeliverable,
} from '@steamverse/core-engine';
import {
  AgeTierSchema,
  canPublishPublicly,
  CodeLanguageSchema,
  CodingModeSchema,
  defaultThemeForAgeTier,
  ExecutionTraceInputSchema,
  generateClassroomJoinCode,
  isValidJoinCodeFormat,
  LifecycleStepSchema,
  moderateChildSafeText,
  requiresParentalConsent,
  UiThemeSchema,
  UserRoleSchema,
  VisibilitySchema,
} from '@steamverse/shared';
import { AuthenticatedRequest, createAuthMiddleware, requireRole } from './auth.js';
import { ProjectEntity, SteamverseStore, toPublicUser } from './store.js';

function paramStr(val: string | string[] | undefined): string {
  return Array.isArray(val) ? (val[0] ?? '') : (val ?? '');
}

const DAILY_MENTOR_QUOTA = 30;
const DAILY_VIBE_QUOTA = 10;

export function createSteamverseApp(options?: {
  store?: SteamverseStore;
  orchestrator?: SteamverseAiOrchestrator;
}): { app: Express; store: SteamverseStore } {
  const store = options?.store ?? new SteamverseStore();
  const orchestrator =
    options?.orchestrator ??
    new SteamverseAiOrchestrator({ geminiApiKey: process.env.GEMINI_API_KEY });

  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  const authRequired = createAuthMiddleware(store, true);
  const authOptional = createAuthMiddleware(store, false);

  // Health Check
  app.get('/api/v1/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'steamverse-api',
      algorithmsLoaded: store.algorithms.length,
      catalogModel: 'Algorithm & 5-Step Thinking Hub (No Day-Based Schedule)',
      lifecycleModel: '5-Step TTNV+ (NHÌN -> TÁCH -> TÌM -> TỔNG HỢP & VIẾT -> KIỂM TRA & CẢI TIẾN)',
    });
  });

  // Dev-only persona list (disabled in production)
  app.get('/api/v1/auth/dev-users', (_req, res) => {
    if (process.env.NODE_ENV === 'production') {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message_vi: 'Không tìm thấy.' } });
    }
    const list = Array.from(store.users.values()).map((u) => ({
      ...toPublicUser(u),
      parentalConsentStatus: u.parentalConsentStatus,
    }));
    return res.json({ users: list });
  });

  // Auth Sync
  app.post('/api/v1/auth/sync', authRequired, (req: AuthenticatedRequest, res) => {
    const u = req.user!;
    return res.json({
      user: {
        ...toPublicUser(u),
        email: u.email,
        parentalConsentStatus: u.parentalConsentStatus,
        skills: u.skills,
      },
    });
  });

  // Onboarding (Role + Age Tier + Adaptive Theme + Parental Consent trigger)
  app.patch('/api/v1/me/onboarding', authRequired, (req: AuthenticatedRequest, res) => {
    const schema = z.object({
      displayName: z.string().min(2).max(80).optional(),
      role: UserRoleSchema.refine((r) => r === 'learner' || r === 'educator', {
        message: 'Chỉ hỗ trợ chọn Learner hoặc Educator khi onboarding.',
      }).optional(),
      ageTier: AgeTierSchema,
      uiTheme: UiThemeSchema.optional(),
      parentEmail: z.string().email().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: { code: 'INVALID_INPUT', message_vi: 'Dữ liệu onboarding chưa hợp lệ.' },
      });
    }

    const u = req.user!;
    if (parsed.data.displayName) u.displayName = parsed.data.displayName;
    if (parsed.data.role) u.role = parsed.data.role;
    u.ageTier = parsed.data.ageTier;
    u.uiTheme = parsed.data.uiTheme ?? defaultThemeForAgeTier(parsed.data.ageTier);

    let consentVerificationToken: string | undefined;
    if (requiresParentalConsent(u.ageTier) && u.parentalConsentStatus !== 'verified') {
      u.parentalConsentStatus = 'pending';
      if (parsed.data.parentEmail) {
        const rawToken = crypto.randomBytes(16).toString('hex');
        const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
        store.parentalConsents.set(tokenHash, {
          tokenHash,
          childUserId: u.id,
          parentEmail: parsed.data.parentEmail,
          status: 'pending',
          expiresAt: Date.now() + 48 * 60 * 60 * 1000,
        });
        if (process.env.NODE_ENV !== 'production') {
          consentVerificationToken = rawToken;
        }
      }
    } else if (!requiresParentalConsent(u.ageTier)) {
      u.parentalConsentStatus = 'not_required';
    }

    return res.json({
      user: {
        ...toPublicUser(u),
        parentalConsentStatus: u.parentalConsentStatus,
      },
      devConsentToken: consentVerificationToken,
    });
  });

  // Parental Consent Verify (Public one-time token)
  app.post('/api/v1/auth/parental-consent/verify', (req, res) => {
    const token = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    if (!token) {
      return res.status(400).json({
        error: { code: 'MISSING_TOKEN', message_vi: 'Thiếu mã xác nhận phụ huynh.' },
      });
    }
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const record = store.parentalConsents.get(tokenHash);
    if (!record || record.expiresAt < Date.now()) {
      return res.status(400).json({
        error: { code: 'INVALID_OR_EXPIRED_TOKEN', message_vi: 'Mã xác nhận không hợp lệ hoặc đã hết hạn.' },
      });
    }

    record.status = 'verified';
    const child = store.users.get(record.childUserId);
    if (child) {
      child.parentalConsentStatus = 'verified';
    }
    return res.json({
      verified: true,
      childUserId: record.childUserId,
      message_vi: 'Đã xác nhận đồng thuận phụ huynh thành công!',
    });
  });

  // Evergreen Algorithm Catalog (replaces day-based schedule)
  app.get('/api/v1/algorithms', authOptional, (req: AuthenticatedRequest, res) => {
    const ageFilter = typeof req.query.ageTier === 'string' ? req.query.ageTier : undefined;
    const categoryFilter = typeof req.query.category === 'string' ? req.query.category : undefined;
    const completedIds = new Set(
      req.user
        ? store.executionTraces
            .filter((t) => t.userId === req.user!.id && t.passedTests && t.lessonId)
            .map((t) => t.lessonId!)
        : [],
    );

    const algorithms = store.algorithms
      .filter((a) => (!ageFilter || a.ageTiers.includes(ageFilter as never)) && (!categoryFilter || a.category === categoryFilter))
      .map((a) => ({
        id: a.id,
        slug: a.slug,
        category: a.category,
        categoryLabelVi: a.categoryLabelVi,
        difficulty: a.difficulty,
        timeComplexity: a.timeComplexity,
        title: a.title,
        ageTiers: a.ageTiers,
        logicConcept: a.logicConcept,
        hook3s: a.hook3s,
        captureTarget: a.captureTarget,
        slimeAlgo: a.slimeAlgo,
        socialHashtags: a.socialHashtags,
        xpReward: a.xpReward,
        primarySkill: a.primarySkill,
        videoChapters: a.videoChapters,
        completed: completedIds.has(a.id),
        socialPipeline: store.socialPipeline.get(a.slug) ?? null,
      }));

    return res.json({ algorithms, total: algorithms.length });
  });

  // Single Algorithm by slug or id
  app.get('/api/v1/algorithms/:slug', authOptional, (req, res) => {
    const raw = paramStr(req.params.slug).trim().toLowerCase();
    const algorithm =
      store.algorithms.find((a) => a.slug === raw || a.id === raw) ??
      findAlgorithmBySlugOrId(raw);
    if (!algorithm) {
      return res.status(404).json({
        error: { code: 'ALGORITHM_NOT_FOUND', message_vi: 'Không tìm thấy thuật toán yêu cầu.' },
      });
    }
    return res.json({ algorithm });
  });

  // Social Video & Marketing Factory API (Google Drive >> Colab >> n8n >> YouTube Shorts / TikTok / Reels)
  app.get('/api/v1/social/algorithms/queue', (req, res) => {
    const webBase =
      typeof req.query.webBaseUrl === 'string'
        ? req.query.webBaseUrl
        : (process.env.STEAMVERSE_WEB_URL ?? 'http://localhost:3010');
    const items = store.algorithms.map((algo) => ({
      brief: buildAlgorithmSocialBrief(algo, webBase),
      pipeline: store.socialPipeline.get(algo.slug) ?? { algoSlug: algo.slug, status: 'queued' },
    }));
    return res.json({ queue: items, total: items.length });
  });

  // Pull next queued algorithm for n8n Worker 1 -> Playwright 9:16 Capture -> Google Drive -> Colab
  app.get('/api/v1/social/algorithms/next', (req, res) => {
    const webBase =
      typeof req.query.webBaseUrl === 'string'
        ? req.query.webBaseUrl
        : (process.env.STEAMVERSE_WEB_URL ?? 'http://localhost:3010');
    const categoryFilter = typeof req.query.category === 'string' ? req.query.category : undefined;
    const nextAlgo = store.algorithms.find((algo) => {
      if (categoryFilter && algo.category !== categoryFilter) return false;
      const st = store.socialPipeline.get(algo.slug)?.status ?? 'queued';
      return st === 'queued';
    });

    if (!nextAlgo) {
      return res.status(404).json({
        error: {
          code: 'NO_QUEUED_ALGORITHMS',
          message_vi: 'Tất cả thuật toán trong danh mục đã được render/xuất bản.',
        },
      });
    }

    return res.json({
      brief: buildAlgorithmSocialBrief(nextAlgo, webBase),
      pipeline: store.socialPipeline.get(nextAlgo.slug),
    });
  });

  // Callback from Colab GPU Factory or n8n to update algorithm short-video marketing status
  app.post('/api/v1/social/algorithms/:slug/status', (req, res) => {
    const slug = paramStr(req.params.slug).trim().toLowerCase();
    const algo = store.algorithms.find((a) => a.slug === slug);
    if (!algo) {
      return res.status(404).json({
        error: { code: 'ALGORITHM_NOT_FOUND', message_vi: 'Không tìm thấy thuật toán để cập nhật trạng thái.' },
      });
    }

    const schema = z.object({
      status: z.enum(['queued', 'capturing', 'rendered_qa_pending', 'qa_pass', 'published']),
      driveJobFolder: z.string().max(300).optional(),
      youtubeShortsUrl: z.string().url().optional(),
      tiktokUrl: z.string().url().optional(),
      reelsUrl: z.string().url().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: { code: 'INVALID_SOCIAL_STATUS', message_vi: 'Trạng thái pipeline video không hợp lệ.' },
      });
    }

    const prev = store.socialPipeline.get(slug);
    const updated = {
      algoSlug: slug,
      status: parsed.data.status,
      driveJobFolder: parsed.data.driveJobFolder ?? prev?.driveJobFolder,
      youtubeShortsUrl: parsed.data.youtubeShortsUrl ?? prev?.youtubeShortsUrl,
      tiktokUrl: parsed.data.tiktokUrl ?? prev?.tiktokUrl,
      reelsUrl: parsed.data.reelsUrl ?? prev?.reelsUrl,
      updatedAt: new Date().toISOString(),
    };
    store.socialPipeline.set(slug, updated);
    return res.json({ pipeline: updated });
  });

  // Slime Algorithm Visualizer Deterministic Trace Endpoint (Guest + Auth)
  app.get('/api/v1/slime/trace', (req, res) => {
    const algo: SlimeAlgorithmId =
      req.query.algo === 'bubble_sort' ? 'bubble_sort' : 'merge_sort';
    let parsedArray: number[] | undefined;
    if (typeof req.query.arr === 'string' && req.query.arr.trim().length > 0) {
      parsedArray = req.query.arr
        .split(',')
        .map((s) => Number(s.trim()))
        .filter((n) => Number.isFinite(n));
    }
    const trace = generateSlimeTrace(algo, parsedArray);
    return res.json({ trace });
  });

  // Record Execution Trace & Server-Verified Idempotent XP (FR-08, FR-09, AC-05.2)
  app.post('/api/v1/learning/executions', authRequired, (req: AuthenticatedRequest, res) => {
    const parsed = ExecutionTraceInputSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: { code: 'INVALID_EXECUTION_PAYLOAD', message_vi: 'Dữ liệu lượt chạy thử không hợp lệ.' },
      });
    }

    const u = req.user!;
    const data = parsed.data;
    const passedChallenge =
      data.testResults.length > 0 && data.testResults.every((t) => t.passed);

    const priorAttempts = store.executionTraces.filter(
      (t) =>
        t.userId === u.id &&
        ((data.lessonId && t.lessonId === data.lessonId) ||
          (data.projectId && t.projectId === data.projectId)),
    ).length;

    const traceId = crypto.randomUUID();
    store.executionTraces.push({
      id: traceId,
      userId: u.id,
      projectId: data.projectId ?? null,
      lessonId: data.lessonId ?? null,
      assignmentId: data.assignmentId ?? null,
      lifecycleStep: data.lifecycleStep,
      attemptNumber: priorAttempts + 1,
      mode: data.mode,
      language: data.language,
      blocksOrLinesCount: data.blocksOrLinesCount,
      bugsEncountered: data.bugsEncountered,
      bugFixed: data.bugFixed,
      hintTierUsed: data.hintTierUsed,
      passedTests: passedChallenge,
      durationMs: data.durationMs,
      createdAt: new Date().toISOString(),
    });

    const lesson = store.algorithms.find((l) => l.id === data.lessonId || l.slug === data.lessonId);
    const refId = data.lessonId ?? data.projectId ?? traceId;
    const xpResult = calculateVerifiedXp(
      {
        userId: u.id,
        sourceType: 'lesson_pass',
        sourceRefId: refId,
        baseXp: lesson?.xpReward ?? 50,
        hintTierUsed: data.hintTierUsed,
        passedTests: passedChallenge,
        bugFixed: data.bugFixed,
        primarySkill: lesson?.primarySkill ?? 'kiem_tra_cai_tien',
      },
      store.xpIdempotencyKeys,
    );

    for (const award of xpResult.awards) {
      store.xpIdempotencyKeys.add(award.idempotencyKey);
      u.xpTotal += award.xp;
      u.skills[award.skillTag] = (u.skills[award.skillTag] ?? 0) + award.xp;
    }

    return res.status(201).json({
      traceId,
      attemptNumber: priorAttempts + 1,
      passedChallenge,
      xpAwarded: xpResult.totalXp,
      xpTotal: u.xpTotal,
      breakdown: xpResult.awards.map((a) => ({ type: a.type, xp: a.xp, skill: a.skillTag })),
      idempotentDuplicate: passedChallenge && xpResult.totalXp === 0,
    });
  });

  // Projects: Mine
  app.get('/api/v1/projects/mine', authRequired, (req: AuthenticatedRequest, res) => {
    const mine = Array.from(store.projects.values())
      .filter((p) => p.ownerId === req.user!.id)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return res.json({ projects: mine });
  });

  // Projects: Create
  app.post('/api/v1/projects', authRequired, (req: AuthenticatedRequest, res) => {
    const schema = z.object({
      title: z.string().min(2).max(160),
      lessonId: z.string().optional(),
      mode: CodingModeSchema.optional(),
      language: CodeLanguageSchema.optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: { code: 'INVALID_PROJECT', message_vi: 'Tên dự án phải từ 2 ký tự trở lên.' },
      });
    }
    const lesson = parsed.data.lessonId
      ? store.algorithms.find((l) => l.id === parsed.data.lessonId || l.slug === parsed.data.lessonId)
      : undefined;
    const project = store.createEmptyProject(req.user!.id, parsed.data.title, lesson);
    if (parsed.data.mode) project.mode = parsed.data.mode;
    if (parsed.data.language) project.language = parsed.data.language;

    return res.status(201).json({ project });
  });

  // Projects: Read single (Owner or Public)
  app.get('/api/v1/projects/:id', authOptional, (req: AuthenticatedRequest, res) => {
    const project = store.projects.get(paramStr(req.params.id));
    if (!project) {
      return res.status(404).json({
        error: { code: 'PROJECT_NOT_FOUND', message_vi: 'Không tìm thấy dự án.' },
      });
    }
    const isOwner = req.user?.id === project.ownerId;
    if (project.visibility === 'private' && !isOwner) {
      return res.status(403).json({
        error: { code: 'FORBIDDEN_PROJECT', message_vi: 'Dự án này đang ở chế độ riêng tư.' },
      });
    }
    const owner = store.users.get(project.ownerId);
    const versions = store.projectVersions.get(project.id) ?? [];
    return res.json({
      project,
      author: owner ? toPublicUser(owner) : null,
      versions,
    });
  });

  // Projects: Update & Version Snapshot (Strict Owner-only IDOR Guard + Parental Consent + Moderation)
  app.put('/api/v1/projects/:id', authRequired, (req: AuthenticatedRequest, res) => {
    const project = store.projects.get(paramStr(req.params.id));
    if (!project) {
      return res.status(404).json({
        error: { code: 'PROJECT_NOT_FOUND', message_vi: 'Không tìm thấy dự án.' },
      });
    }
    if (project.ownerId !== req.user!.id) {
      return res.status(403).json({
        error: {
          code: 'FORBIDDEN_OVERWRITE',
          message_vi: 'Bạn không thể sửa trực tiếp dự án của người khác. Hãy bấm Remix để tạo bản sao riêng!',
        },
      });
    }

    const schema = z.object({
      title: z.string().min(2).max(160).optional(),
      description: z.string().max(1000).optional(),
      visibility: VisibilitySchema.optional(),
      mode: CodingModeSchema.optional(),
      language: CodeLanguageSchema.optional(),
      codePy: z.string().max(50000).optional(),
      codeJs: z.string().max(50000).optional(),
      blocks: z.array(z.any()).optional(),
      saveNewVersion: z.boolean().optional(),
      commitNote: z.string().max(240).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: { code: 'INVALID_UPDATE', message_vi: 'Dữ liệu cập nhật dự án không hợp lệ.' },
      });
    }

    // Parental Consent check before public publishing (AC-03.1)
    if (parsed.data.visibility === 'public' && !canPublishPublicly(req.user!)) {
      return res.status(403).json({
        error: {
          code: 'PARENTAL_CONSENT_REQUIRED',
          message_vi:
            'Tài khoản dưới 13 tuổi cần được phụ huynh xác nhận qua email trước khi xuất bản công khai ra Community Showcase.',
        },
      });
    }

    // Child-safe moderation before public publishing (FR-26)
    const textToModerate = `${parsed.data.title ?? project.title} ${parsed.data.description ?? project.description}`;
    if (parsed.data.visibility === 'public' || project.visibility === 'public') {
      const mod = moderateChildSafeText(textToModerate);
      if (!mod.allowed) {
        return res.status(422).json({
          error: {
            code: 'MODERATION_BLOCKED',
            message_vi: mod.reasons.join(' '),
            categories: mod.flaggedCategories,
          },
        });
      }
    }

    if (parsed.data.title !== undefined) project.title = parsed.data.title;
    if (parsed.data.description !== undefined) project.description = parsed.data.description;
    if (parsed.data.visibility !== undefined) project.visibility = parsed.data.visibility;
    if (parsed.data.mode !== undefined) project.mode = parsed.data.mode;
    if (parsed.data.language !== undefined) project.language = parsed.data.language;
    if (parsed.data.codePy !== undefined) project.codePy = parsed.data.codePy;
    if (parsed.data.codeJs !== undefined) project.codeJs = parsed.data.codeJs;
    if (parsed.data.blocks !== undefined) project.blocks = parsed.data.blocks;
    project.updatedAt = new Date().toISOString();

    if (parsed.data.saveNewVersion) {
      project.currentVersion += 1;
      const list = store.projectVersions.get(project.id) ?? [];
      list.push({
        id: crypto.randomUUID(),
        projectId: project.id,
        versionNumber: project.currentVersion,
        blocks: project.blocks,
        codePy: project.codePy,
        codeJs: project.codeJs,
        lifecycleSnapshot: structuredClone(project.lifecycleState),
        commitNote: parsed.data.commitNote ?? `Phiên bản v${project.currentVersion}`,
        createdAt: project.updatedAt,
      });
      store.projectVersions.set(project.id, list);
    }

    return res.json({
      project,
      versions: store.projectVersions.get(project.id) ?? [],
    });
  });

  // 5-Step Thinking Gate Deliverable Submission (FR-16, AC-09.1)
  app.post('/api/v1/projects/:id/lifecycle/:step', authRequired, (req: AuthenticatedRequest, res) => {
    const project = store.projects.get(paramStr(req.params.id));
    if (!project) {
      return res.status(404).json({
        error: { code: 'PROJECT_NOT_FOUND', message_vi: 'Không tìm thấy dự án.' },
      });
    }
    if (project.ownerId !== req.user!.id) {
      return res.status(403).json({
        error: { code: 'FORBIDDEN_PROJECT', message_vi: 'Chỉ chủ sở hữu mới được cập nhật bước tư duy của dự án.' },
      });
    }

    const stepParsed = LifecycleStepSchema.safeParse(req.params.step);
    if (!stepParsed.success) {
      return res.status(400).json({
        error: { code: 'INVALID_STEP', message_vi: 'Bước tư duy không hợp lệ.' },
      });
    }

    const result = submitLifecycleDeliverable(
      project.lifecycleState,
      stepParsed.data,
      {
        summary: req.body?.summary,
        items: Array.isArray(req.body?.items) ? req.body.items : undefined,
        testsPassed: req.body?.testsPassed,
        comprehensionAnswered: req.body?.comprehensionAnswered,
      },
      req.user!.ageTier,
    );

    if (!result.valid) {
      return res.status(422).json({
        error: { code: 'GATE_VALIDATION_FAILED', message_vi: result.errorVi },
        unlockedSteps: result.unlockedSteps,
      });
    }

    project.lifecycleState = result.nextState;
    project.updatedAt = new Date().toISOString();

    // Small server-verified XP reward per thinking gate (idempotent)
    const gateKey = `${req.user!.id}:step_gate_pass:${project.id}:${stepParsed.data}`;
    let xpAwarded = 0;
    if (!store.xpIdempotencyKeys.has(gateKey)) {
      store.xpIdempotencyKeys.add(gateKey);
      xpAwarded = 10;
      req.user!.xpTotal += xpAwarded;
      req.user!.skills[stepParsed.data] = (req.user!.skills[stepParsed.data] ?? 0) + xpAwarded;
    }

    return res.json({
      step: stepParsed.data,
      lifecycleState: project.lifecycleState,
      unlockedSteps: result.unlockedSteps,
      xpAwarded,
    });
  });

  // Protected Remix (FR-21, AC-12.2) — NEVER mutates source project!
  app.post('/api/v1/projects/:id/remix', authRequired, (req: AuthenticatedRequest, res) => {
    const source = store.projects.get(paramStr(req.params.id));
    if (!source) {
      return res.status(404).json({
        error: { code: 'PROJECT_NOT_FOUND', message_vi: 'Không tìm thấy dự án gốc để Remix.' },
      });
    }
    if (source.visibility === 'private' && source.ownerId !== req.user!.id) {
      return res.status(403).json({
        error: { code: 'FORBIDDEN_REMIX', message_vi: 'Không thể Remix dự án riêng tư của người khác.' },
      });
    }

    const now = new Date().toISOString();
    const remixId = crypto.randomUUID();
    const remix: ProjectEntity = {
      id: remixId,
      ownerId: req.user!.id,
      lessonId: source.lessonId,
      title: `${source.title} (Remix của ${req.user!.displayName})`,
      description: source.description,
      visibility: 'private',
      moderationStatus: 'approved',
      mode: source.mode,
      language: source.language,
      currentVersion: 1,
      remixedFromProjectId: source.id,
      remixedFromVersion: source.currentVersion,
      blocks: structuredClone(source.blocks),
      codePy: source.codePy,
      codeJs: source.codeJs,
      lifecycleState: structuredClone(source.lifecycleState),
      createdAt: now,
      updatedAt: now,
    };

    store.projects.set(remixId, remix);
    store.projectVersions.set(remixId, [
      {
        id: crypto.randomUUID(),
        projectId: remixId,
        versionNumber: 1,
        blocks: remix.blocks,
        codePy: remix.codePy,
        codeJs: remix.codeJs,
        lifecycleSnapshot: remix.lifecycleState,
        commitNote: `Remixed from ${source.id} (v${source.currentVersion})`,
        createdAt: now,
      },
    ]);

    return res.status(201).json({ project: remix });
  });

  // AI Quota Check (FinOps)
  app.get('/api/v1/ai/quota', authRequired, (req: AuthenticatedRequest, res) => {
    const key = store.getTodayKey(req.user!.id);
    const mentorUsed = store.aiMentorDailyUsage.get(key) ?? 0;
    const vibeUsed = store.aiVibeDailyUsage.get(key) ?? 0;
    return res.json({
      mentor: { used: mentorUsed, limit: DAILY_MENTOR_QUOTA, remaining: Math.max(0, DAILY_MENTOR_QUOTA - mentorUsed) },
      vibe: { used: vibeUsed, limit: DAILY_VIBE_QUOTA, remaining: Math.max(0, DAILY_VIBE_QUOTA - vibeUsed) },
    });
  });

  // Socratic AI Mentor Chat (FR-17, FR-19)
  app.post('/api/v1/ai/mentor/chat', authRequired, async (req: AuthenticatedRequest, res) => {
    const key = store.getTodayKey(req.user!.id);
    const used = store.aiMentorDailyUsage.get(key) ?? 0;
    if (used >= DAILY_MENTOR_QUOTA) {
      return res.status(429).json({
        error: {
          code: 'AI_QUOTA_EXCEEDED',
          message_vi: 'Bạn đã dùng hết hạn mức 30 lượt AI Mentor hôm nay. Hạn mức sẽ đặt lại vào 00:00 ngày mai!',
        },
      });
    }

    const schema = z.object({
      message: z.string().min(1).max(1500),
      lifecycleStep: LifecycleStepSchema.default('nhin'),
      language: CodeLanguageSchema.default('python'),
      hintTier: z.number().int().min(1).max(3).default(1),
      lessonId: z.string().optional(),
      currentCode: z.string().max(20000).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: { code: 'INVALID_CHAT', message_vi: 'Câu hỏi gửi tới AI Mentor chưa hợp lệ.' },
      });
    }

    const lesson = parsed.data.lessonId
      ? store.algorithms.find((l) => l.id === parsed.data.lessonId || l.slug === parsed.data.lessonId)
      : undefined;

    const output = await orchestrator.chat({
      message: parsed.data.message,
      lifecycleStep: parsed.data.lifecycleStep,
      ageTier: req.user!.ageTier,
      language: parsed.data.language,
      hintTier: parsed.data.hintTier,
      lessonTitle: lesson?.title,
      logicConcept: lesson?.logicConcept,
      bugLabel: lesson?.bugLabel,
      currentCode: parsed.data.currentCode,
    });

    store.aiMentorDailyUsage.set(key, used + 1);
    return res.json({
      ...output,
      remainingQuota: Math.max(0, DAILY_MENTOR_QUOTA - (used + 1)),
    });
  });

  // Controlled Vibe Coding Diff Proposal (FR-18, AC-11.1 — strictly requires Gate 1-3 passed!)
  app.post('/api/v1/ai/vibe/propose-diff', authRequired, async (req: AuthenticatedRequest, res) => {
    const key = store.getTodayKey(req.user!.id);
    const used = store.aiVibeDailyUsage.get(key) ?? 0;
    if (used >= DAILY_VIBE_QUOTA) {
      return res.status(429).json({
        error: {
          code: 'VIBE_QUOTA_EXCEEDED',
          message_vi: 'Bạn đã dùng hết hạn mức 10 lượt Controlled Vibe Coding hôm nay.',
        },
      });
    }

    const schema = z.object({
      projectId: z.string().optional(),
      prompt: z.string().min(3).max(1000),
      language: CodeLanguageSchema.default('python'),
      currentCode: z.string().max(30000),
      lifecycleState: z.any().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: { code: 'INVALID_VIBE_REQUEST', message_vi: 'Mô tả tính năng Vibe Coding chưa hợp lệ.' },
      });
    }

    const project = parsed.data.projectId ? store.projects.get(parsed.data.projectId) : undefined;
    const lifecycleState = project?.lifecycleState ?? parsed.data.lifecycleState;
    if (!lifecycleState || !isBuildGateUnlocked(lifecycleState)) {
      return res.status(422).json({
        error: {
          code: 'GATE_LOCKED',
          message_vi:
            'Cổng Think Before Code đang khóa: Vui lòng hoàn thành đủ 01. NHÌN, 02. TÁCH và 03. TÌM trước khi dùng Controlled Vibe Coding!',
        },
      });
    }

    const diff = await orchestrator.proposeControlledVibeDiff({
      prompt: parsed.data.prompt,
      language: parsed.data.language,
      currentCode: parsed.data.currentCode,
      lifecycleState,
      ageTier: req.user!.ageTier,
      lessonTitle: project?.title,
    });

    store.aiVibeDailyUsage.set(key, used + 1);
    return res.json({
      ...diff,
      remainingVibeQuota: Math.max(0, DAILY_VIBE_QUOTA - (used + 1)),
    });
  });

  // Classrooms: List mine (as teacher or student)
  app.get('/api/v1/classrooms', authRequired, (req: AuthenticatedRequest, res) => {
    const uid = req.user!.id;
    const list = Array.from(store.classrooms.values())
      .filter((c) => c.teacherId === uid || c.memberIds.includes(uid))
      .map((c) => {
        const teacher = store.users.get(c.teacherId);
        const assignments = Array.from(store.assignments.values()).filter(
          (a) => a.classroomId === c.id,
        );
        return {
          ...c,
          teacherName: teacher?.displayName ?? 'Giáo viên',
          memberCount: c.memberIds.length,
          assignments,
        };
      });
    return res.json({ classrooms: list });
  });

  // Classrooms: Create (Educator RBAC only — AC-02.3)
  app.post('/api/v1/classrooms', authRequired, requireRole('educator', 'admin'), (req: AuthenticatedRequest, res) => {
    const schema = z.object({
      name: z.string().min(2).max(140),
      description: z.string().max(600).default(''),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: { code: 'INVALID_CLASSROOM', message_vi: 'Tên lớp học phải từ 2 ký tự trở lên.' },
      });
    }

    let joinCode = generateClassroomJoinCode(6);
    const existingCodes = new Set(Array.from(store.classrooms.values()).map((c) => c.joinCode));
    while (existingCodes.has(joinCode)) {
      joinCode = generateClassroomJoinCode(6);
    }

    const classroom = {
      id: crypto.randomUUID(),
      teacherId: req.user!.id,
      name: parsed.data.name,
      description: parsed.data.description,
      joinCode,
      isActive: true,
      memberIds: [],
      createdAt: new Date().toISOString(),
    };
    store.classrooms.set(classroom.id, classroom);
    return res.status(201).json({ classroom });
  });

  // Classrooms: Join via 6-char code with brute-force rate limit (AC-13.1, AC-13.2)
  app.post('/api/v1/classrooms/join', authRequired, (req: AuthenticatedRequest, res) => {
    const uid = req.user!.id;
    const now = Date.now();
    const rate = store.joinCodeFailedAttempts.get(uid);
    if (rate && rate.resetAt > now && rate.count >= 5) {
      return res.status(429).json({
        error: {
          code: 'JOIN_RATE_LIMITED',
          message_vi: 'Bạn đã nhập sai mã lớp quá nhiều lần. Vui lòng thử lại sau 10 phút.',
        },
      });
    }

    const code = typeof req.body?.joinCode === 'string' ? req.body.joinCode.trim().toUpperCase() : '';
    const classroom = isValidJoinCodeFormat(code)
      ? Array.from(store.classrooms.values()).find((c) => c.joinCode === code && c.isActive)
      : undefined;

    if (!classroom) {
      const nextCount = rate && rate.resetAt > now ? rate.count + 1 : 1;
      store.joinCodeFailedAttempts.set(uid, { count: nextCount, resetAt: now + 10 * 60 * 1000 });
      return res.status(404).json({
        error: { code: 'INVALID_JOIN_CODE', message_vi: 'Mã lớp 6 ký tự không tồn tại hoặc đã hết hạn.' },
      });
    }

    store.joinCodeFailedAttempts.delete(uid);
    if (!classroom.memberIds.includes(uid) && classroom.teacherId !== uid) {
      classroom.memberIds.push(uid);
    }
    return res.json({ classroom, joined: true });
  });

  // Classrooms: Create Assignment (Class Teacher only)
  app.post('/api/v1/classrooms/:id/assignments', authRequired, (req: AuthenticatedRequest, res) => {
    const classroom = store.classrooms.get(paramStr(req.params.id));
    if (!classroom) {
      return res.status(404).json({ error: { code: 'CLASSROOM_NOT_FOUND', message_vi: 'Không tìm thấy lớp học.' } });
    }
    if (classroom.teacherId !== req.user!.id) {
      return res.status(403).json({ error: { code: 'FORBIDDEN_CLASSROOM', message_vi: 'Chỉ giáo viên chủ nhiệm lớp mới được giao bài.' } });
    }

    const schema = z.object({
      title: z.string().min(2).max(160),
      lessonId: z.string().optional(),
      templateProjectId: z.string().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: { code: 'INVALID_ASSIGNMENT', message_vi: 'Thông tin bài tập chưa hợp lệ.' } });
    }

    const template = parsed.data.templateProjectId
      ? store.projects.get(parsed.data.templateProjectId)
      : undefined;

    const assignment = {
      id: crypto.randomUUID(),
      classroomId: classroom.id,
      title: parsed.data.title,
      lessonId: parsed.data.lessonId ?? null,
      templateProjectId: template?.id ?? null,
      templateVersion: template?.currentVersion ?? 1,
      dueAt: null,
      createdAt: new Date().toISOString(),
    };
    store.assignments.set(assignment.id, assignment);
    return res.status(201).json({ assignment });
  });

  // Classrooms: Teacher 5-Step Thinking Analytics (Cross-Class Isolation AC-14.2)
  app.get('/api/v1/classrooms/:id/analytics', authRequired, (req: AuthenticatedRequest, res) => {
    const classroom = store.classrooms.get(paramStr(req.params.id));
    if (!classroom) {
      return res.status(404).json({ error: { code: 'CLASSROOM_NOT_FOUND', message_vi: 'Không tìm thấy lớp học.' } });
    }
    if (classroom.teacherId !== req.user!.id) {
      return res.status(403).json({
        error: {
          code: 'FORBIDDEN_ANALYTICS',
          message_vi: 'Bạn không có quyền xem dữ liệu phân tích của lớp học này.',
        },
      });
    }

    const assignmentIds = new Set(
      Array.from(store.assignments.values())
        .filter((a) => a.classroomId === classroom.id)
        .map((a) => a.id),
    );

    const students = classroom.memberIds.map((studentId) => {
      const student = store.users.get(studentId);
      const traces = store.executionTraces.filter(
        (t) => t.userId === studentId && (!t.assignmentId || assignmentIds.has(t.assignmentId)),
      );
      const totalAttempts = traces.reduce((acc, t) => Math.max(acc, t.attemptNumber), traces.length);
      const bugs = Array.from(new Set(traces.flatMap((t) => t.bugsEncountered)));
      const bugFixed = traces.some((t) => t.bugFixed);
      const passed = traces.some((t) => t.passedTests);
      const avgHintTier =
        traces.length > 0
          ? Number((traces.reduce((s, t) => s + t.hintTierUsed, 0) / traces.length).toFixed(1))
          : 0;
      const latestStep = traces[traces.length - 1]?.lifecycleStep ?? 'nhin';

      return {
        student: student ? toPublicUser(student) : { id: studentId, displayName: 'Học sinh' },
        latestStep,
        totalAttempts,
        bugsEncountered: bugs,
        bugFixed,
        passed,
        avgHintTier,
      };
    });

    return res.json({
      classroom: {
        id: classroom.id,
        name: classroom.name,
        joinCode: classroom.joinCode,
      },
      students,
    });
  });

  // Community Showcase (Public + Approved ONLY, Zero Email PII — AC-15.1)
  app.get('/api/v1/community/showcase', (req, res) => {
    const lang = typeof req.query.language === 'string' ? req.query.language : undefined;
    const age = typeof req.query.ageTier === 'string' ? req.query.ageTier : undefined;
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

    const items = Array.from(store.projects.values())
      .filter((p) => p.visibility === 'public' && p.moderationStatus === 'approved')
      .map((p) => {
        const author = store.users.get(p.ownerId);
        const remixedFrom = p.remixedFromProjectId
          ? store.projects.get(p.remixedFromProjectId)
          : undefined;
        const remixedFromAuthor = remixedFrom ? store.users.get(remixedFrom.ownerId) : undefined;
        return {
          id: p.id,
          title: p.title,
          description: p.description,
          mode: p.mode,
          language: p.language,
          currentVersion: p.currentVersion,
          lessonId: p.lessonId,
          author: author ? toPublicUser(author) : null,
          remixedFrom: remixedFrom
            ? {
                projectId: remixedFrom.id,
                title: remixedFrom.title,
                authorName: remixedFromAuthor?.displayName ?? 'Tác giả gốc',
              }
            : null,
          commentsCount: (store.comments.get(p.id) ?? []).length,
          updatedAt: p.updatedAt,
        };
      })
      .filter((item) => {
        if (lang && item.language !== lang) return false;
        if (age && item.author?.ageTier !== age) return false;
        if (q && !`${item.title} ${item.description}`.toLowerCase().includes(q)) return false;
        return true;
      });

    return res.json({ projects: items });
  });

  // Project Comments (Parental Consent + Child-Safe PII/Profanity Moderation — AC-03.1, AC-16.1)
  app.post('/api/v1/community/projects/:id/comments', authRequired, (req: AuthenticatedRequest, res) => {
    const project = store.projects.get(paramStr(req.params.id));
    if (!project || project.visibility !== 'public') {
      return res.status(404).json({ error: { code: 'PROJECT_NOT_FOUND', message_vi: 'Không tìm thấy dự án công khai.' } });
    }
    if (!canPublishPublicly(req.user!)) {
      return res.status(403).json({
        error: {
          code: 'PARENTAL_CONSENT_REQUIRED',
          message_vi: 'Tài khoản dưới 13 tuổi cần xác nhận phụ huynh trước khi viết bình luận công khai.',
        },
      });
    }

    const content = typeof req.body?.content === 'string' ? req.body.content.trim() : '';
    if (content.length < 2 || content.length > 500) {
      return res.status(400).json({ error: { code: 'INVALID_COMMENT', message_vi: 'Bình luận từ 2 đến 500 ký tự.' } });
    }

    const mod = moderateChildSafeText(content);
    if (!mod.allowed) {
      return res.status(422).json({
        error: {
          code: 'MODERATION_BLOCKED',
          message_vi: mod.reasons.join(' '),
          categories: mod.flaggedCategories,
        },
      });
    }

    const comment = {
      id: crypto.randomUUID(),
      projectId: project.id,
      authorId: req.user!.id,
      content,
      moderationStatus: 'approved' as const,
      createdAt: new Date().toISOString(),
    };
    const list = store.comments.get(project.id) ?? [];
    list.push(comment);
    store.comments.set(project.id, list);

    return res.status(201).json({
      comment: { ...comment, author: toPublicUser(req.user!) },
    });
  });

  // Moderation Report Queue (AC-16.2)
  app.post('/api/v1/moderation/reports', authRequired, (req: AuthenticatedRequest, res) => {
    const schema = z.object({
      targetType: z.enum(['project', 'comment']),
      targetId: z.string().min(1),
      reason: z.string().min(4).max(400),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: { code: 'INVALID_REPORT', message_vi: 'Vui lòng mô tả lý do báo cáo (tối thiểu 4 ký tự).' } });
    }
    const report = {
      id: crypto.randomUUID(),
      reporterId: req.user!.id,
      targetType: parsed.data.targetType,
      targetId: parsed.data.targetId,
      reason: parsed.data.reason,
      status: 'open' as const,
      createdAt: new Date().toISOString(),
    };
    store.reports.push(report);
    return res.status(201).json({ report, message_vi: 'Cảm ơn bạn đã báo cáo! Đội ngũ kiểm duyệt sẽ xử lý sớm nhất.' });
  });

  return { app, store };
}
