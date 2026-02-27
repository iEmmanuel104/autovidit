from __future__ import annotations

import os
from functools import lru_cache
from pydantic_settings import BaseSettings
from supabase import create_client, Client


class Settings(BaseSettings):
    # Supabase
    SUPABASE_URL: str
    SUPABASE_SERVICE_ROLE_KEY: str

    # AI / LLM
    GEMINI_API_KEY: str = ""
    GROQ_API_KEY: str = ""

    # Image generation
    LEONARDO_API_KEY: str = ""
    IDEOGRAM_API_KEY: str = ""

    # Video generation
    KLING_API_KEY: str = ""
    PIKA_API_KEY: str = ""

    # TTS
    ELEVENLABS_API_KEY: str = ""

    # TikTok
    TIKTOK_CLIENT_KEY: str = ""
    TIKTOK_CLIENT_SECRET: str = ""

    # Worker
    WORKER_TEMP_DIR: str = "/tmp/autovidit"
    FFMPEG_PATH: str = "ffmpeg"

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8", "extra": "ignore"}


@lru_cache()
def get_settings() -> Settings:
    return Settings()


def get_supabase() -> Client:
    settings = get_settings()
    return create_client(settings.SUPABASE_URL, settings.SUPABASE_SERVICE_ROLE_KEY)
