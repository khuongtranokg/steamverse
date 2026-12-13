import { describe, expect, it } from 'vitest';
import {
  ALGORITHM_CATALOG,
  buildAlgorithmSocialBrief,
  calculateVerifiedXp,
  createInitialLifecycleState,
  findAlgorithmBySlugOrId,
  generateBubbleSortTrace,
  generateMergeSortTrace,
  isBuildGateUnlocked,
  renderBilingualBlocks,
  submitLifecycleDeliverable,
} from '../index.js';
import {
  generateClassroomJoinCode,
  isValidJoinCodeFormat,
  moderateChildSafeText,
} from '@steamverse/shared';

describe('Core Engine — 5-Step Computational Thinking Lifecycle (TTNV+ / BMAD)', () => {
  it('blocks tong_hop_viet (Build/Vibe) until NHÌN, TÁCH and TÌM are all passed (AC-09.1)', () => {
    const state = createInitialLifecycleState();
    expect(isBuildGateUnlocked(state)).toBe(false);

    const blocked = submitLifecycleDeliverable(state, 'tong_hop_viet', { summary: 'Skip to code' }, 'innovator');
    expect(blocked.valid).toBe(false);
    expect(blocked.errorVi).toContain('Cần hoàn thành đủ 3 bước tư duy');

    const s1 = submitLifecycleDeliverable(state, 'nhin', { summary: 'Input: số đoán 1-100; Output: thắng/thua' }, 'innovator');
    expect(s1.valid).toBe(true);
    const s2 = submitLifecycleDeliverable(s1.nextState, 'tach', { items: ['Sinh số bí mật', 'Kiểm tra 7 lượt'] }, 'innovator');
    expect(s2.valid).toBe(true);
    const s3 = submitLifecycleDeliverable(s2.nextState, 'tim', { items: ['Chia đôi khoảng tìm kiếm', 'Dừng khi tries >= 7'] }, 'innovator');
    expect(s3.valid).toBe(true);
    expect(isBuildGateUnlocked(s3.nextState)).toBe(true);
    expect(s3.unlockedSteps).toContain('tong_hop_viet');
  });

  it('enforces testsPassed on step 05 KIỂM TRA & CẢI TIẾN', () => {
    let state = createInitialLifecycleState();
    state = submitLifecycleDeliverable(state, 'nhin', { summary: 'Hiểu mục tiêu' }, 'creator').nextState;
    state = submitLifecycleDeliverable(state, 'tach', { items: ['Bước 1'] }, 'creator').nextState;
    state = submitLifecycleDeliverable(state, 'tim', { items: ['Quy luật lặp'] }, 'creator').nextState;
    state = submitLifecycleDeliverable(state, 'tong_hop_viet', { summary: 'Đã viết code' }, 'creator').nextState;

    const failStep5 = submitLifecycleDeliverable(state, 'kiem_tra_cai_tien', { testsPassed: false }, 'creator');
    expect(failStep5.valid).toBe(false);

    const passStep5 = submitLifecycleDeliverable(state, 'kiem_tra_cai_tien', { testsPassed: true }, 'creator');
    expect(passStep5.valid).toBe(true);
    expect(passStep5.nextState.kiem_tra_cai_tien.status).toBe('passed');
  });
});

describe('Core Engine — Slime Algorithm Visualizer (Deterministic Bilingual Sync)', () => {
  it('generates valid deterministic Merge Sort trace ending sorted with synced pyLine/jsLine (AC-08.1, AC-08.2)', () => {
    const trace = generateMergeSortTrace([7, 4, 2, 1, 8, 3, 6, 5]);
    expect(trace.frames.length).toBeGreaterThan(5);
    const last = trace.frames[trace.frames.length - 1];
    expect(last.isComplete).toBe(true);
    expect(last.groups[0]).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);

    for (const f of trace.frames) {
      expect(f.pyLine).toBeGreaterThanOrEqual(0);
      expect(f.pyLine).toBeLessThan(trace.pythonCode.length);
      expect(f.jsLine).toBeGreaterThanOrEqual(0);
      expect(f.jsLine).toBeLessThan(trace.javascriptCode.length);
    }
  });

  it('generates valid deterministic Bubble Sort trace ending sorted', () => {
    const trace = generateBubbleSortTrace([6, 3, 8, 2, 5, 1]);
    const last = trace.frames[trace.frames.length - 1];
    expect(last.isComplete).toBe(true);
    expect(last.groups[0]).toEqual([1, 2, 3, 5, 6, 8]);
  });
});

