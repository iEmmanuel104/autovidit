"""ElevenLabs TTS API client."""
from __future__ import annotations

from pathlib import Path

import httpx

from python.config import get_settings
from python.utils.logger import get_logger
from python.utils.retry import retry_with_backoff

logger = get_logger("elevenlabs")

BASE_URL = "https://api.elevenlabs.io/v1"


@retry_with_backoff(max_retries=2, base_delay=10)
def generate_speech(text: str, voice_id: str, output_dir: str) -> str:
    """Generate speech audio using ElevenLabs.

    Args:
        text: Text to synthesize.
        voice_id: ElevenLabs voice ID.
        output_dir: Directory to save the audio file.

    Returns:
        Path to the generated audio file.
    """
    settings = get_settings()
    headers = {
        "xi-api-key": settings.ELEVENLABS_API_KEY,
        "Content-Type": "application/json",
    }

    logger.info("Generating speech with ElevenLabs (voice: %s)", voice_id)

    with httpx.Client(timeout=60) as client:
        response = client.post(
            f"{BASE_URL}/text-to-speech/{voice_id}",
            headers=headers,
            json={
                "text": text,
                "model_id": "eleven_monolingual_v1",
                "voice_settings": {
                    "stability": 0.5,
                    "similarity_boost": 0.75,
                },
            },
        )
        response.raise_for_status()

        output_path = str(Path(output_dir) / "elevenlabs_speech.mp3")
        with open(output_path, "wb") as f:
            f.write(response.content)

        logger.info("ElevenLabs speech saved: %s", output_path)
        return output_path
