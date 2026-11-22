import React, { useState, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { PinMarker } from '../common/PinMarker';
import { RadialToolDial } from '../common/RadialToolDial';
import {
  ArrowLeft,
  Layers,
  Ruler,
  Compass,
  MapPin,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Sparkles,
  RotateCw,
  Maximize2,
  ZoomIn,
  ZoomOut,
  Sliders,
  CheckCircle,
  Plus,
} from 'lucide-react';

export const DrawingCanvasView: React.FC = () => {
  const {
    setCurrentView,
    selectedProject,
    selectedSheet,
    setSelectedSheet,
    activeRevision,
    setActiveRevision,
    isOverlayDiffEnabled,
    setIsOverlayDiffEnabled,
    layers,
    toggleLayerVisibility,
    toggleLayerLock,
    taskPins,
    selectedPin,
    setSelectedPin,
    addTaskPin,
    activeTool,
    setActiveTool,
    activeColor,
  } = useApp();

  const [zoomLevel, setZoomLevel] = useState(100);
  const [showLayerDrawer, setShowLayerDrawer] = useState(false);
  const [radialPos, setRadialPos] = useState({ x: 0, y: 0 });
  const [isRadialOpen, setIsRadialOpen] = useState(false);
  const canvasRef = useRef<HTMLDivElement>(null);

  const sheets = selectedProject?.sheets || [];
  const activeSheet = selectedSheet || sheets[0];

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const u = Math.max(0, Math.min(1, x / rect.width));
    const v = Math.max(0, Math.min(1, y / rect.height));

    if (activeTool === 'task_pin') {
      const newPin = {
        id: `pin-${Date.now()}`,
        taskNumber: `#TSK-${Math.floor(100 + Math.random() * 900)}`,
        title: 'New Blueprint Coordination Item',
        description: 'Verify dimensions and MEP routing at this coordinate.',
        sheetId: activeSheet.id,
        coordU: u,
        coordV: v,
        status: 'open' as const,
        priority: 'high' as const,
        category: 'Punch List' as const,
        assignee: { name: 'Alex Miller', trade: 'Field QA' },
        dueDate: 'Next Week',
        commentsCount: 1,
        photosCount: 0,
        createdAt: 'Just now',
      };
      addTaskPin(newPin);
      setSelectedPin(newPin);
    } else {
      // Open Radial Tool Dial on canvas click if not clicking existing pin
      setRadialPos({ x: e.clientX, y: e.clientY });
      setIsRadialOpen(true);
    }
  };

  return (
    <div className="min-h-screen bg-[#2D261E] flex flex-col justify-between select-none relative overflow-hidden">
      {/* Canvas Top Bar */}
      <div className="bg-[#FAF6F0] border-b border-[#EBE4D8] px-4 py-2.5 flex items-center justify-between z-30 warm-shadow-sm">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setCurrentView('projects')}
            className="w-9 h-9 rounded-full bg-white border border-[#EBE4D8] flex items-center justify-center text-[#2D261E] hover:bg-[#FAF6F0]"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-sm text-[#2D261E]">
                {activeSheet.sheetNumber} — {activeSheet.title}
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#FEF6E8] text-[#D98200] border border-[#F5A623]/30">
                {activeSheet.revision}
              </span>
            </div>
            <div className="text-[10px] text-[#6E6559]">
              Scale: {activeSheet.scale} (Calibrated) • {selectedProject?.name}
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {/* Revision Overlay Diff Toggle */}
          <button
            onClick={() => setIsOverlayDiffEnabled(!isOverlayDiffEnabled)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              isOverlayDiffEnabled
                ? 'bg-[#E53935] text-white warm-shadow-sm ring-2 ring-[#B71C1C]'
                : 'bg-white border border-[#EBE4D8] text-[#6E6559] hover:bg-[#FAF6F0]'
            }`}
          >
            <Sliders size={14} />
            <span>Overlay Diff</span>
          </button>

          {/* Layer Drawer Trigger */}
          <button
            onClick={() => setShowLayerDrawer(!showLayerDrawer)}
            className="px-3 py-1.5 bg-white border border-[#EBE4D8] text-[#2D261E] rounded-xl text-xs font-bold flex items-center gap-1.5 hover:bg-[#FAF6F0]"
          >
            <Layers size={14} className="text-[#F5A623]" />
            <span>Layers ({layers.filter((l) => l.isVisible).length})</span>
          </button>
        </div>
      </div>

      {/* Sheet Tabs Bar matching Multi-Document Drawing Workspace */}
      <div className="bg-[#FAF6F0] px-4 py-1.5 border-b border-[#EBE4D8] flex items-center gap-2 overflow-x-auto no-scrollbar z-20">
        {sheets.map((sheet) => (
          <button
            key={sheet.id}
            onClick={() => setSelectedSheet(sheet)}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
              activeSheet.id === sheet.id
                ? 'bg-[#2D261E] text-white'
                : 'bg-white border border-[#EBE4D8] text-[#6E6559] hover:bg-[#FAF6F0]'
            }`}
          >
            {sheet.sheetNumber}
          </button>
        ))}
      </div>

      {/* Main Interactive Blueprint Canvas Viewport */}
      <div className="flex-1 bg-[#1A1815] relative flex items-center justify-center p-4 overflow-auto">
        {/* Architectural Drawing Sheet Surface */}
        <div
          ref={canvasRef}
          onClick={handleCanvasClick}
          className={`w-full max-w-4xl aspect-[1.414/1] bg-white rounded-lg warm-shadow-lg relative overflow-hidden transition-all cursor-crosshair ${
            isOverlayDiffEnabled ? 'ring-4 ring-[#E53935]/40' : ''
          }`}
          style={{ transform: `scale(${zoomLevel / 100})`, transformOrigin: 'center center' }}
        >
          {/* Blueprint Grid / Architectural Cad Lines SVG Simulation */}
          <svg className="w-full h-full pointer-events-none absolute inset-0 opacity-80" viewBox="0 0 800 565">
            {/* Grid Lines */}
            <defs>
              <pattern id="cadGrid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#EBE4D8" strokeWidth="0.5" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#cadGrid)" />

            {/* Simulated Architectural Floor Plan Walls */}
            <g stroke="#2D261E" strokeWidth="2.5" fill="none">
              {/* Outer perimeter walls */}
              <rect x="60" y="60" width="680" height="445" />
              {/* Corridor */}
              <line x1="60" y1="200" x2="740" y2="200" />
              <line x1="60" y1="260" x2="740" y2="260" />
              {/* Rooms */}
              <line x1="220" y1="60" x2="220" y2="200" />
              <line x1="380" y1="60" x2="380" y2="200" />
              <line x1="540" y1="60" x2="540" y2="200" />
              <line x1="300" y1="260" x2="300" y2="505" />
              <line x1="500" y1="260" x2="500" y2="505" />
            </g>

            {/* Structural Column Grids (A, B, C, D / 1, 2, 3, 4) */}
            <g fill="#2D261E" fontSize="11" fontWeight="bold" fontFamily="Plus Jakarta Sans">
              <circle cx="60" cy="40" r="12" fill="#FEF6E8" stroke="#D98200" strokeWidth="1" />
              <text x="56" y="44">A</text>
              <circle cx="220" cy="40" r="12" fill="#FEF6E8" stroke="#D98200" strokeWidth="1" />
              <text x="216" y="44">B</text>
              <circle cx="380" cy="40" r="12" fill="#FEF6E8" stroke="#D98200" strokeWidth="1" />
              <text x="376" y="44">C</text>
              <circle cx="540" cy="40" r="12" fill="#FEF6E8" stroke="#D98200" strokeWidth="1" />
              <text x="536" y="44">D</text>
            </g>

            {/* Calibrated Dimension Lines */}
            <g stroke="#F5A623" strokeWidth="1.2" fill="#F5A623">
              <line x1="60" y1="80" x2="220" y2="80" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
              <text x="115" y="75" fontSize="10" fontWeight="bold">24' - 0"</text>
            </g>

            {/* Revision Diff Overlay Elements (If enabled: Old in Magenta, New in Cyan) */}
            {isOverlayDiffEnabled && (
              <g stroke="#E53935" strokeWidth="3" strokeDasharray="4 2">
                {/* Changed Duct Routing */}
                <path d="M 240 120 L 360 120 L 360 180" fill="none" />
                <text x="250" y="112" fill="#E53935" fontSize="9" fontWeight="bold">REV C: DUCT RELOCATED</text>
              </g>
            )}

            {/* Title Block in Bottom Right Corner */}
            <g transform="translate(560, 430)">
              <rect width="180" height="75" fill="#FAF6F0" stroke="#2D261E" strokeWidth="1.5" />
              <text x="10" y="20" fontSize="10" fontWeight="bold" fill="#2D261E">WARM PAPER PROJECTS</text>
              <text x="10" y="38" fontSize="12" fontWeight="800" fill="#2D261E">{activeSheet.sheetNumber}</text>
              <text x="10" y="52" fontSize="9" fill="#6E6559">{activeSheet.title}</text>
              <text x="10" y="66" fontSize="8" fill="#9C9184">REV: {activeSheet.revision} • 2026-11-22</text>
            </g>
          </svg>

          {/* Spatial Task Pins dropped onto Drawing Coordinates */}
          {taskPins.map((pin) => (
            <PinMarker
              key={pin.id}
              pin={pin}
              isSelected={selectedPin?.id === pin.id}
              onSelect={(p) => setSelectedPin(p)}
            />
          ))}
        </div>
      </div>

      {/* Floating Canvas Radial Dial (Stylus Quick Switcher) */}
      <RadialToolDial
        isOpen={isRadialOpen}
        onClose={() => setIsRadialOpen(false)}
        position={radialPos}
        activeTool={activeTool}
        onSelectTool={(tool) => setActiveTool(tool)}
      />

      {/* Bottom Floating Canvas Toolbar */}
      <div className="bg-[#FAF6F0] border-t border-[#EBE4D8] p-3 flex items-center justify-between z-30">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTool('pen')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
              activeTool === 'pen' ? 'bg-[#F5A623] text-[#2D261E] warm-shadow-sm' : 'bg-white border border-[#EBE4D8] text-[#6E6559]'
            }`}
          >
            <span>Pen (16ms)</span>
          </button>
          <button
            onClick={() => setActiveTool('measure_len')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
              activeTool === 'measure_len' ? 'bg-[#F5A623] text-[#2D261E] warm-shadow-sm' : 'bg-white border border-[#EBE4D8] text-[#6E6559]'
            }`}
          >
            <Ruler size={14} />
            <span>Measure</span>
          </button>
          <button
            onClick={() => setActiveTool('task_pin')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
              activeTool === 'task_pin' ? 'bg-[#F5A623] text-[#2D261E] warm-shadow-sm' : 'bg-white border border-[#EBE4D8] text-[#6E6559]'
            }`}
          >
            <MapPin size={14} />
            <span>Drop Pin</span>
          </button>
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center gap-2 bg-white px-3 py-1 rounded-xl border border-[#EBE4D8]">
          <button
            onClick={() => setZoomLevel((z) => Math.max(50, z - 15))}
            className="text-[#6E6559] hover:text-[#2D261E]"
          >
            <ZoomOut size={16} />
          </button>
          <span className="text-xs font-bold text-[#2D261E] min-w-[45px] text-center">
            {zoomLevel}%
          </span>
          <button
            onClick={() => setZoomLevel((z) => Math.min(250, z + 15))}
            className="text-[#6E6559] hover:text-[#2D261E]"
          >
            <ZoomIn size={16} />
          </button>
        </div>
      </div>

      {/* Multi-Layer Management Drawer */}
      {showLayerDrawer && (
        <div className="absolute right-0 top-0 bottom-0 w-80 bg-white border-l border-[#EBE4D8] warm-shadow-lg z-40 p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[#F3EDE4] mb-3">
              <h3 className="font-extrabold text-sm text-[#2D261E] flex items-center gap-2">
                <Layers size={16} className="text-[#F5A623]" />
                <span>Markup Layers</span>
              </h3>
              <button
                onClick={() => setShowLayerDrawer(false)}
                className="text-xs text-[#9C9184] hover:text-[#2D261E]"
              >
                Close
              </button>
            </div>

            <div className="space-y-2.5">
              {layers.map((layer) => (
                <div
                  key={layer.id}
                  className="p-3 rounded-2xl bg-[#FAF6F0] border border-[#EBE4D8] flex items-center justify-between"
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-3.5 h-3.5 rounded-full"
                      style={{ backgroundColor: layer.color }}
                    ></div>
                    <div>
                      <div className="font-bold text-xs text-[#2D261E]">{layer.name}</div>
                      <div className="text-[10px] text-[#6E6559]">{layer.authorName}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => toggleLayerLock(layer.id)}
                      className="p-1 text-[#6E6559] hover:text-[#2D261E]"
                    >
                      {layer.isLocked ? <Lock size={14} /> : <Unlock size={14} />}
                    </button>
                    <button
                      onClick={() => toggleLayerVisibility(layer.id)}
                      className="p-1 text-[#6E6559] hover:text-[#2D261E]"
                    >
                      {layer.isVisible ? <Eye size={14} className="text-[#F5A623]" /> : <EyeOff size={14} />}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button className="w-full py-2.5 bg-[#F2EDE4] hover:bg-[#E8E0D2] text-[#2D261E] text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all">
            <Plus size={14} />
            <span>Add New Layer</span>
          </button>
        </div>
      )}

      {/* Selected Task Pin Detail Inspector Drawer */}
      {selectedPin && (
        <div className="absolute left-4 bottom-16 w-80 bg-white rounded-3xl p-4 border border-[#EBE4D8] warm-shadow-lg z-40 animate-fade-in">
          <div className="flex items-center justify-between mb-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-[#FEF6E8] text-[#D98200] border border-[#F5A623]/30">
              {selectedPin.taskNumber}
            </span>
            <button
              onClick={() => setSelectedPin(null)}
              className="text-xs text-[#9C9184] hover:text-[#2D261E]"
            >
              ✕
            </button>
          </div>
          <h4 className="font-bold text-sm text-[#2D261E] mb-1">{selectedPin.title}</h4>
          <p className="text-xs text-[#6E6559] mb-3">{selectedPin.description}</p>
          <div className="flex items-center justify-between text-xs text-[#6E6559] pt-2 border-t border-[#F3EDE4]">
            <span>Assignee: <strong>{selectedPin.assignee.name}</strong></span>
            <span className="font-bold text-[#E53935] capitalize">{selectedPin.priority}</span>
          </div>
        </div>
      )}
    </div>
  );
};

