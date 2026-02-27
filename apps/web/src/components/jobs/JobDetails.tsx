import { RefreshCw, XCircle, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useApiMutation } from '@/hooks/useApi';
import { useQueryClient } from '@tanstack/react-query';
import { usePipelineJobs } from '@/hooks/useJobs';
import { cn } from '@/lib/utils';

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

interface JobDetailsProps {
  job: Job;
}

const stepIcons: Record<string, React.ReactNode> = {
  completed: <CheckCircle2 className="h-4 w-4 text-emerald-500" />,
  running: <Clock className="h-4 w-4 animate-pulse text-blue-500" />,
  failed: <AlertCircle className="h-4 w-4 text-red-500" />,
  pending: <Clock className="h-4 w-4 text-muted-foreground" />,
  cancelled: <XCircle className="h-4 w-4 text-gray-500" />,
};

export function JobDetails({ job }: JobDetailsProps) {
  const queryClient = useQueryClient();
  const { data: pipelineData } = usePipelineJobs(job.pipeline_id);
  const pipelineJobs = pipelineData?.data ?? [];

  const retryMutation = useApiMutation(
    `/jobs/${job.id}/retry`,
    'post',
    {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['jobs'] });
      },
    },
  );

  const cancelMutation = useApiMutation(
    `/jobs/${job.id}/cancel`,
    'post',
    {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['jobs'] });
      },
    },
  );

  return (
    <div className="border-b bg-muted/10 px-6 py-4">
      <div className="space-y-4">
        {/* Pipeline Steps */}
        {pipelineJobs.length > 0 && (
          <div>
            <h4 className="mb-2 text-sm font-medium">Pipeline Steps</h4>
            <div className="flex items-center gap-2">
              {pipelineJobs.map((pJob, index) => (
                <div key={pJob.id} className="flex items-center gap-2">
                  <div
                    className={cn(
                      'flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs',
                      pJob.id === job.id && 'ring-1 ring-primary',
                    )}
                  >
                    {stepIcons[pJob.status]}
                    <span>{pJob.job_type.replace(/_/g, ' ')}</span>
                  </div>
                  {index < pipelineJobs.length - 1 && (
                    <div className="h-px w-4 bg-border" />
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <Separator />

        {/* Job info */}
        <div className="grid grid-cols-2 gap-4 text-sm md:grid-cols-4">
          <div>
            <span className="text-muted-foreground">Job ID</span>
            <p className="font-mono text-xs">{job.id}</p>
          </div>
          <div>
            <span className="text-muted-foreground">Service</span>
            <p>{job.service_id}</p>
          </div>
          <div>
            <span className="text-muted-foreground">Attempts</span>
            <p>{job.attempts}</p>
          </div>
          <div>
            <span className="text-muted-foreground">Created</span>
            <p>{new Date(job.created_at).toLocaleString()}</p>
          </div>
        </div>

        {/* Error message */}
        {job.error_message && (
          <div className="rounded-md bg-destructive/10 p-3">
            <p className="text-sm text-destructive">{job.error_message}</p>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2">
          {job.status === 'failed' && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => retryMutation.mutate(undefined)}
              disabled={retryMutation.isPending}
            >
              <RefreshCw className="mr-2 h-3 w-3" />
              Retry
            </Button>
          )}
          {(job.status === 'pending' || job.status === 'running') && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => cancelMutation.mutate(undefined)}
              disabled={cancelMutation.isPending}
            >
              <XCircle className="mr-2 h-3 w-3" />
              Cancel
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
