import { Eye, Heart, Share2, Video } from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatsCards } from '@/components/dashboard/StatsCards';
import { EngagementChart } from '@/components/analytics/EngagementChart';
import { VideoPerformance } from '@/components/analytics/VideoPerformance';
import { useApiQuery } from '@/hooks/useApi';

interface AnalyticsOverview {
  totalViews: number;
  totalLikes: number;
  totalShares: number;
  totalVideos: number;
  viewsChange: number;
  likesChange: number;
  sharesChange: number;
}

interface WorkflowDistribution {
  name: string;
  value: number;
}

const PIE_COLORS = ['#00d4aa', '#f59e0b', '#8b5cf6', '#ef4444'];

export default function Analytics() {
  const { data: overviewData } = useApiQuery<{ data: AnalyticsOverview }>(
    ['analytics-overview'],
    '/analytics/overview',
  );

  const { data: distributionData } = useApiQuery<{ data: WorkflowDistribution[] }>(
    ['analytics-distribution'],
    '/analytics/workflow-distribution',
  );

  const overview = overviewData?.data;
  const distribution = distributionData?.data ?? [];

  const statsCards = [
    {
      icon: Eye,
      label: 'Total Views',
      value: overview?.totalViews?.toLocaleString() ?? '0',
      change: { value: overview?.viewsChange ?? 0, label: 'from last period' },
    },
    {
      icon: Heart,
      label: 'Total Likes',
      value: overview?.totalLikes?.toLocaleString() ?? '0',
      change: { value: overview?.likesChange ?? 0, label: 'from last period' },
    },
    {
      icon: Share2,
      label: 'Total Shares',
      value: overview?.totalShares?.toLocaleString() ?? '0',
      change: { value: overview?.sharesChange ?? 0, label: 'from last period' },
    },
    {
      icon: Video,
      label: 'Total Videos',
      value: overview?.totalVideos ?? 0,
    },
  ];

  return (
    <div className="space-y-6">
      <StatsCards stats={statsCards} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <EngagementChart />
        </div>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Workflow Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {distribution.length === 0 ? (
              <div className="flex h-[250px] items-center justify-center text-sm text-muted-foreground">
                No data available.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={distribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {distribution.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={PIE_COLORS[index % PIE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(222.2 84% 4.9%)',
                      border: '1px solid hsl(217.2 32.6% 17.5%)',
                      borderRadius: '8px',
                      fontSize: 12,
                    }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <VideoPerformance />
    </div>
  );
}
