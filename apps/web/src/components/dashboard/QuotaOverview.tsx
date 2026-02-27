import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useQuotas } from '@/hooks/useQuotas';

const categoryLabels: Record<string, string> = {
  video_gen: 'Video Generation',
  tts: 'Text-to-Speech',
  image_gen: 'Image Generation',
  llm: 'LLM',
};

function getQuotaColor(percentage: number): string {
  if (percentage >= 100) return 'bg-gray-500';
  if (percentage >= 85) return 'bg-red-500';
  if (percentage >= 60) return 'bg-yellow-500';
  return 'bg-emerald-500';
}

function getQuotaLabel(percentage: number): string {
  if (percentage >= 100) return 'Exhausted';
  if (percentage >= 85) return 'Critical';
  if (percentage >= 60) return 'Warning';
  return 'Healthy';
}

export function QuotaOverview() {
  const { data, isLoading } = useQuotas();

  const quotas = data?.data ?? [];

  const grouped = quotas.reduce<Record<string, typeof quotas>>((acc, q) => {
    const cat = q.category || 'other';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(q);
    return acc;
  }, {});

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Quota Overview</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="space-y-2">
                <div className="h-4 w-32 animate-pulse rounded bg-muted" />
                <div className="h-3 w-full animate-pulse rounded bg-muted" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (quotas.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Quota Overview</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            No quota data available. Configure services in Settings.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Quota Overview</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {Object.entries(grouped).map(([category, services]) => (
          <div key={category} className="space-y-3">
            <h4 className="text-sm font-medium text-muted-foreground">
              {categoryLabels[category] || category}
            </h4>
            {services.map((service) => (
              <div key={service.service_id} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span>{service.service_name}</span>
                  <span className="text-muted-foreground">
                    {service.used}/{service.limit} ({Math.round(service.percentage)}%)
                    <span
                      className={`ml-2 inline-block h-2 w-2 rounded-full ${getQuotaColor(service.percentage)}`}
                    />
                  </span>
                </div>
                <Progress
                  value={Math.min(service.percentage, 100)}
                  className="h-2"
                  indicatorClassName={getQuotaColor(service.percentage)}
                />
                <p className="text-xs text-muted-foreground">
                  {getQuotaLabel(service.percentage)} - Resets{' '}
                  {new Date(service.reset_at).toLocaleDateString()}
                </p>
              </div>
            ))}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
