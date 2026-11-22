import React, { createContext, useContext, useState } from 'react';
import type { DocumentItem, DocumentFormat } from '../types/document';
import type { Project, DrawingSheet, MarkupLayer } from '../types/project';
import type { TaskPin } from '../types/task';
import type { StickyNote } from '../types/note';

export type AppView =
  | 'splash'
  | 'home'
  | 'tools'
  | 'documents'
  | 'pdf_studio'
  | 'edit_mode'
  | 'converter'
  | 'notes'
  | 'projects'
  | 'drawing_canvas'
  | 'tasks'
  | 'settings';

interface AppContextType {
  currentView: AppView;
  setCurrentView: (view: AppView) => void;
  documents: DocumentItem[];
  selectedDocument: DocumentItem | null;
  setSelectedDocument: (doc: DocumentItem | null) => void;
  projects: Project[];
  selectedProject: Project | null;
  setSelectedProject: (proj: Project | null) => void;
  selectedSheet: DrawingSheet | null;
  setSelectedSheet: (sheet: DrawingSheet | null) => void;
  activeRevision: string;
  setActiveRevision: (rev: string) => void;
  isOverlayDiffEnabled: boolean;
  setIsOverlayDiffEnabled: (enabled: boolean) => void;
  layers: MarkupLayer[];
  toggleLayerVisibility: (layerId: string) => void;
  toggleLayerLock: (layerId: string) => void;
  taskPins: TaskPin[];
  selectedPin: TaskPin | null;
  setSelectedPin: (pin: TaskPin | null) => void;
  addTaskPin: (pin: TaskPin) => void;
  stickyNotes: StickyNote[];
  addStickyNote: (note: StickyNote) => void;
  activeTool: string;
  setActiveTool: (tool: string) => void;
  activeColor: string;
  setActiveColor: (color: string) => void;
  strokeWidth: number;
  setStrokeWidth: (width: number) => void;
  readerMode: 'paper' | 'light' | 'sepia' | 'blueprint' | 'night';
  setReaderMode: (mode: 'paper' | 'light' | 'sepia' | 'blueprint' | 'night') => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentView, setCurrentView] = useState<AppView>('home');
  const [activeTool, setActiveTool] = useState<string>('pen');
  const [activeColor, setActiveColor] = useState<string>('#F5A623');
  const [strokeWidth, setStrokeWidth] = useState<number>(2);
  const [readerMode, setReaderMode] = useState<'paper' | 'light' | 'sepia' | 'blueprint' | 'night'>('paper');

  // Baseline Documents matching reference UI
  const [documents, setDocuments] = useState<DocumentItem[]>([
    {
      id: 'doc-1',
      title: 'Project_Report.pdf',
      format: 'pdf',
      size: '2.4 MB',
      updatedAt: '2h ago',
      pageCount: 26,
    },
    {
      id: 'doc-2',
      title: 'Study_Material.docx',
      format: 'docx',
      size: '1.8 MB',
      updatedAt: 'Yesterday',
      pageCount: 14,
    },
    {
      id: 'doc-3',
      title: 'Meeting_Notes.pptx',
      format: 'pptx',
      size: '3.2 MB',
      updatedAt: '2 days ago',
      pageCount: 18,
    },
    {
      id: 'doc-4',
      title: 'Data_Sheet.xlsx',
      format: 'xlsx',
      size: '1.2 MB',
      updatedAt: '3 days ago',
      pageCount: 4,
    },
    {
      id: 'doc-5',
      title: 'Blueprint.pdf',
      format: 'pdf',
      size: '4.1 MB',
      updatedAt: '4 days ago',
      pageCount: 1,
    },
  ]);

  const [selectedDocument, setSelectedDocument] = useState<DocumentItem | null>(documents[0]);

  // Baseline Projects & Engineering Sheets
  const [projects] = useState<Project[]>([
    {
      id: 'prj-1',
      code: 'PRJ-NORTH-TOWER',
      name: 'North Tower Commercial Center',
      description: '45-story commercial architectural and MEP coordination package.',
      status: 'In Review',
      memberCount: 8,
      sheetCount: 24,
      openIssuesCount: 5,
      currentDiscipline: 'Architectural',
      updatedAt: '10m ago',
      sheets: [
        {
          id: 'sheet-1',
          sheetNumber: 'A-101',
          title: 'Ground Floor Architectural Plan',
          discipline: 'Architectural',
          revision: 'Rev C',
          revisionIndex: 3,
          date: '2026-11-20',
          scale: '1/4" = 1\'-0"',
        },
        {
          id: 'sheet-2',
          sheetNumber: 'A-102',
          title: 'Level 2 Floor Plan & Core',
          discipline: 'Architectural',
          revision: 'Rev B',
          revisionIndex: 2,
          date: '2026-11-18',
          scale: '1/4" = 1\'-0"',
        },
        {
          id: 'sheet-3',
          sheetNumber: 'S-201',
          title: 'Foundation & Shear Wall Details',
          discipline: 'Structural',
          revision: 'Rev A',
          revisionIndex: 1,
          date: '2026-11-15',
          scale: '1/2" = 1\'-0"',
        },
        {
          id: 'sheet-4',
          sheetNumber: 'M-301',
          title: 'HVAC Ductwork & Chiller Riser',
          discipline: 'MEP',
          revision: 'Rev C',
          revisionIndex: 3,
          date: '2026-11-22',
          scale: '1/4" = 1\'-0"',
        },
      ],
    },
  ]);

  const [selectedProject, setSelectedProject] = useState<Project | null>(projects[0]);
  const [selectedSheet, setSelectedSheet] = useState<DrawingSheet | null>(projects[0].sheets[0]);
  const [activeRevision, setActiveRevision] = useState<string>('Rev C');
  const [isOverlayDiffEnabled, setIsOverlayDiffEnabled] = useState<boolean>(false);

  // Baseline Markup Layers
  const [layers, setLayers] = useState<MarkupLayer[]>([
    {
      id: 'layer-1',
      name: 'Public Master Layer',
      type: 'public',
      color: '#F5A623',
      isVisible: true,
      isLocked: false,
      authorName: 'Team Shared',
      annotationCount: 14,
    },
    {
      id: 'layer-2',
      name: 'My Personal Drafts',
      type: 'private',
      color: '#1E88E5',
      isVisible: true,
      isLocked: false,
      authorName: 'Alex M. (Private)',
      annotationCount: 3,
    },
    {
      id: 'layer-3',
      name: 'MEP Coordination Overlay',
      type: 'discipline',
      color: '#E53935',
      isVisible: true,
      isLocked: true,
      authorName: 'BIM Lead',
      annotationCount: 8,
    },
  ]);

  const toggleLayerVisibility = (layerId: string) => {
    setLayers((prev) =>
      prev.map((l) => (l.id === layerId ? { ...l, isVisible: !l.isVisible } : l))
    );
  };

  const toggleLayerLock = (layerId: string) => {
    setLayers((prev) =>
      prev.map((l) => (l.id === layerId ? { ...l, isLocked: !l.isLocked } : l))
    );
  };

  // Baseline Blueprint Task Pins
  const [taskPins, setTaskPins] = useState<TaskPin[]>([
    {
      id: 'pin-1',
      taskNumber: '#TSK-101',
      title: 'Verify structural clearance at Grid Line B-4',
      description: 'Check HVAC duct penetration against 400mm shear wall opening.',
      sheetId: 'sheet-1',
      coordU: 0.38,
      coordV: 0.32,
      status: 'open',
      priority: 'high',
      category: 'Clash',
      assignee: { name: 'Sarah Jenkins', trade: 'Structural Lead' },
      dueDate: 'Nov 25',
      commentsCount: 3,
      photosCount: 2,
      createdAt: '2h ago',
    },
    {
      id: 'pin-2',
      taskNumber: '#ISSUE-088',
      title: 'Door swing code compliance conflict',
      description: 'Egress door 104-B swings against corridor path of travel.',
      sheetId: 'sheet-1',
      coordU: 0.65,
      coordV: 0.58,
      status: 'in_progress',
      priority: 'critical',
      category: 'Punch List',
      assignee: { name: 'David Chen', trade: 'Architectural' },
      dueDate: 'Tomorrow',
      commentsCount: 6,
      photosCount: 1,
      createdAt: '1d ago',
    },
    {
      id: 'pin-3',
      taskNumber: '#TSK-102',
      title: 'Confirm ADA turning radius in Restroom 102',
      description: 'Ensure 60-inch clear circle is maintained past partition.',
      sheetId: 'sheet-1',
      coordU: 0.22,
      coordV: 0.74,
      status: 'review',
      priority: 'medium',
      category: 'Design Modification',
      assignee: { name: 'Maria Gomez', trade: 'Interiors' },
      dueDate: 'Nov 28',
      commentsCount: 2,
      photosCount: 0,
      createdAt: '3d ago',
    },
  ]);

  const [selectedPin, setSelectedPin] = useState<TaskPin | null>(null);

  const addTaskPin = (pin: TaskPin) => {
    setTaskPins((prev) => [pin, ...prev]);
  };

  // Baseline Sticky Notes matching Reference UI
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

  const addStickyNote = (note: StickyNote) => {
    setStickyNotes((prev) => [note, ...prev]);
  };

  return (
    <AppContext.Provider
      value={{
        currentView,
        setCurrentView,
        documents,
        selectedDocument,
        setSelectedDocument,
        projects,
        selectedProject,
        setSelectedProject,
        selectedSheet,
        setSelectedSheet,
        activeRevision,
        setActiveRevision,
        isOverlayDiffEnabled,
        setIsOverlayDiffEnabled,
        layers,
        toggleLayerVisibility,
        toggleLayerLock,
        taskPins,
        selectedPin,
        setSelectedPin,
        addTaskPin,
        stickyNotes,
        addStickyNote,
        activeTool,
        setActiveTool,
        activeColor,
        setActiveColor,
        strokeWidth,
        setStrokeWidth,
        readerMode,
        setReaderMode,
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

