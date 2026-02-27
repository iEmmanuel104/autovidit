"""Google Gemini API client for script generation."""
from __future__ import annotations

import json

import google.generativeai as genai

from python.config import get_settings
from python.utils.logger import get_logger
from python.utils.retry import retry_with_backoff

logger = get_logger("gemini")

SCRIPT_PROMPT_TEMPLATE = """You are a TikTok video scriptwriter. Generate a script for a {duration_target}-second TikTok video.

Topic: {topic}
Style: {style}

Output a JSON object with this exact structure:
{{
  "title": "Catchy video title",
  "scenes": [
    {{
      "scene_number": 1,
      "narration": "What the narrator says for this scene",
      "visual_prompt": "Detailed image/video generation prompt describing what should be shown visually",
      "duration_seconds": 5
    }}
  ],
  "total_duration_seconds": {duration_target},
  "hashtags": ["relevant", "hashtags"]
}}

Rules:
- Each scene should be 3-6 seconds long
- The narration should be conversational and engaging for TikTok
- Visual prompts should be detailed enough for AI image/video generation
- Scenes should total approximately {duration_target} seconds
- Include 5-8 relevant hashtags

Return ONLY valid JSON, no markdown or extra text."""


@retry_with_backoff(max_retries=2, base_delay=5)
def generate_script(
    topic: str,
    style: str = "informative",
    duration_target: int = 30,
) -> dict:
    """Generate a TikTok video script using Gemini."""
    settings = get_settings()
    genai.configure(api_key=settings.GEMINI_API_KEY)

    model = genai.GenerativeModel("gemini-1.5-flash")
    prompt = SCRIPT_PROMPT_TEMPLATE.format(
        topic=topic,
        style=style,
        duration_target=duration_target,
    )

    logger.info("Generating script with Gemini for topic: %s", topic)
    response = model.generate_content(prompt)
    text = response.text.strip()

    # Strip markdown code fences if present
    if text.startswith("```"):
        lines = text.split("\n")
        lines = [l for l in lines if not l.strip().startswith("```")]
        text = "\n".join(lines)

    script = json.loads(text)
    logger.info("Generated script with %d scenes", len(script.get("scenes", [])))
    return script
