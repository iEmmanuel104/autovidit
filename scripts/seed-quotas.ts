import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

interface ServiceSeed {
  id: string;
  name: string;
  category: string;
  daily_limit: number | null;
  monthly_limit: number | null;
  one_time_limit: number | null;
  reset_period: string;
  quality_score: number;
  supports_watermark_free: boolean;
}

const services: ServiceSeed[] = [
  // Video generation
  { id: 'hf_wan_2_1', name: 'HF Wan 2.1', category: 'video_generation', daily_limit: 4, monthly_limit: null, one_time_limit: null, reset_period: 'daily', quality_score: 9, supports_watermark_free: true },
  { id: 'hf_cogvideox', name: 'HF CogVideoX', category: 'video_generation', daily_limit: 4, monthly_limit: null, one_time_limit: null, reset_period: 'daily', quality_score: 7, supports_watermark_free: true },
  { id: 'hf_ltx_video', name: 'HF LTX Video', category: 'video_generation', daily_limit: 5, monthly_limit: null, one_time_limit: null, reset_period: 'daily', quality_score: 6, supports_watermark_free: true },
  { id: 'kling_ai', name: 'Kling AI', category: 'video_generation', daily_limit: 3, monthly_limit: null, one_time_limit: null, reset_period: 'daily', quality_score: 8, supports_watermark_free: false },
  { id: 'pika', name: 'Pika', category: 'video_generation', daily_limit: null, monthly_limit: 80, one_time_limit: null, reset_period: 'monthly', quality_score: 7, supports_watermark_free: true },
  { id: 'runway', name: 'Runway', category: 'video_generation', daily_limit: null, monthly_limit: null, one_time_limit: 125, reset_period: 'one_time', quality_score: 10, supports_watermark_free: false },
  // TTS
  { id: 'edge_tts', name: 'edge-tts', category: 'tts', daily_limit: 9999, monthly_limit: null, one_time_limit: null, reset_period: 'daily', quality_score: 7, supports_watermark_free: true },
  { id: 'elevenlabs', name: 'ElevenLabs', category: 'tts', daily_limit: null, monthly_limit: 10000, one_time_limit: null, reset_period: 'monthly', quality_score: 10, supports_watermark_free: true },
  // Image generation
  { id: 'leonardo_ai', name: 'Leonardo AI', category: 'image_generation', daily_limit: 150, monthly_limit: null, one_time_limit: null, reset_period: 'daily', quality_score: 8, supports_watermark_free: true },
  { id: 'ideogram', name: 'Ideogram', category: 'image_generation', daily_limit: 20, monthly_limit: null, one_time_limit: null, reset_period: 'daily', quality_score: 8, supports_watermark_free: true },
  // LLM
  { id: 'gemini', name: 'Gemini', category: 'llm', daily_limit: 9999, monthly_limit: null, one_time_limit: null, reset_period: 'daily', quality_score: 9, supports_watermark_free: true },
  { id: 'groq', name: 'Groq', category: 'llm', daily_limit: 9999, monthly_limit: null, one_time_limit: null, reset_period: 'daily', quality_score: 7, supports_watermark_free: true },
];

async function seed() {
  console.log('Seeding services...');

  // Upsert services
  const { error: servicesError } = await supabase
    .from('services')
    .upsert(
      services.map((s) => ({
        id: s.id,
        name: s.name,
        category: s.category,
        daily_limit: s.daily_limit,
        monthly_limit: s.monthly_limit,
        one_time_limit: s.one_time_limit,
        reset_period: s.reset_period,
        quality_score: s.quality_score,
        supports_watermark_free: s.supports_watermark_free,
        is_active: true,
      })),
      { onConflict: 'id' }
    );

  if (servicesError) {
    console.error('Failed to seed services:', servicesError.message);
    process.exit(1);
  }

  console.log(`Seeded ${services.length} services.`);

  // Upsert quota_usage rows (one per service, all starting at 0)
  console.log('Seeding quota_usage...');

  const { error: quotaError } = await supabase
    .from('quota_usage')
    .upsert(
      services.map((s) => ({
        service_id: s.id,
        daily_used: 0,
        monthly_used: 0,
        total_used: 0,
      })),
      { onConflict: 'service_id' }
    );

  if (quotaError) {
    console.error('Failed to seed quota_usage:', quotaError.message);
    process.exit(1);
  }

  console.log(`Seeded ${services.length} quota_usage rows.`);
  console.log('Seeding complete.');
}

seed();
