"""Mix voiceover and background music onto a video."""
from __future__ import annotations

import subprocess

from python.config import get_settings
from python.utils.logger import get_logger

logger = get_logger("ffmpeg.audio_mix")


def mix_audio(
    video_path: str,
    voice_path: str,
    music_path: str | None,
    output_path: str,
    music_volume: float = 0.15,
) -> str:
    """Mix voiceover audio (and optional background music) onto a video.

    Args:
        video_path: Input video file.
        voice_path: Voiceover audio file.
        music_path: Optional background music file.
        output_path: Output video file path.
        music_volume: Volume level for background music (0.0 to 1.0).

    Returns:
        Path to the output video.
    """
    settings = get_settings()
    ffmpeg = settings.FFMPEG_PATH

    if music_path:
        # Mix voice at full volume + music at reduced volume
        cmd = [
            ffmpeg, "-y",
            "-i", video_path,
            "-i", voice_path,
            "-i", music_path,
            "-filter_complex",
            (
                f"[1:a]volume=1.0[voice];"
                f"[2:a]volume={music_volume}[music];"
                f"[voice][music]amix=inputs=2:duration=first:dropout_transition=2[outa]"
            ),
            "-map", "0:v",
            "-map", "[outa]",
            "-c:v", "copy",
            "-c:a", "aac",
            "-b:a", "192k",
            "-shortest",
            output_path,
        ]
    else:
        # Just add voiceover, no music
        cmd = [
            ffmpeg, "-y",
            "-i", video_path,
            "-i", voice_path,
            "-map", "0:v",
            "-map", "1:a",
            "-c:v", "copy",
            "-c:a", "aac",
            "-b:a", "192k",
            "-shortest",
            output_path,
        ]

    logger.info("Mixing audio (voice + %s)", "music" if music_path else "no music")
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        raise RuntimeError(f"FFmpeg audio mix failed: {result.stderr}")

    logger.info("Audio mixed output: %s", output_path)
    return output_path
