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
  Smartphone,
  Monitor,
  Shuffle,
  Video,
  Square,
} from 'lucide-react';
import { generateSlimeTrace, SlimeAlgorithmId } from '@steamverse/core-engine';
import { CodeLanguage } from '@steamverse/shared';

const SLIME_PALETTE = [
  '#38bdf8',
  '#60a5fa',
  '#818cf8',
  '#a78bfa',
  '#34d399',
  '#fbbf24',
  '#fb923c',
  '#f472b6',
  '#2dd4bf',
  '#f87171',
];

function getSlimeColor(val: number): string {
  return SLIME_PALETTE[Math.abs(val) % SLIME_PALETTE.length];
}

function SlimeVisualizerContent() {
  const searchParams = useSearchParams();
  const initialAlgo: SlimeAlgorithmId =
    searchParams.get('algo') === 'bubble_sort' ? 'bubble_sort' : 'merge_sort';
  const isCaptureMode = searchParams.get('capture') === '916';
  const shouldAutoplay = searchParams.get('autoplay') === '1';

  const [algo, setAlgo] = useState<SlimeAlgorithmId>(initialAlgo);
  const [inputText, setInputText] = useState('7, 4, 2, 1, 8, 3, 6, 5');
  const [language, setLanguage] = useState<CodeLanguage>('python');
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(shouldAutoplay);
  const [speed, setSpeed] = useState(1);
  const [soundOn, setSoundOn] = useState(!isCaptureMode);
  const [vertical916, setVertical916] = useState(isCaptureMode);
  const [recording, setRecording] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const parsedInput = useMemo(
    () =>
      inputText
        .split(/[,\s]+/)
        .map((s) => Number(s.trim()))
        .filter((n) => Number.isFinite(n)),
    [inputText],
  );

  // Deterministic trace from shared @steamverse/core-engine
  const trace = useMemo(() => generateSlimeTrace(algo, parsedInput), [algo, parsedInput]);
  const safeStep = Math.min(stepIdx, trace.frames.length - 1);
  const frame = trace.frames[safeStep];

  const playPitch = (val: number) => {
    if (!soundOn) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 240 + (val % 20) * 45;
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.14);
    } catch {
      // Audio context blocked before gesture
    }
  };

  useEffect(() => {
    if (!playing) return;
    const ms = Math.max(250, Math.round(1050 / speed));
    const timer = setInterval(() => {
      setStepIdx((prev) => {
        if (prev + 1 >= trace.frames.length) {
          setPlaying(false);
          return prev;
        }
        const next = prev + 1;
        playPitch(trace.frames[next].pitchValue);
        return next;
      });
    }, ms);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, speed, trace, soundOn]);

  const handleAlgorithmChange = (nextAlgo: SlimeAlgorithmId) => {
    setPlaying(false);
    setAlgo(nextAlgo);
    setStepIdx(0);
  };

  const handleRandomize = () => {
    setPlaying(false);
    const nums = Array.from({ length: 8 }, () => Math.floor(Math.random() * 9) + 1);
    setInputText(nums.join(', '));
    setStepIdx(0);
  };

  const stepBy = (delta: number) => {
    setPlaying(false);
    setStepIdx((prev) => {
      const next = Math.max(0, Math.min(trace.frames.length - 1, prev + delta));
      playPitch(trace.frames[next].pitchValue);
      return next;
    });
  };

  const toggleRecording916 = async () => {
    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      setRecording(false);
      return;
    }
    try {
      setVertical916(true);
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 30 },
        audio: false,
      });
      chunksRef.current = [];
      const rec = new MediaRecorder(stream, { mimeType: 'video/webm' });
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `steamverse-slime-${algo}-9x16.webm`;
        a.click();
      };
      recorderRef.current = rec;
      rec.start();
      setRecording(true);
      setStepIdx(0);
      setPlaying(true);
    } catch {
      setRecording(false);
    }
  };

  const codeLines = language === 'python' ? trace.pythonCode : trace.javascriptCode;
  const activeLine = language === 'python' ? frame.pyLine : frame.jsLine;

  return (
    <div className="space-y-5">
      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Thuật Toán Slime — Trực Quan Hóa 1-1 Mã Nguồn</h1>
          <p className="text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
            Chuyển đổi 1 chạm <strong>Python ↔ JavaScript</strong> giữa lúc chạy mà không mất khung hình, giữ chính xác thanh sáng vàng &amp; âm thanh cao độ.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg p-0.5 text-xs font-bold" style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border-color)' }}>
            <button
              type="button"
              onClick={() => handleAlgorithmChange('merge_sort')}
              className="rounded-md px-3 py-1.5"
              style={{
                background: algo === 'merge_sort' ? 'var(--accent)' : 'transparent',
                color: algo === 'merge_sort' ? '#fff' : 'var(--text-secondary)',
              }}
            >
              Merge Sort
            </button>
            <button
              type="button"
              onClick={() => handleAlgorithmChange('bubble_sort')}
              className="rounded-md px-3 py-1.5"
              style={{
                background: algo === 'bubble_sort' ? 'var(--accent)' : 'transparent',
                color: algo === 'bubble_sort' ? '#fff' : 'var(--text-secondary)',
              }}
            >
              Bubble Sort
            </button>
          </div>

          <button
            type="button"
            onClick={() => setLanguage((l) => (l === 'python' ? 'javascript' : 'python'))}
            className="sv-btn-ghost px-3 py-2 text-xs"
          >
            Ngôn ngữ: <strong>{language === 'python' ? 'Python' : 'JavaScript'}</strong> ⇄
          </button>

          <button
            type="button"
            onClick={() => setSoundOn((s) => !s)}
            className="sv-btn-ghost flex items-center gap-1 px-3 py-2 text-xs"
          >
            {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            <span>{soundOn ? 'Âm thanh' : 'Tắt tiếng'}</span>
          </button>

          <button
            type="button"
            onClick={() => setVertical916((v) => !v)}
            className="sv-btn-primary flex items-center gap-1.5 px-3.5 py-2 text-xs"
          >
            {vertical916 ? <Monitor className="h-3.5 w-3.5" /> : <Smartphone className="h-3.5 w-3.5" />}
            <span>{vertical916 ? 'Màn hình rộng' : 'Khung dọc 9:16'}</span>
          </button>

          <button
            type="button"
            onClick={toggleRecording916}
            className="sv-btn-ghost flex items-center gap-1.5 px-3 py-2 text-xs"
            style={{ color: recording ? '#f43f5e' : undefined }}
          >
            {recording ? <Square className="h-3.5 w-3.5" /> : <Video className="h-3.5 w-3.5" />}
            <span>{recording ? 'Dừng ghi & Tải' : 'Ghi hình 9:16'}</span>
          </button>
        </div>
      </div>

      {/* Custom Input Row */}
      <div className="sv-card flex flex-wrap items-center justify-between gap-3 p-3.5">
        <div className="flex flex-1 items-center gap-2">
          <label htmlFor="slimeArr" className="text-xs font-bold whitespace-nowrap">
            Mảng Slime (4–10 số):
          </label>
          <input
            id="slimeArr"
            value={inputText}
            onChange={(e) => {
              setPlaying(false);
              setInputText(e.target.value);
              setStepIdx(0);
            }}
            className="font-mono-num w-full max-w-xs rounded-lg px-3 py-1.5 text-xs outline-none"
            style={{ background: 'var(--bg-canvas)', border: '1px solid var(--border-color)' }}
          />
          <button
            type="button"
            onClick={handleRandomize}
            className="sv-btn-ghost flex items-center gap-1 px-2.5 py-1.5 text-xs"
          >
            <Shuffle className="h-3.5 w-3.5" />
            <span>Ngẫu nhiên</span>
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="font-bold">Tốc độ:</span>
          {[0.5, 1, 1.5, 2.5].map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => setSpeed(sp)}
              className="font-mono-num rounded-md px-2 py-1 font-bold"
              style={{
                background: speed === sp ? 'var(--accent)' : 'var(--bg-subtle)',
                color: speed === sp ? '#fff' : 'var(--text-secondary)',
              }}
            >
              {sp}x
            </button>
          ))}
        </div>
      </div>

      {/* Stage + Synced Code (adapts cleanly to 9:16 Safe Zone!) */}
      <div
        id="slime-capture-root"
        data-capture-complete={safeStep >= trace.frames.length - 1 ? 'true' : 'false'}
        className={
          vertical916
            ? 'mx-auto grid max-w-[430px] grid-cols-1 gap-3 rounded-[28px] border-4 border-amber-400 bg-[#070a10] p-4 shadow-2xl'
            : 'grid gap-5 lg:grid-cols-12'
        }
      >
        {/* Slime Canvas Stage (#0B0E14) */}
        <div
          className={`flex min-h-[320px] flex-col justify-between rounded-2xl border border-slate-800 bg-[#0b0e14] p-5 text-white ${
            vertical916 ? '' : 'lg:col-span-7'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono-num text-xs text-slate-400">
              {algo.toUpperCase()} • STEP {safeStep + 1}/{trace.frames.length}
            </span>
            <span className="rounded-full bg-amber-400/15 px-2.5 py-1 text-xs font-bold text-amber-300">
              {frame.thinkingBadge}
            </span>
          </div>

          {/* Pixel Slimes inside [ ] bracket hierarchy */}
          <div className="my-5 flex flex-wrap items-center justify-center gap-2.5">
            {frame.groups.map((grp, gi) => {
              const isActive = gi === frame.activeGroupIndex;
              const isComplete = Boolean(frame.isComplete);
              return (
                <div
                  key={gi}
                  className="inline-flex items-center gap-1.5 rounded-xl border-2 px-2.5 py-2.5 transition-all duration-300"
                  style={{
                    borderColor: isComplete ? '#10b981' : isActive ? '#fbbf24' : '#334155',
                    background: isComplete
                      ? 'rgba(16,185,129,0.12)'
                      : isActive
                        ? 'rgba(251,191,36,0.12)'
                        : 'rgba(30,41,59,0.5)',
                    transform: isActive && !isComplete ? 'translateY(-4px)' : 'none',
                  }}
                >
                  <span className="font-mono-num text-xl font-bold text-slate-500">[</span>
                  {grp.map((val, vi) => {
                    const bounce = frame.highlightValues.includes(val);
                    return (
                      <div
                        key={`${gi}-${vi}-${val}`}
                        className="font-mono-num flex h-11 w-11 flex-col items-center justify-center rounded-t-full rounded-b-lg text-sm font-extrabold text-slate-950 shadow-inner transition-transform duration-200"
                        style={{
                          background: getSlimeColor(val),
                          transform: bounce ? 'translateY(-8px) scale(1.08)' : 'none',
                          outline: bounce ? '3px solid #fbbf24' : 'none',
                        }}
                      >
                        <div className="mb-0.5 flex gap-1.5">
                          <span className="h-1.5 w-1.5 rounded-full bg-slate-950" />
                          <span className="h-1.5 w-1.5 rounded-full bg-slate-950" />
                        </div>
                        <span>{val}</span>
                      </div>
                    );
                  })}
                  <span className="font-mono-num text-xl font-bold text-slate-500">]</span>
                </div>
              );
            })}
          </div>

          <div className="space-y-3">
            <p className="text-center text-xs font-semibold text-amber-200 sm:text-sm">
              {frame.explanationVi}
            </p>

            {/* Timeline Scrubber */}
            <input
              type="range"
              aria-label="Thanh tua từng bước thuật toán"
              min={0}
              max={trace.frames.length - 1}
              value={safeStep}
              onChange={(e) => {
                setPlaying(false);
                const idx = Number(e.target.value);
                setStepIdx(idx);
                playPitch(trace.frames[idx].pitchValue);
              }}
              className="w-full accent-amber-400"
            />

            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => stepBy(-1)}
                className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-bold text-white"
              >
                <SkipBack className="h-3.5 w-3.5" /> Trước
              </button>
              <button
                type="button"
                onClick={() => {
                  if (safeStep >= trace.frames.length - 1) setStepIdx(0);
                  setPlaying((p) => !p);
                }}
                className="sv-btn-primary flex items-center gap-1.5 px-5 py-2 text-xs"
              >
                {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>{playing ? 'Tạm dừng' : 'Chạy tự động'}</span>
              </button>
              <button
                type="button"
                onClick={() => stepBy(1)}
                className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-bold text-white"
              >
                Sau <SkipForward className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Synchronized Bilingual Code Window (#111827) */}
        <div
          className={`flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#111827] p-4 text-slate-100 ${
            vertical916 ? '' : 'lg:col-span-5'
          }`}
        >
          <div>
            <div className="mb-3 flex items-center justify-between border-b border-slate-800 pb-2 text-xs">
              <span className="font-mono-num text-slate-400">
                {algo}.{language === 'python' ? 'py' : 'js'}
              </span>
              <span className="font-bold text-amber-400">● Highlight dòng #{activeLine + 1}</span>
            </div>

            <div className={`font-mono-num space-y-1 overflow-x-auto ${vertical916 ? 'text-sm' : 'text-[17px]'}`}>
              {codeLines.map((line, i) => {
                const isHl = i === activeLine;
                return (
                  <div
                    key={i}
                    className="whitespace-pre rounded-md border-l-4 px-2.5 py-1 transition-colors"
                    style={{
                      borderLeftColor: isHl ? '#fbbf24' : 'transparent',
                      background: isHl ? 'rgba(251, 191, 36, 0.18)' : 'transparent',
                      color: isHl ? '#fef3c7' : '#cbd5e1',
                    }}
                  >
                    <span className="mr-3 inline-block w-4 select-none text-right text-xs text-slate-500">
                      {i + 1}
                    </span>
                    {line}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="font-mono-num mt-4 border-t border-slate-800 pt-3 text-sm text-emerald-400">
            <span className="text-slate-500">
              {language === 'python' ? 'print > ' : 'console.log > '}
            </span>
            <span>{frame.outputLine}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SlimeVisualizerPage() {
  return (
    <Suspense fallback={<div className="sv-card p-8 text-center text-sm">Đang khởi tạo Slime Visualizer...</div>}>
      <SlimeVisualizerContent />
    </Suspense>
  );
}
