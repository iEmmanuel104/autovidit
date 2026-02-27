"""Resize video to vertical TikTok format (1080x1920)."""
from __future__ import annotations

import subprocess

from python.config import get_settings
from python.utils.logger import get_logger

logger = get_logger("ffmpeg.resize")

TARGET_WIDTH = 1080
TARGET_HEIGHT = 1920


def resize_to_vertical(input_path: str, output_path: str) -> str:
    """Resize a video to 1080x1920 vertical format.

    Pads with black bars if the source aspect ratio doesn't match,
    or scales and crops to fill the frame.
    """
    settings = get_settings()
    ffmpeg = settings.FFMPEG_PATH

    # Scale to fit within 1080x1920 and pad remaining space with black
    cmd = [
        ffmpeg, "-y",
        "-i", input_path,
        "-vf", (
            f"scale={TARGET_WIDTH}:{TARGET_HEIGHT}:"
            f"force_original_aspect_ratio=decrease,"
            f"pad={TARGET_WIDTH}:{TARGET_HEIGHT}:(ow-iw)/2:(oh-ih)/2:black"
        ),
        "-c:v", "libx264",
        "-preset", "fast",
        "-crf", "23",
        "-c:a", "copy",
        output_path,
    ]

    logger.info("Resizing %s to %dx%d", input_path, TARGET_WIDTH, TARGET_HEIGHT)
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        raise RuntimeError(f"FFmpeg resize failed: {result.stderr}")

    logger.info("Resized output: %s", output_path)
    return output_path
