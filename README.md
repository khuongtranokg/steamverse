# STEAMVERSE — Interactive STEAM Learning Community (All Ages)

Nền tảng học tư duy lập trình, khoa học và sáng tạo bằng AI cho **mọi lứa tuổi (6–9, 10–13, 14–17, 18+)**, xây dựng theo phương pháp **BMAD** và mô hình **5 Bước Tư Duy STEAMVERSE** (phát triển từ 4 bước **TTNV** của STEAM for Vietnam):

1. **01. NHÌN — Hiểu bài toán** *(Abstraction · Explore & Define)*
2. **02. TÁCH — Chia nhỏ vấn đề** *(Decomposition · Plan)*
3. **03. TÌM — Nhận diện quy luật** *(Pattern Recognition · Design)*
4. **04. TỔNG HỢP & VIẾT — Xây dựng thuật toán** *(Algorithm · Visual / Python & JS / Controlled Vibe Diff)*
5. **05. KIỂM TRA & CẢI TIẾN** *(Test, Debug, Optimize & Launch)*

## Điểm nổi bật trong MVP v1.0

- **Dual Age-Adaptive UI:** Tự động chuyển giữa **Playful Studio (6–13 tuổi)** và **Pro Workspace (14–17 & 18+ tuổi)** trên cùng một lõi Engine.
- **Socratic AI Mentor Orchestrator (`packages/ai-orchestrator`):** 3 vai trò (`Logic Coach`, `Coding Mentor`, `QA Coach`), gợi ý 3 tầng Tier 1–3, chống giải hộ / prompt injection (đạt 30/30 Golden Eval) và **Controlled Vibe Coding** yêu cầu vượt cổng `NHÌN → TÁCH → TÌM` trước khi đề xuất Diff.
- **Slime Algorithm Visualizer (`apps/web/src/app/create/slime`):** Trực quan hóa Merge Sort & Bubble Sort bằng nhân vật Slime trong ngoặc mảng `[ ]`, đồng bộ 1-1 từng dòng **Python ↔ JavaScript**, âm thanh cao độ Web Audio và chế độ **khung dọc 9:16 + ghi hình**.
- **Zero-Trust Client Sandbox (`ClientSandbox.tsx`):** Chạy mã người học trong `<iframe sandbox="allow-scripts">` (không `allow-same-origin`) với CSP nghiêm ngặt và Watchdog `3000ms` ngắt vòng lặp vô hạn.
- **Classroom Engine & Protected Remix:** Mã tham gia 6 ký tự (chống brute-force), bảo vệ tuyệt đối bản gốc giáo viên khi học sinh Remix, bảng phân tích `execution_traces`, xác thực XP phía máy chủ (chống cộng trùng), Parental Consent `<13 tuổi` và bộ lọc an toàn trẻ em (PII/từ nhạy cảm).
- **Thư viện Thuật toán & Marketing Social Video Factory (`automation/social-factory/`):** Tổ chức học liệu trực tiếp theo từng thuật toán (`Merge Sort`, `Bubble Sort`, `Binary Search`, `Queue`, `Collision Physics`, `State Machine MVP` — **bỏ mô hình gò bó theo ngày**), kết nối khép kín **STEAMVERSE API → Playwright 9:16 → Google Drive → Google Colab GPU → n8n → YouTube Shorts / TikTok / Reels** kèm link UTM kéo người học về sửa Bug ngay trên Web App.
- **Lược đồ PostgreSQL + Drizzle ORM (`packages/db`):** 13 bảng đầy đủ kèm trình nạp tự động danh mục thuật toán (`ALGORITHM_CATALOG`).

## Kiến trúc Monorepo

```text
├── apps/
│   ├── web/                       # Next.js 15 (App Router) + React 19 + Tailwind CSS
│   └── api/                       # Express + TypeScript REST API (/api/v1/*)
├── packages/
│   ├── shared/                    # Zod DTOs, 5-Step types, Child-safe moderation, 6-char Join Code
│   ├── core-engine/               # 5-Step Lifecycle Engine, Slime Trace, Block↔Py/JS Mapper, 30-day CSV, XP
│   ├── db/                        # Drizzle ORM 13-table PostgreSQL schema + seeder
│   └── ai-orchestrator/           # LLM Provider Adapter (Gemini default), Socratic Guardrails, Golden Eval
├── automation/
│   └── social-factory/            # Google Drive -> Colab GPU -> n8n Algorithm Short-Video Marketing Pipeline
└── infra/
    └── docker-compose.yml         # PostgreSQL 16 + Redis 7
```

## Chạy cục bộ nhanh

```bash
npm install
npm run dev
# Web: http://localhost:3010
# API: http://localhost:4310/api/v1/health
```

### Kết nối PostgreSQL & Redis (tùy chọn)
```bash
cp .env.example .env
docker compose -f infra/docker-compose.yml up -d
npm run db:push && npm run db:seed
```

### Chạy Build, Typecheck & Bộ kiểm thử chất lượng (Phase 5)
```bash
npm run build
npm run typecheck
npm test
```
