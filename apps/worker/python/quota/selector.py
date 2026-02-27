"""Service selector with quota-aware fallback."""
from __future__ import annotations

from python.config import get_supabase
from python.quota.tracker import check_quota, get_remaining
from python.utils.logger import get_logger
from python.utils.retry import QuotaExhaustedError

logger = get_logger("selector")

# Maps category to ordered list of service IDs
CATEGORY_SERVICES: dict[str, list[str]] = {
    "llm": ["gemini", "groq"],
    "tts": ["edge_tts", "elevenlabs"],
    "image_generation": ["leonardo", "ideogram"],
    "video_generation": ["hf_wan", "hf_cogvideo", "hf_ltx", "kling", "pika"],
}


def select_service(category: str, preferred: str | None = None) -> str:
    """Select the best available service for a category.

    Logic: if preferred is set and has quota, use it. Otherwise sort
    candidates by remaining_quota > watermark_free > quality_score and
    return the best one with quota.
    """
    candidates = CATEGORY_SERVICES.get(category, [])
    if not candidates:
        raise QuotaExhaustedError(f"No services configured for category: {category}")

    # If preferred is specified and has quota, use it directly
    if preferred and preferred != "auto" and preferred in candidates:
        if check_quota(preferred):
            logger.info("Using preferred service: %s", preferred)
            return preferred
        logger.warning("Preferred service %s has no quota, selecting fallback", preferred)

    # Score and sort candidates
    supabase = get_supabase()
    scored: list[tuple[str, float]] = []

    for svc_id in candidates:
        if not check_quota(svc_id):
            continue

        # Fetch service metadata for scoring
        svc_result = supabase.table("services").select("*").eq("id", svc_id).single().execute()
        svc = svc_result.data
        if not svc or not svc.get("is_active", True):
            continue

        remaining = get_remaining(svc_id)
        remaining_score = remaining if remaining is not None else 9999
        watermark_free = 1.0 if svc.get("supports_watermark_free") else 0.0
        quality = svc.get("quality_score", 5)

        # Composite score: prioritize quota availability, then watermark-free, then quality
        score = remaining_score * 100 + watermark_free * 50 + quality * 10
        scored.append((svc_id, score))

    if not scored:
        raise QuotaExhaustedError(
            f"All services for category '{category}' are exhausted or inactive"
        )

    scored.sort(key=lambda x: x[1], reverse=True)
    chosen = scored[0][0]
    logger.info("Selected service %s for category %s", chosen, category)
    return chosen
