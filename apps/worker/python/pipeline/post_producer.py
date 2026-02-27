"""Post-production pipeline step: assembles the final TikTok video."""
from __future__ import annotations

from pathlib import Path

from python.config import get_supabase
from python.ffmpeg.resize import resize_to_vertical
from python.ffmpeg.concat import concat_clips
from python.ffmpeg.audio_mix import mix_audio
from python.ffmpeg.captions import burn_captions
from python.ffmpeg.effects import add_fade
from python.ffmpeg.export import export_tiktok
from python.utils.file_manager import create_temp_dir, upload_to_storage
from python.utils.logger import get_logger

logger = get_logger("pipeline.post_production")


def run(job_id: str, params: dict) -> dict:
    """Assemble the final TikTok video from clips, audio, and captions.

    Pipeline:
        1. Resize all clips to 1080x1920
        2. Concatenate clips with crossfade
        3. Add voiceover audio
        4. Mix background music at 15%
        5. Burn SRT captions
        6. Add fade in/out effects
        7. Export TikTok-optimized H.264 MP4
        8. Upload to Supabase Storage

    Args:
        job_id: The job ID.
        params: Job input_params with clip_paths, audio_path, subtitle_path,
                music_url, video_id.

    Returns:
        Dict with output_url and duration_seconds.
    """
    clip_paths: list[str] = params.get("clip_paths", [])
    audio_path: str = params.get("audio_path", "")
    subtitle_path: str = params.get("subtitle_path", "")
    music_path: str | None = params.get("music_path")
    video_id: str = params.get("video_id", "")
    crossfade: float = params.get("crossfade", 0.5)
    music_volume: float = params.get("music_volume", 0.15)

    if not clip_paths:
        raise ValueError("No clip paths provided for post-production")

    temp_dir = create_temp_dir(job_id)
    pp_dir = temp_dir / "post_production"
    pp_dir.mkdir(exist_ok=True)

    # Step 1: Resize all clips
    logger.info("Step 1: Resizing %d clips to vertical format", len(clip_paths))
    resized_paths: list[str] = []
    for i, clip in enumerate(clip_paths):
        resized = str(pp_dir / f"resized_{i}.mp4")
        resize_to_vertical(clip, resized)
        resized_paths.append(resized)

    # Step 2: Concatenate clips
    logger.info("Step 2: Concatenating clips with %.1fs crossfade", crossfade)
    concatenated = str(pp_dir / "concatenated.mp4")
    concat_clips(resized_paths, concatenated, crossfade=crossfade)

    # Step 3 & 4: Mix audio (voiceover + optional music)
    current = concatenated
    if audio_path:
        logger.info("Step 3-4: Mixing audio")
        with_audio = str(pp_dir / "with_audio.mp4")
        mix_audio(current, audio_path, music_path, with_audio, music_volume=music_volume)
        current = with_audio

    # Step 5: Burn captions
    if subtitle_path:
        logger.info("Step 5: Burning captions")
        with_captions = str(pp_dir / "with_captions.mp4")
        burn_captions(current, subtitle_path, with_captions)
        current = with_captions

    # Step 6: Add fade effects
    logger.info("Step 6: Adding fade effects")
    with_fade = str(pp_dir / "with_fade.mp4")
    add_fade(current, with_fade, fade_in=1.0, fade_out=1.0)
    current = with_fade

    # Step 7: Export TikTok-optimized MP4
    logger.info("Step 7: Exporting TikTok-optimized MP4")
    final_path = str(pp_dir / "final.mp4")
    export_tiktok(current, final_path)

    # Step 8: Upload to Supabase Storage
    logger.info("Step 8: Uploading to Supabase Storage")
    remote_path = f"videos/{video_id}/{job_id}_final.mp4"
    output_url = upload_to_storage(final_path, "videos", remote_path)

    # Get duration from ffprobe
    import subprocess
    from python.config import get_settings
    settings = get_settings()
    ffprobe = settings.FFMPEG_PATH.replace("ffmpeg", "ffprobe")
    probe_result = subprocess.run(
        [ffprobe, "-v", "quiet", "-show_entries", "format=duration",
         "-of", "default=noprint_wrappers=1:nokey=1", final_path],
        capture_output=True, text=True,
    )
    duration = float(probe_result.stdout.strip()) if probe_result.returncode == 0 else 0.0

    logger.info("Post-production complete: %s (%.1fs)", output_url, duration)

    return {
        "output_url": output_url,
        "duration_seconds": duration,
    }
