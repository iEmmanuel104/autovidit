// Re-export shared types (fallback inline definitions if shared package not built)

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

export type JobType =
  | 'script_generation'
  | 'tts_generation'
  | 'image_generation'
  | 'video_generation'
  | 'post_production'
  | 'tiktok_upload';

export type JobStatus =
  | 'pending'
  | 'queued'
  | 'active'
  | 'completed'
  | 'failed'
  | 'retrying';

export interface Job {
  id: string;
  video_id: string;
  type: JobType;
  status: JobStatus;
  pipeline_id: string;
  step_order: number;
  depends_on: string[];
  service_used: string | null;
  input_params: Record<string, unknown>;
  output_data: Record<string, unknown> | null;
  error_message: string | null;
  retry_count: number;
  bullmq_job_id: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
}

export interface PipelineStatus {
  pipeline_id: string;
  video_id: string;
  total_steps: number;
  completed_steps: number;
  current_step: number;
  current_job_type: JobType | null;
  status: 'running' | 'completed' | 'failed' | 'paused';
  started_at: string;
  completed_at: string | null;
  error_message: string | null;
}

export interface TemplateStep {
  order: number;
  type: JobType;
  config: Record<string, unknown>;
}

export interface Template {
  id: string;
  name: string;
  workflow_type: WorkflowType;
  steps: TemplateStep[];
  default_settings: Partial<VideoSettings>;
  is_system: boolean;
  created_at: string;
  updated_at: string;
}

export type ServiceCategory =
  | 'video_generation'
  | 'tts'
  | 'image_generation'
  | 'llm'
  | 'tiktok_api';

export interface Service {
  id: string;
  name: string;
  category: ServiceCategory;
  daily_limit: number | null;
  monthly_limit: number | null;
  one_time_limit: number | null;
  reset_period: 'daily' | 'monthly' | 'one_time' | null;
  quality_score: number;
  supports_watermark_free: boolean;
  is_active: boolean;
}

export interface QuotaUsage {
  service_id: string;
  daily_used: number;
  monthly_used: number;
  total_used: number;
  daily_reset_at: string;
  monthly_reset_at: string;
}

export interface QuotaSummary {
  service: Service;
  usage: QuotaUsage;
  daily_remaining: number | null;
  monthly_remaining: number | null;
  daily_percentage: number | null;
  monthly_percentage: number | null;
}

export interface TikTokAccount {
  id: string;
  tiktok_user_id: string;
  username: string;
  access_token: string;
  refresh_token: string;
  token_expires_at: string;
  uploads_today: number;
  created_at: string;
}

export interface ScheduledPost {
  id: string;
  video_id: string;
  tiktok_account_id: string;
  scheduled_at: string;
  status: 'pending' | 'uploading' | 'published' | 'failed';
  caption: string;
  hashtags: string[];
  visibility: 'public' | 'friends' | 'private';
  tiktok_post_id: string | null;
  created_at: string;
}

export interface VideoAnalytics {
  video_id: string;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  generation_time_seconds: number;
  services_used: string[];
  created_at: string;
}

export interface DashboardStats {
  total_videos: number;
  published_count: number;
  total_views: number;
  total_likes: number;
  avg_generation_time: number;
  most_used_workflow: string;
  quota_health: 'healthy' | 'warning' | 'critical';
}

export interface AnalyticsOverview {
  stats: DashboardStats;
  recent_videos: Video[];
  active_jobs: Job[];
  upcoming_posts: ScheduledPost[];
}

// API-specific types

export interface ApiResponse<T> {
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface ListFilters {
  page?: number;
  limit?: number;
  status?: string;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}
