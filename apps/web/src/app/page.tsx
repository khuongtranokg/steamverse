'use client';

import Link from 'next/link';
import { ArrowRight, Bug, Sparkles, ShieldCheck, Layers, GraduationCap, Code2 } from 'lucide-react';
import { FIVE_STEP_METADATA } from '@steamverse/core-engine';
import { AgeTier, LIFECYCLE_STEPS_ORDER } from '@steamverse/shared';
import { useApp } from '@/components/AppProvider';

const AGE_PATHS: Array<{
  tier: AgeTier;
  badge: string;
  age: string;
  title: string;
  desc: string;
  mode: string;
  sampleHref: string;
}> = [
  {
    tier: 'explorer',
    badge: 'Level 1',
    age: '6–9 tuổi',
    title: 'Explorer — Khám phá Logic',
    desc: 'Kéo thả khối lệnh trực quan, mê cung, câu chuyện tương tác & an toàn tuyệt đối có xác nhận phụ huynh.',
    mode: 'Visual Coding + Playful Studio',
    sampleHref: '/create/playground?algo=sequence-maze',
  },
  {
    tier: 'creator',
    badge: 'Level 2',
    age: '10–13 tuổi',
    title: 'Creator — Sáng tạo Game & Slime',
    desc: 'Chuyển mượt từ Block sang Python/JS, học thuật toán qua Slime Visualizer & xuất video 9:16.',
    mode: 'Block ↔ Python/JS + Slime',
    sampleHref: '/create/slime',
  },
  {
    tier: 'builder',
    badge: 'Level 3',
    age: '14–17 tuổi',
    title: 'Builder — Web, Python & Thuật toán',
    desc: 'Code thật trên Pro Workspace, giải Binary Search, viết Test Case cùng QA Coach & xây Portfolio.',
    mode: 'Real Coding + Pro Workspace',
    sampleHref: '/create/playground?algo=binary-search-guess',
  },
  {
    tier: 'innovator',
    badge: 'Level 4',
    age: '18+ tuổi',
    title: 'Innovator — Vibe Coding & BMAD SDLC',
    desc: 'Dùng Controlled Vibe Coding xây MVP/SaaS thực chiến nhưng luôn làm chủ 5 bước tư duy & kiến trúc.',
    mode: 'Controlled Vibe + Full SDLC',
    sampleHref: '/create/playground?algo=state-streak-mvp',
  },
];

