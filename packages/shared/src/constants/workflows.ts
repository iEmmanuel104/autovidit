import type { JobType } from '../types/job.js';
import type { WorkflowType } from '../types/video.js';

export interface WorkflowStepDef {
  order: number;
  type: JobType;
  description: string;
}

export const WORKFLOW_STEPS: Record<WorkflowType, WorkflowStepDef[]> = {
  text_to_video: [
    { order: 1, type: 'script_generation', description: 'Generate script from prompt using LLM' },
    { order: 2, type: 'tts_generation', description: 'Convert script to speech audio' },
    { order: 3, type: 'image_generation', description: 'Generate scene images from script' },
    { order: 4, type: 'video_generation', description: 'Animate images into video clips' },
    { order: 5, type: 'post_production', description: 'Combine clips with audio and transitions' },
    { order: 6, type: 'tiktok_upload', description: 'Upload final video to TikTok' },
  ],
  talking_avatar: [
    { order: 1, type: 'script_generation', description: 'Generate script from prompt using LLM' },
    { order: 2, type: 'tts_generation', description: 'Convert script to speech audio' },
    { order: 3, type: 'video_generation', description: 'Generate talking avatar video with lip sync' },
    { order: 4, type: 'post_production', description: 'Add branding, captions, and music' },
    { order: 5, type: 'tiktok_upload', description: 'Upload final video to TikTok' },
  ],
  stylized_animated: [
    { order: 1, type: 'script_generation', description: 'Generate script from prompt using LLM' },
    { order: 2, type: 'tts_generation', description: 'Convert script to speech audio' },
    { order: 3, type: 'image_generation', description: 'Generate stylized scene images' },
    { order: 4, type: 'video_generation', description: 'Create animated transitions between scenes' },
    { order: 5, type: 'post_production', description: 'Assemble with effects, music, and captions' },
    { order: 6, type: 'tiktok_upload', description: 'Upload final video to TikTok' },
  ],
};

export const WORKFLOW_LABELS: Record<WorkflowType, { name: string; description: string }> = {
  text_to_video: {
    name: 'Text to Video',
    description: 'Generate a full video from a text prompt with AI-generated images animated into clips',
  },
  talking_avatar: {
    name: 'Talking Avatar',
    description: 'Create a video with a lip-synced AI avatar delivering your script',
  },
  stylized_animated: {
    name: 'Stylized Animated',
    description: 'Produce a stylized animated video with smooth transitions between AI-generated scenes',
  },
};
