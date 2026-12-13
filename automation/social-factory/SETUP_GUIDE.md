# STEAMVERSE Social Video & Marketing Factory — Hướng Dẫn Kết Nối Google Drive → Colab GPU → n8n → Mạng Xã Hội

Hệ thống tự động sản xuất **Short Video 9:16 theo từng Thuật Toán** (không dùng mô hình theo ngày `Ngày 01..30`) để marketing kéo người học trực tiếp từ **YouTube Shorts / TikTok / Reels** về thực hành sửa Bug trên Web App STEAMVERSE (`/create/playground?algo=<slug>&utm_source=...`).

---

## 1. Kiến Trúc Luồng Dữ Liệu End-to-End

```text
[STEAMVERSE API: /api/v1/social/algorithms/next]
        │ (Lấy thuật toán tiếp theo: merge-sort-slime, binary-search-guess, ...)
        ▼
[n8n Track A] ──► Gemini 2.5 Flash (Viết kịch bản 5 bước TTNV+ & CTA UTM)
        │
        ▼
[Playwright Worker: capture_algorithm_worker.py]
        │ • Quay Slime 9:16 (/create/slime?algo=...&capture=916&autoplay=1) hoặc Playground
        │ • Sinh giọng đọc Tiếng Việt (edge-tts -> voice.wav) + job.json
        ▼
[Google Drive Bridge: STEAMVERSE_Social_Factory/01_inbox_jobs/<job_id>/]
        │
        ▼
[Google Colab Pro GPU: STEAMVERSE_Colab_GPU_Factory.ipynb]
        │ • WhisperX ±20ms + Highlight từ khóa 5 bước TTNV+ & Thuật toán
        │ • Đốt banner Marketing CTA trong vùng Safe Zone
        │ • Master âm thanh 3 lớp (-14 LUFS) + Render NVENC 1080x1920 + 6 QA Frames
        │ • Xuất video vào 03_ready_to_publish/ & bắn Webhook về n8n
        ▼
[n8n Track B & C] ──► Telegram 1-Click QA Approve ──► Guard (DRY_RUN/AUTO_LIVE)
        │
        ▼
[YouTube Shorts / TikTok / Reels] ──(Link UTM ở Bio/Comment ghim)──► [STEAMVERSE Web App]
```

---

## 2. Thiết Lập 4 Bước Nhanh

### Bước 1 — Google Drive Bridge (`rclone`)
1. Cài `rclone` trên máy chạy n8n (`brew install rclone` trên macOS) và chạy `rclone config` tạo remote tên **`gdrive`** trỏ vào Google Drive của bạn.
2. Tạo thư mục gốc trên Google Drive: `My Drive/STEAMVERSE_Social_Factory/` (Colab sẽ tự tạo đủ 8 thư mục con `00_assets_brand` → `07_marketing_reports` ở lần chạy đầu).
3. *(Tùy chọn)* Tải nhạc nền `bgm_arcade.mp3` và âm hiệu `sfx_pop.wav`, `sfx_level_up.wav` vào `00_assets_brand/`.

### Bước 2 — Google Colab Pro GPU (`STEAMVERSE_Colab_GPU_Factory.ipynb`)
1. Upload [STEAMVERSE_Colab_GPU_Factory.ipynb](./STEAMVERSE_Colab_GPU_Factory.ipynb) lên Google Colab và chọn Runtime **GPU (L4 / T4 / A100)**.
2. Trong mục **Colab Secrets** (biểu tượng chiếc chìa khóa bên trái), thêm biến:
   - `N8N_COLAB_DONE_WEBHOOK`: `https://<your-n8n-domain>/webhook/steamverse-colab-done`
3. Khi có job mới trong `01_inbox_jobs/`, bấm **Runtime → Run all** — Colab tự render sạch toàn bộ hàng đợi và bắn Webhook báo về n8n.

### Bước 3 — Import Workflow vào n8n (`steamverse_n8n_algorithm_pipeline.json`)
1. Mở n8n → **Workflows → Import from File** → chọn [steamverse_n8n_algorithm_pipeline.json](./steamverse_n8n_algorithm_pipeline.json).
2. Cấu hình các biến môi trường trong n8n (không bao giờ ghi cứng key vào JSON):
   - `STEAMVERSE_API_URL=http://localhost:4310` (hoặc domain production)
   - `STEAMVERSE_WEB_URL=http://localhost:3010` (hoặc domain production)
   - `GEMINI_API_KEY=<your-gemini-key>`
   - `TELEGRAM_BOT_TOKEN=<your-bot-token>` & `TELEGRAM_CHAT_ID=<your-chat-id>`
   - `N8N_PUBLIC_URL=https://<your-n8n-domain>`
   - `PUBLISH_MODE=DRY_RUN` *(chỉ đổi sang `AUTO_LIVE` sau khi duyệt 3 video đầu tiên)*

### Bước 4 — Chạy thử 1 thuật toán ngay từ máy cục bộ
```bash
pip install playwright edge-tts
playwright install chromium

# Quay thử thuật toán Merge Sort 9:16 từ Web App đang chạy tại :3010
python3 automation/social-factory/capture_algorithm_worker.py \
  --api-url http://localhost:4310 \
  --web-url http://localhost:3010 \
  --algo merge-sort-slime \
  --out-dir /tmp/steamverse_jobs

# Đẩy job lên Google Drive cho Colab render
rclone copy /tmp/steamverse_jobs/algo_merge_sort_slime gdrive:STEAMVERSE_Social_Factory/01_inbox_jobs/algo_merge_sort_slime
```
