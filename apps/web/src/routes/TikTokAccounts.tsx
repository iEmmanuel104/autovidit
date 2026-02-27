import { useState } from 'react';
import {
  Music2,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Upload,
  Calendar,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useApiQuery, useApiMutation } from '@/hooks/useApi';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from '@/hooks/use-toast';

interface TikTokAccount {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  uploads_today: number;
  daily_upload_limit: number;
  token_status: 'active' | 'expiring' | 'expired';
  token_expires_at: string;
  connected_at: string;
}

interface ScheduledPost {
  id: string;
  video_title: string;
  scheduled_at: string;
  status: string;
}

const tokenStatusConfig = {
  active: { label: 'Active', icon: CheckCircle2, color: 'text-emerald-500' },
  expiring: { label: 'Expiring Soon', icon: AlertCircle, color: 'text-yellow-500' },
  expired: { label: 'Expired', icon: AlertCircle, color: 'text-red-500' },
};

export default function TikTokAccounts() {
  const queryClient = useQueryClient();
  const [calendarMonth, setCalendarMonth] = useState(new Date());

  const { data: accountsData, isLoading } = useApiQuery<{ data: TikTokAccount[] }>(
    ['tiktok-accounts'],
    '/tiktok/accounts',
  );

  const { data: scheduleData } = useApiQuery<{ data: ScheduledPost[] }>(
    ['tiktok-schedule', calendarMonth.toISOString()],
    `/tiktok/schedule?month=${calendarMonth.getFullYear()}-${String(calendarMonth.getMonth() + 1).padStart(2, '0')}`,
  );

  const deleteMutation = useApiMutation<unknown, unknown>(
    '/tiktok/accounts',
    'delete',
    {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['tiktok-accounts'] });
        toast({ title: 'Account Removed' });
      },
    },
  );

  const accounts = accountsData?.data ?? [];
  const schedule = scheduleData?.data ?? [];

  const handleConnect = () => {
    window.location.href = '/api/tiktok/auth';
  };

  // Generate calendar days
  const year = calendarMonth.getFullYear();
  const month = calendarMonth.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const calendarDays = [];

  for (let i = 0; i < firstDay; i++) calendarDays.push(null);
  for (let d = 1; d <= daysInMonth; d++) calendarDays.push(d);

  const getPostsForDay = (day: number) =>
    schedule.filter((post) => {
      const postDate = new Date(post.scheduled_at);
      return postDate.getDate() === day && postDate.getMonth() === month;
    });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">TikTok Accounts</h2>
          <p className="text-sm text-muted-foreground">
            Manage connected TikTok accounts and view scheduled posts.
          </p>
        </div>
        <Button onClick={handleConnect}>
          <Plus className="mr-2 h-4 w-4" />
          Connect Account
        </Button>
      </div>

      {/* Account Cards */}
      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2].map((i) => (
            <div key={i} className="h-40 animate-pulse rounded-lg border bg-muted" />
          ))}
        </div>
      ) : accounts.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Music2 className="mb-3 h-10 w-10 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              No TikTok accounts connected. Click the button above to get started.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {accounts.map((account) => {
            const status = tokenStatusConfig[account.token_status];
            const StatusIcon = status.icon;
            return (
              <Card key={account.id}>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                        {account.avatar_url ? (
                          <img
                            src={account.avatar_url}
                            alt={account.username}
                            className="h-full w-full rounded-full object-cover"
                          />
                        ) : (
                          <Music2 className="h-6 w-6 text-muted-foreground" />
                        )}
                      </div>
                      <div>
                        <p className="font-semibold">{account.display_name}</p>
                        <p className="text-sm text-muted-foreground">
                          @{account.username}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-muted-foreground hover:text-destructive"
                      onClick={() =>
                        deleteMutation.mutate({ account_id: account.id })
                      }
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>

                  <Separator className="my-4" />

                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Uploads Today</span>
                      <p className="flex items-center gap-1 font-medium">
                        <Upload className="h-3 w-3" />
                        {account.uploads_today}/{account.daily_upload_limit}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Token Status</span>
                      <p className={`flex items-center gap-1 font-medium ${status.color}`}>
                        <StatusIcon className="h-3 w-3" />
                        {status.label}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Schedule Calendar */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg">Schedule Calendar</CardTitle>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() =>
                setCalendarMonth(
                  new Date(year, month - 1, 1),
                )
              }
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm font-medium">
              {calendarMonth.toLocaleDateString('en-US', {
                month: 'long',
                year: 'numeric',
              })}
            </span>
            <Button
              variant="ghost"
              size="icon"
              onClick={() =>
                setCalendarMonth(
                  new Date(year, month + 1, 1),
                )
              }
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-px">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
              <div
                key={day}
                className="py-2 text-center text-xs font-medium text-muted-foreground"
              >
                {day}
              </div>
            ))}
            {calendarDays.map((day, i) => {
              const posts = day ? getPostsForDay(day) : [];
              const isToday =
                day === new Date().getDate() &&
                month === new Date().getMonth() &&
                year === new Date().getFullYear();

              return (
                <div
                  key={i}
                  className={`min-h-[80px] border p-1 ${
                    day ? 'bg-card' : 'bg-background'
                  } ${isToday ? 'ring-1 ring-primary' : ''}`}
                >
                  {day && (
                    <>
                      <span
                        className={`text-xs ${isToday ? 'font-bold text-primary' : 'text-muted-foreground'}`}
                      >
                        {day}
                      </span>
                      {posts.map((post) => (
                        <div
                          key={post.id}
                          className="mt-1 truncate rounded bg-primary/10 px-1 py-0.5 text-[10px] text-primary"
                        >
                          <Calendar className="mr-0.5 inline h-2 w-2" />
                          {post.video_title}
                        </div>
                      ))}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
