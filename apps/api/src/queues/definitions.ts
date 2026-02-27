import { Queue } from 'bullmq';
import { redis } from '../config/redis.js';

export const QUEUE_NAMES = {
  SCRIPT_GENERATION: 'script-generation',
  TTS_GENERATION: 'tts-generation',
  IMAGE_GENERATION: 'image-generation',
  VIDEO_GENERATION: 'video-generation',
  POST_PRODUCTION: 'post-production',
  TIKTOK_UPLOAD: 'tiktok-upload',
} as const;

const queueOpts = { connection: redis };

export const scriptGenerationQueue = new Queue(QUEUE_NAMES.SCRIPT_GENERATION, queueOpts);
export const ttsGenerationQueue = new Queue(QUEUE_NAMES.TTS_GENERATION, queueOpts);
export const imageGenerationQueue = new Queue(QUEUE_NAMES.IMAGE_GENERATION, queueOpts);
export const videoGenerationQueue = new Queue(QUEUE_NAMES.VIDEO_GENERATION, queueOpts);
export const postProductionQueue = new Queue(QUEUE_NAMES.POST_PRODUCTION, queueOpts);
export const tiktokUploadQueue = new Queue(QUEUE_NAMES.TIKTOK_UPLOAD, queueOpts);

export const QUEUE_MAP: Record<string, Queue> = {
  script_generation: scriptGenerationQueue,
  tts_generation: ttsGenerationQueue,
  image_generation: imageGenerationQueue,
  video_generation: videoGenerationQueue,
  post_production: postProductionQueue,
  tiktok_upload: tiktokUploadQueue,
};
