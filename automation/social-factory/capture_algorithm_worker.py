#!/usr/bin/env python3
"""
STEAMVERSE Algorithm 9:16 Capture & Narration Worker
Connects STEAMVERSE Web/API -> Playwright 9:16 Video Capture -> TTS Narration -> Google Drive Inbox (for Colab GPU).

Usage:
  python3 capture_algorithm_worker.py \
    --api-url http://localhost:4310 \
    --web-url http://localhost:3010 \
    --algo merge-sort-slime \
    --out-dir /tmp/steamverse_jobs
"""

import argparse
import asyncio
import json
import os
import subprocess
import sys
import urllib.request
from pathlib import Path


def fetch_json(url: str) -> dict:
    with urllib.request.urlopen(url, timeout=15) as resp:
        return json.loads(resp.read().decode("utf-8"))


def fetch_algorithm_brief(api_url: str, web_url: str, algo_slug: str | None) -> dict:
    base = api_url.rstrip("/")
    if algo_slug:
        queue = fetch_json(f"{base}/api/v1/social/algorithms/queue?webBaseUrl={web_url}")
        for item in queue.get("queue", []):
            if item["brief"]["algoSlug"] == algo_slug:
                return item["brief"]
        raise RuntimeError(f"Không tìm thấy thuật toán '{algo_slug}' trên STEAMVERSE API.")
    payload = fetch_json(f"{base}/api/v1/social/algorithms/next?webBaseUrl={web_url}")
    return payload["brief"]


async def record_vertical_916(capture_url: str, out_mp4: Path, duration_sec: int = 18) -> None:
    try:
        from playwright.async_api import async_playwright
    except ImportError as exc:
        raise RuntimeError(
            "Thiếu thư viện playwright. Cài đặt bằng: pip install playwright && playwright install chromium"
        ) from exc

    raw_dir = out_mp4.parent / "_raw_pw"
    raw_dir.mkdir(parents=True, exist_ok=True)

    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(
            viewport={"width": 540, "height": 960},
            device_scale_factor=2,
            record_video_dir=str(raw_dir),
            record_video_size={"width": 1080, "height": 1920},
        )
        page = await context.new_page()
        await page.goto(capture_url, wait_until="networkidle")

        # Wait until Slime Visualizer completes playback or fallback to duration_sec
        try:
            await page.wait_for_selector(
                '[data-capture-complete="true"]', timeout=duration_sec * 1000
            )
            await page.wait_for_timeout(1500)
        except Exception:
            await page.wait_for_timeout(duration_sec * 1000)

        video_path = await page.video.path()
        await context.close()
        await browser.close()

    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-i",
            str(video_path),
            "-vf",
            "scale=1080:1920:force_original_aspect_ratio=decrease,"
            "pad=1080:1920:(ow-iw)/2:(oh-ih)/2:color=#0B0E14,fps=30,format=yuv420p",
            "-an",
            "-c:v",
            "libx264",
            "-preset",
            "fast",
            str(out_mp4),
        ],
        check=True,
    )


async def synthesize_voiceover(script_text: str, out_wav: Path, voice: str = "vi-VN-NamMinhNeural") -> None:
    """Generates Vietnamese voiceover using edge-tts; falls back to silent wav if offline."""
    tmp_mp3 = out_wav.with_suffix(".mp3")
    try:
        import edge_tts

        communicate = edge_tts.Communicate(script_text, voice=voice, rate="+6%")
        await communicate.save(str(tmp_mp3))
        subprocess.run(
            ["ffmpeg", "-y", "-i", str(tmp_mp3), "-ar", "48000", "-ac", "1", str(out_wav)],
            check=True,
        )
        tmp_mp3.unlink(missing_ok=True)
    except Exception as exc:
        print(f"[WARN] edge-tts unavailable ({exc}); generating placeholder voice track.")
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-f",
                "lavfi",
                "-i",
                "anullsrc=r=48000:cl=mono",
                "-t",
                "15",
                str(out_wav),
            ],
            check=True,
        )


