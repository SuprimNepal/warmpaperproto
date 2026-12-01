import React from 'react';
import type { DocumentFormat } from '../../types/document';

interface FormatBadgeProps {
  format: DocumentFormat;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

export const FormatBadge: React.FC<FormatBadgeProps> = ({ format, size = 'md', showLabel = false }) => {
  const sizeClasses = {
    sm: 'w-7 h-7 text-[10px] rounded-md',
    md: 'w-9 h-9 text-xs rounded-lg',
    lg: 'w-12 h-12 text-sm rounded-xl',
  };

  const getFormatDetails = () => {
    switch (format) {
      case 'pdf':
        return { bg: 'bg-[#E53935]', label: 'PDF', textColor: 'text-[#E53935]' };
      case 'docx':
      case 'doc':
      case 'odt':
      case 'rtf':
        return { bg: 'bg-[#1E88E5]', label: format === 'docx' || format === 'doc' ? 'W' : format.toUpperCase(), textColor: 'text-[#1E88E5]' };
      case 'xlsx':
      case 'xls':
      case 'ods':
      case 'csv':
        return { bg: 'bg-[#43A047]', label: format === 'csv' ? 'CSV' : 'X', textColor: 'text-[#43A047]' };
      case 'pptx':
      case 'ppt':
      case 'odp':
        return { bg: 'bg-[#FB8C00]', label: 'P', textColor: 'text-[#FB8C00]' };
      case 'jpg':
      case 'jpeg':
      case 'png':
      case 'webp':
      case 'tiff':
      case 'image':
        return { bg: 'bg-[#8E24AA]', label: 'IMG', textColor: 'text-[#8E24AA]' };
      case 'html':
        return { bg: 'bg-[#00897B]', label: 'HTML', textColor: 'text-[#00897B]' };
      default:
        return { bg: 'bg-[#6E6559]', label: 'TXT', textColor: 'text-[#6E6559]' };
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
        <span className={`font-semibold uppercase text-xs ${details.textColor}`}>
          {format}
        </span>
      )}
    </div>
  );
};
