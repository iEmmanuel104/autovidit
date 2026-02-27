import { supabase } from '../config/supabase.js';

export async function resetDailyQuotas() {
  const now = new Date().toISOString();

  // Reset daily_used for services where daily_reset_at has passed
  const { data: expired, error: fetchErr } = await supabase
    .from('quota_usage')
    .select('service_id')
    .lte('daily_reset_at', now);

  if (fetchErr) {
    console.error('Failed to fetch expired daily quotas:', fetchErr.message);
    return;
  }

  if (!expired || expired.length === 0) return;

  const tomorrow = new Date();
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  tomorrow.setUTCHours(0, 0, 0, 0);

  const serviceIds = expired.map((e) => e.service_id);

  const { error } = await supabase
    .from('quota_usage')
    .update({
      daily_used: 0,
      daily_reset_at: tomorrow.toISOString(),
    })
    .in('service_id', serviceIds);

  if (error) {
    console.error('Failed to reset daily quotas:', error.message);
  } else {
    console.log(`Reset daily quotas for ${serviceIds.length} services`);
  }
}

export async function resetMonthlyQuotas() {
  const now = new Date().toISOString();

  const { data: expired, error: fetchErr } = await supabase
    .from('quota_usage')
    .select('service_id')
    .lte('monthly_reset_at', now);

  if (fetchErr) {
    console.error('Failed to fetch expired monthly quotas:', fetchErr.message);
    return;
  }

  if (!expired || expired.length === 0) return;

  const nextMonth = new Date();
  nextMonth.setUTCMonth(nextMonth.getUTCMonth() + 1, 1);
  nextMonth.setUTCHours(0, 0, 0, 0);

  const serviceIds = expired.map((e) => e.service_id);

  const { error } = await supabase
    .from('quota_usage')
    .update({
      monthly_used: 0,
      monthly_reset_at: nextMonth.toISOString(),
    })
    .in('service_id', serviceIds);

  if (error) {
    console.error('Failed to reset monthly quotas:', error.message);
  } else {
    console.log(`Reset monthly quotas for ${serviceIds.length} services`);
  }
}
