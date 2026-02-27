import { supabase } from '../config/supabase.js';
import type { QuotaSummary, Service, QuotaUsage, ServiceCategory } from '../types/index.js';

export async function getSummary(): Promise<QuotaSummary[]> {
  const { data: services, error: sErr } = await supabase
    .from('services')
    .select('*')
    .eq('is_active', true);

  if (sErr) throw sErr;

  const { data: usages, error: uErr } = await supabase
    .from('quota_usage')
    .select('*');

  if (uErr) throw uErr;

  const usageMap = new Map<string, QuotaUsage>();
  for (const u of usages ?? []) {
    usageMap.set(u.service_id, u as QuotaUsage);
  }

  return (services as Service[]).map((service) => {
    const usage = usageMap.get(service.id) ?? {
      service_id: service.id,
      daily_used: 0,
      monthly_used: 0,
      total_used: 0,
      daily_reset_at: new Date().toISOString(),
      monthly_reset_at: new Date().toISOString(),
    };

    const dailyRemaining = service.daily_limit != null ? service.daily_limit - usage.daily_used : null;
    const monthlyRemaining = service.monthly_limit != null ? service.monthly_limit - usage.monthly_used : null;

    return {
      service,
      usage,
      daily_remaining: dailyRemaining,
      monthly_remaining: monthlyRemaining,
      daily_percentage: service.daily_limit != null ? usage.daily_used / service.daily_limit : null,
      monthly_percentage: service.monthly_limit != null ? usage.monthly_used / service.monthly_limit : null,
    };
  });
}

export async function checkAvailability(serviceId: string): Promise<{ available: boolean; reason?: string }> {
  const { data: service, error: sErr } = await supabase
    .from('services')
    .select('*')
    .eq('id', serviceId)
    .single();

  if (sErr) throw sErr;
  if (!service.is_active) return { available: false, reason: 'Service is inactive' };

  const { data: usage, error: uErr } = await supabase
    .from('quota_usage')
    .select('*')
    .eq('service_id', serviceId)
    .single();

  if (uErr && uErr.code !== 'PGRST116') throw uErr;

  if (!usage) return { available: true };

  if (service.daily_limit != null && usage.daily_used >= service.daily_limit) {
    return { available: false, reason: 'Daily limit reached' };
  }
  if (service.monthly_limit != null && usage.monthly_used >= service.monthly_limit) {
    return { available: false, reason: 'Monthly limit reached' };
  }
  if (service.one_time_limit != null && usage.total_used >= service.one_time_limit) {
    return { available: false, reason: 'One-time limit reached' };
  }

  return { available: true };
}

export async function recommend(category: ServiceCategory): Promise<Service | null> {
  const { data: services, error: sErr } = await supabase
    .from('services')
    .select('*')
    .eq('category', category)
    .eq('is_active', true);

  if (sErr) throw sErr;
  if (!services || services.length === 0) return null;

  const { data: usages, error: uErr } = await supabase
    .from('quota_usage')
    .select('*');

  if (uErr) throw uErr;

  const usageMap = new Map<string, QuotaUsage>();
  for (const u of usages ?? []) {
    usageMap.set(u.service_id, u as QuotaUsage);
  }

  // Filter available services and sort by: remaining quota > watermark-free > quality_score
  const available = (services as Service[]).filter((s) => {
    const usage = usageMap.get(s.id);
    if (!usage) return true;
    if (s.daily_limit != null && usage.daily_used >= s.daily_limit) return false;
    if (s.monthly_limit != null && usage.monthly_used >= s.monthly_limit) return false;
    if (s.one_time_limit != null && usage.total_used >= s.one_time_limit) return false;
    return true;
  });

  if (available.length === 0) return null;

  available.sort((a, b) => {
    // Prefer unlimited services (null limits)
    const aLimited = a.daily_limit != null || a.monthly_limit != null || a.one_time_limit != null;
    const bLimited = b.daily_limit != null || b.monthly_limit != null || b.one_time_limit != null;
    if (!aLimited && bLimited) return -1;
    if (aLimited && !bLimited) return 1;

    // Then prefer watermark-free
    if (a.supports_watermark_free && !b.supports_watermark_free) return -1;
    if (!a.supports_watermark_free && b.supports_watermark_free) return 1;

    // Then by quality score descending
    return b.quality_score - a.quality_score;
  });

  return available[0];
}

export async function consume(serviceId: string, jobId: string, units: number = 1) {
  // Upsert quota usage with atomic increment
  const { data: existing, error: fetchErr } = await supabase
    .from('quota_usage')
    .select('*')
    .eq('service_id', serviceId)
    .single();

  if (fetchErr && fetchErr.code !== 'PGRST116') throw fetchErr;

  if (!existing) {
    const { error } = await supabase.from('quota_usage').insert({
      service_id: serviceId,
      daily_used: units,
      monthly_used: units,
      total_used: units,
      daily_reset_at: getNextDailyReset(),
      monthly_reset_at: getNextMonthlyReset(),
    });
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from('quota_usage')
      .update({
        daily_used: existing.daily_used + units,
        monthly_used: existing.monthly_used + units,
        total_used: existing.total_used + units,
      })
      .eq('service_id', serviceId);
    if (error) throw error;
  }

  // Log the consumption
  await supabase.from('quota_logs').insert({
    service_id: serviceId,
    job_id: jobId,
    units_consumed: units,
  });
}

function getNextDailyReset(): string {
  const tomorrow = new Date();
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  tomorrow.setUTCHours(0, 0, 0, 0);
  return tomorrow.toISOString();
}

function getNextMonthlyReset(): string {
  const next = new Date();
  next.setUTCMonth(next.getUTCMonth() + 1, 1);
  next.setUTCHours(0, 0, 0, 0);
  return next.toISOString();
}
