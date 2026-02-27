"""Export final TikTok-optimized MP4."""
from __future__ import annotations

import subprocess

from python.config import get_settings
from python.utils.logger import get_logger

logger = get_logger("ffmpeg.export")


def export_tiktok(input_path: str, output_path: str) -> str:
    """Export a TikTok-optimized H.264 MP4.

    Settings: 1080x1920, 30fps, yuv420p, 4000k video, AAC 192k audio.

    Args:
        input_path: Input video file.
        output_path: Output video file path.

    Returns:
        Path to the exported video.
    """
    settings = get_settings()
    ffmpeg = settings.FFMPEG_PATH

    cmd = [
        ffmpeg, "-y",
        "-i", input_path,
        "-c:v", "libx264",
        "-preset", "medium",
        "-b:v", "4000k",
        "-maxrate", "4500k",
        "-bufsize", "8000k",
        "-vf", "scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:black,fps=30",
        "-pix_fmt", "yuv420p",
        "-c:a", "aac",
        "-b:a", "192k",
        "-ar", "44100",
        "-movflags", "+faststart",
        output_path,
    ]

    logger.info("Exporting TikTok-optimized MP4: %s", output_path)
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        raise RuntimeError(f"FFmpeg export failed: {result.stderr}")

    logger.info("TikTok export complete: %s", output_path)
    return output_path
