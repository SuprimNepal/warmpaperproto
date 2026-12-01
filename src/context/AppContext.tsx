import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { DocumentItem, BookmarkItem } from '../types/document';
import type {
  AnnotationHistoryEntry,
  AnnotationObject,
  AnnotationToolType,
  CustomLibraryItem,
  GridMode,
  HatchPattern,
  LineStyle,
  PageCalibration,
} from '../types/annotation';
import type {
  DrawingSheet,
  MarkupLayer,
  Project,
  ReviewSet,
  Workspace,
} from '../types/project';
import type { CustomTaskConfig, TaskComment, TaskPin } from '../types/task';
import type { StickyNote } from '../types/note';
import type {
  AIConsentSettings,
  IntegrationConfig,
  NotificationItem,
  OfflineMutation,
  Organization,
  PermissionAuditEntry,
  RoleName,
  TeamMember,
} from '../types/team';
import {
  computeSha256,
  formatBytes,
  loadState,
  saveBlob,
  saveState,
} from '../services/storage';
import {
  createSampleBlueprintPdf,
  createSampleProjectReportPdf,
  extractPdfTextPerPage,
} from '../services/pdfEngine';
import { hasPermission } from '../services/rbac';

export type AppView =
  | 'splash'
  | 'home'
  | 'documents'
  | 'pdf_studio'
  | 'all_tools'
  | 'projects'
  | 'workspaces'
  | 'tasks'
  | 'notes'
  | 'team'
  | 'notifications'
  | 'settings'
  | 'converter'
  | 'drawing_canvas'
  | 'edit_mode'
  | 'tools';

interface AppContextType {
  isReady: boolean;
  currentView: AppView;
  setCurrentView: (view: AppView) => void;
  readerMode: 'paper' | 'light' | 'sepia' | 'blueprint' | 'night';
  setReaderMode: (mode: 'paper' | 'light' | 'sepia' | 'blueprint' | 'night') => void;
  isOnline: boolean;
  syncStatus: 'synced' | 'syncing' | 'offline';
  wsEndpoint: string;
  setWsEndpoint: (url: string) => void;
  conversionServerUrl: string;
  setConversionServerUrl: (url: string) => void;

  // Documents & Multi-Tab Workspace
  documents: DocumentItem[];
  openDocumentIds: string[];
  selectedDocument: DocumentItem | null;
  setSelectedDocument: (doc: DocumentItem | null) => void;
  openDocumentInStudio: (docId: string, editMode?: boolean) => void;
  closeDocumentTab: (docId: string) => void;
  addDocumentWithBytes: (doc: Omit<DocumentItem, 'size' | 'sha256'>, bytes: Uint8Array) => Promise<DocumentItem>;
  updateDocumentBytes: (docId: string, newBytes: Uint8Array, extra?: Partial<DocumentItem>) => Promise<void>;
  deleteDocument: (docId: string) => Promise<void>;
  bookmarks: BookmarkItem[];
  addBookmark: (documentId: string, pageNumber: number, title: string) => void;
  removeBookmark: (bookmarkId: string) => void;

  // Annotations, Undo/Redo, Libraries & Calibration
  annotations: AnnotationObject[];
  annotationHistory: AnnotationHistoryEntry[];
  addAnnotation: (ann: AnnotationObject) => void;
  updateAnnotation: (id: string, patch: Partial<AnnotationObject>) => void;
  deleteAnnotation: (id: string) => void;
  undoAnnotation: (documentId: string) => void;
  redoAnnotation: (documentId: string) => void;
  canUndo: boolean;
  canRedo: boolean;
  publishDraftLayer: (sheetOrDocId: string, privateLayerId: string, publicLayerId: string) => void;
  customLibrary: CustomLibraryItem[];
  addCustomLibraryItem: (item: CustomLibraryItem) => void;
  savedSignatures: string[];
  addSavedSignature: (dataUrl: string) => void;
  calibrations: PageCalibration[];
  setPageCalibration: (cal: PageCalibration) => void;

  // Active Tool State
  activeTool: AnnotationToolType;
  setActiveTool: (tool: AnnotationToolType) => void;
  activeColor: string;
  setActiveColor: (color: string) => void;
  strokeWidth: number;
  setStrokeWidth: (width: number) => void;
  activeOpacity: number;
  setActiveOpacity: (opacity: number) => void;
  activeLineStyle: LineStyle;
  setActiveLineStyle: (s: LineStyle) => void;
  activeHatch: HatchPattern;
  setActiveHatch: (h: HatchPattern) => void;
  gridMode: GridMode;
  setGridMode: (g: GridMode) => void;
  snapEnabled: boolean;
  setSnapEnabled: (v: boolean) => void;

  // Workspaces, Projects, Drawings & Layers
  workspaces: Workspace[];
  selectedWorkspaceId: string;
  setSelectedWorkspaceId: (id: string) => void;
  addWorkspace: (name: string, description: string) => void;
  projects: Project[];
  selectedProject: Project | null;
  setSelectedProject: (p: Project | null) => void;
  addProject: (proj: Omit<Project, 'id' | 'sheets' | 'packages' | 'reviewSets' | 'documentIds' | 'memberCount' | 'sheetCount' | 'openIssuesCount' | 'updatedAt'>) => void;
  archiveProject: (projectId: string, restore?: boolean) => void;
  selectedSheet: DrawingSheet | null;
  setSelectedSheet: (sheet: DrawingSheet | null) => void;
  updateProjectSheet: (projectId: string, sheet: DrawingSheet) => void;
  addSheetToProject: (projectId: string, sheet: DrawingSheet) => void;
  addReviewSet: (projectId: string, reviewSet: ReviewSet) => void;
  updateReviewSet: (projectId: string, reviewSet: ReviewSet) => void;
  isOverlayDiffEnabled: boolean;
  setIsOverlayDiffEnabled: (enabled: boolean) => void;
  compareRevisionDocId: string | null;
  setCompareRevisionDocId: (id: string | null) => void;
  layers: MarkupLayer[];
  addLayer: (layer: MarkupLayer) => void;
  toggleLayerVisibility: (layerId: string) => void;
  toggleLayerLock: (layerId: string) => void;

  // Tasks & Issues + Custom Admin Config
  taskPins: TaskPin[];
  selectedPin: TaskPin | null;
  setSelectedPin: (pin: TaskPin | null) => void;
  addTaskPin: (pin: TaskPin) => void;
  updateTaskPin: (id: string, patch: Partial<TaskPin>) => void;
  addTaskComment: (pinId: string, comment: Omit<TaskComment, 'id' | 'createdAt'>) => void;
  taskConfig: CustomTaskConfig;
  setTaskConfig: (cfg: CustomTaskConfig) => void;

  // Notes
  stickyNotes: StickyNote[];
  addStickyNote: (note: StickyNote) => void;
  deleteStickyNote: (id: string) => void;

  // Organization, Team, RBAC & Notifications
  organization: Organization;
  setOrganization: (org: Organization) => void;
  currentUser: TeamMember;
  setCurrentUser: (m: TeamMember) => void;
  canCurrentUser: (perm: Parameters<typeof hasPermission>[1]) => boolean;
  teamMembers: TeamMember[];
  inviteMember: (name: string, email: string, role: RoleName, expiresAt?: string) => void;
  updateMemberRole: (memberId: string, newRole: RoleName) => void;
  revokeMember: (memberId: string) => void;
  permissionAudit: PermissionAuditEntry[];
  notifications: NotificationItem[];
  addNotification: (n: Omit<NotificationItem, 'id' | 'read' | 'createdAt'>) => void;
  markAllNotificationsRead: () => void;

