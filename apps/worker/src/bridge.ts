import 'dotenv/config';
import { Worker, Job } from 'bullmq';
import { createClient } from '@supabase/supabase-js';
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WORKER_ROOT = path.resolve(__dirname, '..');
const PROJECT_ROOT = path.resolve(WORKER_ROOT, '..', '..');

const SUPABASE_URL = process.env.SUPABASE_URL!;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const REDIS_URL = process.env.UPSTASH_REDIS_URL!;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

const JOB_TIMEOUT_MS = 10 * 60 * 1000; // 10 minutes

interface QueueConfig {
  name: string;
  concurrency: number;
}

const QUEUES: QueueConfig[] = [
  { name: 'script-generation', concurrency: 3 },
  { name: 'tts-generation', concurrency: 3 },
  { name: 'image-generation', concurrency: 2 },
  { name: 'video-generation', concurrency: 1 },
  { name: 'post-production', concurrency: 2 },
  { name: 'tiktok-upload', concurrency: 1 },
];

function queueNameToJobType(queueName: string): string {
  return queueName.replace(/-/g, '_');
}

function parseRedisUrl(url: string) {
  const parsed = new URL(url);
  return {
    host: parsed.hostname,
    port: parseInt(parsed.port || '6379', 10),
    password: parsed.password || undefined,
    username: parsed.username !== 'default' ? parsed.username : undefined,
    tls: parsed.protocol === 'rediss:' ? {} : undefined,
    maxRetriesPerRequest: null as null,
  };
}

function runPythonJob(jobType: string, jobId: string): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const proc = spawn('python3', ['-m', 'python.main', jobType, jobId], {
      cwd: WORKER_ROOT,
      env: { ...process.env },
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';

    proc.stdout.on('data', (data: Buffer) => {
      const text = data.toString();
      stdout += text;
      process.stdout.write(`[${jobType}:${jobId}] ${text}`);
    });

    proc.stderr.on('data', (data: Buffer) => {
      const text = data.toString();
      stderr += text;
      process.stderr.write(`[${jobType}:${jobId}] ${text}`);
    });

    const timeout = setTimeout(() => {
      proc.kill('SIGKILL');
      reject(new Error(`Job ${jobType}:${jobId} timed out after ${JOB_TIMEOUT_MS / 1000}s`));
    }, JOB_TIMEOUT_MS);

    proc.on('close', (code) => {
      clearTimeout(timeout);
      if (code === 0) {
        resolve({ stdout, stderr });
      } else {
        reject(new Error(`Job ${jobType}:${jobId} exited with code ${code}\n${stderr}`));
      }
    });

    proc.on('error', (err) => {
      clearTimeout(timeout);
      reject(new Error(`Failed to spawn Python process: ${err.message}`));
    });
  });
}

async function updateJobStatus(
  jobId: string,
  status: string,
  errorMessage?: string,
) {
  const update: Record<string, unknown> = { status };
  if (status === 'active') {
    update.started_at = new Date().toISOString();
  }
  if (status === 'completed') {
    update.completed_at = new Date().toISOString();
  }
  if (status === 'failed' && errorMessage) {
    update.error_message = errorMessage;
  }

  const { error } = await supabase
    .from('jobs')
    .update(update)
    .eq('id', jobId);

  if (error) {
    console.error(`Failed to update job ${jobId} status to ${status}:`, error.message);
  }
}

function createWorkers() {
  const connection = parseRedisUrl(REDIS_URL);
  const workers: Worker[] = [];

  for (const queue of QUEUES) {
    const worker = new Worker(
      queue.name,
      async (job: Job) => {
        const jobType = queueNameToJobType(queue.name);
        const jobId = job.data?.job_id as string;

        if (!jobId) {
          throw new Error('job_id missing from job data');
        }

        console.log(`[${queue.name}] Processing job ${jobId} (BullMQ: ${job.id})`);

        try {
          const { stdout } = await runPythonJob(jobType, jobId);
          console.log(`[${queue.name}] Job ${jobId} completed successfully`);
          return { success: true, job_id: jobId, output: stdout.slice(-500) };
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          console.error(`[${queue.name}] Job ${jobId} failed:`, message);
          await updateJobStatus(jobId, 'failed', message);
          throw err;
        }
      },
      {
        connection,
        concurrency: queue.concurrency,
        removeOnComplete: { count: 100 },
        removeOnFail: { count: 200 },
      },
    );

    worker.on('failed', (job, err) => {
      console.error(`[${queue.name}] Job ${job?.id} failed:`, err.message);
    });

    worker.on('error', (err) => {
      console.error(`[${queue.name}] Worker error:`, err.message);
    });

    workers.push(worker);
    console.log(`Worker started for queue: ${queue.name} (concurrency: ${queue.concurrency})`);
  }

  return workers;
}

async function main() {
  console.log('AutoVidit Worker Bridge starting...');
  console.log(`Worker root: ${WORKER_ROOT}`);
  console.log(`Project root: ${PROJECT_ROOT}`);

  const workers = createWorkers();

  const shutdown = async () => {
    console.log('\nShutting down workers...');
    await Promise.all(workers.map((w) => w.close()));
    console.log('All workers stopped.');
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  console.log(`All ${workers.length} queue workers are running.`);
}

main().catch((err) => {
  console.error('Fatal error starting worker bridge:', err);
  process.exit(1);
});
