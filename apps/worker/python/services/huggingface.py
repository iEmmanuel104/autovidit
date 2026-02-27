"""HuggingFace Spaces integration via gradio_client for video generation."""
from __future__ import annotations

import shutil
from pathlib import Path

from gradio_client import Client

from python.utils.logger import get_logger
from python.utils.retry import retry_with_backoff

logger = get_logger("huggingface")

# Mapping of service_id to HuggingFace Space identifiers
SPACE_MAP: dict[str, str] = {
    "hf_wan": "wangfuyun/Wan-2.1-T2V",
    "hf_cogvideo": "THUDM/CogVideoX-5B-Space",
    "hf_ltx": "Lightricks/LTX-Video",
}

# Default generation parameters per space
SPACE_DEFAULTS: dict[str, dict] = {
    "hf_wan": {
        "fn_index": 0,
        "timeout": 600,
    },
    "hf_cogvideo": {
        "fn_index": 0,
        "timeout": 600,
    },
    "hf_ltx": {
        "fn_index": 0,
        "timeout": 600,
    },
}


@retry_with_backoff(max_retries=2, base_delay=30)
def generate_video(prompt: str, space_id: str, output_dir: str) -> str:
    """Generate a video clip using a HuggingFace Space.

    Args:
        prompt: Text prompt describing the video to generate.
        space_id: Service ID (hf_wan, hf_cogvideo, hf_ltx).
        output_dir: Directory to save the resulting video file.

    Returns:
        Path to the downloaded video file.
    """
    space_name = SPACE_MAP.get(space_id)
    if not space_name:
        raise ValueError(f"Unknown HF space ID: {space_id}")

    defaults = SPACE_DEFAULTS.get(space_id, {})
    timeout = defaults.get("timeout", 600)

    logger.info("Connecting to HF Space: %s", space_name)
    client = Client(space_name)

    logger.info("Submitting video generation job for prompt: %.80s...", prompt)

    if space_id == "hf_wan":
        result = client.predict(
            prompt,
            api_name="/generate",
        )
    elif space_id == "hf_cogvideo":
        result = client.predict(
            prompt,
            api_name="/generate",
        )
    elif space_id == "hf_ltx":
        result = client.predict(
            prompt,
            api_name="/generate",
        )
    else:
        result = client.predict(prompt)

    # result can be a file path or a dict with 'video' key
    if isinstance(result, dict):
        video_path = result.get("video") or result.get("path", "")
    elif isinstance(result, (list, tuple)):
        video_path = result[0] if result else ""
        if isinstance(video_path, dict):
            video_path = video_path.get("video") or video_path.get("path", "")
    else:
        video_path = str(result)

    if not video_path or not Path(video_path).exists():
        raise RuntimeError(f"HF Space {space_id} returned no valid video path: {result}")

    # Copy to output dir
    output_path = str(Path(output_dir) / f"{space_id}_output.mp4")
    shutil.copy2(video_path, output_path)

    logger.info("Video generated successfully: %s", output_path)
    return output_path
