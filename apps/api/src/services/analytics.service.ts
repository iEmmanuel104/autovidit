import { supabase } from '../config/supabase.js';
import { STORAGE_WARN_THRESHOLD } from '../config/constants.js';
import type { AnalyticsOverview, DashboardStats } from '../types/index.js';

export async function getOverview(): Promise<AnalyticsOverview> {
  // Fetch aggregated stats
  const [videosResult, analyticsResult, jobsResult, postsResult] = await Promise.all([
    supabase.from('videos').select('*', { count: 'exact' }),
    supabase.from('video_analytics').select('*'),
    supabase.from('jobs').select('*').in('status', ['active', 'queued', 'pending']),
    supabase.from('scheduled_posts').select('*').eq('status', 'pending').order('scheduled_at', { ascending: true }).limit(10),
  ]);

  if (videosResult.error) throw videosResult.error;
  if (analyticsResult.error) throw analyticsResult.error;
  if (jobsResult.error) throw jobsResult.error;
  if (postsResult.error) throw postsResult.error;

  const videos = videosResult.data ?? [];
  const analytics = analyticsResult.data ?? [];
  const activeJobs = jobsResult.data ?? [];
  const upcomingPosts = postsResult.data ?? [];

  const totalViews = analytics.reduce((sum, a) => sum + (a.views || 0), 0);
  const totalLikes = analytics.reduce((sum, a) => sum + (a.likes || 0), 0);
  const genTimes = analytics.filter((a) => a.generation_time_seconds > 0);
  const avgGenTime = genTimes.length > 0
    ? genTimes.reduce((sum, a) => sum + a.generation_time_seconds, 0) / genTimes.length
    : 0;

  // Count workflows
  const workflowCounts: Record<string, number> = {};
  for (const v of videos) {
    workflowCounts[v.workflow_type] = (workflowCounts[v.workflow_type] || 0) + 1;
  }
  const mostUsedWorkflow = Object.entries(workflowCounts)
    .sort(([, a], [, b]) => b - a)[0]?.[0] ?? 'none';

  // Check quota health
  const { data: quotaUsages } = await supabase.from('quota_usage').select('*, services(*)');
  let quotaHealth: 'healthy' | 'warning' | 'critical' = 'healthy';

  if (quotaUsages) {
    for (const qu of quotaUsages) {
      const service = (qu as any).services;
      if (!service) continue;
      if (service.daily_limit && qu.daily_used / service.daily_limit >= STORAGE_WARN_THRESHOLD) {
        quotaHealth = quotaHealth === 'critical' ? 'critical' : 'warning';
      }
      if (service.daily_limit && qu.daily_used >= service.daily_limit) {
        quotaHealth = 'critical';
      }
    }
  }

  const publishedCount = videos.filter((v) => v.status === 'published').length;

  const stats: DashboardStats = {
    total_videos: videos.length,
    published_count: publishedCount,
    total_views: totalViews,
    total_likes: totalLikes,
    avg_generation_time: Math.round(avgGenTime),
    most_used_workflow: mostUsedWorkflow,
    quota_health: quotaHealth,
  };

  // Recent videos (last 10)
  const recentVideos = [...videos]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 10);

  return {
    stats,
    recent_videos: recentVideos,
    active_jobs: activeJobs,
    upcoming_posts: upcomingPosts,
  };
}
