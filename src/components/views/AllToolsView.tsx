import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  ArrowLeft,
  Search,
  FileText,
  FileSpreadsheet,
  Image as ImageIcon,
  Layers,
  Scissors,
  Minimize2,
  Grid,
  Edit3,
  Highlighter,
  Feather,
  FileSignature,
  Ruler,
  Compass,
  ArrowRight,
} from 'lucide-react';

export const AllToolsView: React.FC = () => {
  const { setCurrentView } = useApp();
  const [searchQuery, setSearchQuery] = useState('');

  const conversionTools = [
    { label: 'PDF to Word', icon: 'W', color: 'bg-[#1E88E5]', action: () => setCurrentView('converter') },
    { label: 'Word to PDF', icon: 'W', color: 'bg-[#1E88E5]', action: () => setCurrentView('converter') },
    { label: 'PDF to Excel', icon: 'X', color: 'bg-[#43A047]', action: () => setCurrentView('converter') },
    { label: 'Images to PDF', icon: 'IMG', color: 'bg-[#E53935]', action: () => setCurrentView('converter') },
  ];

  const documentTools = [
    { label: 'Merge PDF', icon: Layers, color: 'text-[#8E24AA]', bg: 'bg-[#F3E5F5]', action: () => setCurrentView('converter') },
    { label: 'Split PDF', icon: Scissors, color: 'text-[#43A047]', bg: 'bg-[#E8F5E9]', action: () => setCurrentView('converter') },
    { label: 'Compress PDF', icon: Minimize2, color: 'text-[#1E88E5]', bg: 'bg-[#E3F2FD]', action: () => setCurrentView('converter') },
    { label: 'Organize Pages', icon: Grid, color: 'text-[#2D261E]', bg: 'bg-[#F2EDE4]', action: () => setCurrentView('documents') },
  ];

  const editTools = [
    { label: 'Edit PDF', icon: Edit3, color: 'text-[#E53935]', bg: 'bg-[#FDE8E8]', action: () => setCurrentView('edit_mode') },
    { label: 'Annotate', icon: Feather, color: 'text-[#F5A623]', bg: 'bg-[#FEF6E8]', action: () => setCurrentView('pdf_studio') },
    { label: 'Highlight', icon: Highlighter, color: 'text-[#F5A623]', bg: 'bg-[#FEF6E8]', action: () => setCurrentView('pdf_studio') },
    { label: 'Add Signature', icon: FileSignature, color: 'text-[#8E24AA]', bg: 'bg-[#F3E5F5]', action: () => setCurrentView('edit_mode') },
  ];

  const engineeringTools = [
    { label: 'Calibrate Scale', icon: Compass, color: 'text-[#D98200]', bg: 'bg-[#FEF6E8]', action: () => setCurrentView('drawing_canvas') },
    { label: 'Length Measure', icon: Ruler, color: 'text-[#1E88E5]', bg: 'bg-[#E3F2FD]', action: () => setCurrentView('drawing_canvas') },
    { label: 'Area Takeoff', icon: Grid, color: 'text-[#43A047]', bg: 'bg-[#E8F5E9]', action: () => setCurrentView('drawing_canvas') },
    { label: 'Revision Diff', icon: Layers, color: 'text-[#E53935]', bg: 'bg-[#FDE8E8]', action: () => setCurrentView('drawing_canvas') },
  ];

  return (
    <div className="flex flex-col gap-6 p-4 max-w-2xl mx-auto pb-24">
      {/* Header */}
      <div className="flex items-center gap-3 pt-2">
        <button
          onClick={() => setCurrentView('home')}
          className="w-10 h-10 rounded-full bg-white border border-[#EBE4D8] flex items-center justify-center text-[#2D261E] hover:bg-[#FAF6F0] transition-colors"
        >
          <ArrowLeft size={18} />
        </button>
        <h1 className="text-xl font-extrabold text-[#2D261E]">All Tools</h1>
      </div>

      {/* Search Input matching Reference UI Screen 3 */}
      <div className="relative">
        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9C9184]" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search for tools..."
          className="w-full pl-11 pr-4 py-3 bg-white border border-[#EBE4D8] rounded-2xl text-sm placeholder-[#9C9184] text-[#2D261E] focus:outline-none focus:border-[#F5A623] warm-shadow-sm transition-all"
        />
      </div>

      {/* PDF Conversion Section matching Reference UI Screen 3 */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold text-base text-[#2D261E]">PDF Conversion</h2>
          <button
            onClick={() => setCurrentView('converter')}
            className="text-xs font-semibold text-[#6E6559] hover:text-[#2D261E] flex items-center gap-1"
          >
            <span>See all</span>
            <ArrowRight size={12} />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-3">
          {conversionTools.map((tool, idx) => (
            <button
              key={idx}
              onClick={tool.action}
              className="flex flex-col items-center gap-2 p-2.5 rounded-2xl bg-white border border-[#EBE4D8] warm-shadow-sm hover:border-[#F5A623] hover:scale-105 active:scale-95 transition-all group cursor-pointer"
            >
              <div className={`w-12 h-12 rounded-xl ${tool.color} text-white font-extrabold flex items-center justify-center text-sm shadow-sm group-hover:warm-glow transition-all`}>
                {tool.icon}
              </div>
              <span className="text-[11px] font-semibold text-[#2D261E] text-center tracking-tight leading-tight">
                {tool.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Document Tools Section matching Reference UI Screen 3 */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold text-base text-[#2D261E]">Document Tools</h2>
          <button
            onClick={() => setCurrentView('documents')}
            className="text-xs font-semibold text-[#6E6559] hover:text-[#2D261E] flex items-center gap-1"
          >
            <span>See all</span>
            <ArrowRight size={12} />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-3">
          {documentTools.map((tool, idx) => {
            const Icon = tool.icon;
            return (
              <button
                key={idx}
                onClick={tool.action}
                className="flex flex-col items-center gap-2 p-2.5 rounded-2xl bg-white border border-[#EBE4D8] warm-shadow-sm hover:border-[#F5A623] hover:scale-105 active:scale-95 transition-all group cursor-pointer"
              >
                <div className={`w-12 h-12 rounded-xl ${tool.bg} ${tool.color} flex items-center justify-center group-hover:warm-glow transition-all`}>
                  <Icon size={20} />
                </div>
                <span className="text-[11px] font-semibold text-[#2D261E] text-center tracking-tight leading-tight">
                  {tool.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Edit & Annotate Section matching Reference UI Screen 3 */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold text-base text-[#2D261E]">Edit & Annotate</h2>
          <button
            onClick={() => setCurrentView('edit_mode')}
            className="text-xs font-semibold text-[#6E6559] hover:text-[#2D261E] flex items-center gap-1"
          >
            <span>See all</span>
            <ArrowRight size={12} />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-3">
          {editTools.map((tool, idx) => {
            const Icon = tool.icon;
            return (
              <button
                key={idx}
                onClick={tool.action}
                className="flex flex-col items-center gap-2 p-2.5 rounded-2xl bg-white border border-[#EBE4D8] warm-shadow-sm hover:border-[#F5A623] hover:scale-105 active:scale-95 transition-all group cursor-pointer"
              >
                <div className={`w-12 h-12 rounded-xl ${tool.bg} ${tool.color} flex items-center justify-center group-hover:warm-glow transition-all`}>
                  <Icon size={20} />
                </div>
                <span className="text-[11px] font-semibold text-[#2D261E] text-center tracking-tight leading-tight">
                  {tool.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Engineering Blueprint Tools (Warm Paper Projects) */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold text-base text-[#2D261E]">Engineering & Takeoff</h2>
          <button
            onClick={() => setCurrentView('drawing_canvas')}
            className="text-xs font-semibold text-[#6E6559] hover:text-[#2D261E] flex items-center gap-1"
          >
            <span>Open Canvas</span>
            <ArrowRight size={12} />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-3">
          {engineeringTools.map((tool, idx) => {
            const Icon = tool.icon;
            return (
              <button
                key={idx}
                onClick={tool.action}
                className="flex flex-col items-center gap-2 p-2.5 rounded-2xl bg-white border border-[#EBE4D8] warm-shadow-sm hover:border-[#F5A623] hover:scale-105 active:scale-95 transition-all group cursor-pointer"
              >
                <div className={`w-12 h-12 rounded-xl ${tool.bg} ${tool.color} flex items-center justify-center group-hover:warm-glow transition-all`}>
                  <Icon size={20} />
                </div>
                <span className="text-[11px] font-semibold text-[#2D261E] text-center tracking-tight leading-tight">
                  {tool.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

