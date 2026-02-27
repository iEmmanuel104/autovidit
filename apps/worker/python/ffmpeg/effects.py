"""Video fade effects."""
from __future__ import annotations

import subprocess

from python.config import get_settings
from python.utils.logger import get_logger

logger = get_logger("ffmpeg.effects")


def add_fade(
    video_path: str,
    output_path: str,
    fade_in: float = 1.0,
    fade_out: float = 1.0,
) -> str:
    """Add fade in/out effects to a video.

    Args:
        video_path: Input video file.
        output_path: Output video file path.
        fade_in: Fade-in duration in seconds.
        fade_out: Fade-out duration in seconds.

    Returns:
        Path to the output video.
    """
    settings = get_settings()
    ffmpeg = settings.FFMPEG_PATH

    # Get video duration to calculate fade-out start
    duration = _get_duration(video_path, ffmpeg)
    fade_out_start = max(0, duration - fade_out)

    vf_parts: list[str] = []
    af_parts: list[str] = []

    if fade_in > 0:
        vf_parts.append(f"fade=t=in:st=0:d={fade_in}")
        af_parts.append(f"afade=t=in:st=0:d={fade_in}")

    if fade_out > 0:
        vf_parts.append(f"fade=t=out:st={fade_out_start}:d={fade_out}")
        af_parts.append(f"afade=t=out:st={fade_out_start}:d={fade_out}")

    vf = ",".join(vf_parts) if vf_parts else "null"
    af = ",".join(af_parts) if af_parts else "anull"

    cmd = [
        ffmpeg, "-y",
        "-i", video_path,
        "-vf", vf,
        "-af", af,
        "-c:v", "libx264",
        "-preset", "fast",
        "-crf", "23",
        "-c:a", "aac",
        output_path,
    ]

    logger.info("Adding fade effects (in=%.1fs, out=%.1fs)", fade_in, fade_out)
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        raise RuntimeError(f"FFmpeg fade failed: {result.stderr}")

    logger.info("Fade effects output: %s", output_path)
    return output_path


def _get_duration(video_path: str, ffmpeg: str) -> float:
    ffprobe = ffmpeg.replace("ffmpeg", "ffprobe") if "ffmpeg" in ffmpeg else "ffprobe"
    cmd = [
        ffprobe, "-v", "quiet",
        "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1",
        video_path,
    ]
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        raise RuntimeError(f"ffprobe failed: {result.stderr}")
    return float(result.stdout.strip())
