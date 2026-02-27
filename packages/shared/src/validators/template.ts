import { z } from 'zod';
import { videoSettingsSchema } from './video.js';

const templateStepSchema = z.object({
  order: z.number().int().positive(),
  type: z.enum([
    'script_generation',
    'tts_generation',
    'image_generation',
    'video_generation',
    'post_production',
    'tiktok_upload',
  ]),
  config: z.record(z.unknown()),
});

export const createTemplateSchema = z.object({
  name: z.string().min(1).max(100),
  workflow_type: z.enum(['text_to_video', 'talking_avatar', 'stylized_animated']),
  steps: z.array(templateStepSchema).min(1),
  default_settings: videoSettingsSchema.partial().optional(),
  is_system: z.boolean().default(false),
});

export const updateTemplateSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  steps: z.array(templateStepSchema).min(1).optional(),
  default_settings: videoSettingsSchema.partial().optional(),
  is_system: z.boolean().optional(),
});
