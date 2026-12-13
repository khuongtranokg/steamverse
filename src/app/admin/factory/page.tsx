'use client';

import { useEffect, useState } from 'react';
import {
  Factory,
  Plus,
  UploadCloud,
  CheckCircle2,
  TrendingUp,
  ExternalLink,
  KeyRound,
} from 'lucide-react';
import { ALGORITHM_LIST } from '@/lib/algorithms/registry';
import { AlgoSlug, HookAngle, VideoJobStatus } from '@/lib/automation/contracts';

interface AdminJobRow {
  id: string;
  algoSlug: AlgoSlug;
  hookAngle: HookAngle;
  status: VideoJobStatus;
  publishMode: string;
  titleVi: string;
  hook3sVi: string;
  deepLinkUrl: string;
  driveFolderPath?: string;
  viralToPlayScore: number;
  socialMetrics: { views: number; retention3s: number; comments: number };
  funnel: {
    landingViews: number;
    firstInteractions15s: number;
    completedChallenges: number;
    flexCardsShared: number;
  };
}

interface AnalyticsData {
  totals: {
    views: number;
    landingViews: number;
    firstInteractions15s: number;
    completedChallenges: number;
    flexCardsShared: number;
  };
  topRecommendation: {
    winningAlgo: string;
    winningHookAngle: string;
    reasonVi: string;
  } | null;
}

