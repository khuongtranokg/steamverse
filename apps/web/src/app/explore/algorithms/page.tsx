'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Play, Video, Sparkles, ArrowRight, Share2 } from 'lucide-react';
import { ALGORITHM_CATEGORY_LABELS, AlgorithmCategory } from '@steamverse/core-engine';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/components/AppProvider';

interface AlgorithmListItem {
  id: string;
  slug: string;
  category: AlgorithmCategory;
  categoryLabelVi: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  timeComplexity: string;
  title: string;
  ageTiers: string[];
  logicConcept: string;
  hook3s: string;
  captureTarget: 'slime' | 'playground';
  slimeAlgo?: string;
  socialHashtags: string[];
  xpReward: number;
  videoChapters: Array<{ time: string; step: string; label: string }>;
  completed: boolean;
  socialPipeline?: { status: string; youtubeShortsUrl?: string; tiktokUrl?: string } | null;
}

export default function AlgorithmsHubPage() {
  const { user, theme } = useApp();
  const [algorithms, setAlgorithms] = useState<AlgorithmListItem[]>([]);
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterAge, setFilterAge] = useState<string>('all');
  const [activeVideoAlgo, setActiveVideoAlgo] = useState<AlgorithmListItem | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filterCategory !== 'all') params.set('category', filterCategory);
    if (filterAge !== 'all') params.set('ageTier', filterAge);
    const qs = params.toString() ? `?${params.toString()}` : '';
    apiFetch<{ algorithms: AlgorithmListItem[] }>(`/api/v1/algorithms${qs}`, {
      userId: user?.id ?? null,
    }).then((res) => {
      if (res.ok && res.data?.algorithms) {
        setAlgorithms(res.data.algorithms);
      }
      setLoading(false);
    });
  }, [filterCategory, filterAge, user?.id]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
            style={{ background: 'var(--accent-soft)', color: 'var(--accent-text)' }}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {theme === 'playful'
              ? 'Thư viện Thuật toán & 5 Bước Tư duy (Không gò bó theo ngày)'
              : 'Algorithm & SDLC Catalog • Connected to 9:16 Social Video Factory'}
          </span>
          <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">
            Thư Viện Thuật Toán &amp; Playable Video Academy
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Học trực tiếp theo từng thuật toán cốt lõi (Merge Sort, Bubble Sort, Binary Search, Queue, State Machine...). Mỗi thuật toán kết nối thẳng với pipeline <strong>Google Drive → Colab GPU → n8n → Shorts/TikTok</strong> để kéo người học về thực hành.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: 'Mọi nhóm thuật toán' },
            { id: 'logic_foundation', label: 'Nền tảng Logic' },
            { id: 'sorting_searching', label: 'Sắp xếp & Tìm kiếm' },
            { id: 'game_data_structures', label: 'Game & Cấu trúc DL' },
            { id: 'ai_sdlc_pro', label: 'AI & SDLC 18+' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterCategory(tab.id)}
              className="rounded-lg px-3 py-1.5 text-xs font-bold transition"
              style={{
                background: filterCategory === tab.id ? 'var(--accent)' : 'var(--bg-subtle)',
                color: filterCategory === tab.id ? '#fff' : 'var(--text-secondary)',
                border: '1px solid var(--border-color)',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Age Filter Strip */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="font-bold" style={{ color: 'var(--text-secondary)' }}>
          Lọc theo độ tuổi:
        </span>
        {[
          { id: 'all', label: 'Mọi lứa tuổi' },
          { id: 'explorer', label: 'Explorer (6–9)' },
          { id: 'creator', label: 'Creator (10–13)' },
          { id: 'builder', label: 'Builder (14–17)' },
          { id: 'innovator', label: 'Innovator (18+)' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilterAge(tab.id)}
            className="rounded-full px-3 py-1 font-bold"
            style={{
              background: filterAge === tab.id ? 'var(--accent-soft)' : 'transparent',
              color: filterAge === tab.id ? 'var(--accent-text)' : 'var(--text-secondary)',
              border: '1px solid var(--border-color)',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Playable Video & Social Marketing Drawer */}
      {activeVideoAlgo && (
        <div className="sv-card border-amber-400/60 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-bold text-amber-400">
                🎬 Short Video 9:16 • {activeVideoAlgo.timeComplexity} • {ALGORITHM_CATEGORY_LABELS[activeVideoAlgo.category]}
              </span>
              <h2 className="mt-2 text-lg font-extrabold">{activeVideoAlgo.title}</h2>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Hook 3s: {activeVideoAlgo.hook3s}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveVideoAlgo(null)}
              className="sv-btn-ghost px-3 py-1.5 text-xs"
            >
              Đóng
            </button>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-12">
            <div className="flex flex-col justify-between rounded-xl bg-[#0b0e14] p-5 text-white md:col-span-5">
              <div className="font-mono-num flex items-center justify-between text-xs text-amber-300">
                <span>9:16 SOCIAL SHORT FUNNEL</span>
                <span>{activeVideoAlgo.socialPipeline?.status ?? 'queued'}</span>
              </div>
              <div className="my-5 text-center">
                <div className="text-lg font-extrabold">{activeVideoAlgo.logicConcept}</div>
                <p className="mt-2 text-xs text-slate-300">{activeVideoAlgo.hook3s}</p>
                <div className="mt-3 flex flex-wrap justify-center gap-1">
                  {activeVideoAlgo.socialHashtags.map((tag) => (
                    <span key={tag} className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-emerald-300">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
              <div className="rounded-lg bg-slate-900 p-3 text-xs text-amber-200">
                🔗 Marketing CTA Link: <code>/create/playground?algo={activeVideoAlgo.slug}</code> — người xem Shorts/TikTok bấm vào là sửa Bug ngay!
              </div>
            </div>

            <div className="space-y-2 md:col-span-7">
              <div className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--text-secondary)' }}>
                Kịch bản Video 9:16 theo 5 bước TTNV+
              </div>
              {activeVideoAlgo.videoChapters.map((ch, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between rounded-lg p-2.5 text-xs"
                  style={{ background: 'var(--bg-subtle)' }}
                >
                  <span className="font-bold">{ch.label}</span>
                  <span className="font-mono-num" style={{ color: 'var(--text-secondary)' }}>
                    {ch.time}
                  </span>
                </div>
              ))}
              <div className="flex flex-wrap gap-2 pt-2">
                <Link
                  href={`/create/playground?algo=${activeVideoAlgo.slug}`}
                  className="sv-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-xs"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Mở thực hành 5 Bước</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                {activeVideoAlgo.captureTarget === 'slime' && (
                  <Link
                    href={`/create/slime?algo=${activeVideoAlgo.slimeAlgo ?? 'merge_sort'}&capture=916&autoplay=1`}
                    className="sv-btn-ghost inline-flex items-center gap-1.5 px-4 py-2.5 text-xs"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    <span>Mở Slime 9:16 Auto-Capture</span>
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Algorithms Grid */}
      {loading ? (
        <div className="sv-card p-8 text-center text-sm" style={{ color: 'var(--text-secondary)' }}>
          Đang nạp thư viện thuật toán từ API...
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {algorithms.map((algo) => (
            <div key={algo.id} className="sv-card flex flex-col justify-between p-4">
              <div>
                <div className="flex items-center justify-between gap-2 text-xs font-bold">
                  <span
                    className="rounded-full px-2.5 py-0.5"
                    style={{ background: 'var(--accent-soft)', color: 'var(--accent-text)' }}
                  >
                    {algo.categoryLabelVi}
                  </span>
                  <span className="font-mono-num flex items-center gap-1" style={{ color: algo.completed ? '#10b981' : 'var(--text-secondary)' }}>
                    {algo.completed && <CheckCircle2 className="h-3.5 w-3.5" />}
                    {algo.timeComplexity} • +{algo.xpReward} XP
                  </span>
                </div>
                <h3 className="mt-2.5 text-sm font-extrabold">{algo.title}</h3>
                <div className="mt-1 text-xs font-bold" style={{ color: 'var(--accent)' }}>
                  {algo.logicConcept}
                </div>
                <p className="mt-2 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  🐛 {algo.hook3s}
                </p>
              </div>

              <div className="mt-4 flex items-center gap-2 pt-3" style={{ borderTop: '1px solid var(--border-color)' }}>
                <Link
                  href={`/create/playground?algo=${algo.slug}`}
                  className="sv-btn-primary flex flex-1 items-center justify-center gap-1.5 py-2 text-xs"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Thực hành 5 Bước</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setActiveVideoAlgo(algo)}
                  className="sv-btn-ghost flex items-center gap-1 px-3 py-2 text-xs"
                  title="Xem kịch bản Short Video 9:16 & Link Marketing"
                >
                  <Video className="h-3.5 w-3.5" />
                  <span>Short 9:16</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
