# AutoVidit — API Keys & Services Setup Guide

This document explains how to obtain every API key and credential the project needs.

---

## Infrastructure (REQUIRED — project won't start without these)

### 1. Supabase (Database + Storage)

- **Env vars:** `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
- **Site:** https://supabase.com/dashboard
- **Steps:**
  1. Go to https://supabase.com → Sign up with GitHub
  2. Click **"New Project"** → pick a name + password + region
  3. Once created: **Settings → API** → copy Project URL and both keys (anon, service_role)
  4. Set `VITE_SUPABASE_URL` = `SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` = `SUPABASE_ANON_KEY`
- **Free tier:** 2 projects, 500 MB DB, 1 GB storage, auto-pauses after 7 days idle
- **Required:** YES — core database

### 2. Upstash Redis (Job Queue)

- **Env var:** `UPSTASH_REDIS_URL`
- **Site:** https://console.upstash.com
- **Steps:**
  1. Go to https://console.upstash.com → Sign up (GitHub/Google)
  2. Click **"Create Database"** → pick a name + region (closest to you)
  3. Copy the Redis REST URL (format: `rediss://default:xxxxx@region.upstash.io:6379`)
- **Free tier:** 10 databases, 256 MB, 500K commands/month
- **Required:** YES — BullMQ job queue
- **Alternative:** Use local Redis via `docker compose up -d` with URL `redis://localhost:6379`

---

## AI Services (OPTIONAL — system has fallbacks, get at least 1 per category)

### 3. Google Gemini (LLM — Primary)

- **Env var:** `GEMINI_API_KEY`
- **Site:** https://aistudio.google.com/app/apikey
- **Steps:**
  1. Go to https://aistudio.google.com → sign in with Google account
  2. Click **"Get API Key"** → **"Create API Key"** → select/create a Google Cloud project
  3. Copy the generated key
- **Free tier:** Gemini 1.5 Flash — 1,500 req/day, 1M tokens/min
- **Required:** Recommended (primary LLM for script generation, unlimited free)

### 4. Groq (LLM — Fallback)

- **Env var:** `GROQ_API_KEY`
- **Site:** https://console.groq.com/keys
- **Steps:**
  1. Go to https://console.groq.com → sign up (no credit card)
  2. Go to **"API Keys"** in sidebar → **"Create API Key"**
  3. Copy the key immediately (can't view again)
- **Free tier:** 14,400 req/day, 6,000 tokens/min on Llama models
- **Required:** Optional (fallback if Gemini is down)

### 5. Leonardo AI (Image Generation — Primary)

- **Env var:** `LEONARDO_API_KEY`
- **Site:** https://app.leonardo.ai
- **Steps:**
  1. Go to https://app.leonardo.ai → sign up (Google/Apple/Email)
  2. From left sidebar, click **"API Access"**
  3. Click **"Create New Key"** → copy it
- **Free tier:** 150 daily tokens on web platform. API access requires separate API credits ($5 free starter credit).
- **Required:** Optional (for image generation in Workflows B and C)

### 6. Ideogram (Image Generation — Fallback)

- **Env var:** `IDEOGRAM_API_KEY`
- **Site:** https://ideogram.ai/manage-api
- **Steps:**
  1. Go to https://ideogram.ai → sign up with Google
  2. Click profile menu → **"API Beta"** (under Settings)
  3. Accept the Developer API Agreement
  4. Add payment method (required even for free tier) → **"Create API key"**
- **Free tier:** 25 images/day on web; API requires payment method on file
- **Required:** Optional (fallback for Leonardo)

### 7. Kling AI (Video Generation)

- **Env var:** `KLING_API_KEY`
- **Site:** https://app.klingai.com/global/dev/api-key
- **Steps:**
  1. Go to https://klingai.com → sign up
  2. Navigate to **Developer → API Keys**
  3. Create a new key → copy it
- **Free tier:** New users get $1 in free credits (~6 video generations)
- **Required:** Optional (fallback video gen; HuggingFace Spaces are free)

### 8. Pika (Video Generation)

- **Env var:** `PIKA_API_KEY`
- **Site:** https://pika.art/api
- **Steps:**
  1. Go to https://pika.art → sign up with Google/Discord
  2. Apply for API access (or use fal.ai integration at https://fal.ai)
  3. If using fal.ai: sign up at fal.ai → generate API key → use Pika model endpoint
- **Free tier:** 150 credits on signup for web; API access may require paid plan or fal.ai
- **Required:** Optional (fallback video gen)

### 9. ElevenLabs (Premium TTS)

- **Env var:** `ELEVENLABS_API_KEY`
- **Site:** https://elevenlabs.io
- **Steps:**
  1. Go to https://elevenlabs.io → sign up (email or Google)
  2. Click profile icon → **"Profile + API Key"**
  3. Copy your API key (or create one under Developers → API Keys)
- **Free tier:** 10,000 characters/month (~10 minutes of audio)
- **Required:** Optional (edge-tts is the free unlimited primary TTS)

### 10. TikTok (Content Posting — for publishing)

- **Env vars:** `TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET`
- **Site:** https://developers.tiktok.com
- **Steps:**
  1. Go to https://developers.tiktok.com → log in with TikTok account
  2. Click **"Manage Apps"** → **"Create App"**
  3. Fill in app name, description, icon
  4. Add product: **"Content Posting API"** (under Login Kit + Content Posting)
  5. Set redirect URI to: `http://localhost:3001/api/tiktok/auth/callback`
  6. Submit for review (sandbox mode available while pending)
  7. Once approved: copy Client Key and Client Secret from app dashboard
- **Free tier:** Free API, 6 requests/minute rate limit
- **Required:** Only if you want to publish videos to TikTok
- **Note:** Requires app review approval from TikTok team

---

## Services That Need NO API Key

| Service | Description | Install |
|---------|-------------|---------|
| **edge-tts** | Microsoft Edge TTS, completely free, unlimited, no key needed | `pip install edge-tts` (Python package) |
| **HuggingFace Spaces** | Wan 2.1, CogVideoX, LTX Video, SadTalker — all free, no key needed | Uses `gradio_client` Python package |
| **FFmpeg** | Local binary for video processing | `sudo apt install ffmpeg` or `winget install ffmpeg` |

---

## Quick Start (.env)

Copy `.env.example` to `.env` and fill in at minimum:

```bash
# REQUIRED
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
UPSTASH_REDIS_URL=rediss://default:xxxxx@region.upstash.io:6379

# Frontend (must match Supabase values)
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key

# RECOMMENDED (at least one LLM)
GEMINI_API_KEY=your-gemini-key

# OPTIONAL (add as needed)
GROQ_API_KEY=
LEONARDO_API_KEY=
IDEOGRAM_API_KEY=
KLING_API_KEY=
PIKA_API_KEY=
ELEVENLABS_API_KEY=
TIKTOK_CLIENT_KEY=
TIKTOK_CLIENT_SECRET=
```
