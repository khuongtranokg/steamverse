import crypto from 'node:crypto';
import {
  ALGORITHM_CATALOG,
  AlgorithmLesson,
  VisualBlock,
  createInitialLifecycleState,
} from '@steamverse/core-engine';
import {
  AgeTier,
  CodeLanguage,
  CodingMode,
  FiveStepLifecycleState,
  LifecycleStep,
  ModerationStatus,
  ParentalConsentStatus,
  PublicUserProfile,
  SkillTag,
  UiTheme,
  UserRole,
  Visibility,
} from '@steamverse/shared';

export interface UserEntity {
  id: string;
  firebaseUid: string;
  displayName: string;
  email: string;
  avatarUrl?: string | null;
  role: UserRole;
  ageTier: AgeTier;
  uiTheme: UiTheme;
  parentalConsentStatus: ParentalConsentStatus;
  xpTotal: number;
  streakDays: number;
  skills: Record<SkillTag, number>;
  createdAt: string;
}

export interface ProjectVersionEntity {
  id: string;
  projectId: string;
  versionNumber: number;
  blocks: VisualBlock[];
  codePy: string;
  codeJs: string;
  lifecycleSnapshot: FiveStepLifecycleState;
  commitNote: string;
  createdAt: string;
}

export interface ProjectEntity {
  id: string;
  ownerId: string;
  lessonId?: string | null;
  title: string;
  description: string;
  visibility: Visibility;
  moderationStatus: ModerationStatus;
  mode: CodingMode;
  language: CodeLanguage;
  currentVersion: number;
  remixedFromProjectId?: string | null;
  remixedFromVersion?: number | null;
  blocks: VisualBlock[];
  codePy: string;
  codeJs: string;
  lifecycleState: FiveStepLifecycleState;
  createdAt: string;
  updatedAt: string;
}

export interface ExecutionTraceEntity {
  id: string;
  userId: string;
  projectId?: string | null;
  lessonId?: string | null;
  assignmentId?: string | null;
  lifecycleStep: LifecycleStep;
  attemptNumber: number;
  mode: CodingMode;
  language: CodeLanguage;
  blocksOrLinesCount: number;
  bugsEncountered: string[];
  bugFixed: boolean;
  hintTierUsed: number;
  passedTests: boolean;
  durationMs: number;
  createdAt: string;
}

export interface ClassroomEntity {
  id: string;
  teacherId: string;
  name: string;
  description: string;
  joinCode: string;
  isActive: boolean;
  memberIds: string[];
  createdAt: string;
}

export interface ClassroomAssignmentEntity {
  id: string;
  classroomId: string;
  title: string;
  lessonId?: string | null;
  templateProjectId?: string | null;
  templateVersion: number;
  dueAt?: string | null;
  createdAt: string;
}

export interface CommentEntity {
  id: string;
  projectId: string;
  authorId: string;
  content: string;
  moderationStatus: ModerationStatus;
  createdAt: string;
}

export interface ModerationReportEntity {
  id: string;
  reporterId: string;
  targetType: 'project' | 'comment';
  targetId: string;
  reason: string;
  status: 'open' | 'resolved' | 'dismissed';
  createdAt: string;
}

export interface ParentalConsentRecord {
  tokenHash: string;
  childUserId: string;
  parentEmail: string;
  status: 'pending' | 'verified';
  expiresAt: number;
}

export interface SocialVideoPipelineRecord {
  algoSlug: string;
  status: 'queued' | 'capturing' | 'rendered_qa_pending' | 'qa_pass' | 'published';
  driveJobFolder?: string;
  youtubeShortsUrl?: string;
  tiktokUrl?: string;
  reelsUrl?: string;
  updatedAt: string;
}

export function toPublicUser(u: UserEntity): PublicUserProfile {
  return {
    id: u.id,
    displayName: u.displayName,
    avatarUrl: u.avatarUrl,
    role: u.role,
    ageTier: u.ageTier,
    uiTheme: u.uiTheme,
    xpTotal: u.xpTotal,
    streakDays: u.streakDays,
  };
}

function emptySkills(): Record<SkillTag, number> {
  return {
    nhin: 20,
    tach: 15,
    tim: 15,
    tong_hop_viet: 10,
    kiem_tra_cai_tien: 10,
    creativity: 10,
    collaboration: 5,
    product: 10,
  };
}

