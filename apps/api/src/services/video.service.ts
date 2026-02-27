import { v4 as uuid } from 'uuid';
import { supabase } from '../config/supabase.js';
import { JOB_RETRY_LIMIT } from '../config/constants.js';
import { queueFirstJobs } from '../queues/pipeline.orchestrator.js';
import type { Video, CreateVideoInput, UpdateVideoInput, ListFilters, JobType } from '../types/index.js';

interface WorkflowStepDef {
  order: number;
  type: JobType;
}

const WORKFLOW_STEPS: Record<string, WorkflowStepDef[]> = {
  text_to_video: [
    { order: 1, type: 'script_generation' },
    { order: 2, type: 'tts_generation' },
    { order: 3, type: 'image_generation' },
    { order: 4, type: 'video_generation' },
    { order: 5, type: 'post_production' },
    { order: 6, type: 'tiktok_upload' },
  ],
  talking_avatar: [
    { order: 1, type: 'script_generation' },
    { order: 2, type: 'tts_generation' },
    { order: 3, type: 'video_generation' },
    { order: 4, type: 'post_production' },
    { order: 5, type: 'tiktok_upload' },
  ],
  stylized_animated: [
    { order: 1, type: 'script_generation' },
    { order: 2, type: 'tts_generation' },
    { order: 3, type: 'image_generation' },
    { order: 4, type: 'video_generation' },
    { order: 5, type: 'post_production' },
    { order: 6, type: 'tiktok_upload' },
  ],
};

export async function list(filters: ListFilters = {}) {
  const { page = 1, limit = 20, status, sort_by = 'created_at', sort_order = 'desc' } = filters;
  const offset = (page - 1) * limit;

  let query = supabase
    .from('videos')
    .select('*', { count: 'exact' });

  if (status) {
    query = query.eq('status', status);
  }

  const { data, error, count } = await query
    .order(sort_by, { ascending: sort_order === 'asc' })
    .range(offset, offset + limit - 1);

  if (error) throw error;

  return {
    data: data as Video[],
    total: count ?? 0,
    page,
    limit,
    total_pages: Math.ceil((count ?? 0) / limit),
  };
}

export async function getById(id: string) {
  const { data, error } = await supabase
    .from('videos')
    .select('*')
    .eq('id', id)
    .single();

  if (error) throw error;
  return data as Video;
}

export async function create(input: CreateVideoInput) {
  const { data, error } = await supabase
    .from('videos')
    .insert({
      title: input.title,
      workflow_type: input.workflow_type,
      script: input.script ?? null,
      project_id: input.project_id ?? null,
      template_id: input.template_id ?? null,
      settings: input.settings,
      status: 'draft',
    })
    .select()
    .single();

  if (error) throw error;
  return data as Video;
}

export async function update(id: string, input: UpdateVideoInput) {
  const { data, error } = await supabase
    .from('videos')
    .update(input)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data as Video;
}

export async function startGeneration(id: string) {
  const video = await getById(id);
  const pipelineId = uuid();
  const steps = WORKFLOW_STEPS[video.workflow_type];
  if (!steps) throw new Error(`Unknown workflow type: ${video.workflow_type}`);

  // Create job records for each step
  const jobRecords = steps.map((step, index) => {
    const dependsOn = index > 0 ? [steps[index - 1].type] : [];
    return {
      video_id: id,
      type: step.type,
      status: 'pending' as const,
      pipeline_id: pipelineId,
      step_order: step.order,
      depends_on: dependsOn,
      input_params: {},
      retry_count: 0,
    };
  });

  const { data: jobs, error } = await supabase
    .from('jobs')
    .insert(jobRecords)
    .select();

  if (error) throw error;

  // Update video status to generating
  await supabase
    .from('videos')
    .update({ status: 'generating' })
    .eq('id', id);

  // Queue the first job(s) - those with no dependencies
  await queueFirstJobs(pipelineId, jobs!);

  return { pipeline_id: pipelineId, jobs };
}

export async function retryFailed(id: string) {
  const video = await getById(id);
  if (video.status !== 'failed') {
    throw Object.assign(new Error('Video is not in failed state'), { statusCode: 400 });
  }

  if (video.retry_count >= JOB_RETRY_LIMIT) {
    throw Object.assign(new Error('Maximum retry limit reached'), { statusCode: 400 });
  }

  // Find the failed job for this video's most recent pipeline
  const { data: failedJobs, error } = await supabase
    .from('jobs')
    .select('*')
    .eq('video_id', id)
    .eq('status', 'failed')
    .order('step_order', { ascending: true })
    .limit(1);

  if (error) throw error;
  if (!failedJobs || failedJobs.length === 0) {
    throw Object.assign(new Error('No failed jobs found'), { statusCode: 404 });
  }

  const failedJob = failedJobs[0];

  // Reset the failed job and re-queue
  await supabase
    .from('jobs')
    .update({ status: 'pending', error_message: null, retry_count: failedJob.retry_count + 1 })
    .eq('id', failedJob.id);

  await supabase
    .from('videos')
    .update({ status: 'generating', retry_count: video.retry_count + 1 })
    .eq('id', id);

  await queueFirstJobs(failedJob.pipeline_id, [{ ...failedJob, status: 'pending' }]);

  return { message: 'Retry initiated', job_id: failedJob.id };
}
