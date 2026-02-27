"""TTS generation pipeline step using edge-tts (primary) or ElevenLabs (fallback)."""
from __future__ import annotations

import asyncio
import re
import subprocess
from pathlib import Path

import edge_tts

from python.config import get_settings
from python.quota.selector import select_service
from python.quota.tracker import consume_quota
from python.services import elevenlabs
from python.utils.file_manager import create_temp_dir
from python.utils.logger import get_logger

logger = get_logger("pipeline.tts")


def run(job_id: str, params: dict) -> dict:
    """Generate speech audio and SRT subtitles from script text.

    Args:
        job_id: The job ID.
        params: Job input_params containing text, voice_id, and service preferences.

    Returns:
        Dict with audio_path, subtitle_path, duration_seconds.
    """
    text = params.get("text", "")
    voice_id = params.get("voice_id", "en-US-ChristopherNeural")
    preferred = params.get("preferred_tts", "auto")

    if not text:
        # Try to extract narration from script scenes
        scenes = params.get("scenes", [])
        text = " ".join(s.get("narration", "") for s in scenes)

    if not text:
        raise ValueError("No text provided for TTS generation")

    temp_dir = create_temp_dir(job_id)
    service_id = select_service("tts", preferred=preferred)

    logger.info("Using %s for TTS", service_id)

    if service_id == "edge_tts":
        audio_path, subtitle_path, duration = _generate_edge_tts(
            text, voice_id, str(temp_dir)
        )
    elif service_id == "elevenlabs":
        consume_quota(service_id, job_id, units=len(text))
        audio_path = elevenlabs.generate_speech(text, voice_id, str(temp_dir))
        subtitle_path = _generate_srt_from_text(text, str(temp_dir))
        duration = _get_audio_duration(audio_path)
    else:
        raise ValueError(f"Unknown TTS service: {service_id}")

    return {
        "audio_path": audio_path,
        "subtitle_path": subtitle_path,
        "duration_seconds": duration,
        "service_used": service_id,
    }


def _generate_edge_tts(text: str, voice: str, output_dir: str) -> tuple[str, str, float]:
    """Generate audio and SRT using edge-tts."""
    audio_path = str(Path(output_dir) / "speech.mp3")
    srt_path = str(Path(output_dir) / "speech.srt")

    async def _run():
        communicate = edge_tts.Communicate(text, voice)
        submaker = edge_tts.SubMaker()

        with open(audio_path, "wb") as audio_file:
            async for chunk in communicate.stream():
                if chunk["type"] == "audio":
                    audio_file.write(chunk["data"])
                elif chunk["type"] == "WordBoundary":
                    submaker.create_sub(
                        (chunk["offset"], chunk["duration"]),
                        chunk["text"],
                    )

        srt_content = submaker.generate_subs()
        with open(srt_path, "w", encoding="utf-8") as f:
            f.write(srt_content)

    asyncio.run(_run())

    duration = _get_audio_duration(audio_path)
    logger.info("edge-tts generated: audio=%s, srt=%s, duration=%.1fs", audio_path, srt_path, duration)
    return audio_path, srt_path, duration


def _generate_srt_from_text(text: str, output_dir: str) -> str:
    """Generate a simple SRT file by splitting text into timed chunks."""
    srt_path = str(Path(output_dir) / "speech.srt")
    words = text.split()
    words_per_chunk = 8
    seconds_per_chunk = 3.0

    lines: list[str] = []
    idx = 1
    for i in range(0, len(words), words_per_chunk):
        chunk_words = words[i:i + words_per_chunk]
        start_time = (i // words_per_chunk) * seconds_per_chunk
        end_time = start_time + seconds_per_chunk

        start_str = _format_srt_time(start_time)
        end_str = _format_srt_time(end_time)

        lines.append(str(idx))
        lines.append(f"{start_str} --> {end_str}")
        lines.append(" ".join(chunk_words))
        lines.append("")
        idx += 1

    with open(srt_path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))

    return srt_path


def _format_srt_time(seconds: float) -> str:
    h = int(seconds // 3600)
    m = int((seconds % 3600) // 60)
    s = int(seconds % 60)
    ms = int((seconds - int(seconds)) * 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def _get_audio_duration(audio_path: str) -> float:
    """Get audio duration using ffprobe."""
    settings = get_settings()
    ffprobe = settings.FFMPEG_PATH.replace("ffmpeg", "ffprobe")
    cmd = [
        ffprobe, "-v", "quiet",
        "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1",
        audio_path,
    ]
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        logger.warning("ffprobe failed, estimating duration from text length")
        return 30.0  # fallback estimate
    return float(result.stdout.strip())
