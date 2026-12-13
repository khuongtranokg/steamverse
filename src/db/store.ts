import crypto from 'node:crypto';
import {
  ALGORITHM_REGISTRY,
  buildDeepLinkUrl,
  getDefaultHookCopy,
} from '@/lib/algorithms/registry';
import {
  AlgoSlug,
  computeViralToPlayScore,
  CreateVideoJobInput,
  generateJobId,
  HookAngle,
  JobManifest,
  JobManifestSchema,
  MarketingEventInput,
  PublishMode,
  QaManifest,
  SortingAlgoSlug,
  stripPiiFromText,
  VideoJobStatus,
} from '@/lib/automation/contracts';

export interface VideoJobRecord {
  id: string;
  algoSlug: AlgoSlug;
  hookAngle: HookAngle;
  status: VideoJobStatus;
  publishMode: PublishMode;
  titleVi: string;
  hook3sVi: string;
  variantConfig: {
    arr: number[];
    mode: 'learn' | 'race' | 'debug';
    opponentAlgo?: SortingAlgoSlug;
    bugId?: string;
    codeLang: 'py' | 'js';
    sourceCommentAnonymous?: string;
  };
  deepLinkUrl: string;
  driveFolderPath?: string;
  jobManifest: JobManifest;
  qaManifest?: QaManifest;
  qaNotes?: string;
  socialPostUrls: {
    tiktok?: string;
    youtubeShorts?: string;
    fbReels?: string;
    threads?: string;
  };
  socialMetrics: {
    views: number;
    retention3s: number;
    completionRate: number;
    comments: number;
  };
  viralToPlayScore: number;
  approvedBy?: string;
  approvedAt?: string;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MarketingEventRecord {
  id: string;
  jobId?: string;
  algoSlug: AlgoSlug;
  anonSessionId: string;
  utmSource: string;
  utmMedium: string;
  eventType: MarketingEventInput['eventType'];
  metadata: Record<string, unknown>;
  createdAt: string;
}

export class GrowthFactoryStore {
  jobs = new Map<string, VideoJobRecord>();
  events: MarketingEventRecord[] = [];
  processedWebhookKeys = new Set<string>();

  constructor() {
    this.seedDemoData();
  }

