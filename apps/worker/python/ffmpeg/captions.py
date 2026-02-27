"""Burn SRT captions into video."""
from __future__ import annotations

import subprocess

from python.config import get_settings
from python.utils.logger import get_logger

logger = get_logger("ffmpeg.captions")


def burn_captions(video_path: str, srt_path: str, output_path: str) -> str:
    """Burn SRT subtitles into a video.

    Renders bold white text with shadow in the bottom third of the frame.

    Args:
        video_path: Input video file.
        srt_path: SRT subtitle file.
        output_path: Output video file path.

    Returns:
        Path to the output video.
    """
    settings = get_settings()
    ffmpeg = settings.FFMPEG_PATH

    # Subtitle style: bold white, shadow, bottom area
    style = (
        "FontSize=24,"
        "PrimaryColour=&H00FFFFFF,"
        "Bold=1,"
        "Shadow=2,"
        "MarginV=80,"
        "Alignment=2"
    )

    # Escape special characters in the SRT path for the subtitles filter
    escaped_srt = srt_path.replace("\\", "/").replace(":", "\\:")

    cmd = [
        ffmpeg, "-y",
        "-i", video_path,
        "-vf", f"subtitles={escaped_srt}:force_style='{style}'",
        "-c:v", "libx264",
        "-preset", "fast",
        "-crf", "23",
        "-c:a", "copy",
        output_path,
    ]

    logger.info("Burning captions from %s", srt_path)
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        raise RuntimeError(f"FFmpeg captions burn failed: {result.stderr}")

    logger.info("Captions burned output: %s", output_path)
    return output_path
