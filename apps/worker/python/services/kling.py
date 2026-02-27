"""Kling AI API client for video generation."""
from __future__ import annotations

import time
from pathlib import Path

import httpx

from python.config import get_settings
from python.utils.logger import get_logger
from python.utils.retry import retry_with_backoff

logger = get_logger("kling")

BASE_URL = "https://api.klingai.com/v1"
POLL_INTERVAL = 10  # seconds
MAX_POLL_TIME = 600  # 10 minutes


@retry_with_backoff(max_retries=2, base_delay=30)
def generate_video(prompt: str, output_dir: str) -> str:
    """Generate a video clip using Kling AI.

    Args:
        prompt: Text prompt for video generation.
        output_dir: Directory to save the resulting video.

    Returns:
        Path to the downloaded video file.
    """
    settings = get_settings()
    headers = {
        "Authorization": f"Bearer {settings.KLING_API_KEY}",
        "Content-Type": "application/json",
    }

    logger.info("Submitting video generation to Kling AI")

    with httpx.Client(timeout=30) as client:
        # Submit generation request
        response = client.post(
            f"{BASE_URL}/videos/text2video",
            headers=headers,
            json={
                "prompt": prompt,
                "duration": "5",
                "aspect_ratio": "9:16",
            },
        )
        response.raise_for_status()
        task_data = response.json()
        task_id = task_data.get("data", {}).get("task_id")

        if not task_id:
            raise RuntimeError(f"Kling API did not return task_id: {task_data}")

        logger.info("Kling task submitted: %s", task_id)

        # Poll for completion
        elapsed = 0
        while elapsed < MAX_POLL_TIME:
            time.sleep(POLL_INTERVAL)
            elapsed += POLL_INTERVAL

            status_resp = client.get(
                f"{BASE_URL}/videos/{task_id}",
                headers=headers,
            )
            status_resp.raise_for_status()
            status_data = status_resp.json().get("data", {})
            status = status_data.get("status")

            logger.info("Kling task %s status: %s", task_id, status)

            if status == "completed":
                video_url = status_data.get("video_url")
                if not video_url:
                    raise RuntimeError("Kling returned completed but no video_url")

                # Download the video
                output_path = str(Path(output_dir) / "kling_output.mp4")
                dl_resp = client.get(video_url)
                dl_resp.raise_for_status()
                with open(output_path, "wb") as f:
                    f.write(dl_resp.content)

                logger.info("Kling video downloaded: %s", output_path)
                return output_path

            elif status == "failed":
                error = status_data.get("error", "Unknown error")
                raise RuntimeError(f"Kling generation failed: {error}")

        raise TimeoutError(f"Kling task {task_id} timed out after {MAX_POLL_TIME}s")
