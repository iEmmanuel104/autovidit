import { Video, Upload, Eye, Activity } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { StatsCards } from '@/components/dashboard/StatsCards';
import { QuotaOverview } from '@/components/dashboard/QuotaOverview';
import { RecentVideos } from '@/components/dashboard/RecentVideos';
import { useApiQuery } from '@/hooks/useApi';

interface DashboardStats {
  totalVideos: number;
  published: number;
  totalViews: number;
  activeJobs: number;
}

interface ActivePipeline {
  id: string;
  title: string;
  workflow_type: string;
  status: string;
  current_step: string;
  progress: number;
  created_at: string;
}

export default function Dashboard() {
  const { data: statsData } = useApiQuery<{ data: DashboardStats }>(
    ['dashboard-stats'],
    '/dashboard/stats',
  );

  const { data: pipelinesData } = useApiQuery<{ data: ActivePipeline[] }>(
    ['active-pipelines'],
    '/pipelines?status=active',
  );

  const stats = statsData?.data;
  const activePipelines = pipelinesData?.data ?? [];

  const statsCards = [
    {
      icon: Video,
      label: 'Total Videos',
      value: stats?.totalVideos ?? 0,
      change: { value: 12, label: 'from last week' },
    },
    {
      icon: Upload,
      label: 'Published',
      value: stats?.published ?? 0,
      change: { value: 8, label: 'from last week' },
    },
    {
      icon: Eye,
      label: 'Total Views',
      value: stats?.totalViews?.toLocaleString() ?? '0',
      change: { value: 24, label: 'from last week' },
    },
    {
      icon: Activity,
      label: 'Active Jobs',
      value: stats?.activeJobs ?? 0,
    },
  ];

  return (
    <div className="space-y-6">
      <StatsCards stats={statsCards} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <RecentVideos />
        </div>
        <QuotaOverview />
      </div>

      {/* Active Pipelines */}
      {activePipelines.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Active Pipelines</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {activePipelines.map((pipeline) => (
                <div
                  key={pipeline.id}
                  className="flex items-center justify-between rounded-lg border p-4"
                >
                  <div className="space-y-1">
                    <p className="font-medium">{pipeline.title}</p>
                    <p className="text-xs text-muted-foreground">
                      Step: {pipeline.current_step.replace(/_/g, ' ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant="outline">{pipeline.workflow_type}</Badge>
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-24 overflow-hidden rounded-full bg-secondary">
                        <div
                          className="h-full bg-primary transition-all"
                          style={{ width: `${pipeline.progress}%` }}
                        />
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {pipeline.progress}%
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