describe('Core Engine — Algorithm Catalog, Social Marketing Brief, Blocks & XP Idempotency', () => {
  it('compiles visual blocks 1-1 to synchronized Python & JS lines (FR-11)', () => {
    const out = renderBilingualBlocks([
      { id: 'b1', type: 'move_forward', labelVi: 'Đi thẳng', param: 2 },
      { id: 'b2', type: 'turn_right', labelVi: 'Rẽ phải' },
      { id: 'b3', type: 'print_message', labelVi: 'In', param: 'OK' },
    ]);
    expect(out.mappings).toHaveLength(3);
    expect(out.pythonCode).toContain('robot.move_forward(2)');
    expect(out.javascriptCode).toContain('robot.moveForward(2);');
  });

  it('provides evergreen Algorithm Catalog (no day-based titles) and builds 9:16 Social Marketing Briefs', () => {
    expect(ALGORITHM_CATALOG.length).toBeGreaterThanOrEqual(10);
    for (const algo of ALGORITHM_CATALOG) {
      expect(algo.title).not.toMatch(/Ngày\s*\d+/i);
      expect(algo.fiveStepPrompts.nhinQuestion.length).toBeGreaterThan(5);
    }

    const mergeSort = findAlgorithmBySlugOrId('merge-sort-slime');
    expect(mergeSort).toBeDefined();
    const brief = buildAlgorithmSocialBrief(mergeSort!, 'https://steamverse.app');
    expect(brief.captureUrl).toBe('https://steamverse.app/create/slime?algo=merge_sort&capture=916&autoplay=1');
    expect(brief.utmLinks.youtubeShorts).toContain('utm_source=youtube_shorts');
    expect(brief.fiveStepScriptOutline).toHaveLength(5);
  });

  it('calculates server-only XP with Independent Bonus and strict idempotency (AC-05.2)', () => {
    const seen = new Set<string>();
    const first = calculateVerifiedXp(
      {
        userId: 'u1',
        sourceType: 'lesson_pass',
        sourceRefId: 'algo-merge-sort-slime',
        baseXp: 50,
        hintTierUsed: 1,
        passedTests: true,
        bugFixed: true,
        primarySkill: 'nhin',
      },
      seen,
    );
    expect(first.totalXp).toBe(80);
    first.awards.forEach((a) => seen.add(a.idempotencyKey));

    const duplicate = calculateVerifiedXp(
      {
        userId: 'u1',
        sourceType: 'lesson_pass',
        sourceRefId: 'algo-merge-sort-slime',
        baseXp: 50,
        hintTierUsed: 0,
        passedTests: true,
        bugFixed: true,
        primarySkill: 'nhin',
      },
      seen,
    );
    expect(duplicate.totalXp).toBe(0);
  });

  it('enforces child-safe moderation (PII phone/email/profanity) and safe 6-char join codes', () => {
    expect(moderateChildSafeText('Game hay quá, bạn làm giỏi lắm!').allowed).toBe(true);
    expect(moderateChildSafeText('Gọi cho mình số 0912345678 nhé').allowed).toBe(false);
    expect(moderateChildSafeText('Nhắn qua test@gmail.com đi').allowed).toBe(false);
    expect(moderateChildSafeText('Đồ ngu dốt quá').allowed).toBe(false);

    const code = generateClassroomJoinCode(6);
    expect(isValidJoinCodeFormat(code)).toBe(true);
    expect(code).not.toMatch(/[0O1IL]/);
  });
});
