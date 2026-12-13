'use client';

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Trophy,
  Bug,
  Shuffle,
  Smartphone,
  Monitor,
  Copy,
  Check,
} from 'lucide-react';
import { generateAlgorithmTrace, sanitizeArrayInput } from '@/lib/algorithms/engine';
import { ALGORITHM_LIST, ALGORITHM_REGISTRY } from '@/lib/algorithms/registry';
import {
  AlgoSlug,
  CaptureConfig,
  CaptureStepTiming,
  SteamverseCaptureBridge,
} from '@/lib/automation/contracts';
import { FlexCardModal } from '@/components/FlexCardModal';
import { useTheme } from '@/components/ThemeProvider';

declare global {
  interface Window {
    __STEAMVERSE_CAPTURE__?: SteamverseCaptureBridge;
  }
}

const SLIME_COLORS = [
  '#38bdf8',
  '#60a5fa',
  '#818cf8',
  '#a78bfa',
  '#34d399',
  '#fbbf24',
  '#fb923c',
  '#f472b6',
];

function SlimeContent() {
  const searchParams = useSearchParams();
  const { trackEvent } = useTheme();

  const isHeadlessCapture = searchParams.get('capture') === '1';
  const utmSource = searchParams.get('utm_source');
  const utmCampaign = searchParams.get('utm_campaign');

  const initialAlgo = (searchParams.get('algo') as AlgoSlug) || 'merge-sort';
  const [algo, setAlgo] = useState<AlgoSlug>(
    ALGORITHM_REGISTRY[initialAlgo] ? initialAlgo : 'merge-sort',
  );
  const [arrText, setArrText] = useState(
    searchParams.get('arr') || ALGORITHM_REGISTRY[algo].defaultArray.join(', '),
  );
  const [lang, setLang] = useState<'py' | 'js'>(
    searchParams.get('lang') === 'js' ? 'js' : 'py',
  );
  const [bugMode, setBugMode] = useState(Boolean(searchParams.get('bug')));
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [soundOn, setSoundOn] = useState(!isHeadlessCapture);
  const [vertical916, setVertical916] = useState(isHeadlessCapture);
  const [flexOpen, setFlexOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const interactedRef = useRef(false);
  const timelineRef = useRef<CaptureStepTiming[]>([]);
  const finishedRef = useRef(false);

  const parsedArr = useMemo(
    () => sanitizeArrayInput(arrText, ALGORITHM_REGISTRY[algo].defaultArray),
    [arrText, algo],
  );

  const trace = useMemo(
    () => generateAlgorithmTrace(algo, parsedArr, { bugMode }),
    [algo, parsedArr, bugMode],
  );
  const safeStep = Math.min(stepIdx, trace.frames.length - 1);
  const frame = trace.frames[safeStep];

  // Track landing view once for Growth Attribution (Zero PII)
  useEffect(() => {
    if (isHeadlessCapture) return;
    trackEvent({
      algoSlug: algo,
      eventType: 'video_landing_view',
      jobId: utmCampaign,
      utmSource,
      metadata: { mode: bugMode ? 'debug' : 'learn', lang },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const markFirstInteraction = () => {
    if (interactedRef.current || isHeadlessCapture) return;
    interactedRef.current = true;
    trackEvent({
      algoSlug: algo,
      eventType: 'first_interaction_15s',
      jobId: utmCampaign,
      utmSource,
      metadata: { mode: bugMode ? 'debug' : 'learn', lang },
    });
  };

  const playAsmrPitch = (pitchVal: number, isBug?: boolean) => {
    if (!soundOn) return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isBug ? 'sawtooth' : 'sine';
      osc.frequency.value = isBug ? 140 : 250 + (pitchVal % 24) * 38;
      gain.gain.setValueAtTime(0.07, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.14);
    } catch {
      // Blocked before user gesture
    }
  };

  useEffect(() => {
    if (!playing) return;
    const ms = Math.max(220, Math.round(950 / speed));
    const t = setInterval(() => {
      setStepIdx((prev) => {
        if (prev + 1 >= trace.frames.length) {
          setPlaying(false);
          finishedRef.current = true;
          if (!isHeadlessCapture && !bugMode) {
            trackEvent({
              algoSlug: algo,
              eventType: 'challenge_completed',
              jobId: utmCampaign,
              utmSource,
              metadata: { stepsCount: trace.frames.length, mode: 'learn', lang },
            });
          }
          return prev;
        }
        const nxt = prev + 1;
        playAsmrPitch(trace.frames[nxt].pitchValue, trace.frames[nxt].bugCrashed);
        return nxt;
      });
    }, ms);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, speed, trace, soundOn, bugMode]);

  // Expose deterministic window.__STEAMVERSE_CAPTURE__ bridge for Playwright 9:16 Capture Worker
  useEffect(() => {
    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

    const bridge: SteamverseCaptureBridge = {
      async loadConfig(cfg: CaptureConfig) {
        finishedRef.current = false;
        timelineRef.current = [];
        setPlaying(false);
        setVertical916(true);
        setAlgo(cfg.algo);
        if (cfg.arr) setArrText(cfg.arr.join(', '));
        setLang(cfg.lang);
        const bugActive = Boolean(cfg.bugId || cfg.mode === 'debug');
        setBugMode(bugActive);
        setStepIdx(0);
        await sleep(180);
        const tr = generateAlgorithmTrace(cfg.algo, cfg.arr, { bugMode: bugActive });
        return { totalSteps: tr.frames.length, bugActive };
      },
      async playBugHook() {
        setPlaying(false);
        setBugMode(true);
        setStepIdx(0);
        await sleep(300);
        const tr = generateAlgorithmTrace(algo, parsedArr, { bugMode: true });
        for (let i = 0; i < tr.frames.length; i++) {
          setStepIdx(i);
          await sleep(850);
        }
        return {
          durationMs: tr.frames.length * 850 + 300,
          bugLabel: ALGORITHM_REGISTRY[algo].bugPresets[0]?.id ?? 'ai_bug',
        };
      },
      async switchToFixCode() {
        setBugMode(false);
        setStepIdx(0);
        await sleep(250);
        const preset = ALGORITHM_REGISTRY[algo].bugPresets[0];
        return {
          fixedLine: lang === 'py' ? (preset?.buggyLinePy ?? 1) : (preset?.buggyLineJs ?? 1),
          lang,
        };
      },
      async stepAll(spd = 1.4) {
        finishedRef.current = false;
        timelineRef.current = [];
        const tr = generateAlgorithmTrace(algo, parsedArr, { bugMode: false });
        setBugMode(false);
        const delay = Math.max(180, Math.round(700 / spd));
        const tStart = performance.now();
        for (let i = 0; i < tr.frames.length; i++) {
          setStepIdx(i);
          const f = tr.frames[i];
          timelineRef.current.push({
            stepIndex: i,
            elapsedMs: Math.round(performance.now() - tStart),
            pitchValue: f.pitchValue,
            highlightLine: lang === 'py' ? f.pyLine : f.jsLine,
            event: f.event,
          });
          await sleep(delay);
        }
        finishedRef.current = true;
        return {
          totalSteps: tr.frames.length,
          durationMs: Math.round(performance.now() - tStart),
        };
      },
      getStepTimeline() {
        return timelineRef.current;
      },
      isFinished() {
        return finishedRef.current;
      },
    };

    window.__STEAMVERSE_CAPTURE__ = bridge;
    return () => {
      delete window.__STEAMVERSE_CAPTURE__;
    };
  }, [algo, parsedArr, lang]);

  const codeLines = lang === 'py' ? trace.codePy : trace.codeJs;
  const activeLine = lang === 'py' ? frame.pyLine : frame.jsLine;

  const handleCopyDeepLink = async () => {
    const url = `${window.location.origin}/create/slime?algo=${algo}&arr=${parsedArr.join(',')}&lang=${lang}${
      bugMode ? `&bug=${ALGORITHM_REGISTRY[algo].bugPresets[0]?.id ?? 'bug'}` : ''
    }`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // ignore
    }
  };

  // Dedicated 1080x1920 Safe Zone Headless Capture Layout (55% Slime / 35% Code 20px / 10% Bottom Pad)
  if (isHeadlessCapture) {
    return (
      <div
        id="steamverse-capture-frame"
        className="fixed inset-0 flex flex-col bg-[#0B0E14] text-white"
        style={{ width: '540px', height: '960px', overflow: 'hidden' }}
      >
        {/* 55% Top: Slime Stage + Step Counter */}
        <div className="flex h-[55%] flex-col justify-between p-5">
          <div className="flex items-center justify-between">
            <span className="font-mono-num rounded-full bg-slate-900 px-3 py-1 text-xs font-extrabold text-emerald-400">
              STEAMVERSE • {ALGORITHM_REGISTRY[algo].shortTitle.toUpperCase()}
            </span>
            <span className="font-mono-num text-xs font-bold text-amber-400">
              STEP {safeStep + 1}/{trace.frames.length} • CMP {frame.comparisons}
            </span>
          </div>

          <div className="flex flex-1 flex-col items-center justify-center">
            {frame.mazeGrid ? (
              <div className="grid grid-cols-5 gap-2">
                {frame.mazeGrid.flat().map((cell, idx) => (
                  <div
                    key={idx}
                    className="flex h-12 w-12 items-center justify-center rounded-xl text-lg font-extrabold"
                    style={{
                      background: cell.wall
                        ? '#1e293b'
                        : cell.isPath
                          ? '#10b981'
                          : cell.isCurrent
                            ? '#fbbf24'
                            : cell.visited
                              ? '#1d4ed8'
                              : '#0f172a',
                      border: '2px solid #334155',
                    }}
                  >
                    {cell.wall ? '🧱' : cell.isGoal ? '💎' : cell.isCurrent ? '🟢' : ''}
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-center gap-2">
                {frame.groups.map((grp, gi) => (
                  <div
                    key={gi}
                    className="inline-flex items-center gap-1.5 rounded-xl border-2 px-2.5 py-2.5"
                    style={{
                      borderColor: frame.bugCrashed
                        ? '#f43f5e'
                        : frame.isComplete
                          ? '#10b981'
                          : gi === frame.activeGroupIndex
                            ? '#fbbf24'
                            : '#334155',
                      background: frame.bugCrashed
                        ? 'rgba(244,63,94,0.16)'
                        : 'rgba(30,41,59,0.55)',
                    }}
                  >
                    <span className="font-mono-num text-xl text-slate-500">[</span>
                    {grp.map((v, vi) => {
                      const hot = frame.activeValues.includes(v);
                      const sweat = frame.sweatingValues.includes(v);
                      return (
                        <div
                          key={`${gi}-${vi}-${v}`}
                          className={`font-mono-num relative flex h-12 w-11 flex-col items-center justify-center rounded-t-full rounded-b-lg text-sm font-extrabold text-slate-950 ${
                            sweat ? 'slime-sweating' : ''
                          }`}
                          style={{
                            background: SLIME_COLORS[v % SLIME_COLORS.length],
                            outline: hot ? '3px solid #fbbf24' : 'none',
                          }}
                        >
                          {sweat && <span className="absolute -top-3 right-0 text-xs">💧</span>}
                          <div className="mb-0.5 flex gap-1.5">
                            <span className="h-1.5 w-1.5 rounded-full bg-slate-950" />
                            <span className="h-1.5 w-1.5 rounded-full bg-slate-950" />
                          </div>
                          <span>{v}</span>
                        </div>
                      );
                    })}
                    <span className="font-mono-num text-xl text-slate-500">]</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl bg-slate-900/90 px-3 py-2 text-center text-xs font-bold text-amber-300">
            {frame.thinkingBadge} — {frame.explanationVi}
          </div>
        </div>

        {/* 35% Lower: Code Window (20px scaled cleanly, amber-400 highlight) */}
        <div className="h-[35%] border-t border-slate-800 bg-[#111827] px-4 py-3">
          <div className="font-mono-num mb-1.5 flex justify-between text-[11px] text-slate-400">
            <span>
              {algo}.{lang}
            </span>
            <span className="text-amber-400">LINE #{activeLine + 1}</span>
          </div>
          <div className="font-mono-num space-y-0.5 text-[15px] leading-snug">
            {codeLines.map((line, i) => (
              <div
                key={i}
                className="truncate rounded border-l-4 px-2 py-0.5"
                style={{
                  borderLeftColor: i === activeLine ? '#fbbf24' : 'transparent',
                  background: i === activeLine ? 'rgba(251,191,36,0.22)' : 'transparent',
                  color: i === activeLine ? '#fef3c7' : '#cbd5e1',
                }}
              >
                {line}
              </div>
            ))}
          </div>
        </div>

        {/* 10% Bottom Safe Zone Pad for TikTok / Shorts UI */}
        <div className="flex h-[10%] items-center justify-center bg-[#070a10] text-[11px] font-bold text-slate-500">
          STEAMVERSE SAFE ZONE • LINK Ở COMMENT GHIM
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">
            Slime Algorithm Visualizer &amp; ASMR Studio
          </h1>
          <p className="text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
            Nhập dãy ngày sinh / comment khán giả (≤ 12 số), bật âm thanh ASMR, giả lập bẫy Bug AI hoặc xuất Algo Flex Card 9:16.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setLang((l) => (l === 'py' ? 'js' : 'py'))}
            className="sv-btn-ghost px-3 py-2 text-xs"
          >
            Code: <strong>{lang === 'py' ? 'Python' : 'JavaScript'}</strong> ⇄
          </button>
          <button
            type="button"
            onClick={() => {
              markFirstInteraction();
              setPlaying(false);
              setStepIdx(0);
              setBugMode((b) => !b);
            }}
            className="sv-btn-ghost flex items-center gap-1 px-3 py-2 text-xs"
            style={{ color: bugMode ? '#f43f5e' : undefined }}
          >
            <Bug className="h-3.5 w-3.5" />
            <span>{bugMode ? 'Đang bật Bug AI!' : 'Giả lập Bug AI'}</span>
          </button>
          <button
            type="button"
            onClick={() => setSoundOn((s) => !s)}
            className="sv-btn-ghost flex items-center gap-1 px-3 py-2 text-xs"
          >
            {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            <span>ASMR</span>
          </button>
          <button
            type="button"
            onClick={() => setVertical916((v) => !v)}
            className="sv-btn-ghost flex items-center gap-1 px-3 py-2 text-xs"
          >
            {vertical916 ? <Monitor className="h-3.5 w-3.5" /> : <Smartphone className="h-3.5 w-3.5" />}
            <span>{vertical916 ? 'Rộng' : '9:16'}</span>
          </button>
          <button
            type="button"
            onClick={() => setFlexOpen(true)}
            className="sv-btn-primary flex items-center gap-1.5 px-3.5 py-2 text-xs"
          >
            <Trophy className="h-3.5 w-3.5" />
            <span>Algo Flex Card</span>
          </button>
        </div>
      </div>

      {/* Algorithm Selector + Comment-to-Slime Custom Array */}
      <div className="sv-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap gap-1.5">
          {ALGORITHM_LIST.map((item) => (
            <button
              key={item.slug}
              type="button"
              onClick={() => {
                markFirstInteraction();
                setPlaying(false);
                setBugMode(false);
                setAlgo(item.slug);
                setArrText(item.defaultArray.join(', '));
                setStepIdx(0);
              }}
              className="rounded-lg px-3 py-1.5 text-xs font-bold transition"
              style={{
                background: algo === item.slug ? 'var(--accent)' : 'var(--bg-subtle)',
                color: algo === item.slug ? '#fff' : 'var(--text-secondary)',
                border: '1px solid var(--border-color)',
              }}
            >
              {item.shortTitle}
            </button>
          ))}
        </div>

        <div className="flex flex-1 flex-wrap items-center gap-2">
          <input
            aria-label="Comment-to-Slime Custom Array"
            value={arrText}
            onChange={(e) => {
              markFirstInteraction();
              setPlaying(false);
              setArrText(e.target.value);
              setStepIdx(0);
            }}
            placeholder="Nhập ngày sinh / dãy số (VD: 15-08-2011)..."
            className="font-mono-num min-w-[200px] flex-1 rounded-lg px-3 py-1.5 text-xs outline-none"
            style={{ background: 'var(--bg-canvas)', border: '1px solid var(--border-color)' }}
          />
          <button
            type="button"
            onClick={() => {
              markFirstInteraction();
              setPlaying(false);
              setArrText(Array.from({ length: 8 }, () => Math.floor(Math.random() * 19) + 1).join(', '));
              setStepIdx(0);
            }}
            className="sv-btn-ghost flex items-center gap-1 px-2.5 py-1.5 text-xs"
          >
            <Shuffle className="h-3.5 w-3.5" /> Ngẫu nhiên
          </button>
          <button
            type="button"
            onClick={handleCopyDeepLink}
            className="sv-btn-ghost flex items-center gap-1 px-2.5 py-1.5 text-xs"
          >
            {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copiedLink ? 'Đã copy Link' : 'Share Link'}</span>
          </button>
        </div>
      </div>

      {/* Interactive Stage + Synced Code */}
      <div
        className={
          vertical916
            ? 'mx-auto grid max-w-[430px] grid-cols-1 gap-3 rounded-[28px] border-4 border-amber-400 bg-[#070a10] p-4 shadow-2xl'
            : 'grid gap-5 lg:grid-cols-12'
        }
      >
        <div
          className={`flex min-h-[340px] flex-col justify-between rounded-2xl border border-slate-800 bg-[#0b0e14] p-5 text-white ${
            vertical916 ? '' : 'lg:col-span-7'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono-num text-xs text-slate-400">
              {algo.toUpperCase()} • STEP {safeStep + 1}/{trace.frames.length} • CMP {frame.comparisons} • SWP {frame.swaps}
            </span>
            <span
              className="rounded-full px-2.5 py-1 text-xs font-bold"
              style={{
                background: frame.bugCrashed ? 'rgba(244,63,94,0.2)' : 'rgba(251,191,36,0.16)',
                color: frame.bugCrashed ? '#fb7185' : '#fde68a',
              }}
            >
              {frame.thinkingBadge}
            </span>
          </div>

          <div className="my-5 flex flex-wrap items-center justify-center gap-2.5">
            {frame.mazeGrid ? (
              <div className="grid grid-cols-5 gap-2">
                {frame.mazeGrid.flat().map((cell, idx) => (
                  <div
                    key={idx}
                    className="flex h-12 w-12 items-center justify-center rounded-xl text-lg font-extrabold transition"
                    style={{
                      background: cell.wall
                        ? '#1e293b'
                        : cell.isPath
                          ? '#10b981'
                          : cell.isCurrent
                            ? '#fbbf24'
                            : cell.visited
                              ? '#1d4ed8'
                              : '#0f172a',
                      border: '2px solid #334155',
                    }}
                  >
                    {cell.wall ? '🧱' : cell.isGoal ? '💎' : cell.isCurrent ? '🟢' : ''}
                  </div>
                ))}
              </div>
            ) : (
              frame.groups.map((grp, gi) => (
                <div
                  key={gi}
                  className="inline-flex items-center gap-1.5 rounded-xl border-2 px-2.5 py-2.5 transition-all duration-300"
                  style={{
                    borderColor: frame.bugCrashed
                      ? '#f43f5e'
                      : frame.isComplete
                        ? '#10b981'
                        : gi === frame.activeGroupIndex
                          ? '#fbbf24'
                          : '#334155',
                    background: frame.bugCrashed
                      ? 'rgba(244,63,94,0.16)'
                      : frame.isComplete
                        ? 'rgba(16,185,129,0.12)'
                        : 'rgba(30,41,59,0.5)',
                  }}
                >
                  <span className="font-mono-num text-xl text-slate-500">[</span>
                  {grp.map((v, vi) => {
                    const hot = frame.activeValues.includes(v);
                    const sweat = frame.sweatingValues.includes(v);
                    return (
                      <div
                        key={`${gi}-${vi}-${v}`}
                        className={`font-mono-num relative flex h-11 w-11 flex-col items-center justify-center rounded-t-full rounded-b-lg text-sm font-extrabold text-slate-950 transition-transform ${
                          sweat ? 'slime-sweating' : ''
                        }`}
                        style={{
                          background: SLIME_COLORS[v % SLIME_COLORS.length],
                          transform: hot && !sweat ? 'translateY(-8px) scale(1.07)' : 'none',
                          outline: hot ? '3px solid #fbbf24' : 'none',
                        }}
                      >
                        {sweat && <span className="absolute -top-3 right-0 text-xs">💧</span>}
                        <div className="mb-0.5 flex gap-1.5">
                          <span className="h-1.5 w-1.5 rounded-full bg-slate-950" />
                          <span className="h-1.5 w-1.5 rounded-full bg-slate-950" />
                        </div>
                        <span>{v}</span>
                      </div>
                    );
                  })}
                  <span className="font-mono-num text-xl text-slate-500">]</span>
                </div>
              ))
            )}
          </div>

          <div className="space-y-3">
            <p className="text-center text-xs font-semibold text-amber-200 sm:text-sm">
              {frame.explanationVi}
            </p>
            <input
              type="range"
              aria-label="Timeline thuật toán"
              min={0}
              max={trace.frames.length - 1}
              value={safeStep}
              onChange={(e) => {
                markFirstInteraction();
                setPlaying(false);
                const idx = Number(e.target.value);
                setStepIdx(idx);
                playAsmrPitch(trace.frames[idx].pitchValue, trace.frames[idx].bugCrashed);
              }}
              className="w-full accent-amber-400"
            />
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  markFirstInteraction();
                  setPlaying(false);
                  setStepIdx((p) => Math.max(0, p - 1));
                }}
                className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-bold text-white"
              >
                <SkipBack className="h-3.5 w-3.5" /> Trước
              </button>
              <button
                type="button"
                onClick={() => {
                  markFirstInteraction();
                  if (safeStep >= trace.frames.length - 1) setStepIdx(0);
                  setPlaying((p) => !p);
                }}
                className="sv-btn-primary flex items-center gap-1.5 px-5 py-2 text-xs"
              >
                {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>{playing ? 'Tạm dừng' : 'Chạy ASMR'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  markFirstInteraction();
                  setPlaying(false);
                  setStepIdx((p) => Math.min(trace.frames.length - 1, p + 1));
                }}
                className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-bold text-white"
              >
                Sau <SkipForward className="h-3.5 w-3.5" />
              </button>
              <div className="ml-2 flex gap-1">
                {[0.5, 1, 2].map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setSpeed(sp)}
                    className="font-mono-num rounded px-2 py-1 text-[11px] font-bold"
                    style={{
                      background: speed === sp ? '#fbbf24' : '#1e293b',
                      color: speed === sp ? '#0f172a' : '#cbd5e1',
                    }}
                  >
                    {sp}x
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Synchronized Code Window */}
        <div
          className={`flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#111827] p-4 text-slate-100 ${
            vertical916 ? '' : 'lg:col-span-5'
          }`}
        >
          <div>
            <div className="mb-3 flex items-center justify-between border-b border-slate-800 pb-2 text-xs">
              <span className="font-mono-num text-slate-400">
                {algo}.{lang}
              </span>
              <span className="font-bold text-amber-400">● Dòng #{activeLine + 1}</span>
            </div>
            <div className="font-mono-num space-y-1 overflow-x-auto text-[16px]">
              {codeLines.map((line, i) => (
                <div
                  key={i}
                  className="whitespace-pre rounded-md border-l-4 px-2.5 py-1 transition-colors"
                  style={{
                    borderLeftColor: i === activeLine ? '#fbbf24' : 'transparent',
                    background: i === activeLine ? 'rgba(251,191,36,0.18)' : 'transparent',
                    color: i === activeLine ? '#fef3c7' : '#cbd5e1',
                  }}
                >
                  <span className="mr-3 inline-block w-4 select-none text-right text-xs text-slate-500">
                    {i + 1}
                  </span>
                  {line}
                </div>
              ))}
            </div>
          </div>
          <div className="font-mono-num mt-4 border-t border-slate-800 pt-3 text-sm text-emerald-400">
            <span className="text-slate-500">{lang === 'py' ? 'print > ' : 'log > '}</span>
            <span>{frame.outputLine}</span>
          </div>
        </div>
      </div>

      <FlexCardModal
        open={flexOpen}
        onClose={() => setFlexOpen(false)}
        algo={algo}
        seconds={Math.max(5, Math.round(trace.frames.length * 0.8))}
        steps={trace.totalComparisons || trace.frames.length}
        mode="learn"
        arr={parsedArr}
        utmCampaign={utmCampaign}
      />
    </div>
  );
}

export default function SlimePage() {
  return (
    <Suspense fallback={<div className="sv-card p-8 text-center text-sm">Đang tải Slime Studio...</div>}>
      <SlimeContent />
    </Suspense>
  );
}
