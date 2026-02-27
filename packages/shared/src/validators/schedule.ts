import { z } from 'zod';

export const createScheduleSchema = z.object({
  video_id: z.string().uuid(),
  tiktok_account_id: z.string().uuid(),
  scheduled_at: z.string().datetime(),
  caption: z.string().max(2200).default(''),
  hashtags: z.array(z.string().max(100)).max(30).default([]),
  visibility: z.enum(['public', 'friends', 'private']).default('public'),
});

export const updateScheduleSchema = z.object({
  scheduled_at: z.string().datetime().optional(),
  caption: z.string().max(2200).optional(),
  hashtags: z.array(z.string().max(100)).max(30).optional(),
  visibility: z.enum(['public', 'friends', 'private']).optional(),
  status: z.enum(['pending', 'uploading', 'published', 'failed']).optional(),
  tiktok_post_id: z.string().nullable().optional(),
});
