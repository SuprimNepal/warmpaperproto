export type RoleName =
  | 'Owner'
  | 'Administrator'
  | 'Project Manager'
  | 'Collaborator'
  | 'Reviewer'
  | 'Reader'
  | 'Guest';

export type PermissionKey =
  | 'org.manage'
  | 'team.invite'
  | 'team.revoke'
  | 'project.create'
  | 'project.archive'
  | 'drawing.upload'
  | 'drawing.delete'
  | 'drawing.view'
  | 'markup.public'
  | 'markup.private'
  | 'markup.publish'
  | 'markup.delete_others'
  | 'task.create'
  | 'task.edit'
  | 'issue.verify'
  | 'comment.post'
  | 'review.manage'
  | 'review.approve'
  | 'export.download'
  | 'audit.view';

export interface Organization {
  id: string;
  name: string;
  slug: string;
  plan: 'Starter' | 'Pro' | 'Enterprise';
  createdAt: string;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: RoleName;
  trade?: string;
  status: 'Active' | 'Invited' | 'Revoked' | 'Expired';
  expiresAt?: string;
  joinedAt: string;
}

export interface PermissionAuditEntry {
  id: string;
  actorName: string;
  targetName: string;
  action: string;
  previousRole?: RoleName;
  newRole?: RoleName;
  timestamp: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  category: 'mention' | 'review' | 'task' | 'revision' | 'sync' | 'system';
  read: boolean;
  targetView?: string;
  targetProjectId?: string;
  targetSheetId?: string;
  targetPinId?: string;
  createdAt: string;
}

export interface OfflineMutation {
  id: string;
  entityType: 'annotation' | 'task' | 'comment' | 'layer' | 'document' | 'review';
  entityId: string;
  operation: 'create' | 'update' | 'delete';
  payload: unknown;
  timestamp: string;
  status: 'queued' | 'synced' | 'conflict';
  conflictReason?: string;
}

export interface IntegrationConfig {
  id: 'google_drive' | 'onedrive' | 'dropbox' | 'ms_teams' | 'revit' | 'procore' | 'aconex';
  name: string;
  category: 'Cloud Storage' | 'Communication' | 'AEC & BIM';
  description: string;
  connected: boolean;
  endpointUrl?: string;
  apiClientId?: string;
  webhookUrl?: string;
  lastSyncAt?: string;
  authMode: 'OAuth2 PKCE' | 'Webhook / Bot' | 'Autodesk Platform Services OAuth2';
}

export interface AIConsentSettings {
  externalConsentGranted: boolean;
  consentedAt?: string;
  provider: 'local_extractive' | 'openai_compatible' | 'gemini_api';
  apiBaseUrl: string;
  apiKey: string;
  model: string;
}
