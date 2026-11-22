import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  ArrowLeft,
  MoreVertical,
  ChevronLeft,
  ChevronRight,
  Highlighter,
  Pen,
  Type,
  Square,
  Sparkles,
  Save,
  Check,
  Undo2,
  Redo2,
  RotateCw,
  Edit3,
} from 'lucide-react';

interface DocumentViewProps {
  editModeInitial?: boolean;
}

export const DocumentView: React.FC<DocumentViewProps> = ({ editModeInitial = false }) => {
  const { setCurrentView, selectedDocument, activeColor, setActiveColor } = useApp();
  const [isEditMode, setIsEditMode] = useState(editModeInitial);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedTool, setSelectedTool] = useState<'text' | 'highlight' | 'draw' | 'shapes'>('highlight');
  const [userNote, setUserNote] = useState('This document presents the design and implementation of a modern document productivity app.');

  const colorPalette = [
    { hex: '#F5A623', name: 'Yellow' },
    { hex: '#43A047', name: 'Green' },
    { hex: '#1E88E5', name: 'Blue' },
    { hex: '#E53935', name: 'Pink' },
  ];

  return (
    <div className="min-h-screen bg-[#FAF6F0] flex flex-col justify-between max-w-2xl mx-auto pb-4">
      {/* Top Header matching Reference UI Screen 4 & 5 */}
      <div className="flex items-center justify-between p-4 border-b border-[#EBE4D8] bg-[#FAF6F0]/80 backdrop-blur-sm sticky top-0 z-30">
        <button
          onClick={() => setCurrentView('home')}
          className="w-10 h-10 rounded-full bg-white border border-[#EBE4D8] flex items-center justify-center text-[#2D261E] hover:bg-[#FAF6F0] transition-colors"
        >
          <ArrowLeft size={18} />
        </button>

        <h1 className="font-extrabold text-base text-[#2D261E] truncate max-w-[200px]">
          {isEditMode ? 'Edit Mode' : selectedDocument?.title || 'Project_Report.pdf'}
        </h1>

        {isEditMode ? (
          <button
            onClick={() => setIsEditMode(false)}
            className="px-4 py-1.5 bg-[#F5A623] hover:bg-[#EAA023] text-[#2D261E] text-xs font-bold rounded-xl warm-shadow-sm transition-all"
          >
            Save
          </button>
        ) : (
          <button
            onClick={() => setIsEditMode(true)}
            className="w-10 h-10 rounded-full bg-white border border-[#EBE4D8] flex items-center justify-center text-[#2D261E] hover:bg-[#FAF6F0] transition-colors"
          >
            <MoreVertical size={18} />
          </button>
        )}
      </div>

      {/* Document Page Display */}
      <div className="flex-1 flex flex-col items-center justify-center p-4">
        {/* PDF Page Container matching Reference UI Screen 4 & 5 */}
        <div className="w-full max-w-md bg-white rounded-2xl border border-[#EBE4D8] warm-shadow-md overflow-hidden relative min-h-[480px] p-6 flex flex-col justify-between">
          {/* Edit Mode Color Picker Palette matching Reference UI Screen 5 */}
          {isEditMode && (
            <div className="flex items-center justify-center gap-3 p-2 bg-[#FAF6F0] rounded-2xl border border-[#EBE4D8] mb-4">
              {colorPalette.map((color) => (
                <button
                  key={color.hex}
                  onClick={() => setActiveColor(color.hex)}
                  className={`w-6 h-6 rounded-full transition-transform ${
                    activeColor === color.hex ? 'scale-125 ring-2 ring-offset-1 ring-[#2D261E]' : ''
                  }`}
                  style={{ backgroundColor: color.hex }}
                />
              ))}
              <div className="w-px h-5 bg-[#EBE4D8]"></div>
              <button
                onClick={() => setSelectedTool('text')}
                className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${
                  selectedTool === 'text' ? 'bg-[#F5A623] text-[#2D261E]' : 'text-[#6E6559]'
                }`}
              >
                T
              </button>
            </div>
          )}

          {/* Document Content */}
          <div className="flex flex-col gap-4">
            <h2 className="text-2xl font-extrabold text-[#2D261E]">Project Report</h2>
            <p className="text-xs font-medium text-[#6E6559]">Document Productivity App</p>

            {/* Document Cover Image / Architecture Blueprint Graphic */}
            <div className="w-full h-44 rounded-xl bg-gradient-to-tr from-[#FAF6F0] to-[#FEF6E8] border border-[#EBE4D8] overflow-hidden relative flex items-center justify-center p-3">
              {/* Modern Glass Facade Architectural Mockup */}
              <div className="w-full h-full relative flex items-end justify-center">
                <div className="w-24 h-36 bg-[#2D261E] rounded-t-lg opacity-85 transform -skew-x-6 border-r border-[#FAF6F0]"></div>
                <div className="w-28 h-40 bg-[#F5A623] rounded-t-lg opacity-90 transform -skew-x-6 border-l border-white shadow-lg"></div>
                <div className="w-16 h-28 bg-[#1E88E5] rounded-t-lg opacity-80 transform -skew-x-6 border-l border-white"></div>
              </div>
            </div>

            {/* Highlighted text block or note input matching Reference UI Screen 5 */}
            {isEditMode ? (
              <div className="flex flex-col gap-2 mt-2">
                <div
                  className="p-3 rounded-xl text-xs font-medium leading-relaxed"
                  style={{ backgroundColor: `${activeColor}33`, borderLeft: `4px solid ${activeColor}` }}
                >
                  {userNote}
                </div>
                <div className="relative border border-dashed border-[#EBE4D8] rounded-xl p-3 bg-[#FAF6F0]/50">
                  <textarea
                    value={userNote}
                    onChange={(e) => setUserNote(e.target.value)}
                    placeholder="Your Note Here..."
                    rows={2}
                    className="w-full bg-transparent text-xs text-[#2D261E] focus:outline-none resize-none"
                  />
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#6E6559] leading-relaxed">
                Warm Paper integrates professional vector drawing markups, multi-revision overlays, and spatial task pins with an organic, tactile aesthetic.
              </p>
            )}
          </div>

          {/* Reading Progress Indicator */}
          <div className="text-[10px] text-[#9C9184] text-center pt-4">
            Confidential • Engineering Draft
          </div>
        </div>

        {/* Page Navigation Bar matching Reference UI Screen 4 (< 1 / 26 >) */}
        {!isEditMode && (
          <div className="flex items-center gap-4 mt-4 px-4 py-2 bg-white rounded-2xl border border-[#EBE4D8] warm-shadow-sm">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="p-1 text-[#6E6559] hover:text-[#2D261E]"
            >
              <ChevronLeft size={18} />
            </button>
            <span className="text-xs font-bold text-[#2D261E] min-w-[50px] text-center">
              {currentPage} / {selectedDocument?.pageCount || 26}
            </span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(selectedDocument?.pageCount || 26, p + 1))}
              className="p-1 text-[#6E6559] hover:text-[#2D261E]"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}
      </div>

      {/* Bottom Annotation Toolbar matching Reference UI Screen 4 & 5 */}
      <div className="p-4 bg-white border-t border-[#EBE4D8] rounded-3xl mx-4 mb-2 warm-shadow-md">
        {isEditMode ? (
          /* Edit Mode Bottom Tools: Text, Highlight, Draw, Shapes */
          <div className="flex items-center justify-around">
            <button
              onClick={() => setSelectedTool('text')}
              className={`flex flex-col items-center gap-1 text-[11px] font-semibold ${
                selectedTool === 'text' ? 'text-[#F5A623]' : 'text-[#6E6559]'
              }`}
            >
              <Type size={18} />
              <span>Text</span>
            </button>
            <button
              onClick={() => setSelectedTool('highlight')}
              className={`flex flex-col items-center gap-1 text-[11px] font-semibold ${
                selectedTool === 'highlight' ? 'text-[#F5A623]' : 'text-[#6E6559]'
              }`}
            >
              <Highlighter size={18} />
              <span>Highlight</span>
            </button>
            <button
              onClick={() => setSelectedTool('draw')}
              className={`flex flex-col items-center gap-1 text-[11px] font-semibold ${
                selectedTool === 'draw' ? 'text-[#F5A623]' : 'text-[#6E6559]'
              }`}
            >
              <Pen size={18} />
              <span>Draw</span>
            </button>
            <button
              onClick={() => setSelectedTool('shapes')}
              className={`flex flex-col items-center gap-1 text-[11px] font-semibold ${
                selectedTool === 'shapes' ? 'text-[#F5A623]' : 'text-[#6E6559]'
              }`}
            >
              <Square size={18} />
              <span>Shapes</span>
            </button>
          </div>
        ) : (
          /* Normal Viewer Bottom Tools: Annotate, Highlight, Draw, More */
          <div className="flex items-center justify-around">
            <button
              onClick={() => setIsEditMode(true)}
              className="flex flex-col items-center gap-1 text-[11px] font-semibold text-[#6E6559] hover:text-[#F5A623]"
            >
              <Pen size={18} />
              <span>Annotate</span>
            </button>
            <button
              onClick={() => {
                setIsEditMode(true);
                setSelectedTool('highlight');
              }}
              className="flex flex-col items-center gap-1 text-[11px] font-semibold text-[#6E6559] hover:text-[#F5A623]"
            >
              <Highlighter size={18} />
              <span>Highlight</span>
            </button>
            <button
              onClick={() => {
                setIsEditMode(true);
                setSelectedTool('draw');
              }}
              className="flex flex-col items-center gap-1 text-[11px] font-semibold text-[#6E6559] hover:text-[#F5A623]"
            >
              <Edit3 size={18} />
              <span>Draw</span>
            </button>
            <button
              onClick={() => setCurrentView('drawing_canvas')}
              className="flex flex-col items-center gap-1 text-[11px] font-semibold text-[#6E6559] hover:text-[#F5A623]"
            >
              <Sparkles size={18} />
              <span>More</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
