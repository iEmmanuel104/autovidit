import type { JobType } from './job.js';
import type { VideoSettings, WorkflowType } from './video.js';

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
