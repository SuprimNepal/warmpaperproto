import React from 'react';
import { useApp } from '../../context/AppContext';
import {
  FolderKanban,
  FileCheck2,
  Users,
  Layers,
  ArrowRight,
  Upload,
  Plus,
  Compass,
} from 'lucide-react';

export const ProjectsView: React.FC = () => {
  const { projects, setSelectedProject, setSelectedSheet, setCurrentView } = useApp();
  const currentProject = projects[0];

  return (
    <div className="flex flex-col gap-6 p-4 max-w-2xl mx-auto pb-24">
      {/* Header */}
      <div className="flex items-center justify-between pt-2">
        <div>
          <h1 className="text-2xl font-extrabold text-[#2D261E]">Projects</h1>
          <p className="text-xs text-[#6E6559]">Engineering Drawings, Revisions & Review Sets</p>
        </div>
        <button
          onClick={() => setCurrentView('drawing_canvas')}
          className="px-3.5 py-2 bg-[#F5A623] hover:bg-[#EAA023] text-[#2D261E] text-xs font-bold rounded-xl warm-shadow-sm flex items-center gap-1.5 transition-all"
        >
          <Compass size={14} />
          <span>Open Canvas</span>
        </button>
      </div>

      {/* Active Project Card */}
      <div className="p-5 rounded-3xl bg-white border border-[#EBE4D8] warm-shadow-md">
        <div className="flex items-center justify-between mb-2">
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#FEF6E8] text-[#D98200] border border-[#F5A623]/30 uppercase">
            {currentProject.code}
          </span>
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#E8F5E9] text-[#2E7D32]">
            {currentProject.status}
          </span>
        </div>

        <h2 className="text-lg font-extrabold text-[#2D261E] mb-1">
          {currentProject.name}
        </h2>
        <p className="text-xs text-[#6E6559] mb-4">
          {currentProject.description}
        </p>

        {/* Project Stats Banner */}
        <div className="grid grid-cols-3 gap-2 p-3 bg-[#FAF6F0] rounded-2xl border border-[#EBE4D8] text-center mb-4">
          <div>
            <div className="text-base font-extrabold text-[#2D261E]">{currentProject.sheetCount}</div>
            <div className="text-[10px] font-semibold text-[#6E6559]">Sheets</div>
          </div>
          <div>
            <div className="text-base font-extrabold text-[#F5A623]">{currentProject.openIssuesCount}</div>
            <div className="text-[10px] font-semibold text-[#6E6559]">Open Pins</div>
          </div>
          <div>
            <div className="text-base font-extrabold text-[#2D261E]">{currentProject.memberCount}</div>
            <div className="text-[10px] font-semibold text-[#6E6559]">Members</div>
          </div>
        </div>

        {/* Drawing Sheets Ingestion List */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-[#6E6559]">
            <span>Drawing Package Sheets (Split & Indexed)</span>
            <span>Revision</span>
          </div>

          {currentProject.sheets.map((sheet) => (
            <div
              key={sheet.id}
              onClick={() => {
                setSelectedProject(currentProject);
                setSelectedSheet(sheet);
                setCurrentView('drawing_canvas');
              }}
              className="flex items-center justify-between p-3 rounded-2xl bg-[#FAF6F0]/60 border border-[#EBE4D8] hover:border-[#F5A623] hover:bg-white transition-all cursor-pointer group"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#2D261E] text-white flex items-center justify-center text-xs font-extrabold">
                  {sheet.sheetNumber.split('-')[0]}
                </div>
                <div>
                  <div className="font-bold text-xs text-[#2D261E] group-hover:text-[#F5A623] transition-colors">
                    {sheet.sheetNumber} — {sheet.title}
                  </div>
                  <div className="text-[10px] text-[#6E6559]">
                    Scale: {sheet.scale} • {sheet.date}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#E3F2FD] text-[#1E88E5]">
                  {sheet.revision}
                </span>
                <ArrowRight size={14} className="text-[#9C9184] group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

