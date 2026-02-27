"""Concatenate video clips with optional crossfade transitions."""
from __future__ import annotations

import subprocess
import tempfile
from pathlib import Path

from python.config import get_settings
from python.utils.logger import get_logger

logger = get_logger("ffmpeg.concat")


def concat_clips(
    clip_paths: list[str],
    output_path: str,
    crossfade: float = 0.5,
) -> str:
    """Concatenate video clips with crossfade transitions.

    Args:
        clip_paths: List of video file paths to concatenate.
        output_path: Path for the output video.
        crossfade: Duration of crossfade transition in seconds.

    Returns:
        Path to the concatenated video.
    """
    settings = get_settings()
    ffmpeg = settings.FFMPEG_PATH

    if len(clip_paths) == 0:
        raise ValueError("No clips to concatenate")

    if len(clip_paths) == 1:
        # Just copy the single clip
        cmd = [ffmpeg, "-y", "-i", clip_paths[0], "-c", "copy", output_path]
        result = subprocess.run(cmd, capture_output=True, text=True)
        if result.returncode != 0:
            raise RuntimeError(f"FFmpeg copy failed: {result.stderr}")
        return output_path

    if crossfade <= 0 or len(clip_paths) > 10:
        # Simple concat without crossfade (faster, works for many clips)
        return _concat_demuxer(clip_paths, output_path, ffmpeg)

    # Build xfade filter chain for crossfade transitions
    return _concat_xfade(clip_paths, output_path, crossfade, ffmpeg)


def _concat_demuxer(clip_paths: list[str], output_path: str, ffmpeg: str) -> str:
    """Concatenate using the concat demuxer (no transitions)."""
    with tempfile.NamedTemporaryFile(mode="w", suffix=".txt", delete=False) as f:
        for path in clip_paths:
            f.write(f"file '{path}'\n")
        list_path = f.name

    cmd = [
        ffmpeg, "-y",
        "-f", "concat",
        "-safe", "0",
        "-i", list_path,
        "-c:v", "libx264",
        "-preset", "fast",
        "-crf", "23",
        "-c:a", "aac",
        output_path,
    ]

    logger.info("Concatenating %d clips (demuxer)", len(clip_paths))
    result = subprocess.run(cmd, capture_output=True, text=True)
    Path(list_path).unlink(missing_ok=True)

    if result.returncode != 0:
        raise RuntimeError(f"FFmpeg concat failed: {result.stderr}")

    return output_path


def _concat_xfade(
    clip_paths: list[str],
    output_path: str,
    crossfade: float,
    ffmpeg: str,
) -> str:
    """Concatenate using xfade filter for crossfade transitions."""
    # Get durations of each clip
    durations = [_get_duration(p, ffmpeg) for p in clip_paths]

    inputs: list[str] = []
    for path in clip_paths:
        inputs.extend(["-i", path])

    # Build xfade filter chain
    n = len(clip_paths)
    filter_parts: list[str] = []
    offsets: list[float] = []

    # Calculate offsets for each transition
    cumulative = 0.0
    for i in range(n - 1):
        offset = cumulative + durations[i] - crossfade
        offsets.append(offset)
        cumulative = offset

    # Build filter graph
    if n == 2:
        filter_parts.append(
            f"[0:v][1:v]xfade=transition=fade:duration={crossfade}:offset={offsets[0]}[outv]"
        )
        last_label = "[outv]"
    else:
        # Chain xfade filters
        prev_label = "[0:v]"
        for i in range(n - 1):
            out_label = "[outv]" if i == n - 2 else f"[v{i}]"
            next_input = f"[{i + 1}:v]"
            filter_parts.append(
                f"{prev_label}{next_input}xfade=transition=fade:duration={crossfade}:offset={offsets[i]}{out_label}"
            )
            prev_label = out_label
        last_label = "[outv]"

    filter_complex = ";".join(filter_parts)

    cmd = [
        ffmpeg, "-y",
        *inputs,
        "-filter_complex", filter_complex,
        "-map", last_label,
        "-c:v", "libx264",
        "-preset", "fast",
        "-crf", "23",
        output_path,
    ]

    logger.info("Concatenating %d clips with %.1fs crossfade", n, crossfade)
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        raise RuntimeError(f"FFmpeg xfade concat failed: {result.stderr}")

    return output_path


def _get_duration(video_path: str, ffmpeg: str = "ffmpeg") -> float:
    """Get the duration of a video file in seconds."""
    ffprobe = ffmpeg.replace("ffmpeg", "ffprobe") if "ffmpeg" in ffmpeg else "ffprobe"
    cmd = [
        ffprobe, "-v", "quiet",
        "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1",
        video_path,
    ]
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        raise RuntimeError(f"ffprobe failed for {video_path}: {result.stderr}")
    return float(result.stdout.strip())
