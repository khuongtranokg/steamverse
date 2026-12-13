# STEAMVERSE Growth Flywheel — Hướng Dẫn Triển Khai & Kiểm Thử `DRY_RUN`

Hệ thống kết nối khép kín **STEAMVERSE Web App ↔ Google Drive → Google Colab Pro GPU → n8n → Mạng xã hội** theo mô hình **Algorithm-First** (không dùng chuỗi ngày).

---

## 1. Danh Sách Lệnh Được Phép (Command Allowlist An Toàn)

Chỉ cấp phép các lệnh sau cho worker n8n / máy chủ capture (tuyệt đối không chạy lệnh xóa đệ quy hoặc lệnh shell tùy ý từ dữ liệu comment):
- `python3 .../automation/playwright-capture/capture_algo_job.py --job-json ...`
- `ffmpeg` / `ffprobe` (chuyển đổi clip 1080×1920 30fps, mastering `-14 LUFS`)
- `rclone copy <local_job_dir> gdrive:STEAMVERSE_Auto_Factory/01_inbox_jobs/<job_id>`
- `rclone lsjson gdrive:STEAMVERSE_Auto_Factory/04_qa_frames`

---

## 2. Thiết Lập 4 Thành Phần

### A. Google Drive Bridge (`/MyDrive/STEAMVERSE_Auto_Factory/`)
1. Cài `rclone` (`brew install rclone`) và chạy `rclone config` tạo remote tên `gdrive`.
2. Cấu trúc thư mục chuẩn (Colab & `drive-bridge.ts` tự tạo):
   - `00_assets_brand/` (`bgm_arcade.mp3`, `sfx_pop.wav`, `sfx_swap.wav`, `sfx_error.wav`, `sfx_win.wav`)
   - `01_inbox_jobs/{job_id}/` (`job.json`, `voice.wav`, `clip_hook.mp4`, `clip_code.mp4`, `clip_win.mp4`)
   - `02_processing/{job_id}/` (khóa nguyên tử chống render trùng)
   - `03_ready_to_publish/` (`{job_id}_9x16.mp4` + `{job_id}_publish_meta.json`)
   - `04_qa_frames/{job_id}/` (6 ảnh QA tại 5%, 20%, 40%, 60%, 80%, 94% + `qa_manifest.json`)
   - `05_done_jobs/` & `06_archive_published/`

### B. Google Colab Pro GPU (`automation/colab/STEAMVERSE_Colab_GPU_Factory.ipynb`)
1. Tải notebook lên Google Colab, chọn Runtime **GPU (L4/T4/A100)**.
2. Khai báo **Colab Secrets**: `N8N_COLAB_DONE_WEBHOOK`, `WEBAPP_WEBHOOK_URL`, `FACTORY_WEBHOOK_SECRET`.
3. Mỗi sáng bấm **Runtime → Run all** để xử lý hàng loạt 3–5 job thuật toán trong `01_inbox_jobs/`.
4. *Mở rộng sau này:* Khi muốn bỏ hẳn thao tác mở trình duyệt Colab, chỉ cần chạy cùng file script Python trong container **Modal / RunPod Serverless GPU** — n8n và Google Drive giữ nguyên 100%.

### C. n8n Orchestrator (`automation/n8n/steamverse_growth_flywheel.json`)
1. Import file JSON vào n8n (múi giờ `Asia/Ho_Chi_Minh`).
2. Nạp biến môi trường từ `automation/.env.example`, giữ mặc định **`PUBLISH_MODE=DRY_RUN`**.
3. Kích hoạt đủ 4 luồng:
   - **Flow A:** Demand & Job Producer (đọc `/api/factory/analytics` → Gemini viết kịch bản → tạo job → Playwright 3 clip → Google Drive).
   - **Flow B:** Colab Watcher & 3-Layer QA (6 ảnh + Tech Spec ≤60s + HTTP 200 Deep Link → Telegram duyệt 1 chạm).
   - **Flow C:** Safe Multi-Social Publisher (`DRY_RUN` → `DRAFT_ONLY` → `AUTO_LIVE` + ghim comment UTM).
   - **Flow D:** Weekly Viral Feedback Loop (tính **Viral-to-Play Score** báo Telegram Chủ nhật 20:00).

---

### Bước chạy nhanh Background Task (1 ngày tự động sinh 1 video thuật toán — KHÔNG nằm trong UI Web)

```bash
# 1. Chạy Web App STEAMVERSE trên cổng 3010 (tránh trùng Grafana :3000)
npm run dev

# 2. Chạy thử Task hàng ngày ở chế độ DRY_RUN (tạo job.json & đẩy local mirror /tmp/STEAMVERSE_Auto_Factory/01_inbox_jobs/)
python3 automation/scripts/run_daily_video_job.py --web-url http://localhost:3010 --skip-capture

# 3. Chạy đầy đủ kèm Playwright 9:16 quay 3 clip + TTS + đồng bộ Google Drive cho Colab GPU
pip install playwright edge-tts && playwright install chromium
python3 automation/scripts/run_daily_video_job.py --web-url http://localhost:3010 --rclone-remote gdrive
```
