"""Image generation pipeline step."""
from __future__ import annotations

from python.quota.selector import select_service
from python.quota.tracker import consume_quota
from python.services import leonardo, ideogram
from python.utils.file_manager import create_temp_dir
from python.utils.logger import get_logger

logger = get_logger("pipeline.image")

SERVICE_HANDLERS = {
    "leonardo": leonardo.generate_image,
    "ideogram": ideogram.generate_image,
}


def run(job_id: str, params: dict) -> dict:
    """Generate images for video scenes.

    Args:
        job_id: The job ID.
        params: Job input_params containing visual_prompts, style, and service preferences.

    Returns:
        Dict with image_paths list and service_used.
    """
    visual_prompts = params.get("visual_prompts", [])
    style = params.get("style", None)
    preferred = params.get("preferred_image_gen", "auto")

    if not visual_prompts:
        # Try to get from scenes
        scenes = params.get("scenes", [])
        visual_prompts = [s.get("visual_prompt", "") for s in scenes if s.get("visual_prompt")]

    if not visual_prompts:
        raise ValueError("No visual prompts provided for image generation")

    temp_dir = create_temp_dir(job_id)
    service_id = select_service("image_generation", preferred=preferred)
    handler = SERVICE_HANDLERS.get(service_id)

    if not handler:
        raise ValueError(f"No handler for image service: {service_id}")

    logger.info("Using %s for image generation (%d prompts)", service_id, len(visual_prompts))

    image_paths: list[str] = []
    for i, prompt in enumerate(visual_prompts):
        consume_quota(service_id, job_id)

        # Create a sub-directory for each scene to avoid filename collisions
        scene_dir = temp_dir / f"scene_{i}"
        scene_dir.mkdir(exist_ok=True)

        if service_id == "leonardo":
            path = leonardo.generate_image(prompt, str(scene_dir), style=style)
        else:
            path = ideogram.generate_image(prompt, str(scene_dir))

        image_paths.append(path)
        logger.info("Generated image %d/%d: %s", i + 1, len(visual_prompts), path)

    return {
        "image_paths": image_paths,
        "service_used": service_id,
        "image_count": len(image_paths),
    }