export default function HomePage() {
  const { theme, ageTier, setAgeTier } = useApp();

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <section className="grid gap-6 lg:grid-cols-12 lg:items-center">
        <div className="space-y-5 lg:col-span-7">
          <div
            className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold"
            style={{ background: 'var(--accent-soft)', color: 'var(--accent-text)' }}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Interactive STEAM Learning Community • Mọi lứa tuổi (6 đến 18+)</span>
          </div>

          <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            Your imagination.
            <br />
            Your world. <span style={{ color: 'var(--accent)' }}>Your creation.</span>
          </h1>

          <p className="max-w-2xl text-base leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Không phải LMS xem video thụ động. Học tư duy lập trình qua <strong>5 Bước Tư Duy TTNV+ / BMAD</strong>{' '}
            (<em>Nhìn → Tách → Tìm → Tổng hợp &amp; Viết → Kiểm tra &amp; Cải tiến</em>) cùng{' '}
            <strong>AI Mentor Socratic</strong> — dẫn dắt tư duy, không làm bài hộ.
          </p>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/create/playground?algo=binary-search-guess"
              className="sv-btn-primary inline-flex items-center gap-2 px-5 py-3 text-sm"
            >
              <Bug className="h-4 w-4" />
              <span>Thử sửa Bug Binary Search ngay (Không cần đăng nhập)</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/create/slime"
              className="sv-btn-ghost inline-flex items-center gap-2 px-5 py-3 text-sm"
            >
              <Sparkles className="h-4 w-4" />
              <span>Xem Thuật toán Slime 9:16</span>
            </Link>
          </div>
        </div>

        {/* Instant Try-It Preview Card */}
        <div className="sv-card space-y-4 p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-rose-500/15 px-2.5 py-1 text-xs font-bold text-rose-500">
              🐛 Hook Thuật toán • Sequence O(n)
            </span>
            <span className="font-mono-num text-xs" style={{ color: 'var(--text-secondary)' }}>
              Python ⇄ JavaScript
            </span>
          </div>
          <div>
            <h2 className="text-lg font-extrabold">Mê cung tìm kho báu</h2>
            <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
              &quot;Robot đâm đầu vào tường vì sai thứ tự 1 lệnh!&quot; — Vào Guest Sandbox sửa lỗi trong 30 giây.
            </p>
          </div>
          <div className="font-mono-num rounded-xl bg-[#0b0e14] p-3.5 text-xs leading-relaxed text-slate-200">
            <div className="text-slate-500"># BUG: Đi thẳng 2 bước liên tiếp!</div>
            <div>steps = [&quot;forward&quot;, &quot;forward&quot;, &quot;right&quot;]</div>
            <div className="mt-1 text-amber-300">→ CRASH: Robot đâm vào tường!</div>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-500">
              <ShieldCheck className="h-4 w-4" /> Sandbox an toàn 3000ms
            </span>
            <Link
              href="/create/playground?algo=sequence-maze"
              className="sv-btn-primary px-4 py-2 text-xs"
            >
              Mở sửa ngay →
            </Link>
          </div>
        </div>
      </section>

      {/* 5-Step Computational Thinking Lifecycle */}
      <section className="sv-card p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-extrabold">
              5 Bước Học Tư Duy Lập Trình STEAMVERSE (Phát triển từ TTNV → BMAD SDLC)
            </h2>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              Rèn tư duy trước khi gõ code hoặc dùng Controlled Vibe Coding — có cổng Deliverable ở mỗi bước.
            </p>
          </div>
          <span className="font-mono-num rounded-full px-3 py-1 text-xs font-bold" style={{ background: 'var(--accent-soft)', color: 'var(--accent-text)' }}>
            Think Before Code
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {LIFECYCLE_STEPS_ORDER.map((step) => {
            const meta = FIVE_STEP_METADATA[step];
            return (
              <div
                key={step}
                className="rounded-xl p-3.5"
                style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border-color)' }}
              >
                <div className="text-xs font-extrabold" style={{ color: 'var(--accent)' }}>
                  {theme === 'playful' ? meta.playfulTitle : meta.proTitle}
                </div>
                <div className="mt-1 text-[11px] font-bold opacity-80">{meta.ctConcept}</div>
                <p className="mt-2 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {meta.descriptionVi}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Age-Adaptive Learning Paths (All Ages) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-extrabold">Chọn Lộ Trình Theo Độ Tuổi (Giao Diện Tự Động Thích Ứng)</h2>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              Bấm chọn bất kỳ cấp độ nào để xem giao diện tự chuyển giữa <strong>Playful Studio</strong> và{' '}
              <strong>Pro Workspace</strong>.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {AGE_PATHS.map((item) => {
            const selected = ageTier === item.tier;
            return (
              <div
                key={item.tier}
                onClick={() => setAgeTier(item.tier)}
                className="sv-card flex cursor-pointer flex-col justify-between p-5 transition-transform hover:-translate-y-1"
                style={{
                  borderColor: selected ? 'var(--accent)' : 'var(--border-color)',
                }}
              >
                <div>
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span
                      className="rounded-full px-2.5 py-0.5"
                      style={{ background: 'var(--accent-soft)', color: 'var(--accent-text)' }}
                    >
                      {item.badge} • {item.age}
                    </span>
                    {selected && <span style={{ color: 'var(--accent)' }}>● Đang chọn</span>}
                  </div>
                  <h3 className="mt-3 text-base font-extrabold">{item.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {item.desc}
                  </p>
                </div>

                <div className="mt-4 space-y-2.5 pt-3" style={{ borderTop: '1px solid var(--border-color)' }}>
                  <div className="font-mono-num text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    {item.mode}
                  </div>
                  <Link
                    href={item.sampleHref}
                    onClick={(e) => e.stopPropagation()}
                    className="sv-btn-ghost flex w-full items-center justify-center gap-1.5 py-2 text-xs"
                  >
                    <span>Trải nghiệm ngay</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Core Modules Highlight */}
      <section className="grid gap-4 md:grid-cols-3">
        <Link href="/create/slime" className="sv-card p-5 transition hover:-translate-y-0.5">
          <Layers className="h-6 w-6 text-amber-400" />
          <h3 className="mt-3 font-extrabold">Slime Algorithm Visualizer 9:16</h3>
          <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Merge Sort &amp; Bubble Sort trực quan bằng Slime pixel, đồng bộ từng dòng Python ↔ JavaScript, âm thanh cao độ &amp; quay video dọc 9:16.
          </p>
        </Link>
        <Link href="/classroom" className="sv-card p-5 transition hover:-translate-y-0.5">
          <GraduationCap className="h-6 w-6 text-emerald-500" />
          <h3 className="mt-3 font-extrabold">Classroom Engine &amp; Protected Remix</h3>
          <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Tạo lớp bằng mã 6 ký tự, giao bài có bẫy Bug, theo dõi bảng tư duy 5 bước (`execution_traces`) và bảo vệ tuyệt đối bản gốc khi học sinh Remix.
          </p>
        </Link>
        <Link href="/community" className="sv-card p-5 transition hover:-translate-y-0.5">
          <Code2 className="h-6 w-6 text-indigo-400" />
          <h3 className="mt-3 font-extrabold">Community Showcase An Toàn Trẻ Em</h3>
          <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Khám phá sản phẩm, xem chuỗi nguồn gốc Remix, tích hợp Parental Consent, lọc PII/từ nhạy cảm tự động và không có nhắn tin 1-1 tự do.
          </p>
        </Link>
      </section>
    </div>
  );
}
