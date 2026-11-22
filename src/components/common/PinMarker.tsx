import React, { useState } from 'react';
import { MapPin, MessageSquare, Clock, User, ChevronRight } from 'lucide-react';
import type { TaskPin } from '../../types/task';

interface PinMarkerProps {
  pin: TaskPin;
  isSelected?: boolean;
  onSelect: (pin: TaskPin) => void;
  scale?: number;
}

export const PinMarker: React.FC<PinMarkerProps> = ({ pin, isSelected = false, onSelect }) => {
  const [showTooltip, setShowTooltip] = useState(false);

  const getPriorityColor = () => {
    switch (pin.priority) {
      case 'critical':
        return 'bg-[#D32F2F] text-white border-[#B71C1C]';
      case 'high':
        return 'bg-[#FB8C00] text-white border-[#E65100]';
      case 'medium':
        return 'bg-[#F5A623] text-[#2D261E] border-[#D98200]';
      case 'low':
      default:
        return 'bg-[#1E88E5] text-white border-[#1565C0]';
    }
  };

  return (
    <div
      className="absolute -translate-x-1/2 -translate-y-full cursor-pointer select-none group z-30"
      style={{
        left: `${pin.coordU * 100}%`,
        top: `${pin.coordV * 100}%`,
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(pin);
      }}
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
    >
      {/* Pin Body */}
      <div className="relative flex flex-col items-center">
        {/* Number Badge */}
        <div
          className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold border shadow-md flex items-center gap-1 transition-transform group-hover:scale-110 ${getPriorityColor()} ${
            isSelected ? 'ring-2 ring-offset-1 ring-[#2D261E]' : ''
          }`}
        >
          <MapPin size={10} className="shrink-0" />
          <span>{pin.taskNumber}</span>
        </div>

        {/* Pin Stem Anchor */}
        <div className="w-1.5 h-2 bg-[#2D261E] rounded-b-full"></div>
      </div>

      {/* Floating Hover Card */}
      {showTooltip && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 bg-white rounded-xl p-3 border border-[#EBE4D8] warm-shadow-lg pointer-events-none z-50">
          <div className="flex items-center justify-between text-[11px] mb-1">
            <span className="font-bold text-[#F5A623] uppercase tracking-wider">{pin.category}</span>
            <span className="text-[#6E6559] capitalize">{pin.status.replace('_', ' ')}</span>
          </div>
          <div className="font-bold text-sm text-[#2D261E] line-clamp-1 mb-2">{pin.title}</div>
          <div className="flex items-center justify-between text-xs text-[#6E6559] pt-2 border-t border-[#F3EDE4]">
            <div className="flex items-center gap-1">
              <User size={12} />
              <span>{pin.assignee.name}</span>
            </div>
            <div className="flex items-center gap-1 text-[#F5A623]">
              <MessageSquare size={12} />
              <span>{pin.commentsCount}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

