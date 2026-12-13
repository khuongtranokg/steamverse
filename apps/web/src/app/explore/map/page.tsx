'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Play, Video, Sparkles, ArrowRight } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/components/AppProvider';

interface LessonListItem {
  id: string;
  dayNumber: number | null;
  slug: string;
  weekLabel: string;
  title: string;
  ageTiers: string[];
  logicConcept: string;
  hook3s: string;
  xpReward: number;
  primarySkill: string;
  videoChapters: Array<{ time: string; step: string; label: string }>;
  completed: boolean;
}

export default function LearningMapPage() {
  const { user, theme } = useApp();
  const [lessons, setLessons] = useState<LessonListItem[]>([]);
  const [filterAge, setFilterAge] = useState<string>('all');
  const [activeVideoLesson, setActiveVideoLesson] = useState<LessonListItem | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const q = filterAge === 'all' ? '' : `?ageTier=${filterAge}`;
    apiFetch<{ lessons: LessonListItem[] }>(`/api/v1/learning/paths${q}`, {
      userId: user?.id ?? null,
    }).then((res) => {
      if (res.ok && res.data?.lessons) {
        setLessons(res.data.lessons);
      }
      setLoading(false);
    });
  }, [filterAge, user?.id]);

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
              ? 'Bản đồ Hành trình • Logic Island → AI Galaxy'
              : 'Milestone Track • 30-Day Core + Pro 18+ SDLC'}
          </span>
          <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">
            Hành Trình 30 Ngày Tư Duy &amp; Playable Video Academy
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Nạp trực tiếp từ giáo trình 30 ngày DevNhí + dự án Pro 18+ SDLC. Mỗi video ngắn đều gắn thử thách thực hành bắt buộc để xác nhận hiểu bài.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: 'Tất cả độ tuổi' },
            { id: 'explorer', label: 'Explorer (6–9)' },
            { id: 'creator', label: 'Creator (10–13)' },
            { id: 'builder', label: 'Builder (14–17)' },
            { id: 'innovator', label: 'Innovator (18+)' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterAge(tab.id)}
              className="rounded-lg px-3 py-1.5 text-xs font-bold transition"
              style={{
                background: filterAge === tab.id ? 'var(--accent)' : 'var(--bg-subtle)',
                color: filterAge === tab.id ? '#fff' : 'var(--text-secondary)',
                border: '1px solid var(--border-color)',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Playable Video Academy Modal/Panel (FR-25, AC-15.2) */}
      {activeVideoLesson && (
        <div className="sv-card border-amber-400/60 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-bold text-amber-400">
                🎬 Playable Video Academy • Chia chương theo 5 Bước Tư Duy
              </span>
              <h2 className="mt-2 text-lg font-extrabold">{activeVideoLesson.title}</h2>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Hook 3s: {activeVideoLesson.hook3s}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveVideoLesson(null)}
              className="sv-btn-ghost px-3 py-1.5 text-xs"
            >
              Đóng
            </button>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-12">
            <div className="flex flex-col justify-between rounded-xl bg-[#0b0e14] p-5 text-white md:col-span-5">
              <div className="font-mono-num text-xs text-amber-300">9:16 SHORT LESSON PREVIEW</div>
              <div className="my-6 text-center">
                <div className="text-lg font-extrabold">{activeVideoLesson.logicConcept}</div>
                <p className="mt-2 text-xs text-slate-300">{activeVideoLesson.hook3s}</p>
              </div>
              <div className="rounded-lg bg-slate-900 p-3 text-xs text-amber-200">
                ⚠️ Quy tắc Learn by Doing: Xem xong video chỉ đạt <strong>Đang học</strong> — hoàn thành thử thách thực hành bên dưới mới mở khóa <strong>Hoàn thành (+{activeVideoLesson.xpReward} XP)</strong>!
              </div>
            </div>

            <div className="space-y-2 md:col-span-7">
              <div className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--text-secondary)' }}>
                Chương video theo 5 bước TTNV+
              </div>
              {activeVideoLesson.videoChapters.map((ch, idx) => (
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
              <div className="pt-2">
                <Link
                  href={
                    activeVideoLesson.dayNumber
                      ? `/create/playground?day=${String(activeVideoLesson.dayNumber).padStart(2, '0')}`
                      : `/create/playground?lesson=${activeVideoLesson.slug}`
                  }
                  className="sv-btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-xs"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Mở ngay thử thách thực hành trên Playground</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Lesson Grid */}
      {loading ? (
        <div className="sv-card p-8 text-center text-sm" style={{ color: 'var(--text-secondary)' }}>
          Đang nạp lộ trình học 30 ngày từ API...
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {lessons.map((lesson) => {
            const href = lesson.dayNumber
              ? `/create/playground?day=${String(lesson.dayNumber).padStart(2, '0')}`
              : `/create/playground?lesson=${lesson.slug}`;
            return (
              <div key={lesson.id} className="sv-card flex flex-col justify-between p-4">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs font-bold">
                    <span
                      className="rounded-full px-2.5 py-0.5"
                      style={{ background: 'var(--accent-soft)', color: 'var(--accent-text)' }}
                    >
                      {lesson.weekLabel}
                    </span>
                    <span className="font-mono-num flex items-center gap-1" style={{ color: lesson.completed ? '#10b981' : 'var(--text-secondary)' }}>
                      {lesson.completed && <CheckCircle2 className="h-3.5 w-3.5" />}
                      +{lesson.xpReward} XP
                    </span>
                  </div>
                  <h3 className="mt-2.5 text-sm font-extrabold">{lesson.title}</h3>
                  <div className="mt-1 text-xs font-bold" style={{ color: 'var(--accent)' }}>
                    {lesson.logicConcept}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    🐛 {lesson.hook3s}
                  </p>
                </div>

                <div className="mt-4 flex items-center gap-2 pt-3" style={{ borderTop: '1px solid var(--border-color)' }}>
                  <Link href={href} className="sv-btn-primary flex flex-1 items-center justify-center gap-1.5 py-2 text-xs">
                    <Play className="h-3.5 w-3.5" />
                    <span>Thực hành 5 Bước</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => setActiveVideoLesson(lesson)}
                    className="sv-btn-ghost flex items-center gap-1 px-3 py-2 text-xs"
                    title="Xem Video Academy theo 5 bước"
                  >
                    <Video className="h-3.5 w-3.5" />
                    <span>Video</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
