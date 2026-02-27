import { useState } from 'react';
import { JobTable } from '@/components/jobs/JobTable';
import { useJobs } from '@/hooks/useJobs';

export default function JobMonitor() {
  const [statusFilter, setStatusFilter] = useState('all');

  const { data, isLoading } = useJobs({
    status: statusFilter === 'all' ? undefined : statusFilter,
    limit: 50,
  });

  const jobs = data?.data ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Job Monitor</h2>
        <p className="text-sm text-muted-foreground">
          Track and manage all video generation jobs with real-time status updates.
        </p>
      </div>

      <JobTable
        jobs={jobs}
        isLoading={isLoading}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
      />
    </div>
  );
}
