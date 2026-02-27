"""Video generation pipeline step."""
from __future__ import annotations

from python.quota.selector import select_service
from python.quota.tracker import consume_quota
from python.services import huggingface, kling, pika, sadtalker
from python.utils.file_manager import create_temp_dir
from python.utils.logger import get_logger

logger = get_logger("pipeline.video")

HF_SERVICES = {"hf_wan", "hf_cogvideo", "hf_ltx"}


def run(job_id: str, params: dict) -> dict:
    """Generate video clips from prompts or perform talking avatar animation.

    Args:
        job_id: The job ID.
        params: Job input_params with visual_prompts (text-to-video) or
                image_path + audio_path (talking avatar).

    Returns:
        Dict with clip_paths, service_used, duration_seconds.
    """
    workflow_type = params.get("workflow_type", "text_to_video")
    preferred = params.get("preferred_video_gen", "auto")
    temp_dir = create_temp_dir(job_id)

    # Talking avatar workflow: use SadTalker
    if workflow_type == "talking_avatar":
        return _run_talking_avatar(job_id, params, str(temp_dir))

    # Text-to-video and stylized_animated: generate clips from prompts
    visual_prompts = params.get("visual_prompts", [])
    if not visual_prompts:
        scenes = params.get("scenes", [])
        visual_prompts = [s.get("visual_prompt", "") for s in scenes if s.get("visual_prompt")]

    if not visual_prompts:
        raise ValueError("No visual prompts for video generation")

    service_id = select_service("video_generation", preferred=preferred)
    logger.info("Using %s for video generation (%d clips)", service_id, len(visual_prompts))

    clip_paths: list[str] = []
    for i, prompt in enumerate(visual_prompts):
        consume_quota(service_id, job_id)

        clip_dir = str(temp_dir / f"clip_{i}")
        from pathlib import Path
        Path(clip_dir).mkdir(exist_ok=True)

        if service_id in HF_SERVICES:
            path = huggingface.generate_video(prompt, service_id, clip_dir)
        elif service_id == "kling":
            path = kling.generate_video(prompt, clip_dir)
        elif service_id == "pika":
            path = pika.generate_video(prompt, clip_dir)
        else:
            raise ValueError(f"Unknown video service: {service_id}")

        clip_paths.append(path)
        logger.info("Generated clip %d/%d: %s", i + 1, len(visual_prompts), path)

    return {
        "clip_paths": clip_paths,
        "service_used": service_id,
        "clip_count": len(clip_paths),
    }


def _run_talking_avatar(job_id: str, params: dict, temp_dir: str) -> dict:
    """Generate a talking avatar video using SadTalker."""
    image_path = params.get("image_path", "")
    audio_path = params.get("audio_path", "")

    if not image_path or not audio_path:
        raise ValueError("Talking avatar requires image_path and audio_path")

    logger.info("Generating talking avatar video")
    video_path = sadtalker.animate_portrait(image_path, audio_path, temp_dir)

    return {
        "clip_paths": [video_path],
        "service_used": "sadtalker",
        "clip_count": 1,
    }
