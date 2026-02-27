"""Script generation pipeline step."""
from __future__ import annotations

from python.quota.selector import select_service
from python.quota.tracker import consume_quota
from python.services import gemini, groq_client
from python.utils.logger import get_logger

logger = get_logger("pipeline.script")

SERVICE_HANDLERS = {
    "gemini": gemini.generate_script,
    "groq": groq_client.generate_script,
}


def run(job_id: str, params: dict) -> dict:
    """Generate a TikTok script from a topic/prompt.

    Args:
        job_id: The job ID.
        params: Job input_params containing topic, style, duration_target, and service preferences.

    Returns:
        Dict with script data (scenes, title, hashtags).
    """
    topic = params.get("topic") or params.get("prompt", "")
    style = params.get("style", "informative")
    duration_target = params.get("duration_target", 30)
    preferred = params.get("preferred_llm", "auto")

    service_id = select_service("llm", preferred=preferred)
    handler = SERVICE_HANDLERS.get(service_id)
    if not handler:
        raise ValueError(f"No handler for LLM service: {service_id}")

    logger.info("Using %s for script generation", service_id)
    consume_quota(service_id, job_id)

    script = handler(topic=topic, style=style, duration_target=duration_target)

    return {
        "script": script,
        "service_used": service_id,
        "scene_count": len(script.get("scenes", [])),
    }