export class SteamverseStore {
  users = new Map<string, UserEntity>();
  algorithms: AlgorithmLesson[] = [];
  socialPipeline = new Map<string, SocialVideoPipelineRecord>();
  projects = new Map<string, ProjectEntity>();
  projectVersions = new Map<string, ProjectVersionEntity[]>();
  executionTraces: ExecutionTraceEntity[] = [];
  xpIdempotencyKeys = new Set<string>();
  classrooms = new Map<string, ClassroomEntity>();
  assignments = new Map<string, ClassroomAssignmentEntity>();
  comments = new Map<string, CommentEntity[]>();
  reports: ModerationReportEntity[] = [];
  parentalConsents = new Map<string, ParentalConsentRecord>();

  aiMentorDailyUsage = new Map<string, number>();
  aiVibeDailyUsage = new Map<string, number>();
  joinCodeFailedAttempts = new Map<string, { count: number; resetAt: number }>();

  constructor() {
    this.seedInitialData();
  }

  private seedInitialData() {
    this.algorithms = structuredClone(ALGORITHM_CATALOG);
    const now = new Date().toISOString();

    for (const algo of this.algorithms) {
      this.socialPipeline.set(algo.slug, {
        algoSlug: algo.slug,
        status: 'queued',
        driveJobFolder: `STEAMVERSE_Social_Factory/01_inbox_jobs/algo_${algo.slug.replace(/-/g, '_')}`,
        updatedAt: now,
      });
    }

    const demoUsers: UserEntity[] = [
      {
        id: 'user-teacher-nam',
        firebaseUid: 'fb-teacher-nam',
        displayName: 'Thầy Hoàng Nam',
        email: 'hoangnam@steamverse.edu.vn',
        role: 'educator',
        ageTier: 'innovator',
        uiTheme: 'pro',
        parentalConsentStatus: 'not_required',
        xpTotal: 1250,
        streakDays: 14,
        skills: { ...emptySkills(), nhin: 90, tach: 88, tim: 85, tong_hop_viet: 92, kiem_tra_cai_tien: 95 },
        createdAt: now,
      },
      {
        id: 'user-teacher-lan',
        firebaseUid: 'fb-teacher-lan',
        displayName: 'Cô Thu Lan',
        email: 'thulan@steamverse.edu.vn',
        role: 'educator',
        ageTier: 'innovator',
        uiTheme: 'pro',
        parentalConsentStatus: 'not_required',
        xpTotal: 980,
        streakDays: 9,
        skills: emptySkills(),
        createdAt: now,
      },
      {
        id: 'user-creator-han',
        firebaseUid: 'fb-creator-han',
        displayName: 'Gia Hân (12 tuổi)',
        email: 'giahan.student@steamverse.edu.vn',
        role: 'learner',
        ageTier: 'creator',
        uiTheme: 'playful',
        parentalConsentStatus: 'verified',
        xpTotal: 420,
        streakDays: 5,
        skills: { ...emptySkills(), nhin: 65, tach: 55, tim: 60, tong_hop_viet: 50, kiem_tra_cai_tien: 70 },
        createdAt: now,
      },
      {
        id: 'user-explorer-khoi',
        firebaseUid: 'fb-explorer-khoi',
        displayName: 'Minh Khôi (8 tuổi)',
        email: 'minhkhoi.kid@steamverse.edu.vn',
        role: 'learner',
        ageTier: 'explorer',
        uiTheme: 'playful',
        parentalConsentStatus: 'pending',
        xpTotal: 150,
        streakDays: 3,
        skills: { ...emptySkills(), nhin: 40, tach: 30, tim: 25 },
        createdAt: now,
      },
      {
        id: 'user-innovator-vy',
        firebaseUid: 'fb-innovator-vy',
        displayName: 'Thảo Vy (18+ Innovator)',
        email: 'thaovy.pm@steamverse.edu.vn',
        role: 'learner',
        ageTier: 'innovator',
        uiTheme: 'pro',
        parentalConsentStatus: 'not_required',
        xpTotal: 680,
        streakDays: 8,
        skills: { ...emptySkills(), nhin: 80, tach: 75, tim: 70, tong_hop_viet: 65, product: 85 },
        createdAt: now,
      },
    ];
    for (const u of demoUsers) {
      this.users.set(u.id, u);
    }

    const condAlgo = this.algorithms.find((a) => a.slug === 'conditional-bomb') ?? this.algorithms[0];
    const binSearch = this.algorithms.find((a) => a.slug === 'binary-search-guess') ?? this.algorithms[0];
    const proHabit = this.algorithms.find((a) => a.slug === 'state-streak-mvp') ?? this.algorithms[0];

    const passedLifecycle: FiveStepLifecycleState = {
      nhin: { status: 'passed', summary: 'Xác định mục tiêu & Input/Output rõ ràng', updatedAt: now },
      tach: { status: 'passed', summary: 'Chia 3 nhiệm vụ con độc lập', updatedAt: now },
      tim: { status: 'passed', summary: 'Nhận diện điều kiện rẽ nhánh & quy luật thuật toán', updatedAt: now },
      tong_hop_viet: { status: 'passed', summary: 'Hoàn thiện thuật toán Python & JS', updatedAt: now },
      kiem_tra_cai_tien: { status: 'passed', summary: 'Pass toàn bộ Test Cases', updatedAt: now },
    };

    const teacherProject: ProjectEntity = {
      id: 'proj-teacher-conditional',
      ownerId: 'user-teacher-nam',
      lessonId: condAlgo.id,
      title: 'Điều Kiện Nếu–Thì — Né Bom Thông Minh (Bản mẫu Giáo viên)',
      description: 'Bài mẫu theo thuật toán rẽ nhánh có cài sẵn bẫy Bug. Học sinh bấm Remix để tạo bản làm bài riêng!',
      visibility: 'public',
      moderationStatus: 'approved',
      mode: 'code',
      language: 'python',
      currentVersion: 1,
      remixedFromProjectId: null,
      remixedFromVersion: null,
      blocks: condAlgo.starterBlocks,
      codePy: condAlgo.starterCodePy,
      codeJs: condAlgo.starterCodeJs,
      lifecycleState: passedLifecycle,
      createdAt: now,
      updatedAt: now,
    };

    const studentRemixProject: ProjectEntity = {
      id: 'proj-han-binary-search',
      ownerId: 'user-creator-han',
      lessonId: binSearch.id,
      title: 'Binary Search 7 Lượt — Phiên bản Gia Hân',
      description: 'Đã áp dụng quy luật chia đôi 2^7 = 128 và vá lỗi hết 7 lượt không dừng!',
      visibility: 'public',
      moderationStatus: 'approved',
      mode: 'code',
      language: 'python',
      currentVersion: 2,
      remixedFromProjectId: teacherProject.id,
      remixedFromVersion: 1,
      blocks: binSearch.starterBlocks,
      codePy: binSearch.solutionCodePy,
      codeJs: binSearch.solutionCodeJs,
      lifecycleState: passedLifecycle,
      createdAt: now,
      updatedAt: now,
    };

    const proMvpProject: ProjectEntity = {
      id: 'proj-vy-habit-mvp',
      ownerId: 'user-innovator-vy',
      lessonId: proHabit.id,
      title: 'State Machine Habit Tracker MVP (5 Bước TTNV+ / BMAD)',
      description: 'Xây dựng hàm tính Streak chuẩn xác bằng Controlled Vibe Diff và kiểm thử trường hợp biên.',
      visibility: 'public',
      moderationStatus: 'approved',
      mode: 'vibe',
      language: 'javascript',
      currentVersion: 1,
      remixedFromProjectId: null,
      remixedFromVersion: null,
      blocks: proHabit.starterBlocks,
      codePy: proHabit.solutionCodePy,
      codeJs: proHabit.solutionCodeJs,
      lifecycleState: passedLifecycle,
      createdAt: now,
      updatedAt: now,
    };

    for (const p of [teacherProject, studentRemixProject, proMvpProject]) {
      this.projects.set(p.id, p);
      this.projectVersions.set(p.id, [
        {
          id: crypto.randomUUID(),
          projectId: p.id,
          versionNumber: p.currentVersion,
          blocks: p.blocks,
          codePy: p.codePy,
          codeJs: p.codeJs,
          lifecycleSnapshot: p.lifecycleState,
          commitNote: 'Phiên bản khởi tạo',
          createdAt: now,
        },
      ]);
    }

    const classroom: ClassroomEntity = {
      id: 'class-steam-7a',
      teacherId: 'user-teacher-nam',
      name: 'CLB Thuật Toán & Tư Duy STEAM 7A',
      description: 'Thực hành 5 bước Tư duy Máy tính theo từng thuật toán cốt lõi (NHÌN → TÁCH → TÌM → TỔNG HỢP & VIẾT → KIỂM TRA & CẢI TIẾN).',
      joinCode: 'K7M9P2',
      isActive: true,
      memberIds: ['user-creator-han', 'user-explorer-khoi'],
      createdAt: now,
    };
    this.classrooms.set(classroom.id, classroom);

    const assignment: ClassroomAssignmentEntity = {
      id: 'assign-conditional-bomb',
      classroomId: classroom.id,
      title: 'Thử thách Thuật toán: Vá lỗi Điều kiện Nếu–Thì',
      lessonId: condAlgo.id,
      templateProjectId: teacherProject.id,
      templateVersion: 1,
      dueAt: null,
      createdAt: now,
    };
    this.assignments.set(assignment.id, assignment);

    this.executionTraces.push(
      {
        id: 'trace-seed-1',
        userId: 'user-creator-han',
        projectId: studentRemixProject.id,
        lessonId: condAlgo.id,
        assignmentId: assignment.id,
        lifecycleStep: 'kiem_tra_cai_tien',
        attemptNumber: 4,
        mode: 'code',
        language: 'python',
        blocksOrLinesCount: 12,
        bugsEncountered: ['missing_if_else_branch'],
        bugFixed: true,
        hintTierUsed: 1,
        passedTests: true,
        durationMs: 38000,
        createdAt: now,
      },
      {
        id: 'trace-seed-2',
        userId: 'user-explorer-khoi',
        projectId: null,
        lessonId: condAlgo.id,
        assignmentId: assignment.id,
        lifecycleStep: 'tim',
        attemptNumber: 6,
        mode: 'visual',
        language: 'python',
        blocksOrLinesCount: 5,
        bugsEncountered: ['wrong_condition_order'],
        bugFixed: false,
        hintTierUsed: 3,
        passedTests: false,
        durationMs: 65000,
        createdAt: now,
      },
    );

    const devConsentToken = 'DEV-CONSENT-KHOI-2026';
    const tokenHash = crypto.createHash('sha256').update(devConsentToken).digest('hex');
    this.parentalConsents.set(tokenHash, {
      tokenHash,
      childUserId: 'user-explorer-khoi',
      parentEmail: 'lananh.parent@example.com',
      status: 'pending',
      expiresAt: Date.now() + 48 * 60 * 60 * 1000,
    });
  }

