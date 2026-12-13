'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Swords, Play, RotateCcw, Trophy, Bug, Shuffle } from 'lucide-react';
import { generateAlgorithmTrace, sanitizeArrayInput } from '@/lib/algorithms/engine';
import { ALGORITHM_LIST, ALGORITHM_REGISTRY } from '@/lib/algorithms/registry';
import { SortingAlgoSlug } from '@/lib/automation/contracts';
import { FlexCardModal } from '@/components/FlexCardModal';
import { useTheme } from '@/components/ThemeProvider';

const SLIME_COLORS = ['#38bdf8', '#60a5fa', '#818cf8', '#a78bfa', '#34d399', '#fbbf24', '#fb923c', '#f472b6'];

function ArenaContent() {
  const searchParams = useSearchParams();
  const { trackEvent } = useTheme();

  const [leftAlgo, setLeftAlgo] = useState<SortingAlgoSlug>(
    (searchParams.get('left') as SortingAlgoSlug) || 'bubble-sort',
  );
  const [rightAlgo, setRightAlgo] = useState<SortingAlgoSlug>(
    (searchParams.get('right') as SortingAlgoSlug) || 'quick-sort',
  );
  const [arrText, setArrText] = useState(searchParams.get('arr') || '15, 8, 20, 11, 7, 3, 19, 4');
  const [step, setStep] = useState(0);
  const [racing, setRacing] = useState(false);
  const [flexOpen, setFlexOpen] = useState(false);

  const parsedArr = useMemo(() => sanitizeArrayInput(arrText, [15, 8, 20, 11, 7, 3, 19, 4]), [arrText]);
  const leftTrace = useMemo(() => generateAlgorithmTrace(leftAlgo, parsedArr), [leftAlgo, parsedArr]);
  const rightTrace = useMemo(() => generateAlgorithmTrace(rightAlgo, parsedArr), [rightAlgo, parsedArr]);

  const maxSteps = Math.max(leftTrace.frames.length, rightTrace.frames.length) - 1;
  const leftFrame = leftTrace.frames[Math.min(step, leftTrace.frames.length - 1)];
  const rightFrame = rightTrace.frames[Math.min(step, rightTrace.frames.length - 1)];

  const leftDone = step >= leftTrace.frames.length - 1;
  const rightDone = step >= rightTrace.frames.length - 1;

  const winner: SortingAlgoSlug | null =
    leftDone || rightDone
      ? leftTrace.frames.length <= rightTrace.frames.length
        ? leftAlgo
        : rightAlgo
      : null;

  useEffect(() => {
    if (!racing) return;
    const timer = setInterval(() => {
      setStep((prev) => {
        if (prev >= maxSteps) {
          setRacing(false);
          trackEvent({
            algoSlug: rightAlgo,
            eventType: 'challenge_completed',
            utmSource: searchParams.get('utm_source'),
            jobId: searchParams.get('utm_campaign'),
            metadata: { mode: 'race', stepsCount: maxSteps },
          });
          return prev;
        }
        return prev + 1;
      });
    }, 320);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [racing, maxSteps]);

  const startRace = () => {
    setStep(0);
    setRacing(true);
    trackEvent({
      algoSlug: rightAlgo,
      eventType: 'first_interaction_15s',
      utmSource: searchParams.get('utm_source'),
      jobId: searchParams.get('utm_campaign'),
      metadata: { mode: 'race' },
    });
  };

  const renderRacer = (
    title: string,
    complexity: string,
    frame: typeof leftFrame,
    totalFrames: number,
    isWinner: boolean,
  ) => (
    <div
      className="flex flex-col justify-between rounded-2xl border-2 bg-[#0b0e14] p-5 text-white"
      style={{ borderColor: isWinner ? '#10b981' : '#1e293b' }}
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="text-base font-extrabold">{title}</div>
          <div className="font-mono-num text-xs text-amber-400">{complexity}</div>
        </div>
        {isWinner && (
          <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-extrabold text-emerald-400">
            🏆 VỀ ĐÍCH TRƯỚC!
          </span>
        )}
      </div>

      <div className="my-5 flex flex-wrap items-center justify-center gap-1.5">
        {frame.groups.flat().map((v, idx) => {
          const isHot = frame.activeValues.includes(v);
          const isSweat = frame.sweatingValues.includes(v);
          return (
            <div
              key={`${idx}-${v}`}
              className={`font-mono-num relative flex h-11 w-10 flex-col items-center justify-center rounded-t-full rounded-b-lg text-xs font-extrabold text-slate-950 transition-transform ${
                isSweat ? 'slime-sweating' : ''
              }`}
              style={{
                background: SLIME_COLORS[v % SLIME_COLORS.length],
                transform: isHot && !isSweat ? 'translateY(-6px)' : 'none',
                outline: isHot ? '2.5px solid #fbbf24' : 'none',
              }}
            >
              {isSweat && <span className="absolute -top-3 right-0 text-[10px]">💧</span>}
              <div className="mb-0.5 flex gap-1">
                <span className="h-1 w-1 rounded-full bg-slate-950" />
                <span className="h-1 w-1 rounded-full bg-slate-950" />
              </div>
              <span>{v}</span>
            </div>
          );
        })}
      </div>

      <div className="font-mono-num grid grid-cols-3 gap-2 rounded-xl bg-slate-900 p-3 text-center text-xs">
        <div>
          <div className="text-[10px] text-slate-400">SO SÁNH</div>
          <div className="text-base font-extrabold text-sky-400">{frame.comparisons}</div>
        </div>
        <div>
          <div className="text-[10px] text-slate-400">HOÁN ĐỔI</div>
          <div className="text-base font-extrabold text-amber-400">{frame.swaps}</div>
        </div>
        <div>
          <div className="text-[10px] text-slate-400">KHUNG HÌNH</div>
          <div className="text-base font-extrabold text-emerald-400">
            {frame.stepIndex + 1}/{totalFrames}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-bold text-amber-400">
            <Swords className="h-3.5 w-3.5" /> Viral Arena • Split-Screen Battle &amp; AI Bug Detective
          </span>
          <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">
            Đấu Trường Thuật Toán (Split-Screen Speedrun)
          </h1>
          <p className="text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
            Nhập dãy ngày sinh hoặc dãy số từ comment (tối đa 12 số) để cho 2 thuật toán đối đầu trực tiếp!
          </p>
        </div>

        <button
          type="button"
          onClick={() => setFlexOpen(true)}
          className="sv-btn-ghost flex items-center gap-1.5 px-4 py-2 text-xs"
        >
          <Trophy className="h-4 w-4 text-amber-400" />
          <span>Xuất Algo Flex Card 9:16</span>
        </button>
      </div>

      {/* Race Controls */}
      <div className="sv-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={leftAlgo}
            onChange={(e) => {
              setRacing(false);
              setStep(0);
              setLeftAlgo(e.target.value as SortingAlgoSlug);
            }}
            className="rounded-lg px-3 py-2 font-bold outline-none"
            style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border-color)' }}
          >
            <option value="bubble-sort">Phe 1: Bubble Sort O(n²)</option>
            <option value="merge-sort">Phe 1: Merge Sort O(n log n)</option>
            <option value="quick-sort">Phe 1: Quick Sort O(n log n)</option>
          </select>
          <span className="font-extrabold text-amber-400">VS</span>
          <select
            value={rightAlgo}
            onChange={(e) => {
              setRacing(false);
              setStep(0);
              setRightAlgo(e.target.value as SortingAlgoSlug);
            }}
            className="rounded-lg px-3 py-2 font-bold outline-none"
            style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border-color)' }}
          >
            <option value="quick-sort">Phe 2: Quick Sort O(n log n)</option>
            <option value="merge-sort">Phe 2: Merge Sort O(n log n)</option>
            <option value="bubble-sort">Phe 2: Bubble Sort O(n²)</option>
          </select>
        </div>

        <div className="flex flex-1 flex-wrap items-center gap-2">
          <input
            value={arrText}
            onChange={(e) => {
              setRacing(false);
              setStep(0);
              setArrText(e.target.value);
            }}
            placeholder="Comment-to-Slime: VD 15-08-2011..."
            className="font-mono-num min-w-[210px] flex-1 rounded-lg px-3 py-2 text-xs outline-none"
            style={{ background: 'var(--bg-canvas)', border: '1px solid var(--border-color)' }}
          />
          <button
            type="button"
            onClick={() => {
              setRacing(false);
              setStep(0);
              setArrText(
                Array.from({ length: 10 }, () => Math.floor(Math.random() * 25) + 1).join(', '),
              );
            }}
            className="sv-btn-ghost flex items-center gap-1 px-3 py-2 text-xs"
          >
            <Shuffle className="h-3.5 w-3.5" /> Ngẫu nhiên
          </button>
          <button
            type="button"
            onClick={startRace}
            className="sv-btn-primary flex items-center gap-1.5 px-4 py-2 text-xs"
          >
            <Play className="h-3.5 w-3.5" /> Đua ngay!
          </button>
          <button
            type="button"
            onClick={() => {
              setRacing(false);
              setStep(0);
            }}
            className="sv-btn-ghost p-2"
            title="Chạy lại"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Split-Screen Battle Arena */}
      <div className="grid gap-5 md:grid-cols-2">
        {renderRacer(
          ALGORITHM_REGISTRY[leftAlgo].shortTitle,
          ALGORITHM_REGISTRY[leftAlgo].timeComplexity,
          leftFrame,
          leftTrace.frames.length,
          winner === leftAlgo && step > 0,
        )}
        {renderRacer(
          ALGORITHM_REGISTRY[rightAlgo].shortTitle,
          ALGORITHM_REGISTRY[rightAlgo].timeComplexity,
          rightFrame,
          rightTrace.frames.length,
          winner === rightAlgo && step > 0,
        )}
      </div>

      {/* AI Bug Detective Section */}
      <div className="sv-card p-5">
        <div className="mb-4 flex items-center gap-2">
          <Bug className="h-5 w-5 text-rose-500" />
          <div>
            <h2 className="text-lg font-extrabold">Chế Độ Thám Tử: Bắt Quả Tang AI Viết Lỗi!</h2>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              AI cố tình sinh ra lỗi ngớ ngẩn — bấm vào để tự sửa bằng 5 Bước Tư Duy và nhận Algo Flex Card!
            </p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {ALGORITHM_LIST.map((algo) => (
            <Link
              key={algo.slug}
              href={`/create/playground?algo=${algo.slug}&mode=debug&bug=${algo.bugPresets[0]?.id ?? ''}`}
              className="rounded-xl p-3.5 transition hover:-translate-y-0.5"
              style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border-color)' }}
            >
              <div className="text-xs font-extrabold text-rose-400">{algo.shortTitle}</div>
              <div className="mt-1 text-xs font-bold">{algo.bugPresets[0]?.labelVi}</div>
              <div className="mt-2 text-[11px] font-bold" style={{ color: 'var(--accent)' }}>
                Giải cứu Slime →
              </div>
            </Link>
          ))}
        </div>
      </div>

      <FlexCardModal
        open={flexOpen}
        onClose={() => setFlexOpen(false)}
        algo={winner ?? rightAlgo}
        seconds={Math.max(4, Math.round(maxSteps * 0.35))}
        steps={Math.min(leftTrace.totalComparisons, rightTrace.totalComparisons)}
        mode="race"
        arr={parsedArr}
        utmCampaign={searchParams.get('utm_campaign')}
      />
    </div>
  );
}

export default function ArenaPage() {
  return (
    <Suspense fallback={<div className="sv-card p-8 text-center text-sm">Đang tải Đấu trường...</div>}>
      <ArenaContent />
    </Suspense>
  );
}
