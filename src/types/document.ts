export type DocumentFormat =
  | 'pdf'
  | 'docx'
  | 'doc'
  | 'xlsx'
  | 'xls'
  | 'pptx'
  | 'ppt'
  | 'txt'
  | 'rtf'
  | 'html'
  | 'jpg'
  | 'jpeg'
  | 'png'
  | 'webp'
  | 'tiff'
  | 'csv'
  | 'odt'
  | 'ods'
  | 'odp'
  | 'image';

export const ALL_SUPPORTED_FORMATS: { ext: DocumentFormat; label: string; mime: string; group: string }[] = [
  { ext: 'pdf', label: 'PDF Document (.pdf)', mime: 'application/pdf', group: 'Document' },
  { ext: 'docx', label: 'Word Document (.docx)', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', group: 'Document' },
  { ext: 'doc', label: 'Word 97-2003 (.doc)', mime: 'application/msword', group: 'Document' },
  { ext: 'odt', label: 'OpenDocument Text (.odt)', mime: 'application/vnd.oasis.opendocument.text', group: 'Document' },
  { ext: 'rtf', label: 'Rich Text Format (.rtf)', mime: 'application/rtf', group: 'Document' },
  { ext: 'txt', label: 'Plain Text (.txt)', mime: 'text/plain', group: 'Document' },
  { ext: 'html', label: 'Web Page (.html)', mime: 'text/html', group: 'Document' },
  { ext: 'xlsx', label: 'Excel Workbook (.xlsx)', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', group: 'Spreadsheet' },
  { ext: 'xls', label: 'Excel 97-2003 (.xls)', mime: 'application/vnd.ms-excel', group: 'Spreadsheet' },
  { ext: 'ods', label: 'OpenDocument Spreadsheet (.ods)', mime: 'application/vnd.oasis.opendocument.spreadsheet', group: 'Spreadsheet' },
  { ext: 'csv', label: 'CSV Table (.csv)', mime: 'text/csv', group: 'Spreadsheet' },
  { ext: 'pptx', label: 'PowerPoint (.pptx)', mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', group: 'Presentation' },
  { ext: 'ppt', label: 'PowerPoint 97-2003 (.ppt)', mime: 'application/vnd.ms-powerpoint', group: 'Presentation' },
  { ext: 'odp', label: 'OpenDocument Presentation (.odp)', mime: 'application/vnd.oasis.opendocument.presentation', group: 'Presentation' },
  { ext: 'png', label: 'PNG Image (.png)', mime: 'image/png', group: 'Image' },
  { ext: 'jpg', label: 'JPEG Image (.jpg)', mime: 'image/jpeg', group: 'Image' },
  { ext: 'jpeg', label: 'JPEG Image (.jpeg)', mime: 'image/jpeg', group: 'Image' },
  { ext: 'webp', label: 'WebP Image (.webp)', mime: 'image/webp', group: 'Image' },
  { ext: 'tiff', label: 'TIFF Image (.tiff)', mime: 'image/tiff', group: 'Image' },
];

export interface DocumentItem {
  id: string;
  title: string;
  format: DocumentFormat;
  mimeType: string;
  sizeBytes: number;
  size: string;
  updatedAt: string;
  pageCount: number;
  sha256?: string;
  isFavorite?: boolean;
  folder?: string;
  tags?: string[];
  encrypted?: boolean;
  ocrCompleted?: boolean;
  extractedText?: string[];
  projectId?: string;
  source?: 'local' | 'project' | 'cloud';
}

export interface BookmarkItem {
  id: string;
  documentId: string;
  pageNumber: number;
  title: string;
  createdAt: string;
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
