import { NextRequest, NextResponse } from 'next/server';
import { getAlgorithmModule } from '@/lib/algorithms/registry';
import { generateChallengeRoomCode, stripPiiFromText } from '@/lib/automation/contracts';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Generates a crisp 9:16 Algo Flex Card SVG (Zero PII — never includes email, phone, or real names).
 */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const algo = getAlgorithmModule(sp.get('algo'));
  const seconds = Math.max(1, Math.min(999, Number(sp.get('sec') ?? 19) || 19));
  const percentile = Math.max(1, Math.min(99, Number(sp.get('top') ?? 84) || 84));
  const steps = Math.max(1, Math.min(9999, Number(sp.get('steps') ?? 14) || 14));
  const room = stripPiiFromText(sp.get('room') ?? generateChallengeRoomCode())
    .replace(/[^A-Z0-9]/gi, '')
    .toUpperCase()
    .slice(0, 6) || generateChallengeRoomCode();
  const modeLabel = sp.get('mode') === 'race' ? 'SLIME SPEEDRUN RACE' : 'AI BUG DETECTIVE • 5 BƯỚC TTNV+';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#090D16"/>
      <stop offset="55%" stop-color="#0F172A"/>
      <stop offset="100%" stop-color="#064E3B"/>
    </linearGradient>
    <linearGradient id="accent" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#10B981"/>
      <stop offset="100%" stop-color="#FBBF24"/>
    </linearGradient>
  </defs>
  <rect width="1080" height="1920" fill="url(#bg)"/>
  <rect x="70" y="130" width="940" height="1620" rx="48" fill="#111827" stroke="#334155" stroke-width="4"/>
  <rect x="130" y="210" width="820" height="10" rx="5" fill="url(#accent)"/>

  <text x="540" y="305" text-anchor="middle" fill="#34D399" font-family="sans-serif" font-size="34" font-weight="800" letter-spacing="4">STEAMVERSE • ALGO FLEX CARD</text>
  <text x="540" y="365" text-anchor="middle" fill="#94A3B8" font-family="monospace" font-size="28" font-weight="700">${escapeXml(modeLabel)}</text>

  <rect x="150" y="430" width="780" height="240" rx="32" fill="#0B0E14" stroke="#1E293B" stroke-width="3"/>
  <text x="540" y="535" text-anchor="middle" fill="#FFFFFF" font-family="sans-serif" font-size="68" font-weight="900">${escapeXml(algo.shortTitle.toUpperCase())}</text>
  <text x="540" y="610" text-anchor="middle" fill="#FBBF24" font-family="monospace" font-size="38" font-weight="700">${escapeXml(algo.timeComplexity)} • ${escapeXml(algo.categoryLabelVi)}</text>

  <text x="540" y="790" text-anchor="middle" fill="#E2E8F0" font-family="sans-serif" font-size="40" font-weight="700">ĐÃ BẮT SỐNG BUG &amp; CHINH PHỤC TRONG</text>
  <text x="540" y="930" text-anchor="middle" fill="#10B981" font-family="monospace" font-size="132" font-weight="900">${seconds}s</text>
  <text x="540" y="1015" text-anchor="middle" fill="#FDE68A" font-family="sans-serif" font-size="40" font-weight="800">NHANH HƠN ${percentile}% NGƯỜI CHƠI TUẦN NÀY</text>

  <rect x="150" y="1100" width="370" height="190" rx="24" fill="#1E293B"/>
  <text x="335" y="1165" text-anchor="middle" fill="#94A3B8" font-family="sans-serif" font-size="26" font-weight="700">SỐ BƯỚC THỰC THI</text>
  <text x="335" y="1245" text-anchor="middle" fill="#FFFFFF" font-family="monospace" font-size="64" font-weight="900">${steps}</text>

  <rect x="560" y="1100" width="370" height="190" rx="24" fill="#1E293B"/>
  <text x="745" y="1165" text-anchor="middle" fill="#94A3B8" font-family="sans-serif" font-size="26" font-weight="700">MÃ THÁCH ĐẤU BẠN BÈ</text>
  <text x="745" y="1245" text-anchor="middle" fill="#FBBF24" font-family="monospace" font-size="64" font-weight="900" letter-spacing="8">${escapeXml(room)}</text>

  <rect x="150" y="1370" width="780" height="150" rx="28" fill="#065F46" stroke="#10B981" stroke-width="3"/>
  <text x="540" y="1435" text-anchor="middle" fill="#FFFFFF" font-family="sans-serif" font-size="34" font-weight="800">DÁM PHÁ KỶ LỤC ${seconds} GIÂY NÀY KHÔNG?</text>
  <text x="540" y="1488" text-anchor="middle" fill="#A7F3D0" font-family="monospace" font-size="28" font-weight="700">STEAMVERSE • NHÌN → TÁCH → TÌM → VIẾT → KIỂM TRA</text>

  <text x="540" y="1675" text-anchor="middle" fill="#64748B" font-family="monospace" font-size="24">ZERO-PII VERIFIED FLEX CARD • SHARE TO STORY / THREADS</text>
</svg>`;

  return new NextResponse(svg, {
    status: 200,
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  });
}
