import React from 'react';
import { FileText, FileSpreadsheet, Presentation, Image as ImageIcon, FileCode, File } from 'lucide-react';
import type { DocumentFormat } from '../../types/document';

interface FormatBadgeProps {
  format: DocumentFormat;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

export const FormatBadge: React.FC<FormatBadgeProps> = ({ format, size = 'md', showLabel = false }) => {
  const sizeClasses = {
    sm: 'w-7 h-7 text-xs rounded-md',
    md: 'w-9 h-9 text-xs rounded-lg',
    lg: 'w-12 h-12 text-sm rounded-xl',
  };

  const iconSizes = {
    sm: 14,
    md: 18,
    lg: 24,
  };

  const getFormatDetails = () => {
    switch (format) {
      case 'pdf':
        return {
          bg: 'bg-[#E53935]',
          label: 'PDF',
          icon: FileText,
          lightBg: 'bg-[#FDE8E8]',
          textColor: 'text-[#E53935]',
        };
      case 'docx':
        return {
          bg: 'bg-[#1E88E5]',
          label: 'W',
          icon: FileText,
          lightBg: 'bg-[#E3F2FD]',
          textColor: 'text-[#1E88E5]',
        };
      case 'xlsx':
        return {
          bg: 'bg-[#43A047]',
          label: 'X',
          icon: FileSpreadsheet,
          lightBg: 'bg-[#E8F5E9]',
          textColor: 'text-[#43A047]',
        };
      case 'pptx':
        return {
          bg: 'bg-[#FB8C00]',
          label: 'P',
          icon: Presentation,
          lightBg: 'bg-[#FFF3E0]',
          textColor: 'text-[#FB8C00]',
        };
      case 'image':
        return {
          bg: 'bg-[#8E24AA]',
          label: 'IMG',
          icon: ImageIcon,
          lightBg: 'bg-[#F3E5F5]',
          textColor: 'text-[#8E24AA]',
        };
      default:
        return {
          bg: 'bg-[#6E6559]',
          label: 'DOC',
          icon: File,
          lightBg: 'bg-[#F3EDE4]',
          textColor: 'text-[#6E6559]',
        };
    }
  };

  const details = getFormatDetails();

  return (
    <div className="flex items-center gap-2">
      <div
        className={`${sizeClasses[size]} ${details.bg} text-white font-bold flex items-center justify-center shadow-sm select-none shrink-0`}
      >
        <span>{details.label}</span>
      </div>
      {showLabel && (
        <span className={`font-semibold capitalize text-xs ${details.textColor}`}>
          {format.toUpperCase()}
        </span>
      )}
    </div>
  );
};

