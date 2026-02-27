"""Temp directory management and Supabase Storage uploads."""
from __future__ import annotations

import os
import shutil
from pathlib import Path

from python.config import get_settings, get_supabase


def create_temp_dir(job_id: str) -> Path:
    settings = get_settings()
    temp_dir = Path(settings.WORKER_TEMP_DIR) / job_id
    temp_dir.mkdir(parents=True, exist_ok=True)
    return temp_dir


def cleanup_temp(job_id: str) -> None:
    settings = get_settings()
    temp_dir = Path(settings.WORKER_TEMP_DIR) / job_id
    if temp_dir.exists():
        shutil.rmtree(temp_dir, ignore_errors=True)


def upload_to_storage(local_path: str, bucket: str, remote_path: str) -> str:
    supabase = get_supabase()
    with open(local_path, "rb") as f:
        data = f.read()

    supabase.storage.from_(bucket).upload(
        remote_path,
        data,
        file_options={"content-type": _guess_content_type(local_path)},
    )

    public_url = supabase.storage.from_(bucket).get_public_url(remote_path)
    return public_url


def _guess_content_type(path: str) -> str:
    ext = os.path.splitext(path)[1].lower()
    mapping = {
        ".mp4": "video/mp4",
        ".mp3": "audio/mpeg",
        ".wav": "audio/wav",
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".srt": "text/plain",
        ".webp": "image/webp",
    }
    return mapping.get(ext, "application/octet-stream")
