import { useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useAppStore } from '@/stores/app.store';

const routeTitles: Record<string, { title: string; breadcrumb: string[] }> = {
  '/': { title: 'Dashboard', breadcrumb: ['Home'] },
  '/create': { title: 'Create Video', breadcrumb: ['Home', 'Create Video'] },
  '/jobs': { title: 'Jobs', breadcrumb: ['Home', 'Jobs'] },
  '/templates': { title: 'Templates', breadcrumb: ['Home', 'Templates'] },
  '/tiktok': { title: 'TikTok Accounts', breadcrumb: ['Home', 'TikTok'] },
  '/analytics': { title: 'Analytics', breadcrumb: ['Home', 'Analytics'] },
  '/settings': { title: 'Settings', breadcrumb: ['Home', 'Settings'] },
};

export function Header() {
  const location = useLocation();
  const { toggleSidebar, sidebarOpen } = useAppStore();

  const route = routeTitles[location.pathname] ?? {
    title: 'AutoVidit',
    breadcrumb: ['Home'],
  };

  return (
    <header className="flex h-16 items-center gap-4 border-b bg-card px-6">
      {!sidebarOpen && (
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleSidebar}
          className="mr-2 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </Button>
      )}

      <div className="flex flex-col">
        <h1 className="text-lg font-semibold">{route.title}</h1>
        <nav className="flex items-center gap-1 text-xs text-muted-foreground">
          {route.breadcrumb.map((crumb, i) => (
            <span key={crumb} className="flex items-center gap-1">
              {i > 0 && <Separator orientation="vertical" className="mx-1 h-3" />}
              <span className={i === route.breadcrumb.length - 1 ? 'text-foreground' : ''}>
                {crumb}
              </span>
            </span>
          ))}
        </nav>
      </div>
    </header>
  );
}
