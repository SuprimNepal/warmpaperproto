export type TaskPriority = 'low' | 'medium' | 'high' | 'critical';
export type TaskStatus = 'open' | 'in_progress' | 'review' | 'completed' | 'void';
export type IssueType = 'Punch List' | 'RFI' | 'Safety Hazard' | 'Clash' | 'Design Modification';

export interface TaskPin {
  id: string;
  taskNumber: string;  // e.g., #TSK-104 or #ISSUE-088
  title: string;
  description: string;
  sheetId: string;
  coordU: number;      // Normalized 0.0 - 1.0 (X)
  coordV: number;      // Normalized 0.0 - 1.0 (Y)
  status: TaskStatus;
  priority: TaskPriority;
  category: IssueType;
  assignee: {
    name: string;
    avatar?: string;
    trade?: string;
  };
  dueDate: string;
  commentsCount: number;
  photosCount: number;
  createdAt: string;
}

