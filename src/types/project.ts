export type Discipline =
  | 'Architectural'
  | 'Structural'
  | 'MEP'
  | 'Civil'
  | 'Electrical'
  | 'Plumbing'
  | 'Fire Protection'
  | 'Landscape';

export type ReviewStatus =
  | 'Needs Review'
  | 'In Progress'
  | 'Approved'
  | 'Approved as Noted'
  | 'Revision Required'
  | 'Rejected'
  | string;

export interface DrawingRevision {
  id: string;
  revisionIndex: number;
  revisionLabel: string; // Rev A, Rev B, Rev C
  documentId: string; // Links to actual PDF blob in IndexedDB
  uploadedBy: string;
  uploadedAt: string;
  notes?: string;
  sha256?: string;
}

export interface DrawingHyperlink {
  id: string;
  sourceSheetId: string;
  sourcePage: number;
  coordU: number;
  coordV: number;
  label: string; // e.g., "3 / S-201"
  targetSheetId: string;
}

export interface DrawingSheet {
  id: string;
  projectId: string;
  packageId?: string;
  documentId: string; // Current active revision PDF ID in IndexedDB
  sheetNumber: string; // e.g., A-101
  title: string;       // e.g., Ground Floor Plan
  discipline: Discipline;
  tags: string[];
  revision: string;    // e.g., Rev C
  revisionIndex: number;
  revisions: DrawingRevision[];
  assignedReviewerIds: string[];
  reviewStatus: ReviewStatus;
  date: string;
  scale: string;       // e.g., 1/4" = 1'-0"
  thumbnailDataUrl?: string;
  hyperlinks?: DrawingHyperlink[];
}

export interface DrawingPackage {
  id: string;
  projectId: string;
  title: string;
  originalFileName: string;
  uploadDate: string;
  totalSheets: number;
  fileSize: string;
  uploadedBy: string;
}

export interface MarkupLayer {
  id: string;
  sheetId: string;
  name: string;
  type: 'public' | 'private' | 'discipline';
  color: string;
  isVisible: boolean;
  isLocked: boolean;
  ownerId: string;
  authorName: string;
  annotationCount: number;
}

export interface ReviewApproval {
  id: string;
  reviewSetId: string;
  sheetId: string;
  revisionLabel: string;
  reviewerId: string;
  reviewerName: string;
  decision: ReviewStatus;
  comments: string;
  signatureDataUrl?: string;
  signedAt: string;
}

export interface ReviewSet {
  id: string;
  projectId: string;
  name: string;
  deadline: string;
  status: ReviewStatus;
  sheetIds: string[];
  reviewerIds: string[];
  approvals: ReviewApproval[];
  createdBy: string;
  createdAt: string;
}

export interface Workspace {
  id: string;
  organizationId: string;
  name: string;
  description: string;
  color: string;
  createdAt: string;
}

export interface Project {
  id: string;
  workspaceId: string;
  code: string;        // e.g., PRJ-NORTH-TOWER
  name: string;
  description: string;
  ownerId: string;
  ownerName: string;
  status: 'Active' | 'In Review' | 'Permit Issued' | 'Archived';
  memberIds: string[];
  memberCount: number;
  sheetCount: number;
  openIssuesCount: number;
  currentDiscipline: string;
  updatedAt: string;
  sheets: DrawingSheet[];
  packages: DrawingPackage[];
  reviewSets: ReviewSet[];
  documentIds: string[];
}
