import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useApiQuery } from './useApi';
import { supabase } from '@/lib/supabase';

interface Job {
  id: string;
  pipeline_id: string;
  job_type: string;
  status: string;
  service_id: string;
  input_payload: Record<string, unknown>;
  output_payload: Record<string, unknown> | null;
  error_message: string | null;
  attempts: number;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
}

interface JobFilters {
  status?: string;
  type?: string;
  limit?: number;
  offset?: number;
}

function buildJobUrl(filters?: JobFilters) {
  const params = new URLSearchParams();
  if (filters?.status && filters.status !== 'all') params.set('status', filters.status);
  if (filters?.type) params.set('type', filters.type);
  if (filters?.limit) params.set('limit', String(filters.limit));
  if (filters?.offset) params.set('offset', String(filters.offset));
  const qs = params.toString();
  return `/jobs${qs ? `?${qs}` : ''}`;
}

export function useJobs(filters?: JobFilters) {
  const queryClient = useQueryClient();
  const queryKey = ['jobs', filters];

  const query = useApiQuery<{ data: Job[]; total: number }>(
    queryKey as string[],
    buildJobUrl(filters),
    { refetchInterval: 30000 },
  );

  useEffect(() => {
    const channel = supabase
      .channel('jobs-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'jobs' },
        () => {
          queryClient.invalidateQueries({ queryKey: ['jobs'] });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  return query;
}

export function usePipelineJobs(pipelineId: string | undefined) {
  const queryClient = useQueryClient();

  const query = useApiQuery<{ data: Job[] }>(
    ['pipeline-jobs', pipelineId ?? ''],
    `/pipelines/${pipelineId}/jobs`,
    { enabled: !!pipelineId },
  );

  useEffect(() => {
    if (!pipelineId) return;

    const channel = supabase
      .channel(`pipeline-${pipelineId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'jobs',
          filter: `pipeline_id=eq.${pipelineId}`,
        },
        () => {
          queryClient.invalidateQueries({
            queryKey: ['pipeline-jobs', pipelineId],
          });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [pipelineId, queryClient]);

  return query;
}