export default function AdminFactoryPage() {
  const [adminKey, setAdminKey] = useState('dev-admin-key-change-me');
  const [jobs, setJobs] = useState<AdminJobRow[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [filterAlgo, setFilterAlgo] = useState('all');
  const [filterAngle, setFilterAngle] = useState('all');
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  // Quick Job Creator
  const [newAlgo, setNewAlgo] = useState<AlgoSlug>('merge-sort');
  const [newAngle, setNewAngle] = useState<HookAngle>('slime_race');
  const [newArr, setNewArr] = useState('15, 8, 20, 11, 7, 3, 19, 4');
  const [newComment, setNewComment] = useState('Comment khán giả: Xếp ngày sinh 15-08-2011!');

  const loadData = async () => {
    const qs = new URLSearchParams();
    if (filterAlgo !== 'all') qs.set('algo_slug', filterAlgo);
    if (filterAngle !== 'all') qs.set('hook_angle', filterAngle);
    const headers = { 'X-Factory-Admin-Key': adminKey };

    const [jRes, aRes] = await Promise.all([
      fetch(`/api/factory/jobs?${qs.toString()}`, { headers }),
      fetch('/api/factory/analytics', { headers }),
    ]);

    if (!jRes.ok) {
      setStatusBanner('🔒 X-Factory-Admin-Key không hợp lệ (RBAC Admin Guard đã chặn).');
      setJobs([]);
      return;
    }
    const jJson = await jRes.json();
    const aJson = await aRes.json();
    setJobs(jJson.jobs ?? []);
    setAnalytics(aJson);
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterAlgo, filterAngle]);

  const handleCreateJob = async () => {
    const arr = newArr
      .split(/[\s,;-]+/)
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n))
      .slice(0, 12);

    const res = await fetch('/api/factory/jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Factory-Admin-Key': adminKey },
      body: JSON.stringify({
        algoSlug: newAlgo,
        hookAngle: newAngle,
        arr: arr.length >= 4 ? arr : undefined,
        sourceCommentAnonymous: newComment || undefined,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setStatusBanner(`✓ Đã tạo Job "${data.job.id}" (không theo ngày) kèm Deep Link UTM!`);
      loadData();
    } else {
      setStatusBanner(`⚠️ ${data?.error?.message_vi ?? 'Lỗi tạo job'}`);
    }
  };

  const handlePushDrive = async (jobId: string) => {
    const res = await fetch(`/api/factory/jobs/${encodeURIComponent(jobId)}/push-drive`, {
      method: 'POST',
      headers: { 'X-Factory-Admin-Key': adminKey },
    });
    const data = await res.json();
    if (res.ok) {
      setStatusBanner(
        `☁️ Google Drive Bridge (${data.drive.mode}): Đã xếp "${jobId}" vào ${data.drive.folderPath} (Idempotent=${data.drive.idempotentSkipped})`,
      );
      loadData();
    } else {
      setStatusBanner(`⚠️ ${data?.error?.message_vi ?? 'Lỗi đẩy Drive'}`);
    }
  };

  const handleApproveJob = async (jobId: string) => {
    const res = await fetch('/api/factory/webhooks/qa-result', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Factory-Admin-Key': adminKey },
      body: JSON.stringify({ jobId, status: 'APPROVED', approvedBy: 'admin_ui' }),
    });
    if (res.ok) {
      setStatusBanner(`✓ Đã duyệt APPROVED cho "${jobId}" (Sẵn sàng n8n Flow C theo PUBLISH_MODE)!`);
      loadData();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-bold text-indigo-400">
            <Factory className="h-3.5 w-3.5" /> Growth Factory Admin • RBAC Protected
          </span>
          <h1 className="mt-2 text-2xl font-extrabold">
            Điều Phối Video Thuật Toán (Web App ↔ Google Drive → Colab → n8n)
          </h1>
          <p className="text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
            Quản lý chiến dịch video theo <code>{'{algo_slug}__{hook_angle}__{hash}'}</code> và đo lường chuyển đổi thực từ UTM Click → First Interaction 15s → Completed.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 opacity-70" />
          <input
            type="password"
            aria-label="Factory Admin Key"
            value={adminKey}
            onChange={(e) => setAdminKey(e.target.value)}
            className="font-mono-num rounded-lg px-2.5 py-1.5 text-xs outline-none"
            style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border-color)' }}
          />
          <button type="button" onClick={loadData} className="sv-btn-ghost px-3 py-1.5 text-xs">
            Xác thực
          </button>
        </div>
      </div>

      {statusBanner && (
        <div className="sv-card border-emerald-500/50 p-3.5 text-xs font-bold">{statusBanner}</div>
      )}

      {/* Attribution Funnel KPIs */}
      {analytics && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { label: 'Tổng Views Mạng XH', val: analytics.totals.views.toLocaleString('vi-VN'), color: '#38bdf8' },
            { label: 'Click UTM vào Web', val: analytics.totals.landingViews, color: '#818cf8' },
            { label: 'Chơi trong 15s đầu', val: analytics.totals.firstInteractions15s, color: '#fbbf24' },
            { label: 'Hoàn thành thử thách', val: analytics.totals.completedChallenges, color: '#10b981' },
            { label: 'Khoe Algo Flex Card', val: analytics.totals.flexCardsShared, color: '#f472b6' },
          ].map((k) => (
            <div key={k.label} className="sv-card p-4">
              <div className="text-[11px] font-bold uppercase" style={{ color: 'var(--text-secondary)' }}>
                {k.label}
              </div>
              <div className="font-mono-num mt-1 text-2xl font-extrabold" style={{ color: k.color }}>
                {k.val}
              </div>
            </div>
          ))}
        </div>
      )}

      {analytics?.topRecommendation && (
        <div className="sv-card flex items-center gap-3 border-emerald-500/40 p-4 text-xs">
          <TrendingUp className="h-5 w-5 shrink-0 text-emerald-500" />
          <div>
            <strong>Gợi ý từ Viral Feedback Loop (n8n Flow D):</strong>{' '}
            {analytics.topRecommendation.reasonVi}
          </div>
        </div>
      )}

      {/* Quick Job Creator (Algorithm + Hook Angle + Comment Array) */}
      <div className="sv-card space-y-3 p-5">
        <div className="flex items-center gap-2 text-sm font-extrabold">
          <Plus className="h-4 w-4 text-emerald-500" />
          <span>Tạo Video Job Mới (Theo Thuật Toán &amp; Top Comment)</span>
        </div>
        <div className="grid gap-3 md:grid-cols-4">
          <select
            value={newAlgo}
            onChange={(e) => setNewAlgo(e.target.value as AlgoSlug)}
            className="rounded-lg px-3 py-2 text-xs font-bold outline-none"
            style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border-color)' }}
          >
            {ALGORITHM_LIST.map((a) => (
              <option key={a.slug} value={a.slug}>
                {a.shortTitle} ({a.timeComplexity})
              </option>
            ))}
          </select>
          <select
            value={newAngle}
            onChange={(e) => setNewAngle(e.target.value as HookAngle)}
            className="rounded-lg px-3 py-2 text-xs font-bold outline-none"
            style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border-color)' }}
          >
            <option value="slime_race">Hook: Đua Slime (Slime Race)</option>
            <option value="ai_bug_trap">Hook: Bẫy Bug AI (AI Bug Trap)</option>
            <option value="comment_array">Hook: Mảng từ Comment</option>
            <option value="visual_asmr">Hook: Algorithm ASMR</option>
          </select>
          <input
            value={newArr}
            onChange={(e) => setNewArr(e.target.value)}
            placeholder="Mảng số (≤12): 15,8,20,11..."
            className="font-mono-num rounded-lg px-3 py-2 text-xs outline-none"
            style={{ background: 'var(--bg-canvas)', border: '1px solid var(--border-color)' }}
          />
          <input
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Ghi chú Top Comment (ẩn PII)..."
            className="rounded-lg px-3 py-2 text-xs outline-none"
            style={{ background: 'var(--bg-canvas)', border: '1px solid var(--border-color)' }}
          />
        </div>
        <button type="button" onClick={handleCreateJob} className="sv-btn-primary px-4 py-2 text-xs">
          + Sinh Job ID &amp; Deep Link UTM
        </button>
      </div>

      {/* Video Jobs Table */}
      <div className="sv-card overflow-x-auto p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-extrabold">Danh sách Video Jobs ({jobs.length})</h2>
          <div className="flex gap-2 text-xs">
            <select
              value={filterAlgo}
              onChange={(e) => setFilterAlgo(e.target.value)}
              className="rounded-lg px-2.5 py-1.5 font-bold"
              style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border-color)' }}
            >
              <option value="all">Mọi thuật toán</option>
              {ALGORITHM_LIST.map((a) => (
                <option key={a.slug} value={a.slug}>
                  {a.shortTitle}
                </option>
              ))}
            </select>
            <select
              value={filterAngle}
              onChange={(e) => setFilterAngle(e.target.value)}
              className="rounded-lg px-2.5 py-1.5 font-bold"
              style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border-color)' }}
            >
              <option value="all">Mọi Hook Angle</option>
              <option value="slime_race">slime_race</option>
              <option value="ai_bug_trap">ai_bug_trap</option>
              <option value="comment_array">comment_array</option>
              <option value="visual_asmr">visual_asmr</option>
            </select>
          </div>
        </div>

        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b" style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>
              <th className="py-2 pr-3">Job ID &amp; Tiêu đề</th>
              <th className="py-2 pr-3">Trạng thái</th>
              <th className="py-2 pr-3">Funnel (Click → 15s → Done → Flex)</th>
              <th className="py-2 pr-3">Viral Score</th>
              <th className="py-2">Hành động</th>
            </tr>
          </thead>
          <tbody>
            {jobs.map((job) => (
              <tr key={job.id} className="border-b" style={{ borderColor: 'var(--border-color)' }}>
                <td className="py-3 pr-3">
                  <div className="font-mono-num font-extrabold text-emerald-400">{job.id}</div>
                  <div className="mt-0.5 font-semibold">{job.titleVi}</div>
                  <a
                    href={job.deepLinkUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-sky-400 hover:underline"
                  >
                    Mở Deep Link UTM <ExternalLink className="h-3 w-3" />
                  </a>
                </td>
                <td className="py-3 pr-3">
                  <span className="font-mono-num rounded-full bg-amber-400/15 px-2.5 py-1 text-[11px] font-bold text-amber-400">
                    {job.status}
                  </span>
                  <div className="mt-1 text-[10px] opacity-70">Mode: {job.publishMode}</div>
                </td>
                <td className="font-mono-num py-3 pr-3">
                  {job.funnel.landingViews} → {job.funnel.firstInteractions15s} →{' '}
                  <strong>{job.funnel.completedChallenges}</strong> → {job.funnel.flexCardsShared}
                </td>
                <td className="font-mono-num py-3 pr-3 text-base font-extrabold text-emerald-400">
                  {job.viralToPlayScore}
                </td>
                <td className="py-3">
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => handlePushDrive(job.id)}
                      className="sv-btn-ghost flex items-center gap-1 px-2.5 py-1.5 text-[11px]"
                    >
                      <UploadCloud className="h-3.5 w-3.5" /> Push Drive
                    </button>
                    {job.status !== 'APPROVED' && job.status !== 'PUBLISHED' && (
                      <button
                        type="button"
                        onClick={() => handleApproveJob(job.id)}
                        className="sv-btn-primary flex items-center gap-1 px-2.5 py-1.5 text-[11px]"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
