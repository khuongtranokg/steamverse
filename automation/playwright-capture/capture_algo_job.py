#!/usr/bin/env python3
"""
STEAMVERSE Deterministic 9:16 Playwright Capture Worker
Drives window.__STEAMVERSE_CAPTURE__ on /create/slime?capture=1 (540x960 @2x = 1080x1920)
to capture 3 crisp H.264 30fps segments:
  - clip_hook.mp4 (3-5s): AI Bug crash or dramatic race start
  - clip_code.mp4 (5-8s): Highlighting the exact Python/JS line that solves the core logic
  - clip_win.mp4  (8-12s): Smooth Slime completion + CTA ending

Then synthesizes Vietnamese TTS (voice.wav) and syncs atomically to Google Drive:
  gdrive:STEAMVERSE_Auto_Factory/01_inbox_jobs/{job_id}/
"""

import argparse
import asyncio
import json
import os
import shutil
import subprocess
from pathlib import Path


def transcode_to_vertical_h264(src_video: Path, dst_mp4: Path) -> None:
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-i",
            str(src_video),
            "-vf",
            "scale=1080:1920:force_original_aspect_ratio=decrease,"
            "pad=1080:1920:(ow-iw)/2:(oh-ih)/2:color=#0B0E14,fps=30,format=yuv420p",
            "-an",
            "-c:v",
            "libx264",
            "-preset",
            "fast",
            "-pix_fmt",
            "yuv420p",
            str(dst_mp4),
        ],
        check=True,
    )


async def record_segment(
    base_url: str,
    capture_config: dict,
    segment_action: str,
    out_mp4: Path,
) -> list[dict]:
    from playwright.async_api import async_playwright

    raw_dir = out_mp4.parent / f"_raw_{segment_action}"
    raw_dir.mkdir(parents=True, exist_ok=True)
    timeline: list[dict] = []

    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(
            viewport={"width": 540, "height": 960},
            device_scale_factor=2,
            record_video_dir=str(raw_dir),
            record_video_size={"width": 1080, "height": 1920},
        )
        page = await context.new_page()
        await page.goto(f"{base_url.rstrip('/')}/create/slime?capture=1", wait_until="networkidle")
        await page.wait_for_function("() => Boolean(window.__STEAMVERSE_CAPTURE__)", timeout=15000)

        await page.evaluate("cfg => window.__STEAMVERSE_CAPTURE__.loadConfig(cfg)", capture_config)

        if segment_action == "hook":
            await page.evaluate("() => window.__STEAMVERSE_CAPTURE__.playBugHook()")
            await page.wait_for_timeout(1200)
        elif segment_action == "code":
            await page.evaluate("() => window.__STEAMVERSE_CAPTURE__.switchToFixCode()")
            await page.wait_for_timeout(2400)
        else:
            await page.evaluate("() => window.__STEAMVERSE_CAPTURE__.stepAll(1.4)")
            timeline = await page.evaluate("() => window.__STEAMVERSE_CAPTURE__.getStepTimeline()")
            await page.wait_for_timeout(1500)

        raw_video = Path(await page.video.path())
        await context.close()
        await browser.close()

    transcode_to_vertical_h264(raw_video, out_mp4)
    shutil.rmtree(raw_dir, ignore_errors=True)
    return timeline


async def synthesize_voiceover(text: str, out_wav: Path, voice: str = "vi-VN-NamMinhNeural") -> None:
    tmp_mp3 = out_wav.with_suffix(".mp3")
    try:
        import edge_tts

        comm = edge_tts.Communicate(text, voice=voice, rate="+6%")
        await comm.save(str(tmp_mp3))
        subprocess.run(
            ["ffmpeg", "-y", "-i", str(tmp_mp3), "-ar", "48000", "-ac", "1", str(out_wav)],
            check=True,
        )
        tmp_mp3.unlink(missing_ok=True)
    except Exception as exc:
        print(f"[WARN] edge-tts unavailable ({exc}); creating fallback silent voice track for DRY_RUN.")
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-f",
                "lavfi",
                "-i",
                "anullsrc=r=48000:cl=mono",
                "-t",
                "16",
                str(out_wav),
            ],
            check=True,
        )


def sync_to_google_drive(job_dir: Path, job_id: str, rclone_remote: str | None) -> None:
    if not rclone_remote:
        print(f"[DRY_RUN] Bỏ qua rclone upload. Thư mục job đã sẵn sàng tại: {job_dir}")
        return
    target = f"{rclone_remote.rstrip(':')}:STEAMVERSE_Auto_Factory/01_inbox_jobs/{job_id}"
    subprocess.run(["rclone", "copy", str(job_dir), target], check=True)
    print(f"[DRIVE SYNC OK] Đã đẩy trọn gói job sang {target}")


async def main() -> None:
    parser = argparse.ArgumentParser(description="STEAMVERSE 3-Clip 9:16 Capture Worker")
    parser.add_argument("--job-json", required=True, help="Path to validated job.json")
    parser.add_argument("--web-url", default=os.getenv("STEAMVERSE_WEB_URL", "http://localhost:3010"))
    parser.add_argument("--rclone-remote", default=os.getenv("RCLONE_REMOTE", ""))
    args = parser.parse_args()

    job_path = Path(args.job_json).resolve()
    job_dir = job_path.parent
    job = json.loads(job_path.read_text(encoding="utf-8"))

    job_id = job["job_id"]
    cfg = {
        "algo": job["algo_slug"],
        "arr": job["render_config"]["arr"],
        "mode": job["render_config"]["mode"],
        "opponentAlgo": job["render_config"].get("opponent_algo"),
        "bugId": job["render_config"].get("bug_id"),
        "lang": job.get("code_lang", "py"),
    }

    print(f"[1/4] Recording clip_hook.mp4 for {job_id}...")
    await record_segment(args.web_url, cfg, "hook", job_dir / "clip_hook.mp4")

    print(f"[2/4] Recording clip_code.mp4 for {job_id}...")
    await record_segment(args.web_url, cfg, "code", job_dir / "clip_code.mp4")

    print(f"[3/4] Recording clip_win.mp4 for {job_id}...")
    timeline = await record_segment(args.web_url, cfg, "win", job_dir / "clip_win.mp4")

    # Enrich sfx_events with deterministic timeline swap/complete timestamps
    if timeline:
        derived_sfx = []
        for item in timeline[:12]:
            if item["event"] in ("swap", "complete", "bug_crash"):
                sfx_type = "win" if item["event"] == "complete" else ("error" if item["event"] == "bug_crash" else "swap")
                derived_sfx.append({"type": sfx_type, "at_sec": round(item["elapsedMs"] / 1000.0 + 4.0, 2)})
        if derived_sfx:
            job["audio"]["sfx_events"] = derived_sfx
            job_path.write_text(json.dumps(job, ensure_ascii=False, indent=2), encoding="utf-8")

    print(f"[4/4] Synthesizing voice.wav & syncing to Google Drive...")
    await synthesize_voiceover(job["script"]["voiceover_text"], job_dir / "voice.wav")
    sync_to_google_drive(job_dir, job_id, args.rclone_remote or None)

    print(json.dumps({"ok": True, "job_id": job_id, "job_dir": str(job_dir)}, ensure_ascii=False))


if __name__ == "__main__":
    asyncio.run(main())
