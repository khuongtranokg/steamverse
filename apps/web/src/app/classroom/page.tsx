'use client';

import { useEffect, useState } from 'react';
import { GraduationCap, Plus, KeyRound, GitFork, ShieldCheck, BarChart3 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/components/AppProvider';

interface ClassroomItem {
  id: string;
  teacherId: string;
  teacherName: string;
  name: string;
  description: string;
  joinCode: string;
  memberCount: number;
  assignments: Array<{
    id: string;
    title: string;
    templateProjectId?: string | null;
    templateVersion: number;
  }>;
}

interface AnalyticsRow {
  student: { id: string; displayName: string; ageTier?: string };
  latestStep: string;
  totalAttempts: number;
  bugsEncountered: string[];
  bugFixed: boolean;
  passed: boolean;
  avgHintTier: number;
}

export default function ClassroomPage() {
  const { user } = useApp();
  const [classrooms, setClassrooms] = useState<ClassroomItem[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsRow[]>([]);
  const [joinCodeInput, setJoinCodeInput] = useState('K7M9P2');
  const [newClassName, setNewClassName] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadClassrooms = async () => {
    if (!user) return;
    const res = await apiFetch<{ classrooms: ClassroomItem[] }>('/api/v1/classrooms', {
      userId: user.id,
    });
    if (res.ok && res.data?.classrooms) {
      setClassrooms(res.data.classrooms);
      if (res.data.classrooms.length > 0 && !selectedClassId) {
        setSelectedClassId(res.data.classrooms[0].id);
      }
    }
  };

  useEffect(() => {
    setSelectedClassId(null);
    setAnalytics([]);
    setStatusMsg(null);
    loadClassrooms();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  useEffect(() => {
    if (!user || !selectedClassId) return;
    const cls = classrooms.find((c) => c.id === selectedClassId);
    if (!cls || cls.teacherId !== user.id) {
      setAnalytics([]);
      return;
    }
    apiFetch<{ students: AnalyticsRow[] }>(`/api/v1/classrooms/${selectedClassId}/analytics`, {
      userId: user.id,
    }).then((res) => {
      if (res.ok && res.data?.students) {
        setAnalytics(res.data.students);
      }
    });
  }, [selectedClassId, classrooms, user]);

  const handleJoin = async () => {
    if (!user) return;
    const res = await apiFetch<{ joined: boolean; classroom: ClassroomItem }>('/api/v1/classrooms/join', {
      method: 'POST',
      userId: user.id,
      body: { joinCode: joinCodeInput },
    });
    if (res.ok) {
      setStatusMsg(`✓ Đã tham gia lớp "${res.data?.classroom.name}" thành công!`);
      loadClassrooms();
    } else {
      setStatusMsg(`⚠️ ${res.errorMessage}`);
    }
  };

  const handleCreateClass = async () => {
    if (!user || !newClassName.trim()) return;
    const res = await apiFetch<{ classroom: ClassroomItem }>('/api/v1/classrooms', {
      method: 'POST',
      userId: user.id,
      body: { name: newClassName.trim(), description: 'Lớp thực hành 5 bước Tư duy STEAMVERSE' },
    });
    if (res.ok && res.data) {
      setNewClassName('');
      setStatusMsg(`✓ Đã tạo lớp "${res.data.classroom.name}" — Mã 6 ký tự: ${res.data.classroom.joinCode}`);
      loadClassrooms();
    } else {
      setStatusMsg(`⚠️ ${res.errorMessage}`);
    }
  };

  const handleProtectedRemix = async (templateProjectId: string) => {
    if (!user) return;
    const res = await apiFetch<{ project: { id: string; title: string; remixedFromVersion: number } }>(
      `/api/v1/projects/${templateProjectId}/remix`,
      { method: 'POST', userId: user.id },
    );
    if (res.ok && res.data) {
      setStatusMsg(
        `🔀 Protected Remix thành công: "${res.data.project.title}" (từ v${res.data.project.remixedFromVersion}) — Bản gốc giáo viên được bảo vệ nguyên vẹn!`,
      );
    } else {
      setStatusMsg(`⚠️ ${res.errorMessage}`);
    }
  };

  if (!user) {
    return (
      <div className="sv-card p-8 text-center">
        <GraduationCap className="mx-auto h-10 w-10 text-emerald-500" />
        <h1 className="mt-3 text-xl font-extrabold">Classroom Engine (Mã 6 Ký Tự &amp; Theo Dõi Tư Duy)</h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
          Hãy chọn tài khoản <strong>Thầy Hoàng Nam (Giáo viên)</strong> hoặc <strong>Gia Hân (Học sinh)</strong> ở góc phải thanh điều hướng để trải nghiệm RBAC &amp; Analytics!
        </p>
      </div>
    );
  }

  const activeClass = classrooms.find((c) => c.id === selectedClassId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold">Classroom Engine &amp; Teacher Thinking Analytics</h1>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            Quản lý lớp học bằng mã 6 ký tự, bảo vệ tuyệt đối bản gốc khi Remix và phân tích tư duy 5 bước (<code>execution_traces</code>).
          </p>
        </div>
        <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-500">
          Vai trò hiện tại: {user.role === 'educator' ? 'Giáo viên (Educator)' : 'Học sinh (Learner)'}
        </span>
      </div>

      {statusMsg && (
        <div className="sv-card border-emerald-500/50 p-3.5 text-xs font-bold">{statusMsg}</div>
      )}

      {/* Action Cards: Join 6-Char Code & Create Class (RBAC demo) */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="sv-card space-y-3 p-4">
          <div className="flex items-center gap-2 text-sm font-extrabold">
            <KeyRound className="h-4 w-4 text-amber-400" />
            <span>Tham gia lớp bằng Mã 6 Ký Tự</span>
          </div>
          <div className="flex gap-2">
            <input
              value={joinCodeInput}
              onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
              maxLength={6}
              placeholder="VD: K7M9P2"
              className="font-mono-num w-full rounded-lg px-3 py-2 text-sm font-bold tracking-widest outline-none"
              style={{ background: 'var(--bg-canvas)', border: '1px solid var(--border-color)' }}
            />
            <button type="button" onClick={handleJoin} className="sv-btn-primary px-4 py-2 text-xs whitespace-nowrap">
              Tham gia lớp
            </button>
          </div>
        </div>

        <div className="sv-card space-y-3 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-extrabold">
              <Plus className="h-4 w-4 text-emerald-500" />
              <span>Tạo Lớp Học Mới (RBAC Giáo viên)</span>
            </div>
            {user.role !== 'educator' && (
              <span className="text-[11px] font-bold text-rose-400">Học sinh sẽ nhận 403</span>
            )}
          </div>
          <div className="flex gap-2">
            <input
              value={newClassName}
              onChange={(e) => setNewClassName(e.target.value)}
              placeholder="VD: CLB Robotics 8B"
              className="w-full rounded-lg px-3 py-2 text-sm outline-none"
              style={{ background: 'var(--bg-canvas)', border: '1px solid var(--border-color)' }}
            />
            <button
              type="button"
              onClick={handleCreateClass}
              className="sv-btn-ghost px-4 py-2 text-xs whitespace-nowrap"
            >
              Tạo lớp
            </button>
          </div>
        </div>
      </div>

      {/* Classroom List & Detail */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-4">
          {classrooms.map((cls) => (
            <button
              key={cls.id}
              type="button"
              onClick={() => setSelectedClassId(cls.id)}
              className="sv-card block w-full p-4 text-left transition"
              style={{
                borderColor: selectedClassId === cls.id ? 'var(--accent)' : 'var(--border-color)',
              }}
            >
              <div className="flex items-center justify-between">
                <span className="font-extrabold">{cls.name}</span>
                <span className="font-mono-num rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-extrabold text-emerald-500">
                  {cls.joinCode}
                </span>
              </div>
              <div className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                GV: {cls.teacherName} • {cls.memberCount} học sinh
              </div>
            </button>
          ))}
        </div>

        <div className="space-y-4 lg:col-span-8">
          {activeClass && (
            <>
              <div className="sv-card p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-extrabold">{activeClass.name}</h2>
                    <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {activeClass.description}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] font-bold uppercase" style={{ color: 'var(--text-secondary)' }}>
                      Mã tham gia
                    </div>
                    <div className="font-mono-num text-2xl font-extrabold tracking-widest" style={{ color: 'var(--accent)' }}>
                      {activeClass.joinCode}
                    </div>
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  <div className="text-xs font-bold uppercase" style={{ color: 'var(--text-secondary)' }}>
                    Bài tập được giao (Bảo vệ bản gốc khi Remix)
                  </div>
                  {activeClass.assignments.map((a) => (
                    <div
                      key={a.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl p-3"
                      style={{ background: 'var(--bg-subtle)' }}
                    >
                      <div>
                        <div className="text-sm font-bold">{a.title}</div>
                        <div className="flex items-center gap-1 text-[11px] text-emerald-500">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Bản gốc Giáo viên v{a.templateVersion} (Khóa ghi đè)
                        </div>
                      </div>
                      {a.templateProjectId && (
                        <button
                          type="button"
                          onClick={() => handleProtectedRemix(a.templateProjectId!)}
                          className="sv-btn-primary flex items-center gap-1.5 px-3.5 py-2 text-xs"
                        >
                          <GitFork className="h-3.5 w-3.5" />
                          <span>Remix làm bài riêng</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {activeClass.teacherId === user.id && (
                <div className="sv-card overflow-x-auto p-5">
                  <div className="mb-3 flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-emerald-500" />
                    <h3 className="text-base font-extrabold">
                      Bảng Phân Tích 5 Kỹ Năng Tư Duy Học Sinh (<code>execution_traces</code>)
                    </h3>
                  </div>
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b" style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)' }}>
                        <th className="py-2 pr-3">Học sinh</th>
                        <th className="py-2 pr-3">Bước gần nhất</th>
                        <th className="py-2 pr-3">Lượt chạy thử</th>
                        <th className="py-2 pr-3">Lỗi gặp phải</th>
                        <th className="py-2 pr-3">Tự sửa Bug</th>
                        <th className="py-2">Mức AI Hint TB</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analytics.map((row) => (
                        <tr key={row.student.id} className="border-b" style={{ borderColor: 'var(--border-color)' }}>
                          <td className="py-2.5 pr-3 font-bold">{row.student.displayName}</td>
                          <td className="py-2.5 pr-3 uppercase">{row.latestStep}</td>
                          <td className="font-mono-num py-2.5 pr-3">{row.totalAttempts}</td>
                          <td className="font-mono-num py-2.5 pr-3">
                            {row.bugsEncountered.join(', ') || '0 lỗi'}
                          </td>
                          <td className="py-2.5 pr-3">
                            {row.bugFixed ? (
                              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-bold text-emerald-500">
                                ✓ Đã tự sửa
                              </span>
                            ) : (
                              <span className="rounded-full bg-rose-500/15 px-2 py-0.5 font-bold text-rose-400">
                                ✕ Chưa sửa
                              </span>
                            )}
                          </td>
                          <td className="font-mono-num py-2.5">Tier {row.avgHintTier}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