def build_default_script(brief: dict) -> str:
    parts = [step["talkingPoint"] for step in brief.get("fiveStepScriptOutline", [])]
    return " ".join(parts)


async def main() -> None:
    parser = argparse.ArgumentParser(description="STEAMVERSE 9:16 Algorithm Capture Worker")
    parser.add_argument("--api-url", default=os.getenv("STEAMVERSE_API_URL", "http://localhost:4310"))
    parser.add_argument("--web-url", default=os.getenv("STEAMVERSE_WEB_URL", "http://localhost:3010"))
    parser.add_argument("--algo", default=None, help="Algorithm slug (omit to pull next queued)")
    parser.add_argument("--script-file", default=None, help="Optional JSON file from n8n Gemini script node")
    parser.add_argument("--out-dir", default="/tmp/steamverse_jobs")
    parser.add_argument("--duration", type=int, default=18)
    args = parser.parse_args()

    brief = fetch_algorithm_brief(args.api_url, args.web_url, args.algo)
    job_id = brief["jobId"]
    job_dir = Path(args.out_dir) / job_id
    job_dir.mkdir(parents=True, exist_ok=True)

    script_text = build_default_script(brief)
    social_copy = {
        "youtube_title": f"{brief['title']} ({brief['timeComplexity']}) #Shorts",
        "tiktok_caption": f"{brief['hook3s']} Thử tự sửa Bug tại STEAMVERSE! {' '.join(brief['hashtags'])}",
        "sfx_events": [
            {"type": "pop", "at_sec": 0.5},
            {"type": "level_up", "at_sec": 12.0},
        ],
    }

    if args.script_file and Path(args.script_file).exists():
        ai_payload = json.loads(Path(args.script_file).read_text(encoding="utf-8"))
        script_text = ai_payload.get("script_text", script_text)
        social_copy["youtube_title"] = ai_payload.get("youtube_title", social_copy["youtube_title"])
        social_copy["tiktok_caption"] = ai_payload.get("tiktok_caption", social_copy["tiktok_caption"])
        social_copy["sfx_events"] = ai_payload.get("sfx_events", social_copy["sfx_events"])

    print(f"[1/3] Capturing 9:16 algorithm demo: {brief['captureUrl']}")
    clip_path = job_dir / "clip_algo.mp4"
    await record_vertical_916(brief["captureUrl"], clip_path, duration_sec=args.duration)

    print("[2/3] Synthesizing Vietnamese TTS narration...")
    voice_path = job_dir / "voice.wav"
    await synthesize_voiceover(script_text, voice_path)

    print("[3/3] Writing job.json manifest for Google Drive -> Colab GPU Factory...")
    job_meta = {
        "job_id": job_id,
        "algo_slug": brief["algoSlug"],
        "title": brief["title"],
        "category": brief["category"],
        "logic_concept": brief["logicConcept"],
        "time_complexity": brief["timeComplexity"],
        "hook_3s": brief["hook3s"],
        "language": "vi",
        "clips": ["clip_algo.mp4"],
        "script_text": script_text,
        "sfx_events": social_copy["sfx_events"],
        "cta_banner_text": f"Thử tự sửa Bug {brief['algoSlug']} tại STEAMVERSE • Link ở Bio!",
        "playable_cta_url": brief["playableCtaUrl"],
        "utm_links": brief["utmLinks"],
        "youtube_title": social_copy["youtube_title"],
        "tiktok_caption": social_copy["tiktok_caption"],
        "hashtags": brief["hashtags"],
        "steamverse_status_url": f"{args.api_url.rstrip('/')}/api/v1/social/algorithms/{brief['algoSlug']}/status",
    }
    (job_dir / "job.json").write_text(
        json.dumps(job_meta, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(json.dumps({"status": "staged", "job_id": job_id, "job_dir": str(job_dir)}, ensure_ascii=False))


if __name__ == "__main__":
    asyncio.run(main())
