"""SadTalker via HuggingFace Space for talking avatar generation."""
from __future__ import annotations

import shutil
from pathlib import Path

from gradio_client import Client

from python.utils.logger import get_logger
from python.utils.retry import retry_with_backoff

logger = get_logger("sadtalker")

SPACE_ID = "vinthony/SadTalker"


@retry_with_backoff(max_retries=2, base_delay=30)
def animate_portrait(image_path: str, audio_path: str, output_dir: str) -> str:
    """Generate a talking head video using SadTalker.

    Args:
        image_path: Path to the portrait image.
        audio_path: Path to the audio file for lip sync.
        output_dir: Directory to save the output video.

    Returns:
        Path to the generated video file.
    """
    logger.info("Connecting to SadTalker HF Space")
    client = Client(SPACE_ID)

    logger.info("Submitting talking avatar job (image: %s, audio: %s)", image_path, audio_path)

    result = client.predict(
        image_path,
        audio_path,
        "crop",           # preprocess mode
        True,             # still mode (less head motion)
        True,             # use enhancer (GFPGAN)
        256,              # batch size
        "crop",           # face enhancement mode
        api_name="/generate",
    )

    # Result is typically a file path to the generated video
    if isinstance(result, dict):
        video_path = result.get("video", "")
    elif isinstance(result, (list, tuple)):
        video_path = result[0] if result else ""
        if isinstance(video_path, dict):
            video_path = video_path.get("video", "")
    else:
        video_path = str(result)

    if not video_path or not Path(video_path).exists():
        raise RuntimeError(f"SadTalker returned no valid video: {result}")

    output_path = str(Path(output_dir) / "sadtalker_output.mp4")
    shutil.copy2(video_path, output_path)

    logger.info("SadTalker video generated: %s", output_path)
    return output_path
