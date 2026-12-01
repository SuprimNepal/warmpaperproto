import React, { useState } from 'react';
import { useApp, type AppView } from '../../context/AppContext';
import {
  Home,
  FileText,
  BookOpen,
  Grid,
  FolderKanban,
  Building2,
  CheckSquare,
  StickyNote,
  Users,
  Bell,
  Settings,
  Menu,
  X,
  Wifi,
  WifiOff,
  RefreshCw,
} from 'lucide-react';

interface NavigationShellProps {
  children: React.ReactNode;
}

export const NavigationShell: React.FC<NavigationShellProps> = ({ children }) => {
  const {
    currentView,
    setCurrentView,
    notifications,
    isOnline,
    syncStatus,
    offlineQueue,
    organization,
  } = useApp();

  const [drawerOpen, setDrawerOpen] = useState(false);

  if (currentView === 'splash') {
    return <>{children}</>;
  }

  const isFullCanvas =
    currentView === 'drawing_canvas' ||
    currentView === 'pdf_studio' ||
    currentView === 'edit_mode';

  const unreadCount = notifications.filter((n) => !n.read).length;
  const queuedCount = offlineQueue.filter((m) => m.status === 'queued').length;

  // All 11 Updated Application Navigation Areas
  const navItems: {
    id: AppView;
    label: string;
    icon: React.FC<{ size?: number; className?: string }>;
    badge?: number;
  }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'documents', label: 'My Documents', icon: FileText },
    { id: 'pdf_studio', label: 'PDF Studio', icon: BookOpen },
    { id: 'all_tools', label: 'All Tools', icon: Grid },
    { id: 'projects', label: 'Projects', icon: FolderKanban },
    { id: 'workspaces', label: 'Workspaces', icon: Building2 },
    { id: 'tasks', label: 'Tasks', icon: CheckSquare },
    { id: 'notes', label: 'Notes', icon: StickyNote },
    { id: 'team', label: 'Team', icon: Users },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const isNavActive = (id: AppView) => {
    if (id === 'all_tools' && (currentView === 'tools' || currentView === 'converter')) return true;
    if (id === 'pdf_studio' && currentView === 'edit_mode') return true;
    return currentView === id;
  };

  return (
    <div className="min-h-screen bg-[#FAF6F0] flex">
      {/* Desktop & Tablet Adaptive Sidebar */}
      {!isFullCanvas && (
        <aside className="hidden md:flex md:w-20 lg:w-60 flex-col bg-white border-r border-[#EBE4D8] justify-between p-3 sticky top-0 h-screen shrink-0">
          <div className="space-y-4">
            {/* Brand Header */}
            <div
              onClick={() => setCurrentView('home')}
              className="flex items-center gap-2.5 px-2 py-1.5 cursor-pointer"
            >
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#F5A623] to-[#D98200] flex items-center justify-center text-[#2D261E] font-extrabold text-sm shadow-sm shrink-0">
                WP
              </div>
              <div className="hidden lg:block min-w-0">
                <div className="font-extrabold text-sm text-[#2D261E] truncate">Warm Paper</div>
                <div className="text-[10px] text-[#6E6559] truncate">{organization.name}</div>
              </div>
            </div>

            {/* All 11 Navigation Links */}
            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = isNavActive(item.id);
                return (
                  <button
                    key={item.id}
                    onClick={() => setCurrentView(item.id)}
                    title={item.label}
                    className={`w-full flex items-center justify-center lg:justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      active
                        ? 'bg-[#FEF6E8] text-[#D98200] border border-[#F5A623]/40'
                        : 'text-[#6E6559] hover:bg-[#FAF6F0] hover:text-[#2D261E]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon size={18} />
                      <span className="hidden lg:inline">{item.label}</span>
                    </span>
                    {item.badge ? (
                      <span className="hidden lg:inline px-1.5 py-0.5 rounded-full bg-[#E53935] text-white text-[10px]">
                        {item.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Sync Status Pill */}
          <div className="p-2.5 rounded-2xl bg-[#FAF6F0] border border-[#EBE4D8] flex items-center justify-center lg:justify-start gap-2 text-[11px] font-bold">
            {!isOnline ? (
              <WifiOff size={14} className="text-[#E53935] shrink-0" />
            ) : syncStatus === 'syncing' ? (
              <RefreshCw size={14} className="animate-spin text-[#F5A623] shrink-0" />
            ) : (
              <Wifi size={14} className="text-[#43A047] shrink-0" />
            )}
            <span className="hidden lg:inline text-[#2D261E]">
              {!isOnline ? `Offline (${queuedCount})` : 'Synced'}
            </span>
          </div>
        </aside>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Top Utility Bar (Menu drawer for Projects/Tasks/Workspaces/Team + Notifications) */}
        {!isFullCanvas && (
          <header className="md:hidden flex items-center justify-between px-4 py-2.5 bg-[#FAF6F0]/90 backdrop-blur-sm border-b border-[#EBE4D8] sticky top-0 z-30">
            <button
              onClick={() => setDrawerOpen(true)}
              className="p-2 rounded-xl bg-white border border-[#EBE4D8] text-[#2D261E]"
            >
              <Menu size={18} />
            </button>
            <div className="flex items-center gap-1.5">
              <div className="w-6 h-6 rounded-lg bg-[#F5A623] flex items-center justify-center text-[10px] font-extrabold text-[#2D261E]">
                WP
              </div>
              <span className="font-extrabold text-sm text-[#2D261E]">Warm Paper</span>
            </div>
            <button
              onClick={() => setCurrentView('notifications')}
              className="relative p-2 rounded-xl bg-white border border-[#EBE4D8] text-[#2D261E]"
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#E53935] text-white text-[9px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>
          </header>
        )}

        <main className="flex-1 overflow-y-auto">{children}</main>

        {/* Clean 4-Tab Mobile Bottom Bar matching warm-paper-reference.png */}
        {!isFullCanvas && (
          <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-[#EBE4D8] px-6 py-2.5 flex items-center justify-around z-40 warm-shadow-md rounded-t-3xl">
            <button
              onClick={() => setCurrentView('home')}
              className={`flex flex-col items-center gap-1 ${
                currentView === 'home' ? 'text-[#F5A623] font-bold' : 'text-[#6E6559]'
              }`}
            >
              <Home size={20} />
              <span className="text-[10px]">Home</span>
            </button>

            <button
              onClick={() => setCurrentView('all_tools')}
              className={`flex flex-col items-center gap-1 ${
                currentView === 'all_tools' || currentView === 'tools' || currentView === 'converter'
                  ? 'text-[#F5A623] font-bold'
                  : 'text-[#6E6559]'
              }`}
            >
              <Grid size={20} />
              <span className="text-[10px]">Tools</span>
            </button>

            <button
              onClick={() => setCurrentView('notes')}
              className={`flex flex-col items-center gap-1 ${
                currentView === 'notes' ? 'text-[#F5A623] font-bold' : 'text-[#6E6559]'
              }`}
            >
              <StickyNote size={20} />
              <span className="text-[10px]">Notes</span>
            </button>

            <button
              onClick={() => setCurrentView('settings')}
              className={`flex flex-col items-center gap-1 ${
                currentView === 'settings' ? 'text-[#F5A623] font-bold' : 'text-[#6E6559]'
              }`}
            >
              <Settings size={20} />
              <span className="text-[10px]">Settings</span>
            </button>
          </nav>
        )}
      </div>

      {/* Mobile Slide-Over Drawer for All 11 Navigation Areas */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 bg-[#2D261E]/45 backdrop-blur-xs flex">
          <div className="w-72 bg-[#FAF6F0] h-full p-4 flex flex-col justify-between warm-shadow-lg overflow-y-auto">
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-3 border-b border-[#EBE4D8]">
                <div className="font-extrabold text-base text-[#2D261E]">Warm Paper Menu</div>
                <button onClick={() => setDrawerOpen(false)} className="p-1.5 text-[#6E6559]">
                  <X size={18} />
                </button>
              </div>
              <div className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = isNavActive(item.id);
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setCurrentView(item.id);
                        setDrawerOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold ${
                        active
                          ? 'bg-[#F5A623] text-[#2D261E]'
                          : 'bg-white border border-[#EBE4D8] text-[#2D261E]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon size={16} />
                        <span>{item.label}</span>
                      </span>
                      {item.badge ? (
                        <span className="px-2 py-0.5 rounded-full bg-[#E53935] text-white text-[10px]">
                          {item.badge}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-[#EBE4D8] text-[11px] text-[#6E6559]">
              {isOnline ? 'Online • IndexedDB Ready' : `Offline (${queuedCount} queued)`}
            </div>
          </div>
          <div className="flex-1" onClick={() => setDrawerOpen(false)} />
        </div>
      )}
    </div>
  );
};
