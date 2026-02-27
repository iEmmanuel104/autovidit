import { Eye, Heart, Clock } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useApiQuery } from '@/hooks/useApi';

interface VideoPerf {
  id: string;
  title: string;
  views: number;
  likes: number;
  workflow_type: string;
  generation_time_seconds: number;
  published_at: string;
}

export function VideoPerformance() {
  const { data, isLoading } = useApiQuery<{ data: VideoPerf[] }>(
    ['analytics-videos'],
    '/analytics/videos?sort=views:desc&limit=10',
  );

  const videos = data?.data ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Video Performance</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-12 animate-pulse rounded bg-muted" />
            ))}
          </div>
        ) : videos.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            No published videos yet.
          </p>
        ) : (
          <div className="rounded-md border">
            <div className="grid grid-cols-[1fr_auto_auto_auto_auto] gap-4 border-b bg-muted/50 px-4 py-2 text-xs font-medium text-muted-foreground">
              <span>Title</span>
              <span>Views</span>
              <span>Likes</span>
              <span>Workflow</span>
              <span>Gen Time</span>
            </div>
            {videos.map((video) => (
              <div
                key={video.id}
                className="grid grid-cols-[1fr_auto_auto_auto_auto] items-center gap-4 border-b px-4 py-3 text-sm last:border-0"
              >
                <span className="truncate font-medium">{video.title}</span>
                <span className="flex items-center gap-1 text-muted-foreground">
                  <Eye className="h-3 w-3" />
                  {video.views.toLocaleString()}
                </span>
                <span className="flex items-center gap-1 text-muted-foreground">
                  <Heart className="h-3 w-3" />
                  {video.likes.toLocaleString()}
                </span>
                <Badge variant="outline" className="text-xs">
                  {video.workflow_type}
                </Badge>
                <span className="flex items-center gap-1 text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  {Math.floor(video.generation_time_seconds / 60)}m
                </span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
