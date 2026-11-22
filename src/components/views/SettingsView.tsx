import React from 'react';
import { useApp } from '../../context/AppContext';
import {
  ShieldCheck,
  ChevronRight,
  Sun,
  BookOpen,
  Globe,
  Info,
  HelpCircle,
  FileCheck,
} from 'lucide-react';

export const SettingsView: React.FC = () => {
  const { readerMode, setReaderMode } = useApp();

  return (
    <div className="flex flex-col gap-6 p-4 max-w-2xl mx-auto pb-24">
      {/* Header matching Reference UI Screen 9 */}
      <div className="pt-2">
        <h1 className="text-2xl font-extrabold text-[#2D261E]">Settings</h1>
      </div>

      {/* Privacy Banner matching Reference UI Screen 9 */}
      <div className="p-4 rounded-3xl bg-[#E3F2FD]/60 border border-[#BBDEFB] flex items-center gap-3.5 warm-shadow-sm">
        <div className="w-10 h-10 rounded-2xl bg-[#1E88E5] text-white flex items-center justify-center shrink-0">
          <ShieldCheck size={22} />
        </div>
        <div>
          <div className="font-extrabold text-sm text-[#1E88E5]">
            Your privacy is our priority
          </div>
          <div className="text-xs text-[#6E6559]">
            No login required for local files. Zero tracking.
          </div>
        </div>
      </div>

      {/* Settings Section: Appearance */}
      <div>
        <h2 className="text-xs font-bold text-[#9C9184] uppercase tracking-wider mb-2 ml-1">
          Preferences
        </h2>
        <div className="bg-white rounded-2xl border border-[#EBE4D8] overflow-hidden warm-shadow-sm divide-y divide-[#F3EDE4]">
          <div className="flex items-center justify-between p-4 hover:bg-[#FAF6F0] transition-colors cursor-pointer">
            <div className="flex items-center gap-3 text-sm font-bold text-[#2D261E]">
              <Sun size={18} className="text-[#F5A623]" />
              <span>Appearance</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[#6E6559]">
              <span>Light</span>
              <ChevronRight size={16} />
            </div>
          </div>

          <div
            onClick={() => {
              const modes: ('paper' | 'light' | 'sepia' | 'blueprint')[] = ['paper', 'light', 'sepia', 'blueprint'];
              const next = modes[(modes.indexOf(readerMode as any) + 1) % modes.length];
              setReaderMode(next);
            }}
            className="flex items-center justify-between p-4 hover:bg-[#FAF6F0] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 text-sm font-bold text-[#2D261E]">
              <BookOpen size={18} className="text-[#43A047]" />
              <span>Reader Mode</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[#6E6559]">
              <span className="capitalize font-semibold text-[#F5A623]">{readerMode}</span>
              <ChevronRight size={16} />
            </div>
          </div>

          <div className="flex items-center justify-between p-4 hover:bg-[#FAF6F0] transition-colors cursor-pointer">
            <div className="flex items-center gap-3 text-sm font-bold text-[#2D261E]">
              <Globe size={18} className="text-[#1E88E5]" />
              <span>Language</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[#6E6559]">
              <span>English</span>
              <ChevronRight size={16} />
            </div>
          </div>
        </div>
      </div>

      {/* Settings Section: About App matching Reference UI Screen 9 */}
      <div>
        <h2 className="text-xs font-bold text-[#9C9184] uppercase tracking-wider mb-2 ml-1">
          About App
        </h2>
        <div className="bg-white rounded-2xl border border-[#EBE4D8] overflow-hidden warm-shadow-sm divide-y divide-[#F3EDE4]">
          <div className="flex items-center justify-between p-4 hover:bg-[#FAF6F0] transition-colors cursor-pointer">
            <div className="flex items-center gap-3 text-sm font-bold text-[#2D261E]">
              <Info size={18} className="text-[#6E6559]" />
              <span>About Warm Paper</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[#9C9184]">
              <span>v1.0.0</span>
              <ChevronRight size={16} />
            </div>
          </div>

          <div className="flex items-center justify-between p-4 hover:bg-[#FAF6F0] transition-colors cursor-pointer">
            <div className="flex items-center gap-3 text-sm font-bold text-[#2D261E]">
              <HelpCircle size={18} className="text-[#6E6559]" />
              <span>Help & Support</span>
            </div>
            <ChevronRight size={16} className="text-[#9C9184]" />
          </div>

          <div className="flex items-center justify-between p-4 hover:bg-[#FAF6F0] transition-colors cursor-pointer">
            <div className="flex items-center gap-3 text-sm font-bold text-[#2D261E]">
              <FileCheck size={18} className="text-[#F5A623]" />
              <span>Drawboard Feature Benchmark</span>
            </div>
            <div className="text-xs font-semibold text-[#F5A623] flex items-center gap-1">
              <span>Verified</span>
              <ChevronRight size={16} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

