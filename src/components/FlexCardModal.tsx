'use client';

import { useState } from 'react';
import { Download, Copy, Check, Trophy, X } from 'lucide-react';
import { AlgoSlug, generateChallengeRoomCode } from '@/lib/automation/contracts';
import { useTheme } from './ThemeProvider';

interface FlexCardModalProps {
  open: boolean;
  onClose: () => void;
  algo: AlgoSlug;
  seconds: number;
  steps: number;
  mode: 'race' | 'debug' | 'learn';
  arr?: number[];
  utmCampaign?: string | null;
}

export function FlexCardModal({
  open,
  onClose,
  algo,
  seconds,
  steps,
  mode,
  arr,
  utmCampaign,
}: FlexCardModalProps) {
  const { trackEvent } = useTheme();
  const [roomCode] = useState(() => generateChallengeRoomCode());
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const percentile = Math.max(55, Math.min(98, 96 - Math.floor(seconds / 2)));
  const cardUrl = `/api/og/flex-card?algo=${algo}&sec=${seconds}&steps=${steps}&top=${percentile}&room=${roomCode}&mode=${mode}`;

  const challengeLink =
    typeof window !== 'undefined'
      ? `${window.location.origin}/${mode === 'debug' ? 'create/playground' : 'create/slime'}?algo=${algo}${
          arr ? `&arr=${arr.join(',')}` : ''
        }&mode=${mode}&room=${roomCode}&utm_source=flex_card${
          utmCampaign ? `&utm_campaign=${utmCampaign}` : ''
        }`
      : '';

  const handleCopyChallenge = async () => {
    try {
      await navigator.clipboard.writeText(challengeLink);
      setCopied(true);
      trackEvent({
        algoSlug: algo,
        eventType: 'flex_card_shared',
        jobId: utmCampaign,
        utmSource: 'flex_card',
        metadata: { stepsCount: steps, durationMs: seconds * 1000, mode },
      });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback
    }
  };

  const handleDownloadPng = () => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = 1920;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, 1080, 1920);
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = `steamverse-flex-${algo}-${roomCode}.png`;
      a.click();
      trackEvent({
        algoSlug: algo,
        eventType: 'flex_card_shared',
        jobId: utmCampaign,
        utmSource: 'flex_card',
        metadata: { stepsCount: steps, durationMs: seconds * 1000, mode },
      });
    };
    img.src = cardUrl;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="sv-card relative grid w-full max-w-2xl gap-5 p-5 md:grid-cols-12">
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng thẻ thành tích"
          className="sv-btn-ghost absolute top-3 right-3 p-1.5"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex justify-center md:col-span-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={cardUrl}
            alt="STEAMVERSE Algo Flex Card 9:16"
            className="max-h-[420px] rounded-2xl border border-emerald-500/40 shadow-xl"
          />
        </div>

        <div className="flex flex-col justify-between space-y-4 md:col-span-7">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-500">
              <Trophy className="h-3.5 w-3.5" /> Algo Flex Card 9:16 • Zero PII
            </span>
            <h2 className="mt-2 text-xl font-extrabold">
              Khoe thành tích &amp; Thách bạn phá kỷ lục!
            </h2>
            <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Tải ảnh dọc 1080×1920 đăng ngay lên TikTok Story / Threads / Discord hoặc gửi Mã thách đấu 6 ký tự vào nhóm lớp.
            </p>
          </div>

          <div className="rounded-xl p-3" style={{ background: 'var(--bg-subtle)' }}>
            <div className="text-[11px] font-bold uppercase" style={{ color: 'var(--text-secondary)' }}>
              Mã phòng thách đấu bạn bè (6 ký tự)
            </div>
            <div className="font-mono-num mt-1 text-2xl font-extrabold tracking-widest text-amber-400">
              {roomCode}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleDownloadPng}
              className="sv-btn-primary flex flex-1 items-center justify-center gap-1.5 px-4 py-2.5 text-xs"
            >
              <Download className="h-4 w-4" />
              <span>Tải ảnh PNG 9:16</span>
            </button>
            <button
              type="button"
              onClick={handleCopyChallenge}
              className="sv-btn-ghost flex flex-1 items-center justify-center gap-1.5 px-4 py-2.5 text-xs"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
              <span>{copied ? 'Đã copy link thách đấu!' : 'Copy link thách đấu'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
