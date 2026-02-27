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
