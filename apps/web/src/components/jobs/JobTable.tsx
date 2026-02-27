import { useState } from 'react';
import {
  Video,
  Mic,
  Image,
  MessageSquare,
  Upload,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { JobDetails } from './JobDetails';

interface Job {
  id: string;
  pipeline_id: string;
  job_type: string;
  status: string;
  service_id: string;
  error_message: string | null;
  attempts: number;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
}

interface JobTableProps {
  jobs: Job[];
  isLoading: boolean;
  statusFilter: string;
  onStatusFilterChange: (status: string) => void;
}

const jobTypeIcons: Record<string, React.ReactNode> = {
  script_generation: <MessageSquare className="h-4 w-4" />,
  tts: <Mic className="h-4 w-4" />,
  image_generation: <Image className="h-4 w-4" />,
  video_generation: <Video className="h-4 w-4" />,
  upload: <Upload className="h-4 w-4" />,
};

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20',
  running: 'bg-blue-500/10 text-blue-500 border-blue-500/20',
  completed: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
  failed: 'bg-red-500/10 text-red-500 border-red-500/20',
  cancelled: 'bg-gray-500/10 text-gray-500 border-gray-500/20',
};

function formatDuration(start: string | null, end: string | null): string {
  if (!start) return '-';
  const s = new Date(start).getTime();
  const e = end ? new Date(end).getTime() : Date.now();
  const diff = Math.floor((e - s) / 1000);
  if (diff < 60) return `${diff}s`;
  return `${Math.floor(diff / 60)}m ${diff % 60}s`;
}

export function JobTable({
  jobs,
  isLoading,
  statusFilter,
  onStatusFilterChange,
}: JobTableProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex items-center gap-4">
        <Select value={statusFilter} onValueChange={onStatusFilterChange}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Filter status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="running">Running</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="failed">Failed</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="rounded-md border">
        <div className="grid grid-cols-[auto_1fr_1fr_1fr_auto_auto] gap-4 border-b bg-muted/50 px-4 py-3 text-sm font-medium text-muted-foreground">
          <span>Type</span>
          <span>Job ID</span>
          <span>Service</span>
          <span>Status</span>
          <span>Duration</span>
          <span />
        </div>

        {isLoading ? (
          <div className="space-y-2 p-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-12 animate-pulse rounded bg-muted" />
            ))}
          </div>
        ) : jobs.length === 0 ? (
          <div className="py-8 text-center text-sm text-muted-foreground">
            No jobs found.
          </div>
        ) : (
          jobs.map((job) => (
            <div key={job.id}>
              <div
                className={cn(
                  'grid cursor-pointer grid-cols-[auto_1fr_1fr_1fr_auto_auto] items-center gap-4 border-b px-4 py-3 text-sm transition-colors hover:bg-muted/30',
                  expandedId === job.id && 'bg-muted/20',
                )}
                onClick={() =>
                  setExpandedId(expandedId === job.id ? null : job.id)
                }
              >
                <span className="text-muted-foreground">
                  {jobTypeIcons[job.job_type] ?? <Video className="h-4 w-4" />}
                </span>
                <span className="truncate font-mono text-xs">{job.id.slice(0, 8)}</span>
                <span className="truncate">{job.service_id}</span>
                <Badge
                  variant="outline"
                  className={cn('w-fit', statusColors[job.status])}
                >
                  {job.status}
                </Badge>
                <span className="text-muted-foreground">
                  {formatDuration(job.started_at, job.completed_at)}
                </span>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  {expandedId === job.id ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </Button>
              </div>
              {expandedId === job.id && (
                <JobDetails job={job} />
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