  private getAppBaseUrl(): string {
    return (process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3010').replace(/\/$/, '');
  }

  private seedDemoData() {
    const baseUrl = this.getAppBaseUrl();
    const seedSpecs: Array<{
      id: string;
      input: CreateVideoJobInput;
      status: VideoJobStatus;
      views: number;
      retention3s: number;
      comments: number;
      landingCount: number;
      playCount: number;
      completeCount: number;
      shareCount: number;
    }> = [
      {
        id: 'merge-sort__slime-race__a9f3c2',
        input: {
          algoSlug: 'merge-sort',
          hookAngle: 'slime_race',
          arr: [7, 4, 2, 1, 8, 3, 6, 5],
          opponentAlgo: 'bubble-sort',
          codeLang: 'py',
        },
        status: 'PUBLISHED',
        views: 42800,
        retention3s: 0.78,
        comments: 312,
        landingCount: 24,
        playCount: 19,
        completeCount: 14,
        shareCount: 6,
      },
      {
        id: 'binary-search__ai-bug-trap__k7m2p4',
        input: {
          algoSlug: 'binary-search',
          hookAngle: 'ai_bug_trap',
          arr: [3, 7, 12, 19, 25, 34, 48, 61],
          bugId: 'infinite_loop',
          codeLang: 'js',
        },
        status: 'QA_PASS',
        views: 18500,
        retention3s: 0.74,
        comments: 195,
        landingCount: 16,
        playCount: 13,
        completeCount: 10,
        shareCount: 5,
      },
      {
        id: 'quick-sort__comment-array__q8r5v9',
        input: {
          algoSlug: 'quick-sort',
          hookAngle: 'comment_array',
          arr: [15, 8, 20, 11, 7, 3, 19, 4],
          sourceCommentAnonymous: 'Ngày sinh khán giả: 15-08-2011',
          codeLang: 'py',
        },
        status: 'DRIVE_QUEUED',
        views: 0,
        retention3s: 0,
        comments: 0,
        landingCount: 4,
        playCount: 3,
        completeCount: 2,
        shareCount: 1,
      },
      {
        id: 'bfs-maze__ai-bug-trap__b4n6x3',
        input: {
          algoSlug: 'bfs-maze',
          hookAngle: 'ai_bug_trap',
          arr: [1, 2, 3, 4, 5, 6, 7, 8],
          bugId: 'missing_visited',
          codeLang: 'py',
        },
        status: 'DRAFT',
        views: 0,
        retention3s: 0,
        comments: 0,
        landingCount: 0,
        playCount: 0,
        completeCount: 0,
        shareCount: 0,
      },
    ];

    for (const s of seedSpecs) {
      const job = this.createVideoJob(s.input, baseUrl, s.id);
      job.status = s.status;
      job.socialMetrics = {
        views: s.views,
        retention3s: s.retention3s,
        completionRate: s.retention3s * 0.65,
        comments: s.comments,
      };
      if (s.status === 'PUBLISHED') {
        job.approvedBy = 'admin_gatekeeper';
        job.approvedAt = job.createdAt;
        job.publishedAt = job.createdAt;
        job.driveFolderPath = `/MyDrive/STEAMVERSE_Auto_Factory/06_archive_published/${job.id}`;
      } else if (s.status === 'DRIVE_QUEUED') {
        job.driveFolderPath = `/MyDrive/STEAMVERSE_Auto_Factory/01_inbox_jobs/${job.id}`;
      }

      const emit = (count: number, type: MarketingEventInput['eventType']) => {
        for (let i = 0; i < count; i++) {
          this.events.push({
            id: crypto.randomUUID(),
            jobId: job.id,
            algoSlug: job.algoSlug,
            anonSessionId: `anon_${job.id.slice(-6)}_${i}`,
            utmSource: i % 2 === 0 ? 'tiktok' : 'youtube_shorts',
            utmMedium: 'short_video',
            eventType: type,
            metadata: { mode: job.variantConfig.mode, lang: job.variantConfig.codeLang },
            createdAt: job.createdAt,
          });
        }
      };
      emit(s.landingCount, 'video_landing_view');
      emit(s.playCount, 'first_interaction_15s');
      emit(s.completeCount, 'challenge_completed');
      emit(s.shareCount, 'flex_card_shared');
    }

    this.recomputeAllScores();
  }

  createVideoJob(input: CreateVideoJobInput, baseUrlOverride?: string, fixedId?: string): VideoJobRecord {
    const baseUrl = (baseUrlOverride ?? this.getAppBaseUrl()).replace(/\/$/, '');
    const algo = ALGORITHM_REGISTRY[input.algoSlug];
    const arr = input.arr ?? algo.defaultArray;
    const mode: 'learn' | 'race' | 'debug' =
      input.hookAngle === 'slime_race'
        ? 'race'
        : input.hookAngle === 'ai_bug_trap'
          ? 'debug'
          : 'learn';
    const opponentAlgo =
      mode === 'race' ? (input.opponentAlgo ?? algo.defaultOpponent ?? 'bubble-sort') : undefined;
    const bugId = mode === 'debug' ? (input.bugId ?? algo.bugPresets[0]?.id) : undefined;
    const jobId = fixedId ?? generateJobId(input.algoSlug, input.hookAngle);
    const defaults = getDefaultHookCopy(algo, input.hookAngle, arr);
    const titleVi = stripPiiFromText(input.titleVi ?? defaults.titleVi);
    const hook3sVi = stripPiiFromText(input.hook3sVi ?? defaults.hook3sVi);
    const sourceCommentAnonymous = input.sourceCommentAnonymous
      ? stripPiiFromText(input.sourceCommentAnonymous)
      : undefined;

    const mkUrl = (utmSource: string) =>
      buildDeepLinkUrl({
        baseUrl,
        algo: input.algoSlug,
        arr,
        mode,
        opponentAlgo,
        bugId,
        lang: input.codeLang,
        utmSource,
        utmCampaign: jobId,
      });

    const deepLinkUrl = mkUrl('tiktok');
    const now = new Date().toISOString();

    const manifest: JobManifest = JobManifestSchema.parse({
      schema_version: '2.0',
      job_id: jobId,
      algo_slug: input.algoSlug,
      hook_angle: input.hookAngle,
      language: 'vi',
      code_lang: input.codeLang,
      render_config: {
        arr,
        mode,
        opponent_algo: opponentAlgo,
        bug_id: bugId,
        source_comment_anonymous: sourceCommentAnonymous,
      },
      script: {
        hook_3s: hook3sVi,
        voiceover_text: `${hook3sVi} Cùng đi qua 5 bước tư duy Nhìn, Tách, Tìm, Tổng hợp và Kiểm tra trên STEAMVERSE để làm chủ ${algo.shortTitle} (${algo.timeComplexity}). ${defaults.commentQuestion}`,
        cta_overlay_text: `Chơi ngay ${algo.shortTitle} & phá kỷ lục tại link ghim | STEAMVERSE`,
        comment_question: defaults.commentQuestion,
      },
      clips: {
        hook: 'clip_hook.mp4',
        code: 'clip_code.mp4',
        win: 'clip_win.mp4',
      },
      audio: {
        voice_file: 'voice.wav',
        bgm_track: 'bgm_arcade.mp3',
        target_lufs: -14,
        sfx_events: [
          { type: 'pop', at_sec: 0.4 },
          { type: 'error', at_sec: 3.2 },
          { type: 'win', at_sec: 16.5 },
        ],
      },
      distribution: {
        deep_link_url: deepLinkUrl,
        utm_links: {
          tiktok: mkUrl('tiktok'),
          youtube_shorts: mkUrl('youtube_shorts'),
          fb_reels: mkUrl('fb_reels'),
          threads: mkUrl('threads'),
        },
        titles: {
          youtube_shorts: `${titleVi} (${algo.timeComplexity}) #Shorts`.slice(0, 100),
          tiktok_caption: `${hook3sVi} ${algo.hashtags.join(' ')}`,
          threads_post: `${titleVi} — Thử phá kỷ lục trong 15 giây: ${mkUrl('threads')}`,
        },
        hashtags: algo.hashtags,
        pinned_comment_template: `🔥 Thử tự chạy & sửa Bug ${algo.shortTitle} ngay (không cần đăng nhập): ${deepLinkUrl}`,
      },
      callbacks: {
        webapp_status_webhook: `${baseUrl}/api/factory/webhooks/colab-done`,
      },
      idempotency_key: `idem_${jobId}`,
      created_at: now,
    });

    const record: VideoJobRecord = {
      id: jobId,
      algoSlug: input.algoSlug,
      hookAngle: input.hookAngle,
      status: 'DRAFT',
      publishMode: (process.env.PUBLISH_MODE as PublishMode) || 'DRY_RUN',
      titleVi,
      hook3sVi,
      variantConfig: {
        arr,
        mode,
        opponentAlgo,
        bugId,
        codeLang: input.codeLang,
        sourceCommentAnonymous,
      },
      deepLinkUrl,
      jobManifest: manifest,
      socialPostUrls: {},
      socialMetrics: { views: 0, retention3s: 0, completionRate: 0, comments: 0 },
      viralToPlayScore: 0,
      createdAt: now,
      updatedAt: now,
    };

    this.jobs.set(jobId, record);
    return record;
  }

  recordMarketingEvent(input: MarketingEventInput): MarketingEventRecord {
    const ev: MarketingEventRecord = {
      id: crypto.randomUUID(),
      jobId: input.jobId,
      algoSlug: input.algoSlug,
      anonSessionId: input.anonSessionId,
      utmSource: input.utmSource,
      utmMedium: input.utmMedium,
      eventType: input.eventType,
      metadata: input.metadata ?? {},
      createdAt: new Date().toISOString(),
    };
    this.events.push(ev);
    if (input.jobId) {
      this.recomputeJobScore(input.jobId);
    }
    return ev;
  }

  getJobFunnel(jobId: string) {
    const jobEvents = this.events.filter((e) => e.jobId === jobId);
    const countType = (t: MarketingEventInput['eventType']) =>
      jobEvents.filter((e) => e.eventType === t).length;
    return {
      landingViews: countType('video_landing_view'),
      firstInteractions15s: countType('first_interaction_15s'),
      completedChallenges: countType('challenge_completed'),
      flexCardsShared: countType('flex_card_shared'),
      remixesCreated: countType('remix_created'),
    };
  }

  recomputeJobScore(jobId: string) {
    const job = this.jobs.get(jobId);
    if (!job) return;
    const funnel = this.getJobFunnel(jobId);
    job.viralToPlayScore = computeViralToPlayScore({
      views: Math.max(job.socialMetrics.views, funnel.landingViews * 12),
      retention3s: job.socialMetrics.retention3s || 0.65,
      landingViews: funnel.landingViews,
      firstInteractions15s: funnel.firstInteractions15s,
      completedChallenges: funnel.completedChallenges,
      flexCardsShared: funnel.flexCardsShared,
    });
  }

  recomputeAllScores() {
    for (const id of this.jobs.keys()) {
      this.recomputeJobScore(id);
    }
  }

  getAnalyticsSummary() {
    this.recomputeAllScores();
    const jobAnalytics = Array.from(this.jobs.values())
      .map((job) => ({
        jobId: job.id,
        algoSlug: job.algoSlug,
        hookAngle: job.hookAngle,
        status: job.status,
        titleVi: job.titleVi,
        socialMetrics: job.socialMetrics,
        funnel: this.getJobFunnel(job.id),
        viralToPlayScore: job.viralToPlayScore,
      }))
      .sort((a, b) => b.viralToPlayScore - a.viralToPlayScore);

    const totals = jobAnalytics.reduce(
      (acc, row) => ({
        views: acc.views + row.socialMetrics.views,
        landingViews: acc.landingViews + row.funnel.landingViews,
        firstInteractions15s: acc.firstInteractions15s + row.funnel.firstInteractions15s,
        completedChallenges: acc.completedChallenges + row.funnel.completedChallenges,
        flexCardsShared: acc.flexCardsShared + row.funnel.flexCardsShared,
      }),
      { views: 0, landingViews: 0, firstInteractions15s: 0, completedChallenges: 0, flexCardsShared: 0 },
    );

    const topRecommendation = jobAnalytics[0]
      ? {
          winningAlgo: jobAnalytics[0].algoSlug,
          winningHookAngle: jobAnalytics[0].hookAngle,
          reasonVi: `${jobAnalytics[0].algoSlug} (${jobAnalytics[0].hookAngle}) đang dẫn đầu với Viral-to-Play Score ${jobAnalytics[0].viralToPlayScore}/100.`,
        }
      : null;

    return { totals, jobs: jobAnalytics, topRecommendation };
  }
}

const globalForStore = globalThis as unknown as {
  __steamverseGrowthStore?: GrowthFactoryStore;
};

export function getGrowthStore(): GrowthFactoryStore {
  if (!globalForStore.__steamverseGrowthStore) {
    globalForStore.__steamverseGrowthStore = new GrowthFactoryStore();
  }
  return globalForStore.__steamverseGrowthStore;
}
