#!/usr/bin/env python3
"""
STEAMVERSE Daily Background Marketing Task (1 Algorithm / Day -> Short Video 9:16)
Runs headless via cron or n8n (NOT a feature inside the Web App UI).

Pipeline:
  1. Picks 1 algorithm + hook angle automatically from STEAMVERSE headless API (/api/factory/analytics)
  2. Creates a validated video_job ({algo_slug}__{hook_angle}__{hash}) + pushes job.json to Drive inbox
  3. Invokes capture_algo_job.py (Playwright 9:16 -> 3 clips + TTS -> Google Drive 01_inbox_jobs/)
  4. Google Colab Pro GPU renders MP4 1080x1920 -> Webhook triggers n8n QA & TikTok/YouTube Shorts publish.
"""

import argparse
import json
import os
import subprocess
import sys
import urllib.request
from pathlib import Path

ALGO_ROTATION = [
    ("merge-sort", "slime_race", [15, 8, 20, 11, 7, 3, 19, 4]),
    ("binary-search", "ai_bug_trap", [3, 7, 12, 19, 25, 34, 48, 61]),
    ("quick-sort", "comment_array", [9, 2, 14, 5, 18, 1, 11, 6]),
    ("bubble-sort", "visual_asmr", [8, 3, 7, 1, 6, 2, 5, 4]),
    ("bfs-maze", "ai_bug_trap", [1, 2, 3, 4, 5, 6, 7, 8]),
]


def api_request(url: str, method: str = "GET", headers: dict | None = None, body: dict | None = None) -> dict:
    data = json.dumps(body).encode("utf-8") if body is not None else None
    req = urllib.request.Request(url, data=data, headers=headers or {}, method=method)
    with urllib.request.urlopen(req, timeout=20) as resp:
        return json.loads(resp.read().decode("utf-8"))


def main() -> None:
    parser = argparse.ArgumentParser(description="Daily 1-Algorithm Auto Marketing Video Task")
    parser.add_argument("--web-url", default=os.getenv("STEAMVERSE_WEB_URL", "http://localhost:3010"))
    parser.add_argument("--admin-key", default=os.getenv("FACTORY_ADMIN_KEY", "dev-admin-key-change-me"))
    parser.add_argument("--rclone-remote", default=os.getenv("RCLONE_REMOTE", ""))
    parser.add_argument("--slot-index", type=int, default=0, help="Algorithm rotation index (0..4)")
    parser.add_argument("--skip-capture", action="store_true", help="Only create & push job.json (DRY_RUN)")
    args = parser.parse_args()

    algo_slug, hook_angle, arr = ALGO_ROTATION[args.slot_index % len(ALGO_ROTATION)]
    base = args.web_url.rstrip("/")
    headers = {
        "Content-Type": "application/json",
        "X-Factory-Admin-Key": args.admin_key,
    }

    print(f"[1/3] Creating daily algorithm marketing job: {algo_slug} ({hook_angle})...")
    created = api_request(
        f"{base}/api/factory/jobs",
        method="POST",
        headers=headers,
        body={"algoSlug": algo_slug, "hookAngle": hook_angle, "arr": arr, "codeLang": "py"},
    )
    job_id = created["job"]["id"]

    print(f"[2/3] Staging validated job.json to Google Drive Bridge ({job_id})...")
    pushed = api_request(
        f"{base}/api/factory/jobs/{job_id}/push-drive",
        method="POST",
        headers=headers,
    )
    job_json_path = Path(pushed["drive"]["folderPath"]) / "job.json"
    print(f"      Staged at: {job_json_path}")

    if args.skip_capture:
        print("[3/3] --skip-capture set: DRY_RUN staging complete.")
        return

    print("[3/3] Running Playwright 9:16 3-clip capture & TTS narration...")
    worker = Path(__file__).resolve().parent.parent / "playwright-capture" / "capture_algo_job.py"
    cmd = [
        sys.executable,
        str(worker),
        "--job-json",
        str(job_json_path),
        "--web-url",
        base,
    ]
    if args.rclone_remote:
        cmd += ["--rclone-remote", args.rclone_remote]
    subprocess.run(cmd, check=True)
    print(f"[DONE] Daily algorithm short-video job '{job_id}' is ready in Google Drive for Colab Pro GPU!")


if __name__ == "__main__":
    main()