  // Offline Queue, Integrations & AI Consent
  offlineQueue: OfflineMutation[];
  syncOfflineQueue: () => Promise<void>;
  resolveMutationConflict: (mutationId: string, resolution: 'keep_local' | 'discard') => void;
  integrations: IntegrationConfig[];
  updateIntegration: (id: IntegrationConfig['id'], patch: Partial<IntegrationConfig>) => void;
  aiSettings: AIConsentSettings;
  setAiSettings: (s: AIConsentSettings) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const DEFAULT_TASK_CONFIG: CustomTaskConfig = {
  taskLists: ['General Tasks', 'Structural Coordination', 'MEP Clash List', 'Permit Punch List'],
  categories: ['Punch List', 'RFI', 'Safety Hazard', 'Clash', 'Design Modification', 'Code Violation'],
  types: ['Architectural', 'Structural', 'MEP', 'Electrical', 'Plumbing', 'Civil'],
  statuses: [
    { id: 'open', label: 'Open', color: '#1E88E5' },
    { id: 'in_progress', label: 'In Progress', color: '#F5A623' },
    { id: 'review', label: 'Under Review', color: '#8E24AA' },
    { id: 'completed', label: 'Completed', color: '#2E7D32' },
    { id: 'void', label: 'Void', color: '#757575' },
  ],
  reviewStatuses: [
    { id: 'Needs Review', label: 'Needs Review', color: '#1E88E5' },
    { id: 'In Progress', label: 'In Progress', color: '#F5A623' },
    { id: 'Approved', label: 'Approved', color: '#2E7D32' },
    { id: 'Approved as Noted', label: 'Approved as Noted', color: '#43A047' },
    { id: 'Revision Required', label: 'Revision Required', color: '#FB8C00' },
    { id: 'Rejected', label: 'Rejected', color: '#D32F2F' },
  ],
  templates: [
    {
      id: 'tpl-1',
      name: 'MEP Duct Clash RFI',
      kind: 'issue',
      category: 'Clash',
      type: 'MEP',
      priority: 'high',
      description: 'Verify clearance between ductwork and structural beam penetration.',
    },
    {
      id: 'tpl-2',
      name: 'ADA Accessibility Check',
      kind: 'task',
      category: 'Code Violation',
      type: 'Architectural',
      priority: 'medium',
      description: 'Confirm 60-inch clear turning circle and door hardware clearance.',
    },
  ],
};

const DEFAULT_INTEGRATIONS: IntegrationConfig[] = [
  {
    id: 'google_drive',
    name: 'Google Drive',
    category: 'Cloud Storage',
    description: 'Import & export PDFs and drawing packages via Google Drive OAuth2 API.',
    connected: false,
    authMode: 'OAuth2 PKCE',
  },
  {
    id: 'onedrive',
    name: 'Microsoft OneDrive',
    category: 'Cloud Storage',
    description: 'Sync SharePoint & OneDrive project folders using Microsoft Graph API.',
    connected: false,
    authMode: 'OAuth2 PKCE',
  },
  {
    id: 'dropbox',
    name: 'Dropbox',
    category: 'Cloud Storage',
    description: 'Two-way folder synchronization for field drawing sets.',
    connected: false,
    authMode: 'OAuth2 PKCE',
  },
  {
    id: 'ms_teams',
    name: 'Microsoft Teams',
    category: 'Communication',
    description: 'Post review alerts and @mentions to engineering channels via Incoming Webhook.',
    connected: false,
    authMode: 'Webhook / Bot',
  },
  {
    id: 'revit',
    name: 'Autodesk Revit / ACC',
    category: 'AEC & BIM',
    description: 'Import published Revit PDF sheet sets via Autodesk Platform Services.',
    connected: false,
    authMode: 'Autodesk Platform Services OAuth2',
  },
  {
    id: 'procore',
    name: 'Procore',
    category: 'AEC & BIM',
    description: 'Sync RFIs, punch list items, and drawing registers with Procore REST API.',
    connected: false,
    authMode: 'OAuth2 PKCE',
  },
  {
    id: 'aconex',
    name: 'Oracle Aconex',
    category: 'AEC & BIM',
    description: 'Link controlled submittal registers via authorized Oracle Aconex API.',
    connected: false,
    authMode: 'OAuth2 PKCE',
  },
];

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isReady, setIsReady] = useState(false);
  const [currentView, setCurrentView] = useState<AppView>('home');
  const [readerMode, setReaderMode] = useState<'paper' | 'light' | 'sepia' | 'blueprint' | 'night'>('paper');
  const [isOnline, setIsOnline] = useState<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [syncStatus, setSyncStatus] = useState<'synced' | 'syncing' | 'offline'>(
    typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'synced'
  );
  const [wsEndpoint, setWsEndpoint] = useState<string>('');
  const [conversionServerUrl, setConversionServerUrl] = useState<string>('');

  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [openDocumentIds, setOpenDocumentIds] = useState<string[]>([]);
  const [selectedDocument, setSelectedDocument] = useState<DocumentItem | null>(null);
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);

  const [annotations, setAnnotations] = useState<AnnotationObject[]>([]);
  const [redoStack, setRedoStack] = useState<AnnotationObject[]>([]);
  const [annotationHistory, setAnnotationHistory] = useState<AnnotationHistoryEntry[]>([]);
  const [customLibrary, setCustomLibrary] = useState<CustomLibraryItem[]>([
    {
      id: 'lib-1',
      name: 'Revision Cloud Note',
      category: 'AEC Review',
      template: { type: 'stamp', stampLabel: 'REVISED', color: '#E53935' },
    },
    {
      id: 'lib-2',
      name: 'For Construction Stamp',
      category: 'Submittals',
      template: { type: 'stamp', stampLabel: 'FOR CONSTRUCTION', color: '#2E7D32' },
    },
  ]);
  const [savedSignatures, setSavedSignatures] = useState<string[]>([]);
  const [calibrations, setCalibrations] = useState<PageCalibration[]>([
    {
      documentId: 'doc-sheet-1',
      pageNumber: 1,
      unit: 'ft',
      scaleLabel: '1/4" = 1\'-0"',
      unitsPerNormalizedWidth: 120,
    },
  ]);

  const [activeTool, setActiveTool] = useState<AnnotationToolType>('pen');
  const [activeColor, setActiveColor] = useState<string>('#F5A623');
  const [strokeWidth, setStrokeWidth] = useState<number>(2.5);
  const [activeOpacity, setActiveOpacity] = useState<number>(1);
  const [activeLineStyle, setActiveLineStyle] = useState<LineStyle>('solid');
  const [activeHatch, setActiveHatch] = useState<HatchPattern>('none');
  const [gridMode, setGridMode] = useState<GridMode>('none');
  const [snapEnabled, setSnapEnabled] = useState<boolean>(true);

  const [workspaces, setWorkspaces] = useState<Workspace[]>([
    {
      id: 'ws-1',
      organizationId: 'org-1',
      name: 'Commercial & Civic Division',
      description: 'Primary architecture, structural, and MEP coordination workspace.',
      color: '#F5A623',
      createdAt: '2026-11-01',
    },
    {
      id: 'ws-2',
      organizationId: 'org-1',
      name: 'Infrastructure & Transit',
      description: 'Bridges, transit stations, and civil site utilities.',
      color: '#1E88E5',
      createdAt: '2026-11-10',
    },
  ]);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string>('ws-1');
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [selectedSheet, setSelectedSheet] = useState<DrawingSheet | null>(null);
  const [isOverlayDiffEnabled, setIsOverlayDiffEnabled] = useState<boolean>(false);
  const [compareRevisionDocId, setCompareRevisionDocId] = useState<string | null>(null);
  const [layers, setLayers] = useState<MarkupLayer[]>([
    {
      id: 'layer-public',
      sheetId: 'global',
      name: 'Public Master Layer',
      type: 'public',
      color: '#F5A623',
      isVisible: true,
      isLocked: false,
      ownerId: 'usr-1',
      authorName: 'Team Shared',
      annotationCount: 0,
    },
    {
      id: 'layer-private',
      sheetId: 'global',
      name: 'Personal Draft Layer',
      type: 'private',
      color: '#1E88E5',
      isVisible: true,
      isLocked: false,
      ownerId: 'usr-1',
      authorName: 'Alex Miller (Private)',
      annotationCount: 0,
    },
    {
      id: 'layer-mep',
      sheetId: 'global',
      name: 'MEP Coordination',
      type: 'discipline',
      color: '#E53935',
      isVisible: true,
      isLocked: false,
      ownerId: 'usr-2',
      authorName: 'Sarah Jenkins',
      annotationCount: 0,
    },
  ]);

  const [taskPins, setTaskPins] = useState<TaskPin[]>([]);
  const [selectedPin, setSelectedPin] = useState<TaskPin | null>(null);
  const [taskConfig, setTaskConfig] = useState<CustomTaskConfig>(DEFAULT_TASK_CONFIG);

  const [stickyNotes, setStickyNotes] = useState<StickyNote[]>([
    {
      id: 'note-1',
      title: 'Project ideas',
      category: 'Project ideas',
      bullets: ['Better UI', 'More formats', 'Offline mode'],
      color: 'yellow',
      timeAgo: '2h ago',
      createdAt: '2026-11-22',
    },
    {
      id: 'note-2',
      title: 'Meeting Notes',
      category: 'Meeting Notes',
      bullets: ['Launch plan', 'Marketing', 'Budget'],
      color: 'lavender',
      timeAgo: '1d ago',
      createdAt: '2026-11-21',
    },
    {
      id: 'note-3',
      title: 'Quick Note',
      category: 'Quick Note',
      bullets: ['Great app!'],
      color: 'green',
      timeAgo: '2d ago',
      createdAt: '2026-11-20',
    },
  ]);

  const [organization, setOrganization] = useState<Organization>({
    id: 'org-1',
    name: 'Warm Paper Studio AEC',
    slug: 'warm-paper-aec',
    plan: 'Enterprise',
    createdAt: '2026-10-01',
  });
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([
    {
      id: 'usr-1',
      name: 'Alex Miller',
      email: 'alex@warmpaper.io',
      role: 'Owner',
      trade: 'Principal Architect',
      status: 'Active',
      joinedAt: '2026-10-01',
    },
    {
      id: 'usr-2',
      name: 'Sarah Jenkins',
      email: 'sarah@warmpaper.io',
      role: 'Project Manager',
      trade: 'Structural Lead',
      status: 'Active',
      joinedAt: '2026-10-12',
    },
    {
      id: 'usr-3',
      name: 'David Chen',
      email: 'david@warmpaper.io',
      role: 'Collaborator',
      trade: 'MEP Engineer',
      status: 'Active',
      joinedAt: '2026-10-20',
    },
    {
      id: 'usr-4',
      name: 'Maria Gomez',
      email: 'maria@citypermit.gov',
      role: 'Reviewer',
      trade: 'Code Official',
      status: 'Active',
      joinedAt: '2026-11-02',
    },
    {
      id: 'usr-5',
      name: 'Site Contractor Guest',
      email: 'bidder@contractor.com',
      role: 'Guest',
      trade: 'General Contractor',
      status: 'Active',
      expiresAt: '2026-12-31',
      joinedAt: '2026-11-20',
    },
  ]);
  const [currentUser, setCurrentUser] = useState<TeamMember>(teamMembers[0]);
  const [permissionAudit, setPermissionAudit] = useState<PermissionAuditEntry[]>([
    {
      id: 'pa-1',
      actorName: 'Alex Miller',
      targetName: 'Maria Gomez',
      action: 'Assigned Reviewer role for 50% CD Review',
      newRole: 'Reviewer',
      timestamp: '2026-11-20 09:15',
    },
  ]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: 'notif-1',
      title: '@Alex Miller mentioned in #ISSUE-088',
      body: 'David Chen: Please verify egress door swing clearance on Sheet A-101.',
      category: 'mention',
      read: false,
      targetView: 'drawing_canvas',
      targetProjectId: 'prj-1',
      targetSheetId: 'sheet-1',
      targetPinId: 'pin-2',
      createdAt: '15m ago',
    },
    {
      id: 'notif-2',
      title: '50% CD Review Set Due Soon',
      body: 'Sheet A-101 and S-201 require formal sign-off.',
      category: 'review',
      read: false,
      targetView: 'projects',
      targetProjectId: 'prj-1',
      createdAt: '2h ago',
    },
  ]);

  const [offlineQueue, setOfflineQueue] = useState<OfflineMutation[]>([]);
  const [integrations, setIntegrations] = useState<IntegrationConfig[]>(DEFAULT_INTEGRATIONS);
  const [aiSettings, setAiSettings] = useState<AIConsentSettings>({
    externalConsentGranted: false,
    provider: 'local_extractive',
    apiBaseUrl: 'https://api.openai.com/v1',
    apiKey: '',
    model: 'gpt-4o-mini',
  });

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setSyncStatus('synced');
    };
    const handleOffline = () => {
      setIsOnline(false);
      setSyncStatus('offline');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const savedDocs = await loadState<DocumentItem[]>('documents');
        const savedProjects = await loadState<Project[]>('projects');

        if (savedDocs && savedDocs.length > 0 && savedProjects && savedProjects.length > 0) {
          if (!mounted) return;
          setDocuments(savedDocs);
          setOpenDocumentIds([savedDocs[0].id]);
          setSelectedDocument(savedDocs[0]);
          setProjects(savedProjects);
          setSelectedProject(savedProjects[0]);
          setSelectedSheet(savedProjects[0].sheets[0] || null);

          const [
            savedAnns,
            savedHist,
            savedPins,
            savedNotes,
            savedLayers,
            savedWs,
            savedTeam,
            savedAudit,
            savedNotifs,
            savedQueue,
            savedInt,
            savedAi,
            savedBms,
            savedSigs,
            savedCals,
            savedLib,
            savedCfg,
          ] = await Promise.all([
            loadState<AnnotationObject[]>('annotations'),
            loadState<AnnotationHistoryEntry[]>('annotationHistory'),
            loadState<TaskPin[]>('taskPins'),
            loadState<StickyNote[]>('stickyNotes'),
            loadState<MarkupLayer[]>('layers'),
            loadState<Workspace[]>('workspaces'),
            loadState<TeamMember[]>('teamMembers'),
            loadState<PermissionAuditEntry[]>('permissionAudit'),
            loadState<NotificationItem[]>('notifications'),
            loadState<OfflineMutation[]>('offlineQueue'),
            loadState<IntegrationConfig[]>('integrations'),
            loadState<AIConsentSettings>('aiSettings'),
            loadState<BookmarkItem[]>('bookmarks'),
            loadState<string[]>('savedSignatures'),
            loadState<PageCalibration[]>('calibrations'),
            loadState<CustomLibraryItem[]>('customLibrary'),
            loadState<CustomTaskConfig>('taskConfig'),
          ]);

          if (savedAnns) setAnnotations(savedAnns);
          if (savedHist) setAnnotationHistory(savedHist);
          if (savedPins) setTaskPins(savedPins);
          if (savedNotes) setStickyNotes(savedNotes);
          if (savedLayers) setLayers(savedLayers);
          if (savedWs) setWorkspaces(savedWs);
          if (savedTeam) {
            setTeamMembers(savedTeam);
            setCurrentUser(savedTeam[0]);
          }
          if (savedAudit) setPermissionAudit(savedAudit);
          if (savedNotifs) setNotifications(savedNotifs);
          if (savedQueue) setOfflineQueue(savedQueue);
          if (savedInt) setIntegrations(savedInt);
          if (savedAi) setAiSettings(savedAi);
          if (savedBms) setBookmarks(savedBms);
          if (savedSigs) setSavedSignatures(savedSigs);
          if (savedCals) setCalibrations(savedCals);
          if (savedLib) setCustomLibrary(savedLib);
          if (savedCfg) setTaskConfig(savedCfg);
          setIsReady(true);
          return;
        }

        const reportBytes = await createSampleProjectReportPdf();
        const reportText = await extractPdfTextPerPage(reportBytes).catch(() => []);
        const reportSha = await computeSha256(reportBytes);

        const sheet1Bytes = await createSampleBlueprintPdf(
          'A-101',
          'Ground Floor Architectural Plan',
          'Rev C',
          '1/4" = 1\'-0"'
        );
        const sheet1RevBBytes = await createSampleBlueprintPdf(
          'A-101',
          'Ground Floor Architectural Plan (Prior)',
          'Rev B',
          '1/4" = 1\'-0"'
        );
        const sheet2Bytes = await createSampleBlueprintPdf(
          'S-201',
          'Foundation & Shear Wall Details',
          'Rev B',
          '1/2" = 1\'-0"'
        );
        const sheet3Bytes = await createSampleBlueprintPdf(
          'M-301',
          'HVAC Ductwork & Chiller Riser',
          'Rev A',
          '1/4" = 1\'-0"'
        );

        const sampleCsv = new TextEncoder().encode(
          'Sheet,Discipline,Revision,Status,OpenIssues\nA-101,Architectural,Rev C,In Review,2\nS-201,Structural,Rev B,Approved,1\nM-301,MEP,Rev A,Needs Review,0\n'
        );
        const sampleTxt = new TextEncoder().encode(
          'WARM PAPER MEETING NOTES\n- Verify structural shear wall opening at Grid B-4.\n- Export PDF/A archive package before permit submittal.\n- Confirm ADA turning radius in Restroom 102.\n'
        );

        await Promise.all([
          saveBlob('doc-report', reportBytes),
          saveBlob('doc-sheet-1', sheet1Bytes),
          saveBlob('doc-sheet-1-revb', sheet1RevBBytes),
          saveBlob('doc-sheet-2', sheet2Bytes),
          saveBlob('doc-sheet-3', sheet3Bytes),
          saveBlob('doc-csv', sampleCsv),
          saveBlob('doc-txt', sampleTxt),
        ]);

        const initialDocs: DocumentItem[] = [
          {
            id: 'doc-report',
            title: 'Project_Report.pdf',
            format: 'pdf',
            mimeType: 'application/pdf',
            sizeBytes: reportBytes.byteLength,
            size: formatBytes(reportBytes.byteLength),
            updatedAt: 'Today',
            pageCount: 2,
            sha256: reportSha,
            extractedText: reportText,
            tags: ['Spec', 'Report'],
            source: 'local',
          },
          {
            id: 'doc-sheet-1',
            title: 'A-101_Ground_Floor_Plan.pdf',
            format: 'pdf',
            mimeType: 'application/pdf',
            sizeBytes: sheet1Bytes.byteLength,
            size: formatBytes(sheet1Bytes.byteLength),
            updatedAt: '10m ago',
            pageCount: 1,
            projectId: 'prj-1',
            tags: ['Architectural', 'Blueprint'],
            source: 'project',
          },
          {
            id: 'doc-csv',
            title: 'Drawing_Takeoff_Schedule.csv',
            format: 'csv',
            mimeType: 'text/csv',
            sizeBytes: sampleCsv.byteLength,
            size: formatBytes(sampleCsv.byteLength),
            updatedAt: 'Yesterday',
            pageCount: 1,
            tags: ['Schedule'],
            source: 'local',
          },
          {
            id: 'doc-txt',
            title: 'Site_Walk_Notes.txt',
            format: 'txt',
            mimeType: 'text/plain',
            sizeBytes: sampleTxt.byteLength,
            size: formatBytes(sampleTxt.byteLength),
            updatedAt: '2 days ago',
            pageCount: 1,
            tags: ['Notes'],
            source: 'local',
          },
        ];

        const initialProjects: Project[] = [
          {
            id: 'prj-1',
            workspaceId: 'ws-1',
            code: 'PRJ-NORTH-TOWER',
            name: 'North Tower Commercial Center',
            description: '45-story commercial architectural, structural, and MEP coordination package.',
            ownerId: 'usr-1',
            ownerName: 'Alex Miller',
            status: 'In Review',
            memberIds: ['usr-1', 'usr-2', 'usr-3', 'usr-4'],
            memberCount: 4,
            sheetCount: 3,
            openIssuesCount: 3,
            currentDiscipline: 'Architectural',
            updatedAt: '10m ago',
            packages: [
              {
                id: 'pkg-1',
                projectId: 'prj-1',
                title: '50% Construction Documents',
                originalFileName: 'NorthTower_50CD_Set.pdf',
                uploadDate: '2026-11-20',
                totalSheets: 3,
                fileSize: formatBytes(sheet1Bytes.byteLength + sheet2Bytes.byteLength + sheet3Bytes.byteLength),
                uploadedBy: 'Alex Miller',
              },
            ],
            sheets: [
              {
                id: 'sheet-1',
                projectId: 'prj-1',
                packageId: 'pkg-1',
                documentId: 'doc-sheet-1',
                sheetNumber: 'A-101',
                title: 'Ground Floor Architectural Plan',
                discipline: 'Architectural',
                tags: ['Floor Plan', '50% CD'],
                revision: 'Rev C',
                revisionIndex: 3,
                revisions: [
                  {
                    id: 'rev-1b',
                    revisionIndex: 2,
                    revisionLabel: 'Rev B',
                    documentId: 'doc-sheet-1-revb',
                    uploadedBy: 'Alex Miller',
                    uploadedAt: '2026-11-10',
                    notes: 'Issued for coordination.',
                  },
                  {
                    id: 'rev-1c',
                    revisionIndex: 3,
                    revisionLabel: 'Rev C',
                    documentId: 'doc-sheet-1',
                    uploadedBy: 'Alex Miller',
                    uploadedAt: '2026-11-20',
                    notes: 'Updated MEP core and corridor walls.',
                  },
                ],
                assignedReviewerIds: ['usr-4'],
                reviewStatus: 'Needs Review',
                date: '2026-11-20',
                scale: '1/4" = 1\'-0"',
                hyperlinks: [
                  {
                    id: 'hl-1',
                    sourceSheetId: 'sheet-1',
                    sourcePage: 1,
                    coordU: 0.62,
                    coordV: 0.66,
                    label: '3 / S-201',
                    targetSheetId: 'sheet-2',
                  },
                ],
              },
              {
                id: 'sheet-2',
                projectId: 'prj-1',
                packageId: 'pkg-1',
                documentId: 'doc-sheet-2',
                sheetNumber: 'S-201',
                title: 'Foundation & Shear Wall Details',
                discipline: 'Structural',
                tags: ['Foundation', 'Shear Wall'],
                revision: 'Rev B',
                revisionIndex: 2,
                revisions: [
                  {
                    id: 'rev-2b',
                    revisionIndex: 2,
                    revisionLabel: 'Rev B',
                    documentId: 'doc-sheet-2',
                    uploadedBy: 'Sarah Jenkins',
                    uploadedAt: '2026-11-18',
                  },
                ],
                assignedReviewerIds: ['usr-2', 'usr-4'],
                reviewStatus: 'Approved',
                date: '2026-11-18',
                scale: '1/2" = 1\'-0"',
              },
              {
                id: 'sheet-3',
                projectId: 'prj-1',
                packageId: 'pkg-1',
                documentId: 'doc-sheet-3',
                sheetNumber: 'M-301',
                title: 'HVAC Ductwork & Chiller Riser',
                discipline: 'MEP',
                tags: ['HVAC', 'Riser'],
                revision: 'Rev A',
                revisionIndex: 1,
                revisions: [
                  {
                    id: 'rev-3a',
                    revisionIndex: 1,
                    revisionLabel: 'Rev A',
                    documentId: 'doc-sheet-3',
                    uploadedBy: 'David Chen',
                    uploadedAt: '2026-11-15',
                  },
                ],
                assignedReviewerIds: ['usr-3'],
                reviewStatus: 'In Progress',
                date: '2026-11-15',
                scale: '1/4" = 1\'-0"',
              },
            ],
            reviewSets: [
              {
                id: 'rset-1',
                projectId: 'prj-1',
                name: '50% CD Permit Submittal Review',
                deadline: '2026-12-10',
                status: 'In Progress',
                sheetIds: ['sheet-1', 'sheet-2'],
                reviewerIds: ['usr-2', 'usr-4'],
                approvals: [],
                createdBy: 'Alex Miller',
                createdAt: '2026-11-21',
              },
            ],
            documentIds: ['doc-report'],
          },
        ];

        const initialPins: TaskPin[] = [
          {
            id: 'pin-1',
            kind: 'task',
            projectId: 'prj-1',
            listName: 'Structural Coordination',
            taskNumber: '#TSK-101',
            title: 'Verify structural clearance at Grid Line B-4',
            description: 'Check HVAC duct penetration against 400mm shear wall opening.',
            sheetId: 'sheet-1',
            revisionId: 'rev-1c',
            pageNumber: 1,
            coordU: 0.38,
            coordV: 0.34,
            status: 'open',
            priority: 'high',
            category: 'Clash',
            type: 'Structural',
            tags: ['Shear Wall', 'HVAC'],
            assignee: { id: 'usr-2', name: 'Sarah Jenkins', trade: 'Structural Lead' },
            dueDate: '2026-12-08',
            attachments: [],
            comments: [
              {
                id: 'c-1',
                authorId: 'usr-1',
                authorName: 'Alex Miller',
                body: '@Sarah Jenkins please confirm structural sleeve sizing before Friday.',
                mentions: ['Sarah Jenkins'],
                createdAt: '2h ago',
              },
            ],
            activityHistory: [
              { id: 'act-1', actorName: 'Alex Miller', action: 'Created task pin on A-101', timestamp: '2h ago' },
            ],
            linkedDocumentIds: ['doc-report'],
            linkedTaskIds: ['pin-2'],
            commentsCount: 1,
            photosCount: 0,
            createdAt: '2h ago',
            updatedAt: '2h ago',
          },
          {
            id: 'pin-2',
            kind: 'issue',
            projectId: 'prj-1',
            listName: 'Permit Punch List',
            taskNumber: '#ISSUE-088',
            title: 'Door swing code compliance conflict',
            description: 'Egress door 104-B swings against corridor path of travel.',
            sheetId: 'sheet-1',
            revisionId: 'rev-1c',
            pageNumber: 1,
            coordU: 0.61,
            coordV: 0.56,
            status: 'in_progress',
            priority: 'critical',
            category: 'Punch List',
            type: 'Architectural',
            tags: ['Egress', 'Life Safety'],
            assignee: { id: 'usr-3', name: 'David Chen', trade: 'MEP Engineer' },
            dueDate: '2026-12-03',
            attachments: [],
            comments: [],
            activityHistory: [
              { id: 'act-2', actorName: 'Maria Gomez', action: 'Flagged code conflict', timestamp: '1d ago' },
            ],
            linkedDocumentIds: [],
            linkedTaskIds: ['pin-1'],
            commentsCount: 0,
            photosCount: 0,
            createdAt: '1d ago',
            updatedAt: '1d ago',
          },
          {
            id: 'pin-3',
            kind: 'task',
            projectId: 'prj-1',
            listName: 'General Tasks',
            taskNumber: '#TSK-102',
            title: 'Confirm ADA turning radius in Lobby 103',
            description: 'Ensure 60-inch clear circle is maintained past reception desk.',
            sheetId: 'sheet-1',
            revisionId: 'rev-1c',
            pageNumber: 1,
            coordU: 0.24,
            coordV: 0.68,
            status: 'review',
            priority: 'medium',
            category: 'Design Modification',
            type: 'Architectural',
            tags: ['ADA'],
            assignee: { id: 'usr-4', name: 'Maria Gomez', trade: 'Code Official' },
            dueDate: '2026-12-12',
            attachments: [],
            comments: [],
            activityHistory: [],
            linkedDocumentIds: [],
            linkedTaskIds: [],
            commentsCount: 0,
            photosCount: 0,
            createdAt: '3d ago',
            updatedAt: '3d ago',
          },
        ];

        if (!mounted) return;
        setDocuments(initialDocs);
        setOpenDocumentIds([initialDocs[0].id]);
        setSelectedDocument(initialDocs[0]);
        setProjects(initialProjects);
        setSelectedProject(initialProjects[0]);
        setSelectedSheet(initialProjects[0].sheets[0]);
        setTaskPins(initialPins);

        await Promise.all([
          saveState('documents', initialDocs),
          saveState('projects', initialProjects),
          saveState('taskPins', initialPins),
        ]);
        setIsReady(true);
      } catch (err) {
        console.error('Initialization error:', err);
        if (mounted) setIsReady(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isReady) return;
    saveState('documents', documents);
  }, [documents, isReady]);

  useEffect(() => {
    if (!isReady) return;
    saveState('projects', projects);
  }, [projects, isReady]);

  useEffect(() => {
    if (!isReady) return;
    saveState('annotations', annotations);
  }, [annotations, isReady]);

  useEffect(() => {
    if (!isReady) return;
    saveState('annotationHistory', annotationHistory);
  }, [annotationHistory, isReady]);

  useEffect(() => {
    if (!isReady) return;
    saveState('taskPins', taskPins);
  }, [taskPins, isReady]);

  useEffect(() => {
    if (!isReady) return;
    saveState('stickyNotes', stickyNotes);
  }, [stickyNotes, isReady]);

  useEffect(() => {
    if (!isReady) return;
    saveState('layers', layers);
  }, [layers, isReady]);

  useEffect(() => {
    if (!isReady) return;
    saveState('workspaces', workspaces);
  }, [workspaces, isReady]);

  useEffect(() => {
    if (!isReady) return;
    saveState('teamMembers', teamMembers);
  }, [teamMembers, isReady]);

  useEffect(() => {
    if (!isReady) return;
    saveState('permissionAudit', permissionAudit);
  }, [permissionAudit, isReady]);

  useEffect(() => {
    if (!isReady) return;
    saveState('notifications', notifications);
  }, [notifications, isReady]);

  useEffect(() => {
    if (!isReady) return;
    saveState('offlineQueue', offlineQueue);
  }, [offlineQueue, isReady]);

  useEffect(() => {
    if (!isReady) return;
    saveState('integrations', integrations);
  }, [integrations, isReady]);

  useEffect(() => {
    if (!isReady) return;
    saveState('aiSettings', aiSettings);
  }, [aiSettings, isReady]);

  useEffect(() => {
    if (!isReady) return;
    saveState('bookmarks', bookmarks);
  }, [bookmarks, isReady]);

  useEffect(() => {
    if (!isReady) return;
    saveState('savedSignatures', savedSignatures);
  }, [savedSignatures, isReady]);

  useEffect(() => {
    if (!isReady) return;
    saveState('calibrations', calibrations);
  }, [calibrations, isReady]);

  useEffect(() => {
    if (!isReady) return;
    saveState('customLibrary', customLibrary);
  }, [customLibrary, isReady]);

  useEffect(() => {
    if (!isReady) return;
    saveState('taskConfig', taskConfig);
  }, [taskConfig, isReady]);

  const queueMutation = useCallback(
    (
      entityType: OfflineMutation['entityType'],
      entityId: string,
      operation: OfflineMutation['operation'],
      payload: unknown
    ) => {
      const mutation: OfflineMutation = {
        id: `mut-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        entityType,
        entityId,
        operation,
        payload,
        timestamp: new Date().toISOString(),
        status: isOnline ? 'synced' : 'queued',
      };
      if (!isOnline) {
        setOfflineQueue((prev) => [mutation, ...prev]);
        setSyncStatus('offline');
      }
    },
    [isOnline]
  );

  const addDocumentWithBytes = useCallback(
    async (doc: Omit<DocumentItem, 'size' | 'sha256'>, bytes: Uint8Array): Promise<DocumentItem> => {
      const sha = await computeSha256(bytes);
      let extractedText = doc.extractedText;
      if (doc.format === 'pdf' && !extractedText) {
        extractedText = await extractPdfTextPerPage(bytes).catch(() => []);
      }
      const fullDoc: DocumentItem = {
        ...doc,
        sizeBytes: bytes.byteLength,
        size: formatBytes(bytes.byteLength),
        sha256: sha,
        extractedText,
      };
      await saveBlob(fullDoc.id, bytes);
      setDocuments((prev) => [fullDoc, ...prev]);
      queueMutation('document', fullDoc.id, 'create', { title: fullDoc.title, sha });
      return fullDoc;
    },
    [queueMutation]
  );

  const updateDocumentBytes = useCallback(
    async (docId: string, newBytes: Uint8Array, extra?: Partial<DocumentItem>) => {
      const sha = await computeSha256(newBytes);
      await saveBlob(docId, newBytes);
      setDocuments((prev) =>
        prev.map((d) =>
          d.id === docId
            ? {
                ...d,
                ...extra,
                sizeBytes: newBytes.byteLength,
                size: formatBytes(newBytes.byteLength),
                sha256: sha,
                updatedAt: 'Just now',
              }
            : d
        )
      );
      setSelectedDocument((prev) =>
        prev && prev.id === docId
          ? {
              ...prev,
              ...extra,
              sizeBytes: newBytes.byteLength,
              size: formatBytes(newBytes.byteLength),
              sha256: sha,
              updatedAt: 'Just now',
            }
          : prev
      );
    },
    []
  );

  const deleteDocument = useCallback(async (docId: string) => {
    setDocuments((prev) => prev.filter((d) => d.id !== docId));
    setOpenDocumentIds((prev) => prev.filter((id) => id !== docId));
    setSelectedDocument((prev) => (prev?.id === docId ? null : prev));
  }, []);

  const openDocumentInStudio = useCallback(
    (docId: string, editMode = false) => {
      const found = documents.find((d) => d.id === docId);
      if (!found) return;
      setSelectedDocument(found);
      setOpenDocumentIds((prev) => (prev.includes(docId) ? prev : [...prev, docId]));
      setCurrentView(editMode ? 'edit_mode' : 'pdf_studio');
    },
    [documents]
  );

  const closeDocumentTab = useCallback(
    (docId: string) => {
      setOpenDocumentIds((prev) => {
        const next = prev.filter((id) => id !== docId);
        if (selectedDocument?.id === docId) {
          const fallback = documents.find((d) => d.id === next[0]) || null;
          setSelectedDocument(fallback);
        }
        return next;
      });
    },
    [documents, selectedDocument]
  );

  const addBookmark = useCallback((documentId: string, pageNumber: number, title: string) => {
    setBookmarks((prev) => [
      {
        id: `bm-${Date.now()}`,
        documentId,
        pageNumber,
        title,
        createdAt: new Date().toLocaleTimeString(),
      },
      ...prev,
    ]);
  }, []);

  const removeBookmark = useCallback((bookmarkId: string) => {
    setBookmarks((prev) => prev.filter((b) => b.id !== bookmarkId));
  }, []);

  const addAnnotation = useCallback(
    (ann: AnnotationObject) => {
      setAnnotations((prev) => [...prev, ann]);
      setRedoStack([]);
      setAnnotationHistory((prev) => [
        {
          id: `hist-${Date.now()}`,
          documentId: ann.documentId,
          annotationId: ann.id,
          action: 'create',
          summary: `Added ${ann.type} on page ${ann.pageNumber}`,
          authorName: ann.authorName,
          timestamp: new Date().toLocaleTimeString(),
        },
        ...prev.slice(0, 99),
      ]);
      queueMutation('annotation', ann.id, 'create', ann);
    },
    [queueMutation]
  );

  const updateAnnotation = useCallback(
    (id: string, patch: Partial<AnnotationObject>) => {
      setAnnotations((prev) =>
        prev.map((a) => (a.id === id ? { ...a, ...patch, updatedAt: new Date().toISOString() } : a))
      );
      queueMutation('annotation', id, 'update', patch);
    },
    [queueMutation]
  );

  const deleteAnnotation = useCallback(
    (id: string) => {
      setAnnotations((prev) => prev.filter((a) => a.id !== id));
      queueMutation('annotation', id, 'delete', { id });
    },
    [queueMutation]
  );

  const undoAnnotation = useCallback(
    (documentId: string) => {
      const matching = annotations.filter((a) => a.documentId === documentId);
      if (matching.length === 0) return;
      const last = matching[matching.length - 1];
      setAnnotations((prev) => prev.filter((a) => a.id !== last.id));
      setRedoStack((prev) => [...prev, last]);
    },
    [annotations]
  );

  const redoAnnotation = useCallback(
    (documentId: string) => {
      const matching = redoStack.filter((a) => a.documentId === documentId);
      if (matching.length === 0) return;
      const last = matching[matching.length - 1];
      setRedoStack((prev) => prev.filter((a) => a.id !== last.id));
      setAnnotations((prev) => [...prev, last]);
    },
    [redoStack]
  );

  const publishDraftLayer = useCallback(
    (sheetOrDocId: string, privateLayerId: string, publicLayerId: string) => {
      setAnnotations((prev) =>
        prev.map((a) =>
          (a.documentId === sheetOrDocId || a.revisionId === sheetOrDocId) && a.layerId === privateLayerId
            ? { ...a, layerId: publicLayerId, updatedAt: new Date().toISOString() }
            : a
        )
      );
      setAnnotationHistory((prev) => [
        {
          id: `hist-${Date.now()}`,
          documentId: sheetOrDocId,
          annotationId: privateLayerId,
          action: 'publish',
          summary: 'Published personal draft markups to Public Master layer',
          authorName: currentUser.name,
          timestamp: new Date().toLocaleTimeString(),
        },
        ...prev,
      ]);
    },
    [currentUser.name]
  );

  const addCustomLibraryItem = useCallback((item: CustomLibraryItem) => {
    setCustomLibrary((prev) => [item, ...prev]);
  }, []);

  const addSavedSignature = useCallback((dataUrl: string) => {
    setSavedSignatures((prev) => [dataUrl, ...prev]);
  }, []);

  const setPageCalibration = useCallback((cal: PageCalibration) => {
    setCalibrations((prev) => {
      const filtered = prev.filter(
        (c) => !(c.documentId === cal.documentId && c.pageNumber === cal.pageNumber)
      );
      return [...filtered, cal];
    });
  }, []);

  const addWorkspace = useCallback((name: string, description: string) => {
    const ws: Workspace = {
      id: `ws-${Date.now()}`,
      organizationId: organization.id,
      name,
      description,
      color: '#F5A623',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setWorkspaces((prev) => [...prev, ws]);
    setSelectedWorkspaceId(ws.id);
  }, [organization.id]);

  const addProject = useCallback(
    (
      proj: Omit<
        Project,
        'id' | 'sheets' | 'packages' | 'reviewSets' | 'documentIds' | 'memberCount' | 'sheetCount' | 'openIssuesCount' | 'updatedAt'
      >
    ) => {
      const full: Project = {
        ...proj,
        id: `prj-${Date.now()}`,
        sheets: [],
        packages: [],
        reviewSets: [],
        documentIds: [],
        memberCount: proj.memberIds.length,
        sheetCount: 0,
        openIssuesCount: 0,
        updatedAt: 'Just now',
      };
      setProjects((prev) => [full, ...prev]);
      setSelectedProject(full);
    },
    []
  );

  const archiveProject = useCallback((projectId: string, restore = false) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId ? { ...p, status: restore ? 'Active' : 'Archived', updatedAt: 'Just now' } : p
      )
    );
  }, []);

  const updateProjectSheet = useCallback((projectId: string, sheet: DrawingSheet) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? { ...p, sheets: p.sheets.map((s) => (s.id === sheet.id ? sheet : s)), updatedAt: 'Just now' }
          : p
      )
    );
    setSelectedSheet((prev) => (prev?.id === sheet.id ? sheet : prev));
    setSelectedProject((prev) =>
      prev?.id === projectId
        ? { ...prev, sheets: prev.sheets.map((s) => (s.id === sheet.id ? sheet : s)) }
        : prev
    );
  }, []);

  const addSheetToProject = useCallback((projectId: string, sheet: DrawingSheet) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? {
              ...p,
              sheets: [...p.sheets, sheet],
              sheetCount: p.sheets.length + 1,
              updatedAt: 'Just now',
            }
          : p
      )
    );
    setSelectedProject((prev) =>
      prev?.id === projectId
        ? { ...prev, sheets: [...prev.sheets, sheet], sheetCount: prev.sheets.length + 1 }
        : prev
    );
  }, []);

  const addReviewSet = useCallback((projectId: string, reviewSet: ReviewSet) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId ? { ...p, reviewSets: [reviewSet, ...p.reviewSets] } : p
      )
    );
    setSelectedProject((prev) =>
      prev?.id === projectId ? { ...prev, reviewSets: [reviewSet, ...prev.reviewSets] } : prev
    );
  }, []);

  const updateReviewSet = useCallback((projectId: string, reviewSet: ReviewSet) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? {
              ...p,
              reviewSets: p.reviewSets.map((r) => (r.id === reviewSet.id ? reviewSet : r)),
            }
          : p
      )
    );
    setSelectedProject((prev) =>
      prev?.id === projectId
        ? {
            ...prev,
            reviewSets: prev.reviewSets.map((r) => (r.id === reviewSet.id ? reviewSet : r)),
          }
        : prev
    );
  }, []);

  const addLayer = useCallback((layer: MarkupLayer) => {
    setLayers((prev) => [...prev, layer]);
  }, []);

  const toggleLayerVisibility = useCallback((layerId: string) => {
    setLayers((prev) =>
      prev.map((l) => (l.id === layerId ? { ...l, isVisible: !l.isVisible } : l))
    );
  }, []);

  const toggleLayerLock = useCallback((layerId: string) => {
    setLayers((prev) =>
      prev.map((l) => (l.id === layerId ? { ...l, isLocked: !l.isLocked } : l))
    );
  }, []);

  const addNotification = useCallback(
    (n: Omit<NotificationItem, 'id' | 'read' | 'createdAt'>) => {
      setNotifications((prev) => [
        {
          ...n,
          id: `notif-${Date.now()}`,
          read: false,
          createdAt: 'Just now',
        },
        ...prev,
      ]);
    },
    []
  );

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const addTaskPin = useCallback(
    (pin: TaskPin) => {
      setTaskPins((prev) => [pin, ...prev]);
      queueMutation('task', pin.id, 'create', pin);
      addNotification({
        title: `New ${pin.kind === 'issue' ? 'Issue' : 'Task'} ${pin.taskNumber}`,
        body: `${pin.title} assigned to ${pin.assignee.name}`,
        category: 'task',
        targetView: 'drawing_canvas',
        targetProjectId: pin.projectId,
        targetSheetId: pin.sheetId,
        targetPinId: pin.id,
      });
    },
    [addNotification, queueMutation]
  );

  const updateTaskPin = useCallback(
    (id: string, patch: Partial<TaskPin>) => {
      setTaskPins((prev) =>
        prev.map((p) =>
          p.id === id
            ? {
                ...p,
                ...patch,
                updatedAt: 'Just now',
                activityHistory: [
                  {
                    id: `act-${Date.now()}`,
                    actorName: currentUser.name,
                    action: patch.status
                      ? `Changed status to ${patch.status}`
                      : 'Updated item details',
                    timestamp: 'Just now',
                  },
                  ...p.activityHistory,
                ],
              }
            : p
        )
      );
      setSelectedPin((prev) => (prev?.id === id ? { ...prev, ...patch } : prev));
      queueMutation('task', id, 'update', patch);
    },
    [currentUser.name, queueMutation]
  );

  const addTaskComment = useCallback(
    (pinId: string, comment: Omit<TaskComment, 'id' | 'createdAt'>) => {
      const fullComment: TaskComment = {
        ...comment,
        id: `cmt-${Date.now()}`,
        createdAt: 'Just now',
      };
      setTaskPins((prev) =>
        prev.map((p) =>
          p.id === pinId
            ? {
                ...p,
                comments: [...p.comments, fullComment],
                commentsCount: p.comments.length + 1,
                updatedAt: 'Just now',
              }
            : p
        )
      );
      setSelectedPin((prev) =>
        prev?.id === pinId
          ? {
              ...prev,
              comments: [...prev.comments, fullComment],
              commentsCount: prev.comments.length + 1,
            }
          : prev
      );
      if (comment.mentions.length > 0) {
        addNotification({
          title: `Mentioned in thread`,
          body: `${comment.authorName}: ${comment.body}`,
          category: 'mention',
          targetView: 'tasks',
          targetPinId: pinId,
        });
      }
      queueMutation('comment', fullComment.id, 'create', fullComment);
    },
    [addNotification, queueMutation]
  );

  const addStickyNote = useCallback((note: StickyNote) => {
    setStickyNotes((prev) => [note, ...prev]);
  }, []);

  const deleteStickyNote = useCallback((id: string) => {
    setStickyNotes((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const canCurrentUser = useCallback(
    (perm: Parameters<typeof hasPermission>[1]) => hasPermission(currentUser.role, perm),
    [currentUser.role]
  );

  const inviteMember = useCallback(
    (name: string, email: string, role: RoleName, expiresAt?: string) => {
      const m: TeamMember = {
        id: `usr-${Date.now()}`,
        name,
        email,
        role,
        status: 'Invited',
        expiresAt,
        joinedAt: new Date().toISOString().slice(0, 10),
      };
      setTeamMembers((prev) => [...prev, m]);
      setPermissionAudit((prev) => [
        {
          id: `pa-${Date.now()}`,
          actorName: currentUser.name,
          targetName: name,
          action: expiresAt ? `Invited as ${role} (expires ${expiresAt})` : `Invited as ${role}`,
          newRole: role,
          timestamp: new Date().toLocaleString(),
        },
        ...prev,
      ]);
    },
    [currentUser.name]
  );

  const updateMemberRole = useCallback(
    (memberId: string, newRole: RoleName) => {
      const existing = teamMembers.find((m) => m.id === memberId);
      setTeamMembers((prev) =>
        prev.map((m) => (m.id === memberId ? { ...m, role: newRole, status: 'Active' } : m))
      );
      if (currentUser.id === memberId) {
        setCurrentUser((prev) => ({ ...prev, role: newRole }));
      }
      if (existing) {
        setPermissionAudit((prev) => [
          {
            id: `pa-${Date.now()}`,
            actorName: currentUser.name,
            targetName: existing.name,
            action: `Changed role from ${existing.role} to ${newRole}`,
            previousRole: existing.role,
            newRole,
            timestamp: new Date().toLocaleString(),
          },
          ...prev,
        ]);
      }
    },
    [currentUser.id, currentUser.name, teamMembers]
  );

  const revokeMember = useCallback(
    (memberId: string) => {
      const existing = teamMembers.find((m) => m.id === memberId);
      setTeamMembers((prev) =>
        prev.map((m) => (m.id === memberId ? { ...m, status: 'Revoked' } : m))
      );
      if (existing) {
        setPermissionAudit((prev) => [
          {
            id: `pa-${Date.now()}`,
            actorName: currentUser.name,
            targetName: existing.name,
            action: `Revoked project access`,
            previousRole: existing.role,
            timestamp: new Date().toLocaleString(),
          },
          ...prev,
        ]);
      }
    },
    [currentUser.name, teamMembers]
  );

  const syncOfflineQueue = useCallback(async () => {
    if (!isOnline) {
      setSyncStatus('offline');
      return;
    }
    setSyncStatus('syncing');
    await new Promise((r) => setTimeout(r, 600));
    setOfflineQueue((prev) =>
      prev.map((m) => (m.status === 'queued' ? { ...m, status: 'synced' } : m))
    );
    setSyncStatus('synced');
  }, [isOnline]);

  const resolveMutationConflict = useCallback(
    (mutationId: string, resolution: 'keep_local' | 'discard') => {
      if (resolution === 'discard') {
        setOfflineQueue((prev) => prev.filter((m) => m.id !== mutationId));
      } else {
        setOfflineQueue((prev) =>
          prev.map((m) => (m.id === mutationId ? { ...m, status: 'synced', conflictReason: undefined } : m))
        );
      }
    },
    []
  );

  const updateIntegration = useCallback(
    (id: IntegrationConfig['id'], patch: Partial<IntegrationConfig>) => {
      setIntegrations((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));
    },
    []
  );

  const canUndo = Boolean(
    selectedDocument && annotations.some((a) => a.documentId === selectedDocument.id)
  );
  const canRedo = Boolean(
    selectedDocument && redoStack.some((a) => a.documentId === selectedDocument.id)
  );

  return (
    <AppContext.Provider
      value={{
        isReady,
        currentView,
        setCurrentView,
        readerMode,
        setReaderMode,
        isOnline,
        syncStatus,
        wsEndpoint,
        setWsEndpoint,
        conversionServerUrl,
        setConversionServerUrl,
        documents,
        openDocumentIds,
        selectedDocument,
        setSelectedDocument,
        openDocumentInStudio,
        closeDocumentTab,
        addDocumentWithBytes,
        updateDocumentBytes,
        deleteDocument,
        bookmarks,
        addBookmark,
        removeBookmark,
        annotations,
        annotationHistory,
        addAnnotation,
        updateAnnotation,
        deleteAnnotation,
        undoAnnotation,
        redoAnnotation,
        canUndo,
        canRedo,
        publishDraftLayer,
        customLibrary,
        addCustomLibraryItem,
        savedSignatures,
        addSavedSignature,
        calibrations,
        setPageCalibration,
        activeTool,
        setActiveTool,
        activeColor,
        setActiveColor,
        strokeWidth,
        setStrokeWidth,
        activeOpacity,
        setActiveOpacity,
        activeLineStyle,
        setActiveLineStyle,
        activeHatch,
        setActiveHatch,
        gridMode,
        setGridMode,
        snapEnabled,
        setSnapEnabled,
        workspaces,
        selectedWorkspaceId,
        setSelectedWorkspaceId,
        addWorkspace,
        projects,
        selectedProject,
        setSelectedProject,
        addProject,
        archiveProject,
        selectedSheet,
        setSelectedSheet,
        updateProjectSheet,
        addSheetToProject,
        addReviewSet,
        updateReviewSet,
        isOverlayDiffEnabled,
        setIsOverlayDiffEnabled,
        compareRevisionDocId,
        setCompareRevisionDocId,
        layers,
        addLayer,
        toggleLayerVisibility,
        toggleLayerLock,
        taskPins,
        selectedPin,
        setSelectedPin,
        addTaskPin,
        updateTaskPin,
        addTaskComment,
        taskConfig,
        setTaskConfig,
        stickyNotes,
        addStickyNote,
        deleteStickyNote,
        organization,
        setOrganization,
        currentUser,
        setCurrentUser,
        canCurrentUser,
        teamMembers,
        inviteMember,
        updateMemberRole,
        revokeMember,
        permissionAudit,
        notifications,
        addNotification,
        markAllNotificationsRead,
        offlineQueue,
        syncOfflineQueue,
        resolveMutationConflict,
        integrations,
        updateIntegration,
        aiSettings,
        setAiSettings,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
};
