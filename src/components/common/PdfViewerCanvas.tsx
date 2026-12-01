import React, { useEffect, useMemo, useRef, useState } from 'react';
import katex from 'katex';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import {
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
  Search,
  Bookmark,
  Layers,
  Grid,
  Maximize2,
  Minimize2,
  Undo2,
  Redo2,
  Download,
  Check,
  RotateCw,
  Trash2,
  Copy,
  FilePlus2,
  Scissors,
  Pen,
  Highlighter,
  Eraser,
  Pointer,
  Minus,
  ArrowUpRight,
  Square,
  Circle,
  Cloud,
  Type,
  MessageSquare,
  EyeOff,
  Stamp,
  Image as ImageIcon,
  FileSignature,
  Link2,
  Mic,
  Sigma,
  Ruler,
  Compass,
  Play,
  Sliders,
  Sparkles,
  FileInput,
  History,
  BookOpen,
  X,
  ArrowUp,
  ArrowDown,
  LayoutGrid,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type {
  AnnotationObject,
  AnnotationToolType,
  InkPoint,
  MeasureUnit,
} from '../../types/annotation';
import type { TaskPin } from '../../types/task';
import { getBlob, saveAndExportFile } from '../../services/storage';
import {
  deletePagesFromPdf,
  duplicatePdfPage,
  extractPagesFromPdf,
  extractPdfBookmarks,
  extractPdfTextPerPage,
  fillAcroFormFields,
  flattenAnnotationsOntoPdf,
  getAcroFormFields,
  insertPageIntoPdf,
  loadPdfJsDocument,
  reorderPdfPages,
  rotatePdfPages,
  type AcroFormFieldInfo,
  type PdfOutlineNode,
} from '../../services/pdfEngine';
import {
  buildRevisionCloudSvgPath,
  computeCalibratedDistance,
  computeCalibratedPerimeterAndArea,
  computeProtractorAngle,
  pointsToCatmullRomSvgPath,
  snapAnglePoint,
  snapPointToGrid,
} from '../../services/geometry';
import { SignatureModal } from './SignatureModal';
import { EquationModal } from './EquationModal';
import { AudioNoteModal } from './AudioNoteModal';
import { PinMarker } from './PinMarker';
import { RadialToolDial } from './RadialToolDial';

interface PdfViewerCanvasProps {
  documentId: string;
  title: string;
  isBlueprintMode?: boolean;
  sheetId?: string;
  revisionId?: string;
  compareDocId?: string | null;
  pins?: TaskPin[];
  onSelectPin?: (pin: TaskPin) => void;
  onDropPin?: (u: number, v: number, pageNumber: number) => void;
  onBack?: () => void;
  initialEditMode?: boolean;
  onOpenAiAssist?: () => void;
}

export const PdfViewerCanvas: React.FC<PdfViewerCanvasProps> = ({
  documentId,
  title,
  isBlueprintMode = false,
  sheetId,
  revisionId,
  compareDocId = null,
  pins = [],
  onSelectPin,
  onDropPin,
  onBack,
  initialEditMode = false,
  onOpenAiAssist,
}) => {
  const {
    annotations,
    addAnnotation,
    updateAnnotation,
    deleteAnnotation,
    undoAnnotation,
    redoAnnotation,
    canUndo,
    canRedo,
    annotationHistory,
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
    readerMode,
    setReaderMode,
    layers,
    toggleLayerVisibility,
    toggleLayerLock,
    publishDraftLayer,
    bookmarks,
    addBookmark,
    removeBookmark,
    calibrations,
    setPageCalibration,
    customLibrary,
    addCustomLibraryItem,
    savedSignatures,
    addSavedSignature,
    updateDocumentBytes,
    addDocumentWithBytes,
    currentUser,
    isOverlayDiffEnabled,
    setIsOverlayDiffEnabled,
    documents,
    openDocumentIds,
    openDocumentInStudio,
    closeDocumentTab,
  } = useApp();

  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [comparePdfDoc, setComparePdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [zoom, setZoom] = useState(isBlueprintMode ? 1.0 : 1.0);
  const [viewMode, setViewMode] = useState<'single' | 'continuous' | 'book'>('single');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [pageSize, setPageSize] = useState<{ width: number; height: number }>({ width: 612, height: 792 });
  const [editDrawerOpen, setEditDrawerOpen] = useState(initialEditMode);

  // Side drawers
  const [sidePanel, setSidePanel] = useState<
    null | 'search' | 'bookmarks' | 'thumbnails' | 'layers' | 'forms' | 'history' | 'library' | 'takeoff'
  >(null);

  // Search, Bookmarks, Forms, Thumbnails
  const [pagesText, setPagesText] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [outline, setOutline] = useState<PdfOutlineNode[]>([]);
  const [formFields, setFormFields] = useState<AcroFormFieldInfo[]>([]);
  const [formValues, setFormValues] = useState<Record<string, string | boolean>>({});
  const [thumbnails, setThumbnails] = useState<Record<number, string>>({});
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  // Drawing / Inking live state
  const [activeLayerId, setActiveLayerId] = useState<string>('layer-public');
  const [draftPoints, setDraftPoints] = useState<InkPoint[]>([]);
  const [multiPoints, setMultiPoints] = useState<InkPoint[]>([]);
  const [laserPoints, setLaserPoints] = useState<InkPoint[]>([]);
  const [selectedAnnId, setSelectedAnnId] = useState<string | null>(null);
  const [radialOpen, setRadialOpen] = useState(false);
  const [radialPos, setRadialPos] = useState({ x: 200, y: 200 });
  const lastPenEventTimeRef = useRef<number>(0);
  const isPointerDownRef = useRef<boolean>(false);

  // Overlay diff alignment nudge (u/v offsets)
  const [overlayOffsetX, setOverlayOffsetX] = useState(0);
  const [overlayOffsetY, setOverlayOffsetY] = useState(0);

  // Modals
  const [sigModalOpen, setSigModalOpen] = useState(false);
  const [eqModalOpen, setEqModalOpen] = useState(false);
  const [audioModalOpen, setAudioModalOpen] = useState(false);
  const [calModalOpen, setCalModalOpen] = useState(false);
  const [calDraftLine, setCalDraftLine] = useState<InkPoint[] | null>(null);
  const [calRealLength, setCalRealLength] = useState('24');
  const [calUnit, setCalUnit] = useState<MeasureUnit>('ft');
  const [pendingPlaceCoord, setPendingPlaceCoord] = useState<InkPoint>({ u: 0.5, v: 0.5, pressure: 0.5 });
  const [selectedStamp, setSelectedStamp] = useState('APPROVED');

  const mainCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const compareCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const visibleLayerIds = useMemo(
    () => new Set(layers.filter((l) => l.isVisible).map((l) => l.id)),
    [layers]
  );

  const currentCalibration = useMemo(
    () => calibrations.find((c) => c.documentId === documentId && c.pageNumber === currentPage),
    [calibrations, documentId, currentPage]
  );

  const pageAnnotations = useMemo(
    () =>
      annotations
        .filter(
          (a) =>
            a.documentId === documentId &&
            a.pageNumber === currentPage &&
            visibleLayerIds.has(a.layerId)
        )
        .sort((a, b) => a.zIndex - b.zIndex),
    [annotations, documentId, currentPage, visibleLayerIds]
  );

  const showNotice = (msg: string) => {
    setStatusBanner(msg);
    setTimeout(() => setStatusBanner((prev) => (prev === msg ? null : prev)), 3200);
  };

  // Load PDF bytes from IndexedDB and parse with pdfjs-dist
  useEffect(() => {
    let active = true;
    let loadedDoc: PDFDocumentProxy | null = null;
    (async () => {
      const bytes = await getBlob(documentId);
      if (!bytes || !active) return;
      try {
        loadedDoc = await loadPdfJsDocument(bytes);
        if (!active) {
          await loadedDoc.destroy();
          return;
        }
        setPdfDoc(loadedDoc);
        setNumPages(loadedDoc.numPages);
        setCurrentPage((prev) => Math.min(prev, loadedDoc!.numPages));

        // Extract searchable text, bookmarks, and AcroForms asynchronously
        extractPdfTextPerPage(bytes).then((t) => active && setPagesText(t)).catch(() => {});
        extractPdfBookmarks(bytes).then((o) => active && setOutline(o)).catch(() => {});
        getAcroFormFields(bytes)
          .then((fields) => {
            if (!active) return;
            setFormFields(fields);
            const initVals: Record<string, string | boolean> = {};
            fields.forEach((f) => (initVals[f.name] = f.value));
            setFormValues(initVals);
          })
          .catch(() => {});
      } catch (err) {
        console.error('Failed to load PDF:', err);
      }
    })();
    return () => {
      active = false;
      loadedDoc?.destroy();
    };
  }, [documentId]);

  // Load secondary comparison PDF if overlay diff is enabled
  useEffect(() => {
    let active = true;
    let cmpDoc: PDFDocumentProxy | null = null;
    (async () => {
      if (!compareDocId || !isOverlayDiffEnabled) {
        setComparePdfDoc(null);
        return;
      }
      const bytes = await getBlob(compareDocId);
      if (!bytes || !active) return;
      cmpDoc = await loadPdfJsDocument(bytes);
      if (active) setComparePdfDoc(cmpDoc);
      else await cmpDoc.destroy();
    })();
    return () => {
      active = false;
      cmpDoc?.destroy();
    };
  }, [compareDocId, isOverlayDiffEnabled]);

  // Render active page to high-DPI canvas with safe task cancellation
  useEffect(() => {
    let cancelled = false;
    let renderTask: { cancel: () => void; promise: Promise<void> } | null = null;
    (async () => {
      if (!pdfDoc || !mainCanvasRef.current) return;
      try {
        const page = await pdfDoc.getPage(Math.min(currentPage, pdfDoc.numPages));
        if (cancelled) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        const viewport = page.getViewport({ scale: zoom });
        const renderViewport = page.getViewport({ scale: zoom * dpr });
        const canvas = mainCanvasRef.current;
        canvas.width = Math.floor(renderViewport.width);
        canvas.height = Math.floor(renderViewport.height);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;
        setPageSize({ width: Math.floor(viewport.width), height: Math.floor(viewport.height) });
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        renderTask = page.render({ canvasContext: ctx, viewport: renderViewport });
        await renderTask.promise;
      } catch {
        // Ignore expected RenderingCancelledException on rapid zoom/page flips
      }
    })();
    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [pdfDoc, currentPage, zoom]);

  // Render overlay diff canvas if enabled
  useEffect(() => {
    let cancelled = false;
    let cmpTask: { cancel: () => void; promise: Promise<void> } | null = null;
    (async () => {
      if (!comparePdfDoc || !compareCanvasRef.current || !isOverlayDiffEnabled) return;
      try {
        const page = await comparePdfDoc.getPage(Math.min(currentPage, comparePdfDoc.numPages));
        if (cancelled) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2.0);
        const viewport = page.getViewport({ scale: zoom });
        const renderViewport = page.getViewport({ scale: zoom * dpr });
        const canvas = compareCanvasRef.current;
        canvas.width = Math.floor(renderViewport.width);
        canvas.height = Math.floor(renderViewport.height);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        cmpTask = page.render({ canvasContext: ctx, viewport: renderViewport });
        await cmpTask.promise;
        // Chromatic tint pass for old revision (Magenta/Red channel highlight)
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = 'rgba(229, 57, 53, 0.45)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.globalCompositeOperation = 'source-over';
      } catch {
        // Ignore cancellation
      }
    })();
    return () => {
      cancelled = true;
      cmpTask?.cancel();
    };
  }, [comparePdfDoc, currentPage, zoom, isOverlayDiffEnabled]);

  // Generate visual thumbnails when thumbnails drawer opens
  useEffect(() => {
    if (sidePanel !== 'thumbnails' || !pdfDoc) return;
    let cancelled = false;
    (async () => {
      const next: Record<number, string> = {};
      for (let i = 1; i <= Math.min(pdfDoc.numPages, 30); i++) {
        if (cancelled) return;
        const page = await pdfDoc.getPage(i);
        const vp = page.getViewport({ scale: 0.28 });
        const c = document.createElement('canvas');
        c.width = Math.floor(vp.width);
        c.height = Math.floor(vp.height);
        const ctx = c.getContext('2d');
        if (ctx) {
          await page.render({ canvasContext: ctx, viewport: vp }).promise;
          next[i] = c.toDataURL('image/jpeg', 0.72);
        }
      }
      if (!cancelled) setThumbnails(next);
    })();
    return () => {
      cancelled = true;
    };
  }, [sidePanel, pdfDoc]);

  const toNormalizedPoint = (clientX: number, clientY: number, pressure = 0.5): InkPoint => {
    const rect = overlayRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) {
      return { u: 0.5, v: 0.5, pressure };
    }
    let u = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    let v = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    if (snapEnabled && gridMode !== 'none') {
      const snapped = snapPointToGrid(u, v, gridMode, rect.width / rect.height);
      u = snapped.u;
      v = snapped.v;
    }
    return { u, v, pressure: pressure > 0 ? pressure : 0.5, t: Date.now() };
  };

  const isActiveLayerLocked = layers.find((l) => l.id === activeLayerId)?.isLocked ?? false;

  const commitAnnotation = (
    type: AnnotationToolType,
    points: InkPoint[],
    extra?: Partial<AnnotationObject>
  ) => {
    if (isActiveLayerLocked) {
      showNotice('Active layer is locked. Unlock or select another layer.');
      return;
    }
    const maxZ = pageAnnotations.reduce((m, a) => Math.max(m, a.zIndex), 0);
    const ann: AnnotationObject = {
      id: `ann-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      documentId,
      revisionId,
      pageNumber: currentPage,
      layerId: activeLayerId,
      type,
      points,
      color: activeColor,
      strokeWidth,
      opacity: type === 'highlighter' ? 0.35 : activeOpacity,
      lineStyle: activeLineStyle,
      hatchPattern: activeHatch,
      zIndex: maxZ + 1,
      authorId: currentUser.id,
      authorName: currentUser.name,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...extra,
    };
    addAnnotation(ann);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Palm rejection heuristic: ignore wide touch contact right after active pen
    if (e.pointerType === 'pen') {
      lastPenEventTimeRef.current = Date.now();
    } else if (
      e.pointerType === 'touch' &&
      (Date.now() - lastPenEventTimeRef.current < 500 || e.width > 18 || e.height > 18)
    ) {
      return;
    }

    if (activeTool === 'pan' || activeTool === 'select') return;

    const pt = toNormalizedPoint(e.clientX, e.clientY, e.pressure);

    // One-click placement tools
    if (activeTool === 'task_pin') {
      onDropPin?.(pt.u, pt.v, currentPage);
      return;
    }
    if (activeTool === 'stamp') {
      commitAnnotation('stamp', [pt], { stampLabel: selectedStamp });
      return;
    }
    if (activeTool === 'signature') {
      setPendingPlaceCoord(pt);
      setSigModalOpen(true);
      return;
    }
    if (activeTool === 'equation') {
      setPendingPlaceCoord(pt);
      setEqModalOpen(true);
      return;
    }
    if (activeTool === 'audio') {
      setPendingPlaceCoord(pt);
      setAudioModalOpen(true);
      return;
    }
    if (activeTool === 'image') {
      setPendingPlaceCoord(pt);
      imageInputRef.current?.click();
      return;
    }
    if (activeTool === 'hyperlink') {
      const target = window.prompt('Enter URL (https://...) or page number (e.g. 2):', '2');
      if (target) {
        const pageNum = /^\d+$/.test(target.trim()) ? parseInt(target.trim(), 10) : undefined;
        commitAnnotation('hyperlink', [pt], {
          text: pageNum ? `Jump to Page ${pageNum}` : target,
          hyperlinkPage: pageNum,
          hyperlinkUrl: pageNum ? undefined : target,
        });
      }
      return;
    }
    if (activeTool === 'textbox') {
      const text = window.prompt('Enter annotation text:', 'Verify clearance');
      if (text) {
        commitAnnotation('textbox', [pt], { text, fontSize: 13 });
      }
      return;
    }

    // Multi-vertex tools (polygon, polyline, measure_area, measure_perimeter, protractor)
    if (
      activeTool === 'polygon' ||
      activeTool === 'polyline' ||
      activeTool === 'measure_area' ||
      activeTool === 'measure_perimeter' ||
      activeTool === 'protractor'
    ) {
      const next = [...multiPoints, pt];
      if (activeTool === 'protractor' && next.length === 3) {
        const angle = computeProtractorAngle(
          next[0],
          next[1],
          next[2],
          pageSize.width / Math.max(1, pageSize.height)
        );
        commitAnnotation('protractor', next, { measurementValue: `${angle}°` });
        setMultiPoints([]);
      } else {
        setMultiPoints(next);
      }
      return;
    }

    // Stroke / drag tools
    isPointerDownRef.current = true;
    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
    if (activeTool === 'laser') {
      setLaserPoints([pt]);
    } else {
      setDraftPoints([pt]);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPointerDownRef.current) return;
    const coalesced = e.nativeEvent.getCoalescedEvents?.() ?? [e.nativeEvent];
    const last = coalesced[coalesced.length - 1] || e.nativeEvent;
    let pt = toNormalizedPoint(last.clientX, last.clientY, last.pressure);

    if (activeTool === 'laser') {
      setLaserPoints((prev) => [...prev.slice(-30), pt]);
      return;
    }

    if (activeTool === 'eraser_stroke' || activeTool === 'eraser_point') {
      const hit = pageAnnotations.find((ann) =>
        ann.points.some((p) => Math.hypot(p.u - pt.u, p.v - pt.v) < 0.025)
      );
      if (hit) {
        if (activeTool === 'eraser_stroke' || hit.points.length <= 3) {
          deleteAnnotation(hit.id);
        } else {
          const remaining = hit.points.filter((p) => Math.hypot(p.u - pt.u, p.v - pt.v) >= 0.022);
          if (remaining.length < 2) deleteAnnotation(hit.id);
          else updateAnnotation(hit.id, { points: remaining });
        }
      }
      return;
    }

    if (
      activeTool === 'pen' ||
      activeTool === 'highlighter' ||
      activeTool === 'underline' ||
      activeTool === 'strikethrough' ||
      activeTool === 'squiggly'
    ) {
      const newPts = coalesced.map((ce) => toNormalizedPoint(ce.clientX, ce.clientY, ce.pressure));
      setDraftPoints((prev) => [...prev, ...newPts]);
    } else if (draftPoints.length > 0) {
      if (snapEnabled && (activeTool === 'line' || activeTool === 'arrow' || activeTool === 'measure_len')) {
        pt = snapAnglePoint(draftPoints[0], pt, pageSize.width / Math.max(1, pageSize.height), 45);
      }
      setDraftPoints([draftPoints[0], pt]);
    }
  };

  const handlePointerUp = () => {
    if (!isPointerDownRef.current) return;
    isPointerDownRef.current = false;

    if (activeTool === 'laser') {
      setTimeout(() => setLaserPoints([]), 1600);
      return;
    }

    if (draftPoints.length === 0) return;

    if (activeTool === 'calibrate' && draftPoints.length >= 2) {
      setCalDraftLine([draftPoints[0], draftPoints[draftPoints.length - 1]]);
      setCalModalOpen(true);
      setDraftPoints([]);
      return;
    }

    if (activeTool === 'measure_len' && draftPoints.length >= 2) {
      const res = computeCalibratedDistance(
        draftPoints[0],
        draftPoints[draftPoints.length - 1],
        pageSize.width / Math.max(1, pageSize.height),
        currentCalibration
      );
      commitAnnotation('measure_len', [draftPoints[0], draftPoints[draftPoints.length - 1]], {
        measurementValue: res.formatted,
        measurementRawUnits: res.rawUnits,
      });
      setDraftPoints([]);
      return;
    }

    if (activeTool === 'callout' && draftPoints.length >= 2) {
      const label = window.prompt('Callout Note:', 'Check detail alignment');
      if (label) {
        commitAnnotation('callout', [draftPoints[0], draftPoints[draftPoints.length - 1]], {
          text: label,
          fontSize: 12,
        });
      }
      setDraftPoints([]);
      return;
    }

    if (
      activeTool !== 'eraser_stroke' &&
      activeTool !== 'eraser_point' &&
      draftPoints.length >= 1
    ) {
      commitAnnotation(activeTool, draftPoints);
    }
    setDraftPoints([]);
  };

  const finishMultiPoint = () => {
    if (multiPoints.length < 2) {
      setMultiPoints([]);
      return;
    }
    const aspect = pageSize.width / Math.max(1, pageSize.height);
    if (activeTool === 'measure_area' || activeTool === 'measure_perimeter') {
      const calc = computeCalibratedPerimeterAndArea(multiPoints, aspect, currentCalibration);
      commitAnnotation(activeTool, multiPoints, {
        measurementValue:
          activeTool === 'measure_area'
            ? `${calc.areaFormatted} (${calc.perimeterFormatted})`
            : calc.perimeterFormatted,
        measurementRawUnits: calc.areaVal,
      });
    } else {
      commitAnnotation(activeTool, multiPoints);
    }
    setMultiPoints([]);
  };

  const handleSaveAndFlattenPdf = async (downloadToo = false) => {
    const bytes = await getBlob(documentId);
    if (!bytes) return;
    const flattened = await flattenAnnotationsOntoPdf(
      bytes,
      annotations.filter((a) => a.documentId === documentId),
      visibleLayerIds
    );
    await updateDocumentBytes(documentId, flattened);
    showNotice('Annotations burned into PDF & saved to local vault.');
    if (downloadToo) {
      await saveAndExportFile(flattened, title.endsWith('.pdf') ? title : `${title}.pdf`, 'application/pdf');
    }
  };

  const handlePageOperation = async (
    op: 'rotate_cw' | 'duplicate' | 'delete' | 'extract' | 'insert_grid' | 'insert_iso' | 'move_up' | 'move_down',
    targetPage: number
  ) => {
    const bytes = await getBlob(documentId);
    if (!bytes) return;
    let out: Uint8Array | null = null;
    if (op === 'rotate_cw') out = await rotatePdfPages(bytes, [targetPage], 90);
    else if (op === 'duplicate') out = await duplicatePdfPage(bytes, targetPage);
    else if (op === 'delete') out = await deletePagesFromPdf(bytes, [targetPage]);
    else if (op === 'insert_grid') out = await insertPageIntoPdf(bytes, targetPage, 'grid');
    else if (op === 'insert_iso') out = await insertPageIntoPdf(bytes, targetPage, 'isometric');
    else if (op === 'move_up' && targetPage > 1) {
      const order = Array.from({ length: numPages }, (_, i) => i + 1);
      [order[targetPage - 2], order[targetPage - 1]] = [order[targetPage - 1], order[targetPage - 2]];
      out = await reorderPdfPages(bytes, order);
    } else if (op === 'move_down' && targetPage < numPages) {
      const order = Array.from({ length: numPages }, (_, i) => i + 1);
      [order[targetPage - 1], order[targetPage]] = [order[targetPage], order[targetPage - 1]];
      out = await reorderPdfPages(bytes, order);
    } else if (op === 'extract') {
      const extracted = await extractPagesFromPdf(bytes, [targetPage]);
      const created = await addDocumentWithBytes(
        {
          id: `doc-ext-${Date.now()}`,
          title: `${title.replace(/\.pdf$/i, '')}_p${targetPage}.pdf`,
          format: 'pdf',
          mimeType: 'application/pdf',
          sizeBytes: extracted.byteLength,
          updatedAt: 'Just now',
          pageCount: 1,
          source: 'local',
        },
        extracted
      );
      showNotice(`Extracted Page ${targetPage} as ${created.title}`);
      return;
    }

    if (out) {
      const nextDoc = await loadPdfJsDocument(out);
      const count = nextDoc.numPages;
      await nextDoc.destroy();
      await updateDocumentBytes(documentId, out, { pageCount: count });
      setNumPages(count);
      setCurrentPage((p) => Math.min(p, count));
      showNotice('Page operation applied.');
    }
  };

  const searchMatches = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    return pagesText
      .map((text, idx) => {
        const pos = text.toLowerCase().indexOf(q);
        if (pos === -1) return null;
        const start = Math.max(0, pos - 35);
        const end = Math.min(text.length, pos + q.length + 55);
        return { pageNumber: idx + 1, snippet: text.slice(start, end) };
      })
      .filter((x): x is { pageNumber: number; snippet: string } => x !== null);
  }, [pagesText, searchQuery]);

  const takeoffSummary = useMemo(() => {
    const items = pageAnnotations.filter(
      (a) => a.type === 'measure_len' || a.type === 'measure_area' || a.type === 'measure_perimeter' || a.type === 'protractor'
    );
    const totalLen = items
      .filter((i) => i.type === 'measure_len')
      .reduce((sum, i) => sum + (i.measurementRawUnits || 0), 0);
    const totalArea = items
      .filter((i) => i.type === 'measure_area')
      .reduce((sum, i) => sum + (i.measurementRawUnits || 0), 0);
    return { items, totalLen, totalArea };
  }, [pageAnnotations]);

  const getReaderFilterClass = () => {
    switch (readerMode) {
      case 'sepia':
        return 'sepia-[.35] brightness-95';
      case 'blueprint':
        return 'invert hue-rotate-180 contrast-110';
      case 'night':
        return 'invert brightness-90';
      case 'light':
        return 'brightness-105';
      default:
        return '';
    }
  };

  const renderDashArray = (style: AnnotationObject['lineStyle']) => {
    if (style === 'dashed') return '8 5';
    if (style === 'dotted') return '2 4';
    if (style === 'dash_dot') return '10 4 2 4';
    if (style === 'phantom') return '14 3 2 3 2 3';
    return undefined;
  };

  const renderAnnotationSvg = (ann: AnnotationObject) => {
    const w = pageSize.width;
    const h = pageSize.height;
    const isSel = selectedAnnId === ann.id;
    const dash = renderDashArray(ann.lineStyle);
    const fillAttr =
      ann.hatchPattern && ann.hatchPattern !== 'none'
        ? ann.hatchPattern === 'solid'
          ? `${ann.color}33`
          : `url(#hatch-${ann.hatchPattern})`
        : 'none';

    const commonProps = {
      stroke: ann.color,
      strokeWidth: ann.strokeWidth,
      strokeDasharray: dash,
      strokeLinecap: 'round' as const,
      strokeLinejoin: 'round' as const,
      opacity: ann.opacity,
      onClick: (e: React.MouseEvent) => {
        if (activeTool === 'select') {
          e.stopPropagation();
          setSelectedAnnId(ann.id);
        } else if (ann.type === 'hyperlink') {
          e.stopPropagation();
          if (ann.hyperlinkPage) setCurrentPage(Math.min(numPages, Math.max(1, ann.hyperlinkPage)));
          else if (ann.hyperlinkUrl) window.open(ann.hyperlinkUrl, '_blank', 'noopener,noreferrer');
        }
      },
    };

    if (
      ann.type === 'pen' ||
      ann.type === 'highlighter' ||
      ann.type === 'polyline' ||
      ann.type === 'underline' ||
      ann.type === 'strikethrough' ||
      ann.type === 'squiggly'
    ) {
      const d = pointsToCatmullRomSvgPath(ann.points, w, h);
      return (
        <path
          key={ann.id}
          d={d}
          fill="none"
          {...commonProps}
          strokeWidth={ann.type === 'highlighter' ? ann.strokeWidth * 4 : ann.strokeWidth}
          className={ann.type === 'highlighter' ? 'mix-blend-multiply' : ''}
        />
      );
    }

    if (ann.type === 'line' || ann.type === 'arrow' || ann.type === 'double_arrow' || ann.type === 'measure_len') {
      const p1 = ann.points[0];
      const p2 = ann.points[ann.points.length - 1];
      const x1 = p1.u * w;
      const y1 = p1.v * h;
      const x2 = p2.u * w;
      const y2 = p2.v * h;
      return (
        <g key={ann.id}>
          <line
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            {...commonProps}
            markerEnd={ann.type === 'arrow' || ann.type === 'double_arrow' ? 'url(#wp-arrow)' : undefined}
            markerStart={ann.type === 'double_arrow' ? 'url(#wp-arrow)' : undefined}
          />
          {ann.measurementValue && (
            <g transform={`translate(${(x1 + x2) / 2}, ${(y1 + y2) / 2 - 8})`}>
              <rect x="-34" y="-12" width="68" height="16" rx="4" fill="#2D261E" />
              <text x="0" y="0" textAnchor="middle" fill="#FAF6F0" fontSize="9" fontWeight="bold">
                {ann.measurementValue}
              </text>
            </g>
          )}
        </g>
      );
    }

    if (ann.type === 'rect' || ann.type === 'redaction') {
      const p1 = ann.points[0];
      const p2 = ann.points[ann.points.length - 1];
      const x = Math.min(p1.u, p2.u) * w;
      const y = Math.min(p1.v, p2.v) * h;
      const rw = Math.max(8, Math.abs(p2.u - p1.u) * w);
      const rh = Math.max(8, Math.abs(p2.v - p1.v) * h);
      return (
        <rect
          key={ann.id}
          x={x}
          y={y}
          width={rw}
          height={rh}
          {...commonProps}
          fill={ann.type === 'redaction' ? '#141414' : fillAttr}
          stroke={ann.type === 'redaction' ? '#000000' : isSel ? '#2D261E' : ann.color}
          opacity={ann.type === 'redaction' ? 1 : ann.opacity}
        />
      );
    }

    if (ann.type === 'ellipse') {
      const p1 = ann.points[0];
      const p2 = ann.points[ann.points.length - 1];
      return (
        <ellipse
          key={ann.id}
          cx={((p1.u + p2.u) / 2) * w}
          cy={((p1.v + p2.v) / 2) * h}
          rx={Math.max(6, (Math.abs(p2.u - p1.u) * w) / 2)}
          ry={Math.max(6, (Math.abs(p2.v - p1.v) * h) / 2)}
          fill={fillAttr}
          {...commonProps}
        />
      );
    }

    if (ann.type === 'cloud') {
      const p1 = ann.points[0];
      const p2 = ann.points[ann.points.length - 1];
      const d = buildRevisionCloudSvgPath(p1.u * w, p1.v * h, p2.u * w, p2.v * h);
      return <path key={ann.id} d={d} fill={fillAttr} {...commonProps} />;
    }

    if (ann.type === 'polygon' || ann.type === 'measure_area' || ann.type === 'measure_perimeter') {
      const ptsStr = ann.points.map((p) => `${p.u * w},${p.v * h}`).join(' ');
      return (
        <g key={ann.id}>
          <polygon points={ptsStr} fill={ann.type === 'measure_area' ? `${ann.color}22` : fillAttr} {...commonProps} />
          {ann.measurementValue && (
            <text
              x={ann.points[0].u * w}
              y={ann.points[0].v * h - 6}
              fill="#2D261E"
              fontSize="10"
              fontWeight="bold"
            >
              {ann.measurementValue}
            </text>
          )}
        </g>
      );
    }

    if (ann.type === 'protractor' && ann.points.length >= 3) {
      const [a, vtx, b] = ann.points;
      return (
        <g key={ann.id}>
          <polyline
            points={`${a.u * w},${a.v * h} ${vtx.u * w},${vtx.v * h} ${b.u * w},${b.v * h}`}
            fill="none"
            {...commonProps}
          />
          <text x={vtx.u * w + 8} y={vtx.v * h - 8} fill="#D98200" fontSize="11" fontWeight="bold">
            {ann.measurementValue}
          </text>
        </g>
      );
    }

    if (ann.type === 'callout' && ann.points.length >= 2) {
      const p1 = ann.points[0];
      const p2 = ann.points[ann.points.length - 1];
      return (
        <g key={ann.id}>
          <line
            x1={p1.u * w}
            y1={p1.v * h}
            x2={p2.u * w}
            y2={p2.v * h}
            {...commonProps}
            markerStart="url(#wp-arrow)"
          />
          <rect
            x={p2.u * w}
            y={p2.v * h - 18}
            width={Math.max(80, (ann.text?.length || 6) * 6.5)}
            height={22}
            rx={6}
            fill="#FEF6E8"
            stroke={ann.color}
            strokeWidth={1.5}
          />
          <text x={p2.u * w + 8} y={p2.v * h - 4} fill="#2D261E" fontSize="10" fontWeight="bold">
            {ann.text}
          </text>
        </g>
      );
    }

    if (ann.type === 'textbox' || ann.type === 'hyperlink') {
      const p = ann.points[0];
      return (
        <g key={ann.id} {...commonProps} className="cursor-pointer">
          <rect
            x={p.u * w}
            y={p.v * h - 16}
            width={Math.max(80, (ann.text?.length || 6) * 6.8)}
            height={22}
            rx={5}
            fill={ann.type === 'hyperlink' ? '#E3F2FD' : '#FEF9E7'}
            stroke={ann.type === 'hyperlink' ? '#1E88E5' : ann.color}
            strokeWidth={1}
          />
          <text
            x={p.u * w + 6}
            y={p.v * h - 2}
            fill={ann.type === 'hyperlink' ? '#1E88E5' : '#2D261E'}
            fontSize={ann.fontSize || 11}
            fontWeight="600"
          >
            {ann.text}
          </text>
        </g>
      );
    }

    if (ann.type === 'stamp') {
      const p = ann.points[0];
      return (
        <g key={ann.id} transform={`translate(${p.u * w - 58}, ${p.v * h - 16}) rotate(-8)`} {...commonProps}>
          <rect width="116" height="30" rx="6" fill="none" stroke={ann.color} strokeWidth="2.5" />
          <text x="58" y="19" textAnchor="middle" fill={ann.color} fontSize="11" fontWeight="800">
            {ann.stampLabel || 'APPROVED'}
          </text>
        </g>
      );
    }

    return null;
  };

  const quickTools: { id: AnnotationToolType; label: string; icon: React.FC<{ size?: number }> }[] = [
    { id: 'select', label: 'Select', icon: Pointer },
    { id: 'pen', label: 'Pen', icon: Pen },
    { id: 'highlighter', label: 'Highlight', icon: Highlighter },
    { id: 'eraser_stroke', label: 'Eraser', icon: Eraser },
    { id: 'laser', label: 'Laser', icon: Sparkles },
    { id: 'line', label: 'Line', icon: Minus },
    { id: 'arrow', label: 'Arrow', icon: ArrowUpRight },
    { id: 'rect', label: 'Box', icon: Square },
    { id: 'ellipse', label: 'Circle', icon: Circle },
    { id: 'cloud', label: 'Cloud', icon: Cloud },
    { id: 'polygon', label: 'Polygon', icon: LayoutGrid },
    { id: 'textbox', label: 'Text', icon: Type },
    { id: 'callout', label: 'Callout', icon: MessageSquare },
    { id: 'redaction', label: 'Redact', icon: EyeOff },
    { id: 'stamp', label: 'Stamp', icon: Stamp },
    { id: 'signature', label: 'Sign', icon: FileSignature },
    { id: 'image', label: 'Image', icon: ImageIcon },
    { id: 'hyperlink', label: 'Link', icon: Link2 },
    { id: 'audio', label: 'Audio', icon: Mic },
    { id: 'equation', label: 'Math', icon: Sigma },
    { id: 'measure_len', label: 'Length', icon: Ruler },
    { id: 'measure_area', label: 'Area', icon: LayoutGrid },
    { id: 'protractor', label: 'Angle', icon: Compass },
    { id: 'calibrate', label: 'Scale', icon: Sliders },
    ...(isBlueprintMode ? [{ id: 'task_pin' as AnnotationToolType, label: 'Drop Pin', icon: Compass }] : []),
  ];

  const selectedAnn = pageAnnotations.find((a) => a.id === selectedAnnId) || null;

  return (
    <div
      className={`${
        isFullscreen ? 'fixed inset-0 z-50' : 'min-h-screen'
      } bg-[#FAF6F0] flex flex-col justify-between select-none`}
    >
      {/* Hidden image upload input */}
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          const r = new FileReader();
          r.onload = () => {
            if (typeof r.result === 'string') {
              commitAnnotation('image', [pendingPlaceCoord], { imageDataUrl: r.result });
            }
          };
          r.readAsDataURL(f);
        }}
      />

      {/* Top Studio Header */}
      <div className="bg-white/95 backdrop-blur-sm border-b border-[#EBE4D8] px-3 py-2 flex flex-wrap items-center justify-between gap-2 z-30 warm-shadow-sm">
        <div className="flex items-center gap-2 min-w-0">
          {onBack && (
            <button
              onClick={onBack}
              className="w-9 h-9 rounded-full bg-[#FAF6F0] border border-[#EBE4D8] flex items-center justify-center text-[#2D261E] shrink-0"
            >
              <ChevronLeft size={18} />
            </button>
          )}
          <div className="min-w-0">
            <div className="font-extrabold text-sm text-[#2D261E] truncate">{title}</div>
            <div className="text-[10px] text-[#6E6559]">
              Page {currentPage} / {numPages} • Scale: {currentCalibration?.scaleLabel || '1/4" = 1\'-0"'}
            </div>
          </div>
        </div>

        {/* Multi-document workspace tabs on larger screens */}
        {openDocumentIds.length > 1 && !isBlueprintMode && (
          <div className="hidden md:flex items-center gap-1.5 overflow-x-auto max-w-md">
            {openDocumentIds.map((id) => {
              const d = documents.find((doc) => doc.id === id);
              if (!d) return null;
              return (
                <div
                  key={id}
                  onClick={() => openDocumentInStudio(id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1.5 cursor-pointer border ${
                    id === documentId
                      ? 'bg-[#FEF6E8] border-[#F5A623] text-[#2D261E]'
                      : 'bg-[#FAF6F0] border-[#EBE4D8] text-[#6E6559]'
                  }`}
                >
                  <span className="truncate max-w-[100px]">{d.title}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      closeDocumentTab(id);
                    }}
                    className="hover:text-[#E53935]"
                  >
                    <X size={12} />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Top utility icons */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full">
          <button
            onClick={() => undoAnnotation(documentId)}
            disabled={!canUndo}
            title="Undo"
            className="p-2 rounded-xl bg-[#FAF6F0] border border-[#EBE4D8] text-[#2D261E] disabled:opacity-35"
          >
            <Undo2 size={15} />
          </button>
          <button
            onClick={() => redoAnnotation(documentId)}
            disabled={!canRedo}
            title="Redo"
            className="p-2 rounded-xl bg-[#FAF6F0] border border-[#EBE4D8] text-[#2D261E] disabled:opacity-35"
          >
            <Redo2 size={15} />
          </button>
          <button
            onClick={() => setSidePanel(sidePanel === 'search' ? null : 'search')}
            title="Search PDF"
            className={`p-2 rounded-xl border ${
              sidePanel === 'search' ? 'bg-[#F5A623] border-[#D98200]' : 'bg-[#FAF6F0] border-[#EBE4D8]'
            }`}
          >
            <Search size={15} />
          </button>
          <button
            onClick={() => setSidePanel(sidePanel === 'thumbnails' ? null : 'thumbnails')}
            title="Pages & Organize"
            className={`p-2 rounded-xl border ${
              sidePanel === 'thumbnails' ? 'bg-[#F5A623] border-[#D98200]' : 'bg-[#FAF6F0] border-[#EBE4D8]'
            }`}
          >
            <LayoutGrid size={15} />
          </button>
          <button
            onClick={() => setSidePanel(sidePanel === 'layers' ? null : 'layers')}
            title="Layers"
            className={`p-2 rounded-xl border ${
              sidePanel === 'layers' ? 'bg-[#F5A623] border-[#D98200]' : 'bg-[#FAF6F0] border-[#EBE4D8]'
            }`}
          >
            <Layers size={15} />
          </button>
          {onOpenAiAssist && (
            <button
              onClick={onOpenAiAssist}
              title="AI Assistant"
              className="px-2.5 py-1.5 rounded-xl bg-[#FEF6E8] border border-[#F5A623]/40 text-[#D98200] text-xs font-bold flex items-center gap-1"
            >
              <Sparkles size={14} />
              <span className="hidden sm:inline">AI</span>
            </button>
          )}
          <button
            onClick={() => handleSaveAndFlattenPdf(true)}
            title="Flatten & Export PDF"
            className="px-3 py-1.5 rounded-xl bg-[#F5A623] hover:bg-[#EAA023] text-[#2D261E] text-xs font-bold flex items-center gap-1 warm-shadow-sm"
          >
            <Download size={14} />
            <span className="hidden sm:inline">Save PDF</span>
          </button>
          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            title="Full Screen"
            className="p-2 rounded-xl bg-[#FAF6F0] border border-[#EBE4D8] text-[#2D261E]"
          >
            {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </button>
        </div>
      </div>

      {/* Status Toast */}
      {statusBanner && (
        <div className="bg-[#2D261E] text-[#FAF6F0] text-xs font-semibold px-4 py-2 text-center z-40">
          {statusBanner}
        </div>
      )}

      {/* Secondary Engineering / Format Bar */}
      {editDrawerOpen && (
        <div className="bg-[#FBF8F2] border-b border-[#EBE4D8] px-3 py-2 flex items-center gap-3 overflow-x-auto no-scrollbar z-20">
          {/* Colors */}
          <div className="flex items-center gap-1.5 shrink-0">
            {['#F5A623', '#E53935', '#1E88E5', '#43A047', '#8E24AA', '#2D261E'].map((hex) => (
              <button
                key={hex}
                onClick={() => setActiveColor(hex)}
                className={`w-5 h-5 rounded-full transition-transform ${
                  activeColor === hex ? 'scale-125 ring-2 ring-offset-1 ring-[#2D261E]' : ''
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>

          <div className="w-px h-5 bg-[#EBE4D8]" />

          {/* Stroke Width */}
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#6E6559] shrink-0">
            <span>Size:</span>
            <input
              type="range"
              min={1}
              max={14}
              step={0.5}
              value={strokeWidth}
              onChange={(e) => setStrokeWidth(parseFloat(e.target.value))}
              className="w-16 accent-[#F5A623]"
            />
            <span>{strokeWidth}pt</span>
          </div>

          {/* Line Style */}
          <select
            value={activeLineStyle}
            onChange={(e) => setActiveLineStyle(e.target.value as AnnotationObject['lineStyle'])}
            className="px-2 py-1 bg-white border border-[#EBE4D8] rounded-lg text-[11px] font-semibold text-[#2D261E]"
          >
            <option value="solid">Solid Line</option>
            <option value="dashed">Dashed</option>
            <option value="dotted">Dotted</option>
            <option value="dash_dot">Centerline</option>
            <option value="phantom">Phantom</option>
          </select>

          {/* Hatch Pattern */}
          <select
            value={activeHatch}
            onChange={(e) => setActiveHatch(e.target.value as AnnotationObject['hatchPattern'])}
            className="px-2 py-1 bg-white border border-[#EBE4D8] rounded-lg text-[11px] font-semibold text-[#2D261E]"
          >
            <option value="none">No Hatch</option>
            <option value="solid">Solid Tint</option>
            <option value="diagonal">Diagonal Hatch</option>
            <option value="cross">Cross Hatch</option>
            <option value="concrete">Concrete</option>
            <option value="insulation">Insulation</option>
          </select>

          {/* Grid & Snapping */}
          <select
            value={gridMode}
            onChange={(e) => setGridMode(e.target.value as typeof gridMode)}
            className="px-2 py-1 bg-white border border-[#EBE4D8] rounded-lg text-[11px] font-semibold text-[#2D261E]"
          >
            <option value="none">Grid: Off</option>
            <option value="square">Square Grid</option>
            <option value="metric">Metric 1mm</option>
            <option value="isometric">Isometric 3D</option>
          </select>

          <button
            onClick={() => setSnapEnabled(!snapEnabled)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border shrink-0 ${
              snapEnabled ? 'bg-[#FEF6E8] border-[#F5A623] text-[#D98200]' : 'bg-white border-[#EBE4D8] text-[#6E6559]'
            }`}
          >
            Snap: {snapEnabled ? 'ON' : 'OFF'}
          </button>

          {activeTool === 'stamp' && (
            <select
              value={selectedStamp}
              onChange={(e) => setSelectedStamp(e.target.value)}
              className="px-2 py-1 bg-white border border-[#EBE4D8] rounded-lg text-[11px] font-bold text-[#E53935]"
            >
              <option value="APPROVED">APPROVED</option>
              <option value="REVISED">REVISED</option>
              <option value="CONFIDENTIAL">CONFIDENTIAL</option>
              <option value="FOR CONSTRUCTION">FOR CONSTRUCTION</option>
              <option value="DRAFT">DRAFT</option>
            </select>
          )}

          {/* Extra drawers */}
          <button
            onClick={() => setSidePanel(sidePanel === 'bookmarks' ? null : 'bookmarks')}
            className="px-2 py-1 bg-white border border-[#EBE4D8] rounded-lg text-[11px] font-bold flex items-center gap-1 shrink-0"
          >
            <Bookmark size={12} /> Bookmarks
          </button>
          <button
            onClick={() => setSidePanel(sidePanel === 'forms' ? null : 'forms')}
            className="px-2 py-1 bg-white border border-[#EBE4D8] rounded-lg text-[11px] font-bold flex items-center gap-1 shrink-0"
          >
            <FileInput size={12} /> Forms ({formFields.length})
          </button>
          <button
            onClick={() => setSidePanel(sidePanel === 'takeoff' ? null : 'takeoff')}
            className="px-2 py-1 bg-white border border-[#EBE4D8] rounded-lg text-[11px] font-bold flex items-center gap-1 shrink-0"
          >
            <Ruler size={12} /> Takeoff ({takeoffSummary.items.length})
          </button>
          <button
            onClick={() => setSidePanel(sidePanel === 'library' ? null : 'library')}
            className="px-2 py-1 bg-white border border-[#EBE4D8] rounded-lg text-[11px] font-bold shrink-0"
          >
            Library
          </button>
          <button
            onClick={() => setSidePanel(sidePanel === 'history' ? null : 'history')}
            className="px-2 py-1 bg-white border border-[#EBE4D8] rounded-lg text-[11px] font-bold flex items-center gap-1 shrink-0"
          >
            <History size={12} /> History
          </button>
        </div>
      )}

      {/* Main Viewport + Collapsible Side Drawer */}
      <div className="flex-1 flex relative overflow-hidden">
        {/* Scrollable PDF Canvas Stage */}
        <div
          className={`flex-1 overflow-auto flex items-start justify-center p-4 sm:p-8 ${
            isBlueprintMode ? 'bg-[#25201A]' : 'bg-[#EFE8DC]'
          }`}
        >
          <div className="relative inline-block warm-shadow-lg rounded-lg overflow-hidden bg-white">
            {/* Rendered PDF Page */}
            <canvas
              ref={mainCanvasRef}
              className={`block ${getReaderFilterClass()}`}
            />

            {/* Optional Chromatic Overlay Diff Revision Canvas */}
            {isOverlayDiffEnabled && compareDocId && (
              <canvas
                ref={compareCanvasRef}
                className="absolute inset-0 pointer-events-none mix-blend-multiply opacity-75"
                style={{
                  transform: `translate(${overlayOffsetX}px, ${overlayOffsetY}px)`,
                }}
              />
            )}

            {/* Engineering Grid Overlay */}
            {gridMode !== 'none' && (
              <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-45">
                <defs>
                  <pattern id="wp-grid-sq" width="24" height="24" patternUnits="userSpaceOnUse">
                    <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#B6A895" strokeWidth="0.6" />
                  </pattern>
                  <pattern id="wp-grid-metric" width="16" height="16" patternUnits="userSpaceOnUse">
                    <path d="M 16 0 L 0 0 0 16" fill="none" stroke="#9C9184" strokeWidth="0.5" />
                  </pattern>
                  <pattern id="wp-grid-iso" width="32" height="28" patternUnits="userSpaceOnUse">
                    <path d="M 0 14 L 16 0 L 32 14 L 16 28 Z" fill="none" stroke="#9C9184" strokeWidth="0.6" />
                  </pattern>
                </defs>
                <rect
                  width="100%"
                  height="100%"
                  fill={
                    gridMode === 'square'
                      ? 'url(#wp-grid-sq)'
                      : gridMode === 'metric'
                      ? 'url(#wp-grid-metric)'
                      : 'url(#wp-grid-iso)'
                  }
                />
              </svg>
            )}

            {/* Interactive Vector Annotation + Measurement Layer */}
            <div
              ref={overlayRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onContextMenu={(e) => {
                e.preventDefault();
                setRadialPos({ x: e.clientX, y: e.clientY });
                setRadialOpen(true);
              }}
              className={`absolute inset-0 ${
                activeTool === 'pan' ? 'cursor-grab' : activeTool === 'select' ? 'cursor-default' : 'cursor-crosshair touch-none'
              }`}
            >
              <svg
                width={pageSize.width}
                height={pageSize.height}
                viewBox={`0 0 ${pageSize.width} ${pageSize.height}`}
                className="w-full h-full"
              >
                <defs>
                  <marker
                    id="wp-arrow"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill={activeColor} />
                  </marker>
                  <pattern id="hatch-diagonal" width="8" height="8" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
                    <line x1="0" y1="0" x2="0" y2="8" stroke={activeColor} strokeWidth="1.5" />
                  </pattern>
                  <pattern id="hatch-cross" width="8" height="8" patternUnits="userSpaceOnUse">
                    <path d="M 0 0 L 8 8 M 8 0 L 0 8" stroke={activeColor} strokeWidth="1" />
                  </pattern>
                  <pattern id="hatch-concrete" width="14" height="14" patternUnits="userSpaceOnUse">
                    <circle cx="3" cy="3" r="1" fill={activeColor} />
                    <path d="M 8 10 L 12 8 L 10 12 Z" fill={activeColor} />
                  </pattern>
                  <pattern id="hatch-insulation" width="12" height="12" patternUnits="userSpaceOnUse">
                    <path d="M 0 6 Q 3 0 6 6 T 12 6" fill="none" stroke={activeColor} strokeWidth="1" />
                  </pattern>
                  <pattern id="hatch-stipple" width="6" height="6" patternUnits="userSpaceOnUse">
                    <circle cx="2" cy="2" r="0.9" fill={activeColor} />
                  </pattern>
                </defs>

                {pageAnnotations.map(renderAnnotationSvg)}

                {/* Active Draft Stroke */}
                {draftPoints.length > 0 && (
                  <path
                    d={
                      activeTool === 'cloud' && draftPoints.length >= 2
                        ? buildRevisionCloudSvgPath(
                            draftPoints[0].u * pageSize.width,
                            draftPoints[0].v * pageSize.height,
                            draftPoints[draftPoints.length - 1].u * pageSize.width,
                            draftPoints[draftPoints.length - 1].v * pageSize.height
                          )
                        : pointsToCatmullRomSvgPath(draftPoints, pageSize.width, pageSize.height)
                    }
                    fill="none"
                    stroke={activeColor}
                    strokeWidth={activeTool === 'highlighter' ? strokeWidth * 4 : strokeWidth}
                    opacity={activeTool === 'highlighter' ? 0.35 : activeOpacity}
                    strokeLinecap="round"
                  />
                )}

                {/* Multi-point Preview (Polygon / Area / Protractor) */}
                {multiPoints.length > 0 && (
                  <polyline
                    points={multiPoints.map((p) => `${p.u * pageSize.width},${p.v * pageSize.height}`).join(' ')}
                    fill="none"
                    stroke={activeColor}
                    strokeWidth={2}
                    strokeDasharray="4 4"
                  />
                )}

                {/* Laser Pointer Trail */}
                {laserPoints.length > 1 && (
                  <path
                    d={pointsToCatmullRomSvgPath(laserPoints, pageSize.width, pageSize.height)}
                    fill="none"
                    stroke="#E53935"
                    strokeWidth={4}
                    opacity={0.85}
                    strokeLinecap="round"
                  />
                )}
              </svg>

              {/* HTML Overlays for Images, Signatures, Equations, and Playable Audio Notes */}
              {pageAnnotations.map((ann) => {
                const p = ann.points[0];
                if (!p) return null;
                if ((ann.type === 'image' || ann.type === 'signature') && ann.imageDataUrl) {
                  return (
                    <img
                      key={ann.id}
                      src={ann.imageDataUrl}
                      alt={ann.type}
                      onClick={(e) => {
                        if (activeTool === 'select') {
                          e.stopPropagation();
                          setSelectedAnnId(ann.id);
                        }
                      }}
                      style={{
                        left: `${p.u * 100}%`,
                        top: `${p.v * 100}%`,
                        maxWidth: '160px',
                        maxHeight: '90px',
                      }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-auto border border-transparent hover:border-[#F5A623] rounded"
                    />
                  );
                }
                if (ann.type === 'equation' && ann.latex) {
                  return (
                    <div
                      key={ann.id}
                      onClick={(e) => {
                        if (activeTool === 'select') {
                          e.stopPropagation();
                          setSelectedAnnId(ann.id);
                        }
                      }}
                      style={{ left: `${p.u * 100}%`, top: `${p.v * 100}%` }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 bg-[#FEF9E7]/95 px-2.5 py-1 rounded-lg border border-[#F5A623] text-xs text-[#2D261E] shadow-sm pointer-events-auto"
                      dangerouslySetInnerHTML={{
                        __html: katex.renderToString(ann.latex, { throwOnError: false }),
                      }}
                    />
                  );
                }
                if (ann.type === 'audio' && ann.audioDataUrl) {
                  return (
                    <div
                      key={ann.id}
                      style={{ left: `${p.u * 100}%`, top: `${p.v * 100}%` }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 bg-white border border-[#EBE4D8] rounded-full px-2.5 py-1 warm-shadow-md flex items-center gap-1.5 pointer-events-auto"
                    >
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          new Audio(ann.audioDataUrl).play();
                        }}
                        className="w-5 h-5 rounded-full bg-[#F5A623] text-[#2D261E] flex items-center justify-center"
                      >
                        <Play size={10} />
                      </button>
                      <span className="text-[10px] font-bold text-[#2D261E]">
                        {ann.text || 'Audio'} ({ann.audioDurationSec || 0}s)
                      </span>
                    </div>
                  );
                }
                return null;
              })}

              {/* Spatial Task Pins */}
              {pins
                .filter((pin) => !pin.pageNumber || pin.pageNumber === currentPage)
                .map((pin) => (
                  <PinMarker key={pin.id} pin={pin} onSelect={(p) => onSelectPin?.(p)} />
                ))}
            </div>
          </div>
        </div>

        {/* Finish Polygon Floating Pill */}
        {multiPoints.length >= 2 && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 bg-[#2D261E] text-white px-4 py-2 rounded-full warm-shadow-lg">
            <span className="text-xs font-bold">{multiPoints.length} vertices</span>
            <button
              onClick={finishMultiPoint}
              className="px-3 py-1 bg-[#F5A623] text-[#2D261E] rounded-full text-xs font-extrabold flex items-center gap-1"
            >
              <Check size={12} /> Complete Shape
            </button>
            <button onClick={() => setMultiPoints([])} className="text-xs text-[#9C9184]">
              Cancel
            </button>
          </div>
        )}

        {/* Selected Annotation Z-Order & Delete Bar */}
        {selectedAnn && (
          <div className="absolute bottom-20 left-1/2 -translate-x-1/2 z-40 bg-white border border-[#EBE4D8] rounded-2xl px-3 py-2 warm-shadow-lg flex items-center gap-2">
            <span className="text-xs font-bold text-[#2D261E] capitalize">{selectedAnn.type}</span>
            <button
              onClick={() => updateAnnotation(selectedAnn.id, { zIndex: selectedAnn.zIndex + 1 })}
              className="p-1.5 rounded-lg bg-[#FAF6F0] text-[#2D261E] text-[10px] font-bold flex items-center gap-1"
              title="Bring Forward"
            >
              <ArrowUp size={12} /> Front
            </button>
            <button
              onClick={() => updateAnnotation(selectedAnn.id, { zIndex: Math.max(0, selectedAnn.zIndex - 1) })}
              className="p-1.5 rounded-lg bg-[#FAF6F0] text-[#2D261E] text-[10px] font-bold flex items-center gap-1"
              title="Send Backward"
            >
              <ArrowDown size={12} /> Back
            </button>
            <button
              onClick={() => {
                deleteAnnotation(selectedAnn.id);
                setSelectedAnnId(null);
              }}
              className="p-1.5 rounded-lg bg-[#FDE8E8] text-[#E53935]"
            >
              <Trash2 size={14} />
            </button>
            <button onClick={() => setSelectedAnnId(null)} className="text-xs text-[#9C9184] px-1">
              ✕
            </button>
          </div>
        )}

        {/* Contextual Side Drawer */}
        {sidePanel && (
          <div className="w-80 max-w-[85vw] bg-white border-l border-[#EBE4D8] warm-shadow-lg z-30 flex flex-col overflow-hidden">
            <div className="p-3.5 border-b border-[#F3EDE4] flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-[#2D261E] capitalize">{sidePanel}</h3>
              <button onClick={() => setSidePanel(null)} className="p-1 text-[#9C9184] hover:text-[#2D261E]">
                <X size={16} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
              {sidePanel === 'search' && (
                <>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search text in PDF..."
                    className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs"
                  />
                  {searchMatches.length === 0 ? (
                    <p className="text-xs text-[#6E6559]">
                      {searchQuery ? 'No text matches found.' : 'Type a keyword to search across all pages.'}
                    </p>
                  ) : (
                    searchMatches.map((m, idx) => (
                      <div
                        key={idx}
                        onClick={() => setCurrentPage(m.pageNumber)}
                        className="p-2.5 bg-[#FAF6F0] rounded-xl border border-[#EBE4D8] hover:border-[#F5A623] cursor-pointer"
                      >
                        <div className="text-[11px] font-bold text-[#D98200]">Page {m.pageNumber}</div>
                        <div className="text-xs text-[#2D261E] line-clamp-2">...{m.snippet}...</div>
                      </div>
                    ))
                  )}
                </>
              )}

              {sidePanel === 'bookmarks' && (
                <>
                  <button
                    onClick={() => {
                      const label = window.prompt('Bookmark title:', `Page ${currentPage}`);
                      if (label) addBookmark(documentId, currentPage, label);
                    }}
                    className="w-full py-2 bg-[#F5A623] text-[#2D261E] text-xs font-bold rounded-xl"
                  >
                    + Bookmark Page {currentPage}
                  </button>
                  {outline.map((node, i) => (
                    <div
                      key={i}
                      onClick={() => setCurrentPage(node.pageNumber)}
                      className="p-2.5 bg-[#FAF6F0] rounded-xl border border-[#EBE4D8] text-xs font-semibold cursor-pointer"
                    >
                      {node.title} (p.{node.pageNumber})
                    </div>
                  ))}
                  {bookmarks
                    .filter((b) => b.documentId === documentId)
                    .map((bm) => (
                      <div
                        key={bm.id}
                        className="p-2.5 bg-[#FEF6E8] rounded-xl border border-[#F5A623]/30 flex items-center justify-between"
                      >
                        <span
                          onClick={() => setCurrentPage(bm.pageNumber)}
                          className="text-xs font-bold text-[#2D261E] cursor-pointer"
                        >
                          {bm.title} (p.{bm.pageNumber})
                        </span>
                        <button onClick={() => removeBookmark(bm.id)} className="text-[#E53935]">
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))}
                </>
              )}

              {sidePanel === 'thumbnails' && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => handlePageOperation('insert_grid', currentPage)}
                      className="py-2 px-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-[11px] font-bold flex items-center justify-center gap-1"
                    >
                      <FilePlus2 size={13} /> + Grid Page
                    </button>
                    <button
                      onClick={() => handlePageOperation('insert_iso', currentPage)}
                      className="py-2 px-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-[11px] font-bold flex items-center justify-center gap-1"
                    >
                      <FilePlus2 size={13} /> + Iso Page
                    </button>
                  </div>
                  {Array.from({ length: numPages }, (_, i) => i + 1).map((p) => (
                    <div
                      key={p}
                      className={`p-2.5 rounded-2xl border ${
                        p === currentPage ? 'bg-[#FEF6E8] border-[#F5A623]' : 'bg-[#FAF6F0] border-[#EBE4D8]'
                      }`}
                    >
                      <div
                        onClick={() => setCurrentPage(p)}
                        className="cursor-pointer mb-2 flex items-center justify-center bg-white rounded-lg overflow-hidden border border-[#EBE4D8] min-h-[90px]"
                      >
                        {thumbnails[p] ? (
                          <img src={thumbnails[p]} alt={`Page ${p}`} className="max-h-32 object-contain" />
                        ) : (
                          <span className="text-xs text-[#9C9184]">Page {p}</span>
                        )}
                      </div>
                      <div className="flex items-center justify-between text-[10px] font-bold text-[#2D261E]">
                        <span>Page {p}</span>
                        <div className="flex items-center gap-1">
                          <button onClick={() => handlePageOperation('move_up', p)} title="Move Up" className="p-1 hover:bg-white rounded">
                            <ArrowUp size={12} />
                          </button>
                          <button onClick={() => handlePageOperation('move_down', p)} title="Move Down" className="p-1 hover:bg-white rounded">
                            <ArrowDown size={12} />
                          </button>
                          <button onClick={() => handlePageOperation('rotate_cw', p)} title="Rotate 90°" className="p-1 hover:bg-white rounded">
                            <RotateCw size={12} />
                          </button>
                          <button onClick={() => handlePageOperation('duplicate', p)} title="Duplicate" className="p-1 hover:bg-white rounded">
                            <Copy size={12} />
                          </button>
                          <button onClick={() => handlePageOperation('extract', p)} title="Extract" className="p-1 hover:bg-white rounded">
                            <Scissors size={12} />
                          </button>
                          {numPages > 1 && (
                            <button onClick={() => handlePageOperation('delete', p)} title="Delete" className="p-1 text-[#E53935] hover:bg-white rounded">
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </>
              )}

              {sidePanel === 'layers' && (
                <>
                  {layers.map((layer) => (
                    <div
                      key={layer.id}
                      onClick={() => setActiveLayerId(layer.id)}
                      className={`p-3 rounded-2xl border cursor-pointer flex items-center justify-between ${
                        activeLayerId === layer.id
                          ? 'bg-[#FEF6E8] border-[#F5A623]'
                          : 'bg-[#FAF6F0] border-[#EBE4D8]'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-bold text-[#2D261E] flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: layer.color }} />
                          {layer.name}
                        </div>
                        <div className="text-[10px] text-[#6E6559]">{layer.type.toUpperCase()} • {layer.authorName}</div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleLayerLock(layer.id);
                          }}
                          className="p-1 text-xs"
                        >
                          {layer.isLocked ? '🔒' : '🔓'}
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleLayerVisibility(layer.id);
                          }}
                          className="p-1 text-xs"
                        >
                          {layer.isVisible ? '👁️' : '🚫'}
                        </button>
                      </div>
                    </div>
                  ))}
                  <button
                    onClick={() => {
                      publishDraftLayer(documentId, 'layer-private', 'layer-public');
                      showNotice('Published private draft markups to Public Master layer.');
                    }}
                    className="w-full py-2.5 bg-[#F5A623] text-[#2D261E] text-xs font-bold rounded-xl"
                  >
                    Publish Private Drafts → Public
                  </button>

                  {isBlueprintMode && compareDocId && (
                    <div className="p-3 bg-[#FAF6F0] rounded-2xl border border-[#EBE4D8] space-y-2 mt-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#2D261E]">Overlay Diff Mode</span>
                        <input
                          type="checkbox"
                          checked={isOverlayDiffEnabled}
                          onChange={(e) => setIsOverlayDiffEnabled(e.target.checked)}
                        />
                      </div>
                      {isOverlayDiffEnabled && (
                        <div className="space-y-1 text-[11px]">
                          <div>Align X: {overlayOffsetX}px</div>
                          <input
                            type="range"
                            min={-40}
                            max={40}
                            value={overlayOffsetX}
                            onChange={(e) => setOverlayOffsetX(parseInt(e.target.value, 10))}
                            className="w-full accent-[#E53935]"
                          />
                          <div>Align Y: {overlayOffsetY}px</div>
                          <input
                            type="range"
                            min={-40}
                            max={40}
                            value={overlayOffsetY}
                            onChange={(e) => setOverlayOffsetY(parseInt(e.target.value, 10))}
                            className="w-full accent-[#E53935]"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}

              {sidePanel === 'forms' && (
                <>
                  {formFields.length === 0 ? (
                    <p className="text-xs text-[#6E6559]">No interactive AcroForm fields found in this PDF.</p>
                  ) : (
                    <>
                      {formFields.map((f) => (
                        <div key={f.name} className="space-y-1">
                          <label className="text-[11px] font-bold text-[#6E6559] block">{f.name}</label>
                          {f.type === 'checkbox' ? (
                            <label className="flex items-center gap-2 text-xs font-semibold text-[#2D261E]">
                              <input
                                type="checkbox"
                                checked={Boolean(formValues[f.name])}
                                onChange={(e) =>
                                  setFormValues((prev) => ({ ...prev, [f.name]: e.target.checked }))
                                }
                              />
                              Checked
                            </label>
                          ) : (
                            <input
                              type="text"
                              value={String(formValues[f.name] ?? '')}
                              onChange={(e) =>
                                setFormValues((prev) => ({ ...prev, [f.name]: e.target.value }))
                              }
                              className="w-full px-3 py-1.5 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs"
                            />
                          )}
                        </div>
                      ))}
                      <button
                        onClick={async () => {
                          const bytes = await getBlob(documentId);
                          if (!bytes) return;
                          const filled = await fillAcroFormFields(bytes, formValues, false);
                          await updateDocumentBytes(documentId, filled);
                          showNotice('AcroForm values saved into PDF.');
                        }}
                        className="w-full py-2.5 bg-[#F5A623] text-[#2D261E] text-xs font-bold rounded-xl"
                      >
                        Save Form Data into PDF
                      </button>
                    </>
                  )}
                </>
              )}

              {sidePanel === 'takeoff' && (
                <>
                  <div className="p-3 bg-[#FEF6E8] rounded-2xl border border-[#F5A623]/30 space-y-1">
                    <div className="text-xs font-bold text-[#2D261E]">
                      Total Length: {takeoffSummary.totalLen.toFixed(2)} {currentCalibration?.unit || 'ft'}
                    </div>
                    <div className="text-xs font-bold text-[#2D261E]">
                      Total Area: {takeoffSummary.totalArea.toFixed(2)} sq {currentCalibration?.unit || 'ft'}
                    </div>
                  </div>
                  {takeoffSummary.items.map((m) => (
                    <div key={m.id} className="p-2.5 bg-[#FAF6F0] rounded-xl border border-[#EBE4D8] flex justify-between text-xs">
                      <span className="font-semibold capitalize">{m.type.replace('measure_', '')}</span>
                      <span className="font-bold text-[#D98200]">{m.measurementValue}</span>
                    </div>
                  ))}
                </>
              )}

              {sidePanel === 'library' && (
                <>
                  <button
                    onClick={() => {
                      const name = window.prompt('Save current stamp/style to library as:', 'Custom Stamp');
                      if (name) {
                        addCustomLibraryItem({
                          id: `lib-${Date.now()}`,
                          name,
                          category: 'Custom',
                          template: { type: 'stamp', stampLabel: name.toUpperCase(), color: activeColor },
                        });
                      }
                    }}
                    className="w-full py-2 bg-[#F5A623] text-[#2D261E] text-xs font-bold rounded-xl"
                  >
                    + Save Stamp to Library
                  </button>
                  {customLibrary.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => {
                        setActiveTool('stamp');
                        setSelectedStamp(item.template.stampLabel || item.name);
                        if (item.template.color) setActiveColor(item.template.color);
                        showNotice(`Selected library item: ${item.name}. Tap page to stamp.`);
                      }}
                      className="p-2.5 bg-[#FAF6F0] rounded-xl border border-[#EBE4D8] hover:border-[#F5A623] cursor-pointer"
                    >
                      <div className="text-xs font-bold text-[#2D261E]">{item.name}</div>
                      <div className="text-[10px] text-[#6E6559]">{item.category}</div>
                    </div>
                  ))}
                </>
              )}

              {sidePanel === 'history' && (
                <>
                  {annotationHistory
                    .filter((h) => h.documentId === documentId)
                    .map((h) => (
                      <div key={h.id} className="p-2.5 bg-[#FAF6F0] rounded-xl border border-[#EBE4D8] text-xs">
                        <div className="font-bold text-[#2D261E]">{h.summary}</div>
                        <div className="text-[10px] text-[#6E6559]">
                          {h.authorName} • {h.timestamp}
                        </div>
                      </div>
                    ))}
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Navigation + Scrollable Tool Dock */}
      <div className="bg-white border-t border-[#EBE4D8] px-3 py-2 flex flex-col gap-2 z-30 warm-shadow-md">
        {/* Scrollable 24-Tool Dock */}
        {editDrawerOpen && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {quickTools.map((tool) => {
              const Icon = tool.icon;
              const isAct = activeTool === tool.id;
              return (
                <button
                  key={tool.id}
                  onClick={() => setActiveTool(tool.id)}
                  className={`px-2.5 py-1.5 rounded-xl flex items-center gap-1.5 text-[11px] font-bold shrink-0 transition-all cursor-pointer ${
                    isAct
                      ? 'bg-[#F5A623] text-[#2D261E] warm-shadow-sm'
                      : 'bg-[#FAF6F0] text-[#6E6559] hover:text-[#2D261E] border border-[#EBE4D8]'
                  }`}
                >
                  <Icon size={13} />
                  <span>{tool.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Bottom Controls Row: Page Nav, Zoom, Reader Mode, Edit Mode Toggle */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage <= 1}
              className="p-1.5 rounded-lg bg-[#FAF6F0] border border-[#EBE4D8] disabled:opacity-40"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="text-xs font-extrabold text-[#2D261E] min-w-[54px] text-center">
              {currentPage} / {numPages}
            </span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(numPages, p + 1))}
              disabled={currentPage >= numPages}
              className="p-1.5 rounded-lg bg-[#FAF6F0] border border-[#EBE4D8] disabled:opacity-40"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          <div className="flex items-center gap-1 bg-[#FAF6F0] px-2 py-1 rounded-xl border border-[#EBE4D8]">
            <button onClick={() => setZoom((z) => Math.max(0.4, +(z - 0.15).toFixed(2)))} className="p-1">
              <ZoomOut size={14} />
            </button>
            <span className="text-xs font-bold min-w-[40px] text-center">{Math.round(zoom * 100)}%</span>
            <button onClick={() => setZoom((z) => Math.min(3.5, +(z + 0.15).toFixed(2)))} className="p-1">
              <ZoomIn size={14} />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setViewMode(viewMode === 'single' ? 'continuous' : 'single')}
              className="hidden sm:flex px-2.5 py-1.5 rounded-xl bg-[#FAF6F0] border border-[#EBE4D8] text-[11px] font-bold capitalize"
              title="Toggle Reading Mode Layout"
            >
              {viewMode}
            </button>
            <button
              onClick={() => {
                const modes: ('paper' | 'light' | 'sepia' | 'blueprint' | 'night')[] = [
                  'paper',
                  'light',
                  'sepia',
                  'blueprint',
                  'night',
                ];
                setReaderMode(modes[(modes.indexOf(readerMode) + 1) % modes.length]);
              }}
              className="px-2.5 py-1.5 rounded-xl bg-[#FAF6F0] border border-[#EBE4D8] text-[11px] font-bold flex items-center gap-1"
              title="Toggle Reader Mode"
            >
              <BookOpen size={13} className="text-[#F5A623]" />
              <span className="hidden sm:inline capitalize">{readerMode}</span>
            </button>
            <button
              onClick={() => setEditDrawerOpen(!editDrawerOpen)}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                editDrawerOpen
                  ? 'bg-[#2D261E] text-white'
                  : 'bg-[#F5A623] text-[#2D261E] warm-shadow-sm'
              }`}
            >
              {editDrawerOpen ? 'Hide Tools' : 'Annotate'}
            </button>
          </div>
        </div>
      </div>

      {/* Radial Tool Dial */}
      <RadialToolDial
        isOpen={radialOpen}
        onClose={() => setRadialOpen(false)}
        position={radialPos}
        activeTool={activeTool}
        onSelectTool={(t) => {
          setEditDrawerOpen(true);
          setActiveTool(t as AnnotationToolType);
        }}
      />

      {/* Signature Modal */}
      <SignatureModal
        isOpen={sigModalOpen}
        onClose={() => setSigModalOpen(false)}
        savedSignatures={savedSignatures}
        onSaveSignature={addSavedSignature}
        onSelectSignature={(dataUrl) => {
          commitAnnotation('signature', [pendingPlaceCoord], { imageDataUrl: dataUrl });
        }}
      />

      {/* Equation Modal */}
      <EquationModal
        isOpen={eqModalOpen}
        onClose={() => setEqModalOpen(false)}
        onInsertEquation={(latex) => {
          commitAnnotation('equation', [pendingPlaceCoord], { latex });
        }}
      />

      {/* Audio Modal */}
      <AudioNoteModal
        isOpen={audioModalOpen}
        onClose={() => setAudioModalOpen(false)}
        onSaveAudio={(audioDataUrl, audioDurationSec, text) => {
          commitAnnotation('audio', [pendingPlaceCoord], { audioDataUrl, audioDurationSec, text });
        }}
      />

      {/* Scale Calibration Modal */}
      {calModalOpen && calDraftLine && (
        <div className="fixed inset-0 z-50 bg-[#2D261E]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[#EBE4D8] warm-shadow-lg w-full max-w-sm p-5 space-y-4">
            <h3 className="font-extrabold text-base text-[#2D261E]">Calibrate Page Scale</h3>
            <p className="text-xs text-[#6E6559]">
              Enter the true architectural distance represented by the line you just drew.
            </p>
            <div className="flex gap-2">
              <input
                type="number"
                value={calRealLength}
                onChange={(e) => setCalRealLength(e.target.value)}
                className="flex-1 px-3 py-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-sm font-bold"
              />
              <select
                value={calUnit}
                onChange={(e) => setCalUnit(e.target.value as MeasureUnit)}
                className="px-3 py-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-sm font-bold"
              >
                <option value="ft">ft</option>
                <option value="in">in</option>
                <option value="m">m</option>
                <option value="cm">cm</option>
                <option value="mm">mm</option>
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => {
                  setCalModalOpen(false);
                  setCalDraftLine(null);
                }}
                className="px-4 py-2 text-xs font-bold text-[#6E6559]"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  const val = parseFloat(calRealLength) || 24;
                  const aspect = pageSize.width / Math.max(1, pageSize.height);
                  const normDist = Math.hypot(
                    calDraftLine[1].u - calDraftLine[0].u,
                    (calDraftLine[1].v - calDraftLine[0].v) / aspect
                  );
                  const unitsPerFullWidth = val / Math.max(0.001, normDist);
                  setPageCalibration({
                    documentId,
                    pageNumber: currentPage,
                    unit: calUnit,
                    scaleLabel: `Calibrated (${val} ${calUnit})`,
                    unitsPerNormalizedWidth: unitsPerFullWidth,
                  });
                  setCalModalOpen(false);
                  setCalDraftLine(null);
                  showNotice(`Page scale calibrated: ${val} ${calUnit}`);
                }}
                className="px-4 py-2 bg-[#F5A623] text-[#2D261E] text-xs font-bold rounded-xl"
              >
                Apply Scale
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
