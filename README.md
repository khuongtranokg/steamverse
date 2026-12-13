# STEAMVERSE — Algorithm-First & Viral Growth Flywheel Platform

Nền tảng học tư duy lập trình 5 bước (**NHÌN → TÁCH → TÌM → TỔNG HỢP & VIẾT → KIỂM TRA & CẢI TIẾN**) kết hợp **nhà máy sinh Short Video 9:16 tự động** (**Web App ↔ Google Drive → Colab Pro GPU → n8n → TikTok / YouTube Shorts / FB Reels / Threads**).

**Loại bỏ hoàn toàn mô hình gò bó theo ngày** — mọi nội dung học tập và video marketing đều định danh theo `{algo_slug}__{hook_angle}__{short_hash}`.

## 4 Phân Hệ Liên Thông

1. **Web App Core (`src/` — Next.js 15 App Router, Dual Age-Adaptive Theme `Playful Studio` / `Pro Workspace`):**
   - **5 Thuật toán chạy thật (`src/lib/algorithms/`):** `merge-sort`, `bubble-sort`, `quick-sort`, `binary-search`, `bfs-maze`.
   - **Slime ASMR & Đấu trường Split-Screen (`/explore/arena`, `/create/slime`):** Slime có cảm xúc toát mồ hôi trước khi hoán đổi, âm cao độ Web Audio, Comment-to-Slime (≤12 số ngày sinh/comment), Deep-Link State Hydration không bắt đăng nhập.
   - **5 Bước Debug & Bắt Lỗi AI (`/create/playground`):** Cổng tư duy TTNV+, Socratic AI Mentor chống giải hộ, Controlled Vibe Diff, Zero-Trust `iframe` Sandbox (Watchdog 3000ms) và **Algo Flex Card 9:16** (Zero PII + Mã phòng thách đấu 6 ký tự).
   - **Deterministic Headless Capture (`/create/slime?capture=1`):** Bố cục Safe Zone 55%/35%/10% chuẩn 1080×1920 cùng cầu nối `window.__STEAMVERSE_CAPTURE__`.
2. **Headless Automation APIs & Google Drive Bridge (`src/app/api/factory/*`, `src/lib/automation/drive-bridge.ts`, `src/db/schema.ts`):**
   - **Không hiển thị trang Admin/Factory trên giao diện Web người dùng** — toàn bộ hệ thống tự động sinh 1 video thuật toán/ngày là **Background Marketing Task** do `n8n` (cron 04:00 AM mỗi ngày) hoặc `automation/scripts/run_daily_video_job.py` gọi ngầm qua các API bảo vệ bằng secret (`/api/factory/*`) và đẩy gói `job.json` hợp lệ (Zod) lên `/MyDrive/STEAMVERSE_Auto_Factory/01_inbox_jobs/{job_id}/`.
3. **Playwright 3-Clip Capture Worker & Colab Pro GPU Factory (`automation/playwright-capture/`, `automation/colab/`):**
   - Quay 3 phân đoạn tất định (`clip_hook.mp4`, `clip_code.mp4`, `clip_win.mp4`), WhisperX ±20ms tô vàng `#FBBF24` từ khóa thuật toán (`MarginV=520`), audio mastering `-14 LUFS`, CTA 3s cuối, cắt 6 khung QA + `qa_manifest.json` + bắn Webhook về n8n/Web App.
4. **n8n Growth Flywheel (`automation/n8n/steamverse_growth_flywheel.json`):**
   - 4 luồng tự động (Flow A: Demand & Producer · Flow B: 3-Layer QA & Telegram Approve · Flow C: Safe Publisher `DRY_RUN|DRAFT_ONLY|AUTO_LIVE` + Auto-Pin UTM · Flow D: Weekly Viral Feedback Loop).

## Chạy Cục Bộ (Cổng 3010 tránh trùng Grafana `:3000`)

```bash
npm install
npm run dev
# Mở Web App cho người học: http://localhost:3010
# Chạy thử Background Task tự động sinh 1 video thuật toán (DRY_RUN):
python3 automation/scripts/run_daily_video_job.py --skip-capture
```

## Kiểm Chứng Chất Lượng

```bash
npm run typecheck
npm run build
npm test
```

Xem hướng dẫn kết nối Google Drive → Colab Pro → n8n và chạy test `DRY_RUN` tại [automation/README_DEPLOY.md](./automation/README_DEPLOY.md).
