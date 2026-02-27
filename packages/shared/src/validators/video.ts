import { z } from 'zod';

const servicePreferencesSchema = z.object({
  llm: z.enum(['gemini', 'groq', 'auto']),
  tts: z.enum(['edge_tts', 'elevenlabs', 'auto']),
  image_gen: z.enum(['leonardo', 'ideogram', 'auto']),
  video_gen: z.enum(['hf_wan', 'hf_cogvideo', 'hf_ltx', 'kling', 'pika', 'auto']),
});

export const videoSettingsSchema = z.object({
  voice_id: z.string().min(1),
  voice_name: z.string().min(1),
  music_url: z.string().url().nullable().default(null),
  music_volume: z.number().min(0).max(1).default(0.15),
  style_preset: z.string().nullable().default(null),
  duration_target: z.number().positive(),
  services: servicePreferencesSchema,
});

export const createVideoSchema = z.object({
  title: z.string().min(1).max(200),
  workflow_type: z.enum(['text_to_video', 'talking_avatar', 'stylized_animated']),
  script: z.string().nullable().optional(),
  project_id: z.string().uuid().nullable().optional(),
  template_id: z.string().uuid().nullable().optional(),
  settings: videoSettingsSchema,
});

export const updateVideoSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  script: z.string().nullable().optional(),
  status: z
    .enum(['draft', 'generating', 'processing', 'ready', 'scheduled', 'uploading', 'published', 'failed'])
    .optional(),
  settings: videoSettingsSchema.partial().optional(),
  output_url: z.string().url().nullable().optional(),
  thumbnail_url: z.string().url().nullable().optional(),
  duration_seconds: z.number().positive().nullable().optional(),
  tiktok_post_id: z.string().nullable().optional(),
  error_message: z.string().nullable().optional(),
  retry_count: z.number().int().min(0).optional(),
});
