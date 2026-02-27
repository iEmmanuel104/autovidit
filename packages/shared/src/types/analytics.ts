import type { Video } from './video.js';
import type { Job } from './job.js';
import type { ScheduledPost } from './tiktok.js';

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
