export type TaskPriority = 'low' | 'medium' | 'high' | 'critical';
export type TaskStatus = 'open' | 'in_progress' | 'review' | 'completed' | 'void' | string;
export type IssueType =
  | 'Punch List'
  | 'RFI'
  | 'Safety Hazard'
  | 'Clash'
  | 'Design Modification'
  | 'Code Violation'
  | string;

export interface TaskAttachment {
  id: string;
  name: string;
  mimeType: string;
  size: string;
  dataUrl: string;
  isPhoto: boolean;
  createdAt: string;
}

export interface TaskComment {
  id: string;
  parentId?: string;
  authorId: string;
  authorName: string;
  body: string;
  mentions: string[];
  audioDataUrl?: string;
  createdAt: string;
}

export interface TaskActivity {
  id: string;
  actorName: string;
  action: string;
  timestamp: string;
}

export interface TaskPin {
  id: string;
  kind: 'task' | 'issue';
  projectId: string;
  listName: string;
  taskNumber: string;  // e.g., #TSK-104 or #ISSUE-088
  title: string;
  description: string;
  sheetId?: string;
  revisionId?: string;
  pageNumber?: number;
  coordU: number;      // Normalized 0.0 - 1.0 (X)
  coordV: number;      // Normalized 0.0 - 1.0 (Y)
  status: TaskStatus;
  priority: TaskPriority;
  category: string;
  type: IssueType;
  tags: string[];
  colorHex?: string;
  iconName?: string;
  assignee: {
    id: string;
    name: string;
    avatar?: string;
    trade?: string;
  };
  dueDate: string;
  attachments: TaskAttachment[];
  comments: TaskComment[];
  activityHistory: TaskActivity[];
  linkedDocumentIds: string[];
  linkedTaskIds: string[];
  commentsCount: number;
  photosCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CustomTaskConfig {
  taskLists: string[];
  categories: string[];
  types: string[];
  statuses: { id: string; label: string; color: string }[];
  reviewStatuses: { id: string; label: string; color: string }[];
  templates: {
    id: string;
    name: string;
    kind: 'task' | 'issue';
    category: string;
    type: string;
    priority: TaskPriority;
    description: string;
  }[];
}
