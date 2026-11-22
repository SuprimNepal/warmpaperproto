import React from 'react';
import { useApp, type AppView } from '../../context/AppContext';
import {
  Home,
  Grid,
  Edit3,
  Settings,
  FolderKanban,
  FileText,
  FileCode,
  Layers,
} from 'lucide-react';

interface NavigationShellProps {
  children: React.ReactNode;
}

export const NavigationShell: React.FC<NavigationShellProps> = ({ children }) => {
  const { currentView, setCurrentView } = useApp();

  // If in fullscreen splash screen, render standalone
  if (currentView === 'splash') {
    return <>{children}</>;
  }

  // If in active drawing canvas or edit mode, full immersion
  const isFullImmersion = currentView === 'drawing_canvas';

  return (
    <div className="min-h-screen bg-[#FAF6F0] flex flex-col justify-between">
      {/* Main Content Viewport */}
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>

      {/* Mobile & Tablet Bottom Tab Bar matching Reference UI Screens 2, 3, 7, 8, 9 */}
      {!isFullImmersion && (
        <nav className="fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-[#EBE4D8] px-6 py-2.5 flex items-center justify-around z-40 warm-shadow-md max-w-2xl mx-auto rounded-t-3xl">
          {/* 1. Home */}
          <button
            onClick={() => setCurrentView('home')}
            className={`flex flex-col items-center gap-1 transition-colors ${
              currentView === 'home' ? 'text-[#F5A623] font-bold' : 'text-[#6E6559] hover:text-[#2D261E]'
            }`}
          >
            <Home size={20} className={currentView === 'home' ? 'stroke-[2.5]' : 'stroke-2'} />
            <span className="text-[10px]">Home</span>
          </button>

          {/* 2. Tools */}
          <button
            onClick={() => setCurrentView('tools')}
            className={`flex flex-col items-center gap-1 transition-colors ${
              currentView === 'tools' ? 'text-[#F5A623] font-bold' : 'text-[#6E6559] hover:text-[#2D261E]'
            }`}
          >
            <Grid size={20} className={currentView === 'tools' ? 'stroke-[2.5]' : 'stroke-2'} />
            <span className="text-[10px]">Tools</span>
          </button>

          {/* 3. Notes */}
          <button
            onClick={() => setCurrentView('notes')}
            className={`flex flex-col items-center gap-1 transition-colors ${
              currentView === 'notes' ? 'text-[#F5A623] font-bold' : 'text-[#6E6559] hover:text-[#2D261E]'
            }`}
          >
            <Edit3 size={20} className={currentView === 'notes' ? 'stroke-[2.5]' : 'stroke-2'} />
            <span className="text-[10px]">Notes</span>
          </button>

          {/* 4. Settings */}
          <button
            onClick={() => setCurrentView('settings')}
            className={`flex flex-col items-center gap-1 transition-colors ${
              currentView === 'settings' ? 'text-[#F5A623] font-bold' : 'text-[#6E6559] hover:text-[#2D261E]'
            }`}
          >
            <Settings size={20} className={currentView === 'settings' ? 'stroke-[2.5]' : 'stroke-2'} />
            <span className="text-[10px]">Settings</span>
          </button>
        </nav>
      )}
    </div>
  );
};

