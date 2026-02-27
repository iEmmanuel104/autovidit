export type ServiceCategory =
  | 'video_generation'
  | 'tts'
  | 'image_generation'
  | 'llm'
  | 'tiktok_api';

export interface Service {
  id: string;
  name: string;
  category: ServiceCategory;
  daily_limit: number | null;
  monthly_limit: number | null;
  one_time_limit: number | null;
  reset_period: 'daily' | 'monthly' | 'one_time' | null;
  quality_score: number;
  supports_watermark_free: boolean;
  is_active: boolean;
}

export interface QuotaUsage {
  service_id: string;
  daily_used: number;
  monthly_used: number;
  total_used: number;
  daily_reset_at: string;
  monthly_reset_at: string;
}

export interface QuotaSummary {
  service: Service;
  usage: QuotaUsage;
  daily_remaining: number | null;
  monthly_remaining: number | null;
  daily_percentage: number | null;
  monthly_percentage: number | null;
}
