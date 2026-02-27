"""Job orchestrator: routes job_type to the correct pipeline handler."""
from __future__ import annotations

from python.config import get_supabase
from python.pipeline import (
    script_generator,
    tts_generator,
    image_generator,
    video_generator,
    post_producer,
)
from python.services import tiktok_upload
from python.utils.logger import get_logger

logger = get_logger("orchestrator")


def run_job(job_type: str, job_id: str, job: dict) -> dict:
    """Route a job to the appropriate pipeline handler.

    Args:
        job_type: The type of job (e.g. script_generation, tts_generation).
        job_id: The job ID.
        job: Full job record from the database.

    Returns:
        Output data dict from the handler.
    """
    params = job.get("input_params", {})

    # Inject video_id into params for post-production
    params.setdefault("video_id", job.get("video_id", ""))

    # Enrich params with output_data from dependent jobs
    params = _enrich_params(job, params)

    handler = _get_handler(job_type)
    if not handler:
        raise ValueError(f"Unknown job type: {job_type}")

    logger.info("Routing job %s to handler for %s", job_id, job_type)
    return handler(job_id, params)


def _get_handler(job_type: str):
    """Map job_type to its pipeline handler function."""
    handlers = {
        "script_generation": script_generator.run,
        "tts_generation": tts_generator.run,
        "image_generation": image_generator.run,
        "video_generation": video_generator.run,
        "post_production": post_producer.run,
        "tiktok_upload": _handle_tiktok_upload,
    }
    return handlers.get(job_type)


def _handle_tiktok_upload(job_id: str, params: dict) -> dict:
    """Handle TikTok upload job type."""
    video_path = params.get("video_path") or params.get("output_url", "")
    caption = params.get("caption", "")
    hashtags = params.get("hashtags", [])
    access_token = params.get("access_token", "")

    if not video_path:
        raise ValueError("No video path for TikTok upload")
    if not access_token:
        raise ValueError("No access token for TikTok upload")

    post_id = tiktok_upload.upload_video(
        video_path=video_path,
        caption=caption,
        hashtags=hashtags,
        access_token=access_token,
    )

    return {
        "tiktok_post_id": post_id,
    }


def _enrich_params(job: dict, params: dict) -> dict:
    """Pull output data from completed dependency jobs into params.

    This allows each pipeline step to access outputs from previous steps.
    """
    depends_on = job.get("depends_on", [])
    if not depends_on:
        return params

    supabase = get_supabase()

    for dep_id in depends_on:
        dep_result = supabase.table("jobs").select("type, output_data").eq("id", dep_id).single().execute()
        dep = dep_result.data
        if not dep or not dep.get("output_data"):
            continue

        dep_output = dep["output_data"]
        dep_type = dep.get("type", "")

        # Merge specific outputs based on the dependency type
        if dep_type == "script_generation":
            script = dep_output.get("script", {})
            params.setdefault("text", " ".join(
                s.get("narration", "") for s in script.get("scenes", [])
            ))
            params.setdefault("scenes", script.get("scenes", []))
            params.setdefault("visual_prompts", [
                s.get("visual_prompt", "") for s in script.get("scenes", [])
            ])
            params.setdefault("hashtags", script.get("hashtags", []))
            params.setdefault("caption", script.get("title", ""))

        elif dep_type == "tts_generation":
            params.setdefault("audio_path", dep_output.get("audio_path", ""))
            params.setdefault("subtitle_path", dep_output.get("subtitle_path", ""))
            params.setdefault("duration_seconds", dep_output.get("duration_seconds", 0))

        elif dep_type == "image_generation":
            params.setdefault("image_paths", dep_output.get("image_paths", []))

        elif dep_type == "video_generation":
            params.setdefault("clip_paths", dep_output.get("clip_paths", []))

        elif dep_type == "post_production":
            params.setdefault("output_url", dep_output.get("output_url", ""))
            params.setdefault("video_path", dep_output.get("output_url", ""))

    return params
