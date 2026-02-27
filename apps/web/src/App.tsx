import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { TooltipProvider } from '@/components/ui/tooltip';
import { AppShell } from '@/components/layout/AppShell';
import Dashboard from '@/routes/Dashboard';
import VideoCreator from '@/routes/VideoCreator';
import JobMonitor from '@/routes/JobMonitor';
import TemplateManager from '@/routes/TemplateManager';
import TikTokAccounts from '@/routes/TikTokAccounts';
import Analytics from '@/routes/Analytics';
import Settings from '@/routes/Settings';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<AppShell />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/create" element={<VideoCreator />} />
              <Route path="/jobs" element={<JobMonitor />} />
              <Route path="/templates" element={<TemplateManager />} />
              <Route path="/tiktok" element={<TikTokAccounts />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/settings" element={<Settings />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
}
