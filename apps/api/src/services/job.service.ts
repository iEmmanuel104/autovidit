import { supabase } from '../config/supabase.js';
import type { Job, JobStatus, ListFilters } from '../types/index.js';

export async function list(filters: ListFilters & { type?: string } = {}) {
  const { page = 1, limit = 20, status, type, sort_by = 'created_at', sort_order = 'desc' } = filters;
  const offset = (page - 1) * limit;

  let query = supabase
    .from('jobs')
    .select('*', { count: 'exact' });

  if (status) {
    query = query.eq('status', status);
  }
  if (type) {
    query = query.eq('type', type);
  }

  const { data, error, count } = await query
    .order(sort_by, { ascending: sort_order === 'asc' })
    .range(offset, offset + limit - 1);

  if (error) throw error;

  return {
    data: data as Job[],
    total: count ?? 0,
    page,
    limit,
    total_pages: Math.ceil((count ?? 0) / limit),
  };
}

export async function getById(id: string) {
  const { data, error } = await supabase
    .from('jobs')
    .select('*')
    .eq('id', id)
    .single();

  if (error) throw error;
  return data as Job;
}

export async function getByPipeline(pipelineId: string) {
  const { data, error } = await supabase
    .from('jobs')
    .select('*')
    .eq('pipeline_id', pipelineId)
    .order('step_order', { ascending: true });

  if (error) throw error;
  return data as Job[];
}

export async function updateStatus(
  id: string,
  status: JobStatus,
  data?: { output_data?: Record<string, unknown>; error_message?: string; service_used?: string },
) {
  const updatePayload: Record<string, unknown> = { status };

  if (status === 'active') {
    updatePayload.started_at = new Date().toISOString();
  }
  if (status === 'completed' || status === 'failed') {
    updatePayload.completed_at = new Date().toISOString();
  }
  if (data?.output_data) {
    updatePayload.output_data = data.output_data;
  }
  if (data?.error_message) {
    updatePayload.error_message = data.error_message;
  }
  if (data?.service_used) {
    updatePayload.service_used = data.service_used;
  }

  const { data: updated, error } = await supabase
    .from('jobs')
    .update(updatePayload)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return updated as Job;
}
