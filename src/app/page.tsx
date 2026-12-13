'use client';

import Link from 'next/link';
import { ArrowRight, Swords, Bug, Sparkles, Factory, ShieldCheck } from 'lucide-react';
import { ALGORITHM_LIST } from '@/lib/algorithms/registry';
import { LIFECYCLE_STEPS_ORDER, STEP_META } from '@/lib/lifecycle/five-step';
import { useTheme } from '@/components/ThemeProvider';

export default function HomePage() {
  const { theme } = useTheme();

  return (
    <div className="space-y-8">
      {/* Hero Section: Viral Growth Entry (< 5s Guest Entry) */}
      <section className="grid gap-6 lg:grid-cols-12 lg:items-center">
        <div className="space-y-5 lg:col-span-7">
          <div
            className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold"
            style={{ background: 'var(--accent-soft)', color: 'var(--accent-text)' }}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Algorithm-First STEAM Universe • Vào chơi trong 5 giây không cần đăng nhập</span>
          </div>

          <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            Học Thuật Toán Cực Cuốn.
            <br />
            <span style={{ color: 'var(--accent)' }}>Bắt Bug AI.</span> Đua Slime Lên Xu Hướng.
          </h1>

          <p className="max-w-2xl text-base leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Không bài giảng dài dòng, không gò bó chuỗi ngày. Khám phá <strong>5 thuật toán kinh điển</strong> qua{' '}
            <strong>Slime ASMR</strong>, <strong>Đấu trường Split-Screen</strong>, <strong>Thám tử Bug AI</strong> và{' '}
            <strong>5 Bước Tư Duy TTNV+</strong> — xuất ngay <strong>Algo Flex Card 9:16</strong> thách bạn phá kỷ lục!
          </p>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/explore/arena"
              className="sv-btn-primary inline-flex items-center gap-2 px-5 py-3 text-sm"
            >
              <Swords className="h-4 w-4" />
              <span>Vào Đấu trường Bubble vs Quick Sort</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/create/playground?algo=binary-search&mode=debug&bug=infinite_loop"
              className="sv-btn-ghost inline-flex items-center gap-2 px-5 py-3 text-sm"
            >
              <Bug className="h-4 w-4 text-rose-500" />
              <span>Bắt quả tang AI viết lỗi</span>
            </Link>
          </div>
        </div>

        {/* Live Viral Teaser Card */}
        <div className="sv-card space-y-4 p-5 lg:col-span-5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="rounded-full bg-amber-400/15 px-2.5 py-1 text-amber-400">
              🔥 Trending Challenge • Deep-Link State
            </span>
            <span className="font-mono-num" style={{ color: 'var(--text-secondary)' }}>
              Python ⇄ JS
            </span>
          </div>
          <div>
            <h2 className="text-lg font-extrabold">
              &quot;Comment ngày sinh (15-08-2011) → Cho đàn Slime xếp ngay!&quot;
            </h2>
            <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Mỗi link từ TikTok / YouTube Shorts đưa bạn thẳng vào đúng mảng số &amp; lỗi đang gây ức chế trong video — không cần đăng nhập.
            </p>
          </div>
          <div className="font-mono-num rounded-xl bg-[#0b0e14] p-3.5 text-xs text-slate-200">
            <div className="text-emerald-400">/create/slime?algo=merge-sort&amp;arr=15,8,20,11,7,3</div>
            <div className="mt-1.5 text-amber-300">→ Slime toát mồ hôi sắp đổi chỗ • Âm thanh cao độ ASMR</div>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-500">
              <ShieldCheck className="h-4 w-4" /> Zero-PII Flex Card 9:16
            </span>
            <Link
              href="/create/slime?algo=merge-sort&arr=15,8,20,11,7,3,19,4&mode=learn"
              className="sv-btn-primary px-4 py-2 text-xs"
            >
              Thử dãy số này →
            </Link>
          </div>
        </div>
      </section>

      {/* 5-Step Computational Thinking Lifecycle */}
      <section className="sv-card p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-extrabold">
              5 Bước Tư Duy Lập Trình STEAMVERSE (Phát triển từ TTNV)
            </h2>
            <p className="text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
              Cổng tư duy bắt buộc trước khi viết code / Controlled Vibe Diff — tự đổi ngôn ngữ theo giao diện Playful hoặc Pro 18+.
            </p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {LIFECYCLE_STEPS_ORDER.map((step) => {
            const m = STEP_META[step];
            return (
              <div
                key={step}
                className="rounded-xl p-3.5"
                style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border-color)' }}
              >
                <div className="text-xs font-extrabold" style={{ color: 'var(--accent)' }}>
                  {theme === 'playful' ? m.playful : m.pro}
                </div>
                <div className="mt-1 text-[11px] font-bold opacity-75">{m.concept}</div>
                <div className="mt-2 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  AI Mentor: <strong>{m.agentRole}</strong>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5 Real Executable Algorithms */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-extrabold">5 Thuật Toán Chạy Thật (Algorithm Registry)</h2>
            <p className="text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
              Mỗi thuật toán hỗ trợ 3 chế độ: Học trực quan Slime ASMR · Đua Split-Screen · Thám tử bắt Bug AI.
            </p>
          </div>
          <Link href="/admin/factory" className="sv-btn-ghost flex items-center gap-1.5 px-3.5 py-2 text-xs">
            <Factory className="h-3.5 w-3.5" />
            <span>Mở Growth Video Factory</span>
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {ALGORITHM_LIST.map((algo) => (
            <div key={algo.slug} className="sv-card flex flex-col justify-between p-4">
              <div>
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span style={{ color: 'var(--accent)' }}>{algo.categoryLabelVi}</span>
                  <span className="font-mono-num" style={{ color: 'var(--text-secondary)' }}>
                    {algo.timeComplexity}
                  </span>
                </div>
                <h3 className="mt-2 text-sm font-extrabold">{algo.shortTitle}</h3>
                <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {algo.taglineVi}
                </p>
              </div>
              <div className="mt-4 flex gap-1.5">
                <Link
                  href={`/create/slime?algo=${algo.slug}`}
                  className="sv-btn-primary flex-1 py-2 text-center text-xs"
                >
                  Slime
                </Link>
                <Link
                  href={`/create/playground?algo=${algo.slug}&mode=debug`}
                  className="sv-btn-ghost flex-1 py-2 text-center text-xs"
                >
                  Bug AI
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