  getTodayKey(userId: string): string {
    const day = new Date().toISOString().slice(0, 10);
    return `${userId}:${day}`;
  }

  createEmptyProject(ownerId: string, title: string, algo?: AlgorithmLesson): ProjectEntity {
    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    const project: ProjectEntity = {
      id,
      ownerId,
      lessonId: algo?.id ?? null,
      title,
      description: algo ? algo.hook3s : '',
      visibility: 'private',
      moderationStatus: 'approved',
      mode: 'code',
      language: 'python',
      currentVersion: 1,
      remixedFromProjectId: null,
      remixedFromVersion: null,
      blocks: algo?.starterBlocks ?? [],
      codePy: algo?.starterCodePy ?? '# Bắt đầu viết thuật toán Python tại đây\nprint("Xin chào STEAMVERSE!")',
      codeJs: algo?.starterCodeJs ?? '// Bắt đầu viết thuật toán JavaScript tại đây\nconsole.log("Xin chào STEAMVERSE!");',
      lifecycleState: createInitialLifecycleState(),
      createdAt: now,
      updatedAt: now,
    };
    this.projects.set(id, project);
    this.projectVersions.set(id, [
      {
        id: crypto.randomUUID(),
        projectId: id,
        versionNumber: 1,
        blocks: project.blocks,
        codePy: project.codePy,
        codeJs: project.codeJs,
        lifecycleSnapshot: project.lifecycleState,
        commitNote: 'Khởi tạo dự án',
        createdAt: now,
      },
    ]);
    return project;
  }
}
