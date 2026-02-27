"""Ideogram API client for image generation."""
from __future__ import annotations

from pathlib import Path

import httpx

from python.config import get_settings
from python.utils.logger import get_logger
from python.utils.retry import retry_with_backoff

logger = get_logger("ideogram")

BASE_URL = "https://api.ideogram.ai"


@retry_with_backoff(max_retries=2, base_delay=10)
def generate_image(prompt: str, output_dir: str) -> str:
    """Generate an image using Ideogram.

    Args:
        prompt: Text prompt for image generation.
        output_dir: Directory to save the resulting image.

    Returns:
        Path to the downloaded image file.
    """
    settings = get_settings()
    headers = {
        "Api-Key": settings.IDEOGRAM_API_KEY,
        "Content-Type": "application/json",
    }

    logger.info("Submitting image generation to Ideogram")

    with httpx.Client(timeout=60) as client:
        response = client.post(
            f"{BASE_URL}/generate",
            headers=headers,
            json={
                "image_request": {
                    "prompt": prompt,
                    "model": "V_2",
                    "aspect_ratio": "ASPECT_9_16",
                    "magic_prompt_option": "AUTO",
                },
            },
        )
        response.raise_for_status()
        result = response.json()

        images = result.get("data", [])
        if not images:
            raise RuntimeError(f"Ideogram returned no images: {result}")

        image_url = images[0].get("url")
        if not image_url:
            raise RuntimeError("Ideogram image has no URL")

        output_path = str(Path(output_dir) / "ideogram_output.png")
        dl_resp = client.get(image_url)
        dl_resp.raise_for_status()
        with open(output_path, "wb") as f:
            f.write(dl_resp.content)

        logger.info("Ideogram image downloaded: %s", output_path)
        return output_path
