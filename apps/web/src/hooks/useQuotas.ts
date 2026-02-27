import { useApiQuery } from './useApi';

interface QuotaSummary {
  service_id: string;
  service_name: string;
  category: string;
  used: number;
  limit: number;
  remaining: number;
  percentage: number;
  reset_at: string;
}

interface QuotaCheck {
  available: boolean;
  remaining: number;
  limit: number;
  reset_at: string;
}

interface QuotaRecommendation {
  service_id: string;
  service_name: string;
  remaining: number;
  reason: string;
}

export function useQuotas() {
  return useApiQuery<{ data: QuotaSummary[] }>(
    ['quotas'],
    '/quotas/summary',
  );
}

export function useQuotaCheck(serviceId: string) {
  return useApiQuery<QuotaCheck>(
    ['quota-check', serviceId],
    `/quotas/check/${serviceId}`,
    { enabled: !!serviceId },
  );
}

export function useQuotaRecommend(category: string) {
  return useApiQuery<QuotaRecommendation>(
    ['quota-recommend', category],
    `/quotas/recommend/${category}`,
    { enabled: !!category },
  );
}
