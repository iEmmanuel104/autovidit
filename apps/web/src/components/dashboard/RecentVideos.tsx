import { Video, Clock } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useApiQuery } from '@/hooks/useApi';

interface RecentVideo {
  id: string;
  title: string;
  status: string;
  workflow_type: string;
  thumbnail_url: string | null;
  created_at: string;
}

const statusVariant: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  completed: 'default',
  published: 'default',
  processing: 'secondary',
  pending: 'outline',
  failed: 'destructive',
};

export function RecentVideos() {
  const { data, isLoading } = useApiQuery<{ data: RecentVideo[] }>(
    ['recent-videos'],
    '/videos?limit=8&sort=created_at:desc',
  );

  const videos = data?.data ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Recent Videos</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="space-y-2">
                <div className="aspect-video animate-pulse rounded-md bg-muted" />
                <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
              </div>
            ))}
          </div>
        ) : videos.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
            <Video className="mb-2 h-10 w-10" />
            <p className="text-sm">No videos yet. Create your first video!</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {videos.map((video) => (
              <div key={video.id} className="group space-y-2">
                <div className="relative aspect-video overflow-hidden rounded-md bg-muted">
                  {video.thumbnail_url ? (
                    <img
                      src={video.thumbnail_url}
                      alt={video.title}
                      className="h-full w-full object-cover transition-transform group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <Video className="h-8 w-8 text-muted-foreground" />
                    </div>
                  )}
                  <Badge
                    variant={statusVariant[video.status] ?? 'outline'}
                    className="absolute right-2 top-2 text-[10px]"
                  >
                    {video.status}
                  </Badge>
                </div>
                <div>
                  <p className="truncate text-sm font-medium">{video.title}</p>
                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    {new Date(video.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
