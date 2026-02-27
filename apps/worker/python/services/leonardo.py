"""Leonardo AI API client for image generation."""
from __future__ import annotations

import time
from pathlib import Path

import httpx

from python.config import get_settings
from python.utils.logger import get_logger
from python.utils.retry import retry_with_backoff

logger = get_logger("leonardo")

BASE_URL = "https://cloud.leonardo.ai/api/rest/v1"
POLL_INTERVAL = 5
MAX_POLL_TIME = 120


@retry_with_backoff(max_retries=2, base_delay=10)
def generate_image(prompt: str, output_dir: str, style: str | None = None) -> str:
    """Generate an image using Leonardo AI.

    Args:
        prompt: Text prompt for image generation.
        output_dir: Directory to save the resulting image.
        style: Optional style preset.

    Returns:
        Path to the downloaded image file.
    """
    settings = get_settings()
    headers = {
        "Authorization": f"Bearer {settings.LEONARDO_API_KEY}",
        "Content-Type": "application/json",
    }

    payload: dict = {
        "prompt": prompt,
        "width": 768,
        "height": 1360,
        "num_images": 1,
        "modelId": "6bef9f1b-29cb-40c7-b9df-32b51c1f67d3",  # Leonardo Creative
    }
    if style:
        payload["presetStyle"] = style

    logger.info("Submitting image generation to Leonardo AI")

    with httpx.Client(timeout=30) as client:
        response = client.post(
            f"{BASE_URL}/generations",
            headers=headers,
            json=payload,
        )
        response.raise_for_status()
        gen_data = response.json()
        gen_id = gen_data.get("sdGenerationJob", {}).get("generationId")

        if not gen_id:
            raise RuntimeError(f"Leonardo API did not return generationId: {gen_data}")

        logger.info("Leonardo generation submitted: %s", gen_id)

        # Poll for completion
        elapsed = 0
        while elapsed < MAX_POLL_TIME:
            time.sleep(POLL_INTERVAL)
            elapsed += POLL_INTERVAL

            status_resp = client.get(
                f"{BASE_URL}/generations/{gen_id}",
                headers=headers,
            )
            status_resp.raise_for_status()
            gen_result = status_resp.json().get("generations_by_pk", {})
            status = gen_result.get("status")

            logger.info("Leonardo generation %s status: %s", gen_id, status)

            if status == "COMPLETE":
                images = gen_result.get("generated_images", [])
                if not images:
                    raise RuntimeError("Leonardo returned COMPLETE but no images")

                image_url = images[0].get("url")
                if not image_url:
                    raise RuntimeError("Leonardo image has no URL")

                output_path = str(Path(output_dir) / "leonardo_output.png")
                dl_resp = client.get(image_url)
                dl_resp.raise_for_status()
                with open(output_path, "wb") as f:
                    f.write(dl_resp.content)

                logger.info("Leonardo image downloaded: %s", output_path)
                return output_path

            elif status == "FAILED":
                raise RuntimeError("Leonardo image generation failed")

        raise TimeoutError(f"Leonardo generation {gen_id} timed out after {MAX_POLL_TIME}s")
