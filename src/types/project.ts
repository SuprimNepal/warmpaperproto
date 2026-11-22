export interface DrawingSheet {
  id: string;
  sheetNumber: string; // e.g., A-101
  title: string;       // e.g., Ground Floor Plan
  discipline: 'Architectural' | 'Structural' | 'MEP' | 'Civil' | 'Electrical';
  revision: string;    // e.g., Rev C
  revisionIndex: number;
  date: string;
  scale: string;       // e.g., 1/4" = 1'-0"
  thumbnailUrl?: string;
  pdfUrl?: string;
}

export interface DrawingPackage {
  id: string;
  title: string;
  uploadDate: string;
  totalSheets: number;
  fileSize: string;
}

export interface MarkupLayer {
  id: string;
  name: string;
  type: 'public' | 'private' | 'discipline';
  color: string;
  isVisible: boolean;
  isLocked: boolean;
  authorName: string;
  annotationCount: number;
}

export interface Project {
  id: string;
  code: string;        // e.g., PRJ-NORTH-TOWER
  name: string;
  description: string;
  status: 'In Review' | 'Active' | 'Permit Issued' | 'Archived';
  memberCount: number;
  sheetCount: number;
  openIssuesCount: number;
  currentDiscipline: string;
  updatedAt: string;
  sheets: DrawingSheet[];
}

