"""TikTok Content Posting API client."""
from __future__ import annotations

import os
import time
from pathlib import Path

import httpx

from python.utils.logger import get_logger
from python.utils.retry import retry_with_backoff

logger = get_logger("tiktok")

BASE_URL = "https://open.tiktokapis.com/v2"
CHUNK_SIZE = 10 * 1024 * 1024  # 10 MB chunks


@retry_with_backoff(max_retries=2, base_delay=60)
def upload_video(
    video_path: str,
    caption: str,
    hashtags: list[str],
    access_token: str,
) -> str:
    """Upload a video to TikTok using the Content Posting API.

    Args:
        video_path: Path to the video file to upload.
        caption: Video caption text.
        hashtags: List of hashtag strings.
        access_token: OAuth access token for the TikTok account.

    Returns:
        TikTok post/publish ID.
    """
    file_size = os.path.getsize(video_path)
    full_caption = f"{caption} {' '.join(f'#{h.lstrip('#')}' for h in hashtags)}"

    headers = {
        "Authorization": f"Bearer {access_token}",
        "Content-Type": "application/json; charset=UTF-8",
    }

    logger.info("Initiating TikTok video upload (%.1f MB)", file_size / (1024 * 1024))

    with httpx.Client(timeout=60) as client:
        # Step 1: Initialize upload
        init_resp = client.post(
            f"{BASE_URL}/post/publish/video/init/",
            headers=headers,
            json={
                "post_info": {
                    "title": full_caption[:150],
                    "privacy_level": "PUBLIC_TO_EVERYONE",
                    "disable_duet": False,
                    "disable_comment": False,
                    "disable_stitch": False,
                },
                "source_info": {
                    "source": "FILE_UPLOAD",
                    "video_size": file_size,
                    "chunk_size": CHUNK_SIZE,
                    "total_chunk_count": _chunk_count(file_size),
                },
            },
        )
        init_resp.raise_for_status()
        init_data = init_resp.json().get("data", {})
        publish_id = init_data.get("publish_id")
        upload_url = init_data.get("upload_url")

        if not publish_id or not upload_url:
            raise RuntimeError(f"TikTok init failed: {init_resp.json()}")

        logger.info("TikTok upload initialized, publish_id: %s", publish_id)

        # Step 2: Upload chunks
        with open(video_path, "rb") as f:
            chunk_index = 0
            while True:
                chunk = f.read(CHUNK_SIZE)
                if not chunk:
                    break

                offset = chunk_index * CHUNK_SIZE
                end = offset + len(chunk) - 1

                upload_resp = client.put(
                    upload_url,
                    headers={
                        "Content-Range": f"bytes {offset}-{end}/{file_size}",
                        "Content-Type": "video/mp4",
                    },
                    content=chunk,
                )
                upload_resp.raise_for_status()
                logger.info("Uploaded chunk %d (%d bytes)", chunk_index, len(chunk))
                chunk_index += 1

        logger.info("All chunks uploaded, checking publish status")

        # Step 3: Poll for publish completion
        for _ in range(30):
            time.sleep(5)
            status_resp = client.post(
                f"{BASE_URL}/post/publish/status/fetch/",
                headers=headers,
                json={"publish_id": publish_id},
            )
            status_resp.raise_for_status()
            status_data = status_resp.json().get("data", {})
            status = status_data.get("status")

            logger.info("TikTok publish status: %s", status)

            if status == "PUBLISH_COMPLETE":
                post_id = status_data.get("publicaly_available_post_id", [publish_id])
                if isinstance(post_id, list):
                    post_id = post_id[0] if post_id else publish_id
                logger.info("TikTok video published: %s", post_id)
                return str(post_id)

            elif status in ("FAILED", "PUBLISH_FAILED"):
                error = status_data.get("fail_reason", "Unknown error")
                raise RuntimeError(f"TikTok publish failed: {error}")

        raise TimeoutError("TikTok publish timed out after 150s")


def _chunk_count(file_size: int) -> int:
    count = file_size // CHUNK_SIZE
    if file_size % CHUNK_SIZE:
        count += 1
    return count
