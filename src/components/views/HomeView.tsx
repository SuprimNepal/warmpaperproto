import React from 'react';
import { useApp } from '../../context/AppContext';
import { FormatBadge } from '../common/FormatBadge';
import {
  Search,
  Eye,
  Edit3,
  RefreshCw,
  Layers,
  Scissors,
  Minimize2,
  Highlighter,
  Grid,
  MoreVertical,
  ArrowRight,
  FolderKanban,
} from 'lucide-react';

export const HomeView: React.FC = () => {
  const {
    setCurrentView,
    documents,
    openDocumentInStudio,
    projects,
    taskPins,
  } = useApp();

  const firstPdf = documents.find((d) => d.format === 'pdf') || documents[0];

  const quickActions = [
    {
      label: 'View PDF',
      icon: Eye,
      color: 'text-[#E53935]',
      bg: 'bg-[#FDE8E8]',
      action: () => firstPdf && openDocumentInStudio(firstPdf.id, false),
    },
    {
      label: 'Edit PDF',
      icon: Edit3,
      color: 'text-[#F5A623]',
      bg: 'bg-[#FEF6E8]',
      action: () => firstPdf && openDocumentInStudio(firstPdf.id, true),
    },
    {
      label: 'Convert',
      icon: RefreshCw,
      color: 'text-[#1E88E5]',
      bg: 'bg-[#E3F2FD]',
      action: () => setCurrentView('converter'),
    },
    {
      label: 'Merge',
      icon: Layers,
      color: 'text-[#8E24AA]',
      bg: 'bg-[#F3E5F5]',
      action: () => setCurrentView('all_tools'),
    },
    {
      label: 'Split',
      icon: Scissors,
      color: 'text-[#43A047]',
      bg: 'bg-[#E8F5E9]',
      action: () => setCurrentView('all_tools'),
    },
    {
      label: 'Compress',
      icon: Minimize2,
      color: 'text-[#1E88E5]',
      bg: 'bg-[#E3F2FD]',
      action: () => setCurrentView('all_tools'),
    },
    {
      label: 'Annotate',
      icon: Highlighter,
      color: 'text-[#E53935]',
      bg: 'bg-[#FDE8E8]',
      action: () => firstPdf && openDocumentInStudio(firstPdf.id, true),
    },
    {
      label: 'Organize',
      icon: Grid,
      color: 'text-[#2D261E]',
      bg: 'bg-[#F2EDE4]',
      action: () => setCurrentView('documents'),
    },
  ];

  return (
    <div className="flex flex-col gap-6 p-4 max-w-3xl mx-auto pb-24">
      <div className="flex items-center justify-between pt-2">
        <div>
          <h1 className="text-2xl font-extrabold text-[#2D261E]">Hello!</h1>
          <p className="text-sm text-[#6E6559]">Let's make your documents more productive.</p>
        </div>
        <button
          onClick={() => setCurrentView('documents')}
          className="w-10 h-10 rounded-full bg-white border border-[#EBE4D8] flex items-center justify-center text-[#2D261E] warm-shadow-sm hover:bg-[#FAF6F0]"
        >
          <Search size={18} />
        </button>
      </div>

      {/* Golden Amber Hero Banner */}
      <div className="relative rounded-3xl bg-gradient-to-r from-[#F7B944] via-[#F5A623] to-[#EAA023] p-5 text-[#2D261E] warm-shadow-md overflow-hidden">
        <div className="relative z-10 max-w-[230px]">
          <h2 className="text-lg font-extrabold leading-tight mb-1 text-[#2D261E]">
            Powerful PDF Tools All in One Place
          </h2>
          <p className="text-xs text-[#2D261E]/85 font-medium mb-3">
            View, Edit, Convert, Measure & Collaborate
          </p>
          <button
            onClick={() => setCurrentView('all_tools')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#2D261E] text-white text-xs font-bold rounded-xl warm-shadow-sm hover:bg-[#1E1914] cursor-pointer"
          >
            <span>Explore Tools</span>
            <ArrowRight size={14} />
          </button>
        </div>

        <div className="absolute right-3 -bottom-2 w-32 h-32 pointer-events-none">
          <div className="w-24 h-28 bg-white rounded-xl warm-shadow-md transform rotate-6 p-2 flex flex-col justify-between">
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-full bg-[#E53935]"></div>
              <div className="w-10 h-1 bg-[#2D261E] rounded-full"></div>
            </div>
            <div className="space-y-1">
              <div className="w-full h-1 bg-[#EBE4D8] rounded-full"></div>
              <div className="w-4/5 h-1 bg-[#EBE4D8] rounded-full"></div>
              <div className="w-3/5 h-1 bg-[#EBE4D8] rounded-full"></div>
            </div>
            <div className="w-6 h-6 rounded-lg bg-[#F5A623]/20 flex items-center justify-center text-[#F5A623] text-xs font-bold">
              ★
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-base text-[#2D261E]">Quick Actions</h3>
          <button
            onClick={() => setCurrentView('all_tools')}
            className="text-xs font-semibold text-[#6E6559] hover:text-[#2D261E] flex items-center gap-1"
          >
            <span>See all</span>
            <ArrowRight size={12} />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-3">
          {quickActions.map((action, idx) => {
            const Icon = action.icon;
            return (
              <button
                key={idx}
                onClick={action.action}
                className="flex flex-col items-center gap-1.5 p-2 rounded-2xl bg-white border border-[#EBE4D8] warm-shadow-sm hover:border-[#F5A623] hover:scale-105 active:scale-95 transition-all group cursor-pointer"
              >
                <div className={`w-12 h-12 rounded-xl ${action.bg} flex items-center justify-center ${action.color}`}>
                  <Icon size={20} />
                </div>
                <span className="text-[11px] font-semibold text-[#2D261E] text-center tracking-tight">
                  {action.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Warm Paper Projects Shortcut */}
      <div
        onClick={() => setCurrentView('projects')}
        className="rounded-2xl bg-white border border-[#EBE4D8] p-4 flex items-center justify-between warm-shadow-sm hover:border-[#F5A623] transition-all cursor-pointer group"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FEF6E8] text-[#F5A623] flex items-center justify-center font-bold">
            <FolderKanban size={20} />
          </div>
          <div>
            <div className="font-bold text-sm text-[#2D261E] group-hover:text-[#F5A623] transition-colors">
              Warm Paper Projects ({projects.length} Active)
            </div>
            <div className="text-xs text-[#6E6559]">
              Blueprints, revision diffs, {taskPins.length} spatial task pins & review sets
            </div>
          </div>
        </div>
        <ArrowRight size={16} className="text-[#6E6559] group-hover:translate-x-1 transition-transform" />
      </div>

      {/* Recent Documents */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-base text-[#2D261E]">Recent Documents</h3>
          <button
            onClick={() => setCurrentView('documents')}
            className="text-xs font-semibold text-[#6E6559] hover:text-[#2D261E] flex items-center gap-1"
          >
            <span>See all</span>
            <ArrowRight size={12} />
          </button>
        </div>

        <div className="flex flex-col gap-2">
          {documents.slice(0, 4).map((doc) => (
            <div
              key={doc.id}
              onClick={() => {
                if (doc.format === 'pdf') openDocumentInStudio(doc.id);
                else setCurrentView('converter');
              }}
              className="flex items-center justify-between p-3 rounded-2xl bg-white border border-[#EBE4D8] warm-shadow-sm hover:border-[#F5A623] transition-all cursor-pointer group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <FormatBadge format={doc.format} />
                <div className="min-w-0">
                  <div className="font-bold text-sm text-[#2D261E] group-hover:text-[#F5A623] truncate">
                    {doc.title}
                  </div>
                  <div className="text-xs text-[#6E6559]">
                    {doc.size} • {doc.updatedAt}
                  </div>
                </div>
              </div>
              <MoreVertical size={16} className="text-[#9C9184] shrink-0" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
