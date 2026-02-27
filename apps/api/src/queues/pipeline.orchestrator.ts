import { supabase } from '../config/supabase.js';
import { QUEUE_MAP } from './definitions.js';
import type { Job, JobType } from '../types/index.js';

export async function queueFirstJobs(pipelineId: string, jobs: any[]) {
  // Find jobs with no dependencies (first steps)
  const firstJobs = jobs.filter(
    (j) => !j.depends_on || j.depends_on.length === 0,
  );

  for (const job of firstJobs) {
    await addJobToQueue(job);
  }
}

export async function onJobCompleted(completedJobId: string) {
  // Get the completed job
  const { data: completedJob, error: jobErr } = await supabase
    .from('jobs')
    .select('*')
    .eq('id', completedJobId)
    .single();

  if (jobErr) throw jobErr;

  const pipelineId = completedJob.pipeline_id;

  // Get all jobs in this pipeline
  const { data: allJobs, error: pipeErr } = await supabase
    .from('jobs')
    .select('*')
    .eq('pipeline_id', pipelineId)
    .order('step_order', { ascending: true });

  if (pipeErr) throw pipeErr;

  const completedTypes = new Set(
    allJobs!
      .filter((j) => j.status === 'completed')
      .map((j) => j.type),
  );

  // Find dependent jobs that can now run
  const pendingJobs = allJobs!.filter((j) => j.status === 'pending');

  for (const job of pendingJobs) {
    const deps: string[] = job.depends_on || [];
    const allDepsCompleted = deps.every((dep: string) => completedTypes.has(dep));

    if (allDepsCompleted) {
      await addJobToQueue(job);
    }
  }

  // Check if all jobs are completed
  const allCompleted = allJobs!.every(
    (j) => j.status === 'completed' || j.id === completedJobId,
  );

  if (allCompleted) {
    // Update video status to ready
    await supabase
      .from('videos')
      .update({ status: 'ready' })
      .eq('id', completedJob.video_id);
  }
}

export async function onJobFailed(failedJobId: string, errorMessage: string) {
  const { data: failedJob, error } = await supabase
    .from('jobs')
    .select('*')
    .eq('id', failedJobId)
    .single();

  if (error) throw error;

  // Update video status to failed
  await supabase
    .from('videos')
    .update({
      status: 'failed',
      error_message: `Job ${failedJob.type} failed: ${errorMessage}`,
    })
    .eq('id', failedJob.video_id);
}

async function addJobToQueue(job: any) {
  const queue = QUEUE_MAP[job.type as JobType];
  if (!queue) {
    console.error(`No queue found for job type: ${job.type}`);
    return;
  }

  const bullmqJob = await queue.add(job.type, {
    jobId: job.id,
    videoId: job.video_id,
    pipelineId: job.pipeline_id,
    type: job.type,
    inputParams: job.input_params,
  });

  // Update job status to queued and store BullMQ job ID
  await supabase
    .from('jobs')
    .update({ status: 'queued', bullmq_job_id: bullmqJob.id })
    .eq('id', job.id);
}
