'use client';

import { useEffect, useState } from 'react';
import { GitFork, Flag, MessageSquare, ShieldCheck, Search } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/components/AppProvider';

interface ShowcaseProject {
  id: string;
  title: string;
  description: string;
  mode: string;
  language: string;
  currentVersion: number;
  author: { id: string; displayName: string; ageTier: string } | null;
  remixedFrom: { projectId: string; title: string; authorName: string } | null;
  commentsCount: number;
}

export default function CommunityShowcasePage() {
  const { user } = useApp();
  const [projects, setProjects] = useState<ShowcaseProject[]>([]);
  const [search, setSearch] = useState('');
  const [langFilter, setLangFilter] = useState('');
  const [commentTargetId, setCommentTargetId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  const loadShowcase = () => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('q', search.trim());
    if (langFilter) params.set('language', langFilter);
    const qs = params.toString() ? `?${params.toString()}` : '';
    apiFetch<{ projects: ShowcaseProject[] }>(`/api/v1/community/showcase${qs}`).then((res) => {
      if (res.ok && res.data?.projects) setProjects(res.data.projects);
    });
  };

  useEffect(() => {
    loadShowcase();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [langFilter]);

  const handleRemix = async (projectId: string) => {
    if (!user) {
      setFeedbackBanner('⚠️ Vui lòng chọn một tài khoản ở góc phải thanh điều hướng để Remix dự án.');
      return;
    }
    const res = await apiFetch<{ project: { title: string } }>(`/api/v1/projects/${projectId}/remix`, {
      method: 'POST',
      userId: user.id,
    });
    if (res.ok && res.data) {
      setFeedbackBanner(`🔀 Đã tạo bản sao Remix độc lập "${res.data.project.title}" (không sửa đè bản gốc)!`);
    } else {
      setFeedbackBanner(`⚠️ ${res.errorMessage}`);
    }
  };

  const handleSendComment = async (projectId: string) => {
    if (!user) {
      setFeedbackBanner('⚠️ Vui lòng đăng nhập để bình luận.');
      return;
    }
    const res = await apiFetch('/api/v1/community/projects/' + projectId + '/comments', {
      method: 'POST',
      userId: user.id,
      body: { content: commentText },
    });
    if (res.ok) {
      setCommentText('');
      setCommentTargetId(null);
      setFeedbackBanner('✓ Bình luận đã qua bộ lọc an toàn trẻ em và được đăng thành công!');
      loadShowcase();
    } else {
      setFeedbackBanner(`🛡️ Chặn an toàn (${res.errorCode}): ${res.errorMessage}`);
    }
  };

  const handleReport = async (projectId: string) => {
    if (!user) {
      setFeedbackBanner('⚠️ Vui lòng chọn tài khoản để gửi báo cáo kiểm duyệt.');
      return;
    }
    const res = await apiFetch<{ message_vi: string }>('/api/v1/moderation/reports', {
      method: 'POST',
      userId: user.id,
      body: { targetType: 'project', targetId: projectId, reason: 'Kiểm tra nội dung phù hợp độ tuổi' },
    });
    if (res.ok && res.data) {
      setFeedbackBanner(`⚑ ${res.data.message_vi}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Community Showcase — Sân Chơi Sáng Tạo</h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            Chia sẻ dự án, Remix học hỏi có ghi công tác giả, bảo vệ dữ liệu trẻ em (ẩn PII, Parental Consent, không nhắn tin 1-1).
          </p>
        </div>
        <span className="flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-500">
          <ShieldCheck className="h-4 w-4" /> Child-Safe Moderated • Zero 1-1 DM
        </span>
      </div>

      {/* Filter Bar */}
      <div className="sv-card flex flex-wrap items-center gap-3 p-3.5">
        <div className="flex flex-1 items-center gap-2">
          <Search className="h-4 w-4 opacity-60" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadShowcase()}
            placeholder="Tìm dự án STEAM, Binary Search, Habit Tracker..."
            className="w-full bg-transparent text-sm outline-none"
          />
        </div>
        <select
          value={langFilter}
          onChange={(e) => setLangFilter(e.target.value)}
          className="rounded-lg px-3 py-1.5 text-xs font-bold outline-none"
          style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border-color)' }}
        >
          <option value="">Tất cả ngôn ngữ</option>
          <option value="python">Python</option>
          <option value="javascript">JavaScript</option>
        </select>
        <button type="button" onClick={loadShowcase} className="sv-btn-primary px-4 py-1.5 text-xs">
          Lọc
        </button>
      </div>

      {feedbackBanner && (
        <div className="sv-card border-amber-400/60 p-3.5 text-xs font-bold">{feedbackBanner}</div>
      )}

      {/* Project Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {projects.map((p) => (
          <div key={p.id} className="sv-card flex flex-col justify-between p-5">
            <div>
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="rounded-full px-2.5 py-0.5 uppercase" style={{ background: 'var(--accent-soft)', color: 'var(--accent-text)' }}>
                  {p.language} • {p.mode}
                </span>
                <span className="font-mono-num" style={{ color: 'var(--text-secondary)' }}>
                  v{p.currentVersion}
                </span>
              </div>
              <h2 className="mt-3 text-base font-extrabold">{p.title}</h2>
              <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {p.description}
              </p>

              <div className="mt-3 space-y-1 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                <div>
                  Tác giả: <strong>{p.author?.displayName ?? 'Ẩn danh'}</strong> ({p.author?.ageTier})
                </div>
                {p.remixedFrom && (
                  <div className="text-emerald-500">
                    🔀 Remixed from <strong>{p.remixedFrom.authorName}</strong>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-4 space-y-2 border-t pt-3" style={{ borderColor: 'var(--border-color)' }}>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleRemix(p.id)}
                  className="sv-btn-primary flex flex-1 items-center justify-center gap-1.5 py-2 text-xs"
                >
                  <GitFork className="h-3.5 w-3.5" /> Remix
                </button>
                <button
                  type="button"
                  onClick={() => setCommentTargetId(commentTargetId === p.id ? null : p.id)}
                  className="sv-btn-ghost flex items-center gap-1 px-3 py-2 text-xs"
                >
                  <MessageSquare className="h-3.5 w-3.5" /> {p.commentsCount}
                </button>
                <button
                  type="button"
                  onClick={() => handleReport(p.id)}
                  title="Báo cáo vi phạm"
                  className="sv-btn-ghost px-2.5 py-2 text-xs"
                >
                  <Flag className="h-3.5 w-3.5" />
                </button>
              </div>

              {commentTargetId === p.id && (
                <div className="space-y-1.5 pt-2">
                  <input
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Viết nhận xét xây dựng (cấm SĐT/email cá nhân)..."
                    className="w-full rounded-lg px-2.5 py-1.5 text-xs outline-none"
                    style={{ background: 'var(--bg-canvas)', border: '1px solid var(--border-color)' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleSendComment(p.id)}
                    className="sv-btn-primary w-full py-1.5 text-xs"
                  >
                    Gửi nhận xét an toàn
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
