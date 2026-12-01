export type AnnotationToolType =
  | 'select'
  | 'pan'
  | 'pen'
  | 'highlighter'
  | 'eraser_stroke'
  | 'eraser_point'
  | 'laser'
  | 'line'
  | 'arrow'
  | 'double_arrow'
  | 'rect'
  | 'ellipse'
  | 'polygon'
  | 'polyline'
  | 'cloud'
  | 'textbox'
  | 'callout'
  | 'underline'
  | 'strikethrough'
  | 'squiggly'
  | 'redaction'
  | 'image'
  | 'signature'
  | 'stamp'
  | 'hyperlink'
  | 'audio'
  | 'equation'
  | 'measure_len'
  | 'measure_area'
  | 'measure_perimeter'
  | 'protractor'
  | 'calibrate'
  | 'task_pin';

export type LineStyle = 'solid' | 'dashed' | 'dotted' | 'dash_dot' | 'phantom';
export type HatchPattern = 'none' | 'solid' | 'diagonal' | 'cross' | 'concrete' | 'insulation' | 'stipple';
export type GridMode = 'none' | 'square' | 'metric' | 'isometric';
export type MeasureUnit = 'ft' | 'in' | 'm' | 'cm' | 'mm';

export interface InkPoint {
  u: number; // Normalized [0..1] X on page
  v: number; // Normalized [0..1] Y on page
  pressure: number; // 0..1
  tiltX?: number;
  tiltY?: number;
  t?: number;
}

export interface PageCalibration {
  documentId: string;
  pageNumber: number;
  unit: MeasureUnit;
  scaleLabel: string; // e.g. 1/4" = 1'-0" or 1:100
  unitsPerNormalizedWidth: number; // How many real-world units equal full page width
}

export interface AnnotationObject {
  id: string;
  documentId: string;
  revisionId?: string;
  pageNumber: number;
  layerId: string;
  type: AnnotationToolType;
  points: InkPoint[];
  color: string;
  fillColor?: string;
  strokeWidth: number;
  opacity: number;
  lineStyle: LineStyle;
  hatchPattern: HatchPattern;
  text?: string;
  fontSize?: number;
  stampLabel?: string;
  imageDataUrl?: string;
  audioDataUrl?: string;
  audioDurationSec?: number;
  hyperlinkUrl?: string;
  hyperlinkPage?: number;
  latex?: string;
  measurementValue?: string;
  measurementRawUnits?: number;
  groupId?: string;
  zIndex: number;
  authorId: string;
  authorName: string;
  createdAt: string;
  updatedAt: string;
}

export interface AnnotationHistoryEntry {
  id: string;
  documentId: string;
  annotationId: string;
  action: 'create' | 'update' | 'delete' | 'flatten' | 'publish';
  summary: string;
  authorName: string;
  timestamp: string;
}

export interface CustomLibraryItem {
  id: string;
  name: string;
  category: string;
  template: Partial<AnnotationObject>;
}
