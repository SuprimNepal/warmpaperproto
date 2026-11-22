import React from 'react';
import { Pen, Highlighter, Eraser, Ruler, MessageSquare, MapPin, Sparkles, X } from 'lucide-react';

interface RadialToolDialProps {
  isOpen: boolean;
  onClose: () => void;
  position: { x: number; y: number };
  activeTool: string;
  onSelectTool: (tool: string) => void;
}

export const RadialToolDial: React.FC<RadialToolDialProps> = ({
  isOpen,
  onClose,
  position,
  activeTool,
  onSelectTool,
}) => {
  if (!isOpen) return null;

  const tools = [
    { id: 'pen', label: 'Pen', icon: Pen, angle: 0 },
    { id: 'highlight', label: 'Highlighter', icon: Highlighter, angle: 45 },
    { id: 'eraser', label: 'Eraser', icon: Eraser, angle: 90 },
    { id: 'measure_len', label: 'Measure', icon: Ruler, angle: 135 },
    { id: 'task_pin', label: 'Drop Pin', icon: MapPin, angle: 180 },
    { id: 'comment', label: 'Comment', icon: MessageSquare, angle: 225 },
    { id: 'shapes', label: 'Shapes', icon: Sparkles, angle: 270 },
  ];

  const radius = 80;

  return (
    <div
      className="fixed inset-0 z-50 pointer-events-auto"
      onClick={onClose}
    >
      <div
        className="absolute transform -translate-x-1/2 -translate-y-1/2 select-none"
        style={{ left: position.x, top: position.y }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Central Dial Hub */}
        <div className="w-16 h-16 rounded-full bg-[#FAF6F0] border-2 border-[#EBE4D8] warm-shadow-lg flex items-center justify-center text-[#2D261E] relative z-10 cursor-pointer hover:bg-[#F5A623] transition-colors"
          onClick={onClose}
        >
          <X size={20} />
        </div>

        {/* Orbiting Tool Buttons */}
        {tools.map((tool) => {
          const rad = (tool.angle * Math.PI) / 180;
          const x = Math.cos(rad) * radius;
          const y = Math.sin(rad) * radius;
          const isActive = activeTool === tool.id;
          const Icon = tool.icon;

          return (
            <button
              key={tool.id}
              onClick={() => {
                onSelectTool(tool.id);
                onClose();
              }}
              className={`absolute w-12 h-12 rounded-full flex flex-col items-center justify-center warm-shadow-md transition-all duration-150 transform hover:scale-110 active:scale-95 ${
                isActive
                  ? 'bg-[#F5A623] text-[#2D261E] ring-2 ring-[#D98200]'
                  : 'bg-white hover:bg-[#FAF6F0] text-[#6E6559] border border-[#EBE4D8]'
              }`}
              style={{
                left: `calc(50% + ${x}px - 24px)`,
                top: `calc(50% + ${y}px - 24px)`,
              }}
              title={tool.label}
            >
              <Icon size={18} />
              <span className="text-[9px] font-semibold tracking-tighter mt-0.5">{tool.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

