'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Sparkles, Swords, Bug, Play, Smartphone } from 'lucide-react';
import { ALGORITHM_LIST, AlgorithmCategory } from '@/lib/algorithms/registry';

export default function AlgorithmsRegistryPage() {
  const [category, setCategory] = useState<'all' | AlgorithmCategory>('all');

  const items = ALGORITHM_LIST.filter(
    (a) => category === 'all' || a.category === category,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
            style={{ background: 'var(--accent-soft)', color: 'var(--accent-text)' }}
          >
            <Sparkles className="h-3.5 w-3.5" /> Algorithm Registry • Không theo ngày • Sẵn sàng quay 9:16
          </span>
          <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">
            Thư Viện Thuật Toán Mô-Đun
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Mỗi thuật toán là một bài học tương tác 5 bước đồng thời là một mỏ nguyên liệu sinh video ngắn độc lập trên TikTok / Shorts / Reels.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: 'Tất cả (5)' },
            { id: 'sorting', label: 'Sắp xếp (Sorting)' },
            { id: 'searching', label: 'Tìm kiếm (Searching)' },
            { id: 'pathfinding', label: 'Đường đi (Pathfinding)' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id as 'all' | AlgorithmCategory)}
              className="rounded-lg px-3 py-1.5 text-xs font-bold transition"
              style={{
                background: category === tab.id ? 'var(--accent)' : 'var(--bg-subtle)',
                color: category === tab.id ? '#fff' : 'var(--text-secondary)',
                border: '1px solid var(--border-color)',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {items.map((algo) => (
          <div key={algo.slug} className="sv-card flex flex-col justify-between p-5">
            <div>
              <div className="flex items-center justify-between text-xs font-bold">
                <span
                  className="rounded-full px-2.5 py-0.5"
                  style={{ background: 'var(--accent-soft)', color: 'var(--accent-text)' }}
                >
                  {algo.categoryLabelVi}
                </span>
                <span className="font-mono-num text-amber-400">
                  {algo.timeComplexity} • {algo.spaceComplexity}
                </span>
              </div>
              <h2 className="mt-3 text-lg font-extrabold">{algo.title}</h2>
              <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {algo.taglineVi}
              </p>

              <div className="mt-3 rounded-xl p-3 text-xs" style={{ background: 'var(--bg-subtle)' }}>
                <div className="font-bold text-rose-400">🐛 Bẫy Bug AI: {algo.bugPresets[0]?.labelVi}</div>
                <p className="mt-1 opacity-85">{algo.bugPresets[0]?.hook3sVi}</p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2 border-t pt-3" style={{ borderColor: 'var(--border-color)' }}>
              <Link
                href={`/create/slime?algo=${algo.slug}`}
                className="sv-btn-primary flex flex-1 items-center justify-center gap-1.5 py-2 text-xs"
              >
                <Play className="h-3.5 w-3.5" /> Slime ASMR
              </Link>
              <Link
                href={`/create/playground?algo=${algo.slug}&mode=debug&bug=${algo.bugPresets[0]?.id ?? ''}`}
                className="sv-btn-ghost flex flex-1 items-center justify-center gap-1.5 py-2 text-xs"
              >
                <Bug className="h-3.5 w-3.5 text-rose-400" /> Bắt Bug AI
              </Link>
              {algo.supportedModes.includes('race') && (
                <Link
                  href={`/explore/arena?left=${algo.slug}&right=${algo.defaultOpponent ?? 'bubble-sort'}`}
                  className="sv-btn-ghost flex items-center justify-center gap-1 px-3 py-2 text-xs"
                  title="Đấu trường Split-Screen"
                >
                  <Swords className="h-3.5 w-3.5 text-amber-400" />
                </Link>
              )}
              <Link
                href={`/create/slime?algo=${algo.slug}&capture=1`}
                className="sv-btn-ghost flex items-center justify-center gap-1 px-3 py-2 text-xs"
                title="Xem chế độ quay Headless 9:16"
              >
                <Smartphone className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
