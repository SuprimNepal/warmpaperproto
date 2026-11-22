export type DocumentFormat = 'pdf' | 'docx' | 'xlsx' | 'pptx' | 'image' | 'txt' | 'csv';

export interface DocumentItem {
  id: string;
  title: string;
  format: DocumentFormat;
  size: string;
  updatedAt: string;
  pageCount?: number;
  previewUrl?: string;
  isFavorite?: boolean;
}

export interface QuickTool {
  id: string;
  name: string;
  icon: string;
  category: 'conversion' | 'document' | 'annotation' | 'engineering';
  description: string;
  formatBadge?: DocumentFormat;
  popular?: boolean;
}

