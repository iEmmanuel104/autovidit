export type WorkflowType = 'text_to_video' | 'talking_avatar' | 'stylized_animated';

export type VideoStatus =
  | 'draft'
  | 'generating'
  | 'processing'
  | 'ready'
  | 'scheduled'
  | 'uploading'
  | 'published'
  | 'failed';

export interface ServicePreferences {
  llm: 'gemini' | 'groq' | 'auto';
  tts: 'edge_tts' | 'elevenlabs' | 'auto';
  image_gen: 'leonardo' | 'ideogram' | 'auto';
  video_gen: 'hf_wan' | 'hf_cogvideo' | 'hf_ltx' | 'kling' | 'pika' | 'auto';
}

export interface VideoSettings {
  voice_id: string;
  voice_name: string;
  music_url: string | null;
  music_volume: number;
  style_preset: string | null;
  duration_target: number;
  services: ServicePreferences;
}

export interface Video {
  id: string;
  project_id: string | null;
  template_id: string | null;
  title: string;
  script: string | null;
  status: VideoStatus;
  workflow_type: WorkflowType;
  settings: VideoSettings;
  output_url: string | null;
  thumbnail_url: string | null;
  duration_seconds: number | null;
  tiktok_post_id: string | null;
  error_message: string | null;
  retry_count: number;
  created_at: string;
  updated_at: string;
}

export interface CreateVideoInput {
  title: string;
  workflow_type: WorkflowType;
  script?: string | null;
  project_id?: string | null;
  template_id?: string | null;
  settings: VideoSettings;
}

export interface UpdateVideoInput {
  title?: string;
  script?: string | null;
  status?: VideoStatus;
  settings?: Partial<VideoSettings>;
  output_url?: string | null;
  thumbnail_url?: string | null;
  duration_seconds?: number | null;
  tiktok_post_id?: string | null;
  error_message?: string | null;
  retry_count?: number;
}
