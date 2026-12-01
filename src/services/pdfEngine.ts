import * as pdfjsLib from 'pdfjs-dist';
import {
  PDFDocument,
  StandardFonts,
  rgb,
  degrees,
  PDFName,
  PDFString,
} from '@cantoo/pdf-lib';
import type { AnnotationObject } from '../types/annotation';
import type { ReviewApproval } from '../types/project';

// Configure PDF.js worker cleanly for Vite & Capacitor Android WebView
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

export interface PdfSearchMatch {
  pageNumber: number;
  snippet: string;
  matchCount: number;
}

export interface PdfOutlineNode {
  title: string;
  pageNumber: number;
  items: PdfOutlineNode[];
}

export interface AcroFormFieldInfo {
  name: string;
  type: 'text' | 'checkbox' | 'dropdown' | 'radio' | 'unknown';
  value: string | boolean;
  options?: string[];
}

function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean.padEnd(6, '0');
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  return [
    Number.isFinite(r) ? r : 0.96,
    Number.isFinite(g) ? g : 0.65,
    Number.isFinite(b) ? b : 0.14,
  ];
}

export async function loadPdfJsDocument(bytes: Uint8Array) {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return await pdfjsLib.getDocument({ data: copy }).promise;
}

export async function extractPdfTextPerPage(bytes: Uint8Array): Promise<string[]> {
  const doc = await loadPdfJsDocument(bytes);
  const pagesText: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const strings = content.items
      .map((it) => ('str' in it ? it.str : ''))
      .filter(Boolean);
    pagesText.push(strings.join(' '));
  }
  await doc.destroy();
  return pagesText;
}

export async function extractPdfBookmarks(bytes: Uint8Array): Promise<PdfOutlineNode[]> {
  const doc = await loadPdfJsDocument(bytes);
  const outline = await doc.getOutline();
  if (!outline || outline.length === 0) {
    await doc.destroy();
    return [];
  }

  const resolveItems = async (items: typeof outline): Promise<PdfOutlineNode[]> => {
    const nodes: PdfOutlineNode[] = [];
    for (const item of items) {
      let pageNumber = 1;
      try {
        if (typeof item.dest === 'string') {
          const dest = await doc.getDestination(item.dest);
          if (dest && dest[0]) {
            pageNumber = (await doc.getPageIndex(dest[0])) + 1;
          }
        } else if (Array.isArray(item.dest) && item.dest[0]) {
          pageNumber = (await doc.getPageIndex(item.dest[0])) + 1;
        }
      } catch {
        pageNumber = 1;
      }
      nodes.push({
        title: item.title || 'Bookmark',
        pageNumber,
        items: item.items ? await resolveItems(item.items) : [],
      });
    }
    return nodes;
  };

  const resolved = await resolveItems(outline);
  await doc.destroy();
  return resolved;
}

export async function renderPdfPageToDataUrl(
  bytes: Uint8Array,
  pageNumber: number,
  scale = 1.0,
  format: 'image/png' | 'image/jpeg' | 'image/webp' = 'image/png',
  quality = 0.92
): Promise<{ dataUrl: string; width: number; height: number }> {
  const doc = await loadPdfJsDocument(bytes);
  const page = await doc.getPage(Math.min(Math.max(1, pageNumber), doc.numPages));
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas context unavailable');
  await page.render({ canvasContext: ctx, viewport }).promise;
  const dataUrl = canvas.toDataURL(format, quality);
  await doc.destroy();
  return { dataUrl, width: canvas.width, height: canvas.height };
}

export async function mergePdfs(buffers: Uint8Array[]): Promise<Uint8Array> {
  const merged = await PDFDocument.create();
  for (const buf of buffers) {
    const src = await PDFDocument.load(buf, { ignoreEncryption: true });
    const indices = src.getPageIndices();
    const copied = await merged.copyPages(src, indices);
    copied.forEach((p) => merged.addPage(p));
  }
  return await merged.save({ useObjectStreams: true });
}

export async function extractPagesFromPdf(
  bytes: Uint8Array,
  pageNumbers1Based: number[]
): Promise<Uint8Array> {
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const out = await PDFDocument.create();
  const total = src.getPageCount();
  const validIndices = pageNumbers1Based
    .map((n) => n - 1)
    .filter((i) => i >= 0 && i < total);
  if (validIndices.length === 0) throw new Error('No valid pages selected');
  const copied = await out.copyPages(src, validIndices);
  copied.forEach((p) => out.addPage(p));
  return await out.save({ useObjectStreams: true });
}

export async function splitPdfByRanges(
  bytes: Uint8Array,
  ranges: number[][]
): Promise<Uint8Array[]> {
  const results: Uint8Array[] = [];
  for (const range of ranges) {
    results.push(await extractPagesFromPdf(bytes, range));
  }
  return results;
}

export async function deletePagesFromPdf(
  bytes: Uint8Array,
  pageNumbersToDelete1Based: number[]
): Promise<Uint8Array> {
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const delSet = new Set(pageNumbersToDelete1Based);
  const keep: number[] = [];
  for (let i = 1; i <= src.getPageCount(); i++) {
    if (!delSet.has(i)) keep.push(i);
  }
  if (keep.length === 0) throw new Error('Cannot delete all pages from a PDF');
  return await extractPagesFromPdf(bytes, keep);
}

export async function reorderPdfPages(
  bytes: Uint8Array,
  newOrder1Based: number[]
): Promise<Uint8Array> {
  return await extractPagesFromPdf(bytes, newOrder1Based);
}

export async function duplicatePdfPage(
  bytes: Uint8Array,
  pageNumber1Based: number
): Promise<Uint8Array> {
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const total = src.getPageCount();
  const order: number[] = [];
  for (let i = 1; i <= total; i++) {
    order.push(i);
    if (i === pageNumber1Based) order.push(i);
  }
  return await extractPagesFromPdf(bytes, order);
}

export async function rotatePdfPages(
  bytes: Uint8Array,
  pageNumbers1Based: number[],
  deltaDegrees: number
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const pages = doc.getPages();
  for (const num of pageNumbers1Based) {
    const page = pages[num - 1];
    if (page) {
      const current = page.getRotation().angle;
      page.setRotation(degrees((current + deltaDegrees) % 360));
    }
  }
  return await doc.save({ useObjectStreams: true });
}

export async function insertPageIntoPdf(
  bytes: Uint8Array,
  afterPage1Based: number,
  style: 'blank' | 'grid' | 'isometric' = 'blank'
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const refPage = doc.getPage(Math.max(0, Math.min(afterPage1Based - 1, doc.getPageCount() - 1)));
  const { width, height } = refPage ? refPage.getSize() : { width: 612, height: 792 };
  const newPage = doc.insertPage(Math.min(afterPage1Based, doc.getPageCount()), [width, height]);

  // Warm Paper subtle cream page tint + optional engineering grid
  newPage.drawRectangle({
    x: 0,
    y: 0,
    width,
    height,
    color: rgb(0.996, 0.988, 0.973),
  });

  if (style === 'grid') {
    const step = 24;
    for (let x = step; x < width; x += step) {
      newPage.drawLine({
        start: { x, y: 0 },
        end: { x, y: height },
        thickness: 0.4,
        color: rgb(0.9, 0.87, 0.82),
      });
    }
    for (let y = step; y < height; y += step) {
      newPage.drawLine({
        start: { x: 0, y },
        end: { x: width, y },
        thickness: 0.4,
        color: rgb(0.9, 0.87, 0.82),
      });
    }
  } else if (style === 'isometric') {
    const step = 32;
    for (let x = -height; x < width + height; x += step) {
      newPage.drawLine({
        start: { x, y: 0 },
        end: { x: x + height * 0.577, y: height },
        thickness: 0.35,
        color: rgb(0.88, 0.85, 0.8),
      });
      newPage.drawLine({
        start: { x, y: 0 },
        end: { x: x - height * 0.577, y: height },
        thickness: 0.35,
        color: rgb(0.88, 0.85, 0.8),
      });
    }
  }

  return await doc.save({ useObjectStreams: true });
}

export async function stampHeadersFootersWatermark(
  bytes: Uint8Array,
  opts: {
    headerText?: string;
    footerText?: string;
    includePageNumbers?: boolean;
    batesPrefix?: string;
    watermarkText?: string;
    watermarkOpacity?: number;
    watermarkAngle?: number;
  }
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();
  const total = pages.length;

  pages.forEach((page, idx) => {
    const { width, height } = page.getSize();
    const pageNum = idx + 1;

    if (opts.headerText) {
      page.drawText(opts.headerText, {
        x: 36,
        y: height - 28,
        size: 10,
        font: regular,
        color: rgb(0.35, 0.31, 0.27),
      });
    }

    const footerParts: string[] = [];
    if (opts.footerText) footerParts.push(opts.footerText);
    if (opts.includePageNumbers) footerParts.push(`Page ${pageNum} of ${total}`);
    if (opts.batesPrefix) {
      footerParts.push(`${opts.batesPrefix}${String(pageNum).padStart(4, '0')}`);
    }
    if (footerParts.length > 0) {
      page.drawText(footerParts.join('  •  '), {
        x: 36,
        y: 20,
        size: 9,
        font: regular,
        color: rgb(0.35, 0.31, 0.27),
      });
    }

    if (opts.watermarkText) {
      const wmSize = Math.max(24, Math.min(64, width / 10));
      page.drawText(opts.watermarkText, {
        x: width * 0.18,
        y: height * 0.42,
        size: wmSize,
        font,
        color: rgb(0.85, 0.51, 0),
        opacity: opts.watermarkOpacity ?? 0.22,
        rotate: degrees(opts.watermarkAngle ?? 35),
      });
    }
  });

  return await doc.save({ useObjectStreams: true });
}

export async function compressPdf(
  bytes: Uint8Array,
  level: 'lossless' | 'balanced' | 'compact'
): Promise<Uint8Array> {
  if (level === 'lossless') {
    const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
    try {
      return await doc.save({ useObjectStreams: true });
    } catch {
      return await doc.save({ useObjectStreams: false });
    }
  }

  // Re-render pages at tuned DPI + JPEG compression to achieve real significant byte reduction on heavy image PDFs
  const pdfjsDoc = await loadPdfJsDocument(bytes);
  const out = await PDFDocument.create();
  const scale = level === 'balanced' ? 1.35 : 0.95;
  const quality = level === 'balanced' ? 0.78 : 0.56;

  for (let i = 1; i <= pdfjsDoc.numPages; i++) {
    const page = await pdfjsDoc.getPage(i);
    const origViewport = page.getViewport({ scale: 1 });
    const renderViewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(renderViewport.width));
    canvas.height = Math.max(1, Math.floor(renderViewport.height));
    const ctx = canvas.getContext('2d');
    if (ctx) {
      await page.render({ canvasContext: ctx, viewport: renderViewport }).promise;
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      const jpgBytes = await fetch(dataUrl).then((r) => r.arrayBuffer());
      const embedded = await out.embedJpg(jpgBytes);
      const p = out.addPage([origViewport.width, origViewport.height]);
      p.drawImage(embedded, {
        x: 0,
        y: 0,
        width: origViewport.width,
        height: origViewport.height,
      });
    }
  }
  await pdfjsDoc.destroy();
  return await out.save({ useObjectStreams: true });
}

export async function encryptPdfWithPassword(
  bytes: Uint8Array,
  userPassword: string,
  ownerPassword?: string,
  allowPrinting = true,
  allowCopying = false
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  doc.encrypt({
    userPassword,
    ownerPassword: ownerPassword || userPassword,
    permissions: {
      printing: allowPrinting ? 'highResolution' : false,
      copying: allowCopying,
      modifying: false,
      annotating: true,
      fillingForms: true,
      contentAccessibility: true,
      documentAssembly: false,
    },
  });
  return await doc.save();
}

export async function convertToPdfAArchive(
  bytes: Uint8Array,
  title: string
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  doc.setTitle(title);
  doc.setProducer('Warm Paper PDF/A-1b Archiver');
  doc.setCreator('Warm Paper');
  doc.setSubject('PDF/A-1b Long-Term Archive Document');
  doc.setCreationDate(new Date());
  doc.setModificationDate(new Date());

  // Attach XMP PDF/A identification stream in catalog metadata
  const xmp = `<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/">
 <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
  <rdf:Description rdf:about="" xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/">
   <pdfaid:part>1</pdfaid:part>
   <pdfaid:conformance>B</pdfaid:conformance>
  </rdf:Description>
  <rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/">
   <dc:title><rdf:Alt><rdf:li xml:lang="x-default">${title.replace(/[<>&]/g, '')}</rdf:li></rdf:Alt></dc:title>
  </rdf:Description>
 </rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`;
  const metadataStream = doc.context.flateStream(xmp, {
    Type: 'Metadata',
    Subtype: 'XML',
  });
  const metadataRef = doc.context.register(metadataStream);
  doc.catalog.set(PDFName.of('Metadata'), metadataRef);
  doc.catalog.set(PDFName.of('Lang'), PDFString.of('en-US'));

  return await doc.save({ useObjectStreams: false });
}

export async function getAcroFormFields(bytes: Uint8Array): Promise<AcroFormFieldInfo[]> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const form = doc.getForm();
  const fields = form.getFields();
  return fields.map((f) => {
    const name = f.getName();
    const ctor = f.constructor.name;
    if (ctor.includes('TextField')) {
      const tf = form.getTextField(name);
      return { name, type: 'text', value: tf.getText() || '' };
    }
    if (ctor.includes('CheckBox')) {
      const cb = form.getCheckBox(name);
      return { name, type: 'checkbox', value: cb.isChecked() };
    }
    if (ctor.includes('Dropdown')) {
      const dd = form.getDropdown(name);
      return {
        name,
        type: 'dropdown',
        value: dd.getSelected()?.[0] || '',
        options: dd.getOptions(),
      };
    }
    if (ctor.includes('RadioGroup')) {
      const rg = form.getRadioGroup(name);
      return {
        name,
        type: 'radio',
        value: rg.getSelected() || '',
        options: rg.getOptions(),
      };
    }
    return { name, type: 'unknown', value: '' };
  });
}

export async function fillAcroFormFields(
  bytes: Uint8Array,
  values: Record<string, string | boolean>,
  flattenForm = false
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const form = doc.getForm();
  for (const [name, val] of Object.entries(values)) {
    try {
      const field = form.getField(name);
      const ctor = field.constructor.name;
      if (ctor.includes('TextField') && typeof val === 'string') {
        form.getTextField(name).setText(val);
      } else if (ctor.includes('CheckBox') && typeof val === 'boolean') {
        const cb = form.getCheckBox(name);
        if (val) cb.check();
        else cb.uncheck();
      } else if (ctor.includes('Dropdown') && typeof val === 'string') {
        form.getDropdown(name).select(val);
      } else if (ctor.includes('RadioGroup') && typeof val === 'string') {
        form.getRadioGroup(name).select(val);
      }
    } catch {
      // Ignore field mismatch
    }
  }
  if (flattenForm) form.flatten();
  return await doc.save({ useObjectStreams: true });
}

export async function flattenAnnotationsOntoPdf(
  bytes: Uint8Array,
  annotations: AnnotationObject[],
  visibleLayerIds?: Set<string>
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const boldFont = await doc.embedFont(StandardFonts.HelveticaBold);
  const pages = doc.getPages();

  for (const ann of annotations) {
    if (visibleLayerIds && !visibleLayerIds.has(ann.layerId)) continue;
    const page = pages[ann.pageNumber - 1];
    if (!page || ann.points.length === 0) continue;

    const { width, height } = page.getSize();
    const toPdfX = (u: number) => u * width;
    const toPdfY = (v: number) => (1 - v) * height;
    const [r, g, b] = hexToRgbTuple(ann.color || '#F5A623');
    const pdfColor = rgb(r, g, b);
    const dashArray =
      ann.lineStyle === 'dashed'
        ? [6, 4]
        : ann.lineStyle === 'dotted'
        ? [2, 3]
        : ann.lineStyle === 'dash_dot'
        ? [8, 3, 2, 3]
        : undefined;

    if (
      ann.type === 'pen' ||
      ann.type === 'highlighter' ||
      ann.type === 'polyline' ||
      ann.type === 'underline' ||
      ann.type === 'strikethrough' ||
      ann.type === 'squiggly'
    ) {
      for (let i = 1; i < ann.points.length; i++) {
        const p1 = ann.points[i - 1];
        const p2 = ann.points[i];
        page.drawLine({
          start: { x: toPdfX(p1.u), y: toPdfY(p1.v) },
          end: { x: toPdfX(p2.u), y: toPdfY(p2.v) },
          thickness: Math.max(0.75, ann.strokeWidth * (ann.type === 'highlighter' ? 4 : 0.75)),
          color: pdfColor,
          opacity: ann.type === 'highlighter' ? 0.35 : ann.opacity,
          dashArray,
        });
      }
    } else if (ann.type === 'line' || ann.type === 'arrow' || ann.type === 'double_arrow' || ann.type === 'measure_len') {
      const p1 = ann.points[0];
      const p2 = ann.points[ann.points.length - 1];
      const x1 = toPdfX(p1.u);
      const y1 = toPdfY(p1.v);
      const x2 = toPdfX(p2.u);
      const y2 = toPdfY(p2.v);
      page.drawLine({
        start: { x: x1, y: y1 },
        end: { x: x2, y: y2 },
        thickness: Math.max(1, ann.strokeWidth * 0.75),
        color: pdfColor,
        opacity: ann.opacity,
        dashArray,
      });
      if (ann.measurementValue) {
        page.drawText(ann.measurementValue, {
          x: (x1 + x2) / 2,
          y: (y1 + y2) / 2 + 6,
          size: 10,
          font: boldFont,
          color: pdfColor,
        });
      }
    } else if (ann.type === 'rect' || ann.type === 'redaction' || ann.type === 'cloud') {
      const p1 = ann.points[0];
      const p2 = ann.points[ann.points.length - 1];
      const x = Math.min(toPdfX(p1.u), toPdfX(p2.u));
      const y = Math.min(toPdfY(p1.v), toPdfY(p2.v));
      const w = Math.abs(toPdfX(p2.u) - toPdfX(p1.u));
      const h = Math.abs(toPdfY(p2.v) - toPdfY(p1.v));
      page.drawRectangle({
        x,
        y,
        width: Math.max(2, w),
        height: Math.max(2, h),
        color: ann.type === 'redaction' ? rgb(0.08, 0.08, 0.08) : undefined,
        borderColor: ann.type === 'redaction' ? rgb(0, 0, 0) : pdfColor,
        borderWidth: ann.type === 'redaction' ? 1 : Math.max(1, ann.strokeWidth * 0.75),
        opacity: ann.type === 'redaction' ? 1 : ann.opacity,
      });
    } else if (ann.type === 'ellipse') {
      const p1 = ann.points[0];
      const p2 = ann.points[ann.points.length - 1];
      const x = (toPdfX(p1.u) + toPdfX(p2.u)) / 2;
      const y = (toPdfY(p1.v) + toPdfY(p2.v)) / 2;
      const xScale = Math.abs(toPdfX(p2.u) - toPdfX(p1.u)) / 2;
      const yScale = Math.abs(toPdfY(p2.v) - toPdfY(p1.v)) / 2;
      page.drawEllipse({
        x,
        y,
        xScale: Math.max(2, xScale),
        yScale: Math.max(2, yScale),
        borderColor: pdfColor,
        borderWidth: Math.max(1, ann.strokeWidth * 0.75),
        opacity: ann.opacity,
      });
    } else if (ann.type === 'polygon' || ann.type === 'measure_area' || ann.type === 'measure_perimeter') {
      for (let i = 0; i < ann.points.length; i++) {
        const p1 = ann.points[i];
        const p2 = ann.points[(i + 1) % ann.points.length];
        page.drawLine({
          start: { x: toPdfX(p1.u), y: toPdfY(p1.v) },
          end: { x: toPdfX(p2.u), y: toPdfY(p2.v) },
          thickness: Math.max(1, ann.strokeWidth * 0.75),
          color: pdfColor,
          opacity: ann.opacity,
        });
      }
      if (ann.measurementValue) {
        page.drawText(ann.measurementValue, {
          x: toPdfX(ann.points[0].u),
          y: toPdfY(ann.points[0].v) + 8,
          size: 10,
          font: boldFont,
          color: pdfColor,
        });
      }
    } else if (ann.type === 'textbox' || ann.type === 'callout' || ann.type === 'equation') {
      const p1 = ann.points[0];
      const p2 = ann.points[ann.points.length - 1];
      const label = ann.text || ann.latex || 'Note';
      if (ann.type === 'callout' && ann.points.length >= 2) {
        page.drawLine({
          start: { x: toPdfX(p1.u), y: toPdfY(p1.v) },
          end: { x: toPdfX(p2.u), y: toPdfY(p2.v) },
          thickness: 1.5,
          color: pdfColor,
        });
      }
      page.drawText(label, {
        x: toPdfX(p2.u),
        y: toPdfY(p2.v),
        size: ann.fontSize || 12,
        font,
        color: pdfColor,
      });
    } else if (ann.type === 'stamp') {
      const p = ann.points[0];
      const x = toPdfX(p.u) - 55;
      const y = toPdfY(p.v) - 16;
      page.drawRectangle({
        x,
        y,
        width: 115,
        height: 30,
        borderColor: pdfColor,
        borderWidth: 2,
      });
      page.drawText((ann.stampLabel || 'APPROVED').toUpperCase(), {
        x: x + 10,
        y: y + 10,
        size: 11,
        font: boldFont,
        color: pdfColor,
      });
    } else if ((ann.type === 'image' || ann.type === 'signature') && ann.imageDataUrl) {
      try {
        const imgBytes = await fetch(ann.imageDataUrl).then((res) => res.arrayBuffer());
        const embedded = ann.imageDataUrl.includes('image/jpeg')
          ? await doc.embedJpg(imgBytes)
          : await doc.embedPng(imgBytes);
        const p1 = ann.points[0];
        const p2 = ann.points[ann.points.length - 1] || p1;
        const w = Math.max(80, Math.abs(toPdfX(p2.u) - toPdfX(p1.u)));
        const h = Math.max(40, Math.abs(toPdfY(p2.v) - toPdfY(p1.v)));
        page.drawImage(embedded, {
          x: toPdfX(p1.u),
          y: toPdfY(p1.v) - h,
          width: w,
          height: h,
          opacity: ann.opacity,
        });
      } catch {
        // Skip invalid image bytes
      }
    }
  }

  return await doc.save({ useObjectStreams: true });
}

export async function createSampleProjectReportPdf(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const regular = await doc.embedFont(StandardFonts.Helvetica);

  const page1 = doc.addPage([612, 792]);
  page1.drawRectangle({ x: 0, y: 0, width: 612, height: 792, color: rgb(0.996, 0.99, 0.975) });
  page1.drawRectangle({ x: 0, y: 692, width: 612, height: 100, color: rgb(0.96, 0.65, 0.14) });
  page1.drawText('WARM PAPER', { x: 48, y: 745, size: 24, font: bold, color: rgb(0.18, 0.15, 0.12) });
  page1.drawText('Project Report & Document Productivity Spec', {
    x: 48,
    y: 718,
    size: 13,
    font: regular,
    color: rgb(0.18, 0.15, 0.12),
  });

  page1.drawText('1. Executive Summary', { x: 48, y: 640, size: 16, font: bold, color: rgb(0.18, 0.15, 0.12) });
  page1.drawText(
    'This document presents the design and implementation of a modern document productivity app.',
    { x: 48, y: 614, size: 11, font: regular, color: rgb(0.25, 0.22, 0.19) }
  );
  page1.drawText(
    'Warm Paper unifies PDF studio markups, calibrated blueprint measurements, and project tracking.',
    { x: 48, y: 596, size: 11, font: regular, color: rgb(0.25, 0.22, 0.19) }
  );

  // Add interactive AcroForm fields so Form Filling works immediately!
  const form = doc.getForm();
  page1.drawText('Reviewer Sign-Off Form (Interactive AcroForm):', {
    x: 48,
    y: 530,
    size: 13,
    font: bold,
    color: rgb(0.18, 0.15, 0.12),
  });

  page1.drawText('Reviewer Name:', { x: 48, y: 495, size: 11, font: regular, color: rgb(0.25, 0.22, 0.19) });
  const nameField = form.createTextField('reviewer_name');
  nameField.setText('Alex Miller');
  nameField.addToPage(page1, { x: 160, y: 485, width: 260, height: 24 });

  page1.drawText('Project Code:', { x: 48, y: 455, size: 11, font: regular, color: rgb(0.25, 0.22, 0.19) });
  const codeField = form.createTextField('project_code');
  codeField.setText('PRJ-NORTH-TOWER');
  codeField.addToPage(page1, { x: 160, y: 445, width: 260, height: 24 });

  page1.drawText('Approved for Construction:', { x: 48, y: 415, size: 11, font: regular, color: rgb(0.25, 0.22, 0.19) });
  const approvedBox = form.createCheckBox('approved_construction');
  approvedBox.check();
  approvedBox.addToPage(page1, { x: 210, y: 410, width: 18, height: 18 });

  const page2 = doc.addPage([612, 792]);
  page2.drawRectangle({ x: 0, y: 0, width: 612, height: 792, color: rgb(0.996, 0.99, 0.975) });
  page2.drawText('2. Action Items & Engineering Scope', {
    x: 48,
    y: 720,
    size: 16,
    font: bold,
    color: rgb(0.18, 0.15, 0.12),
  });
  const lines = [
    '- Verify structural shear wall opening at Grid B-4 on Sheet A-101.',
    '- Complete HVAC chiller riser coordination before Friday milestone.',
    '- Export PDF/A archive package for municipal permit submission.',
    '- Calibrate floor plan scale at 1/4" = 1\'-0" prior to area takeoff.',
  ];
  lines.forEach((line, i) => {
    page2.drawText(line, { x: 48, y: 680 - i * 24, size: 11, font: regular, color: rgb(0.25, 0.22, 0.19) });
  });

  return await doc.save({ useObjectStreams: true });
}

export async function createSampleBlueprintPdf(
  sheetNumber: string,
  title: string,
  revision: string,
  scaleText: string
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const regular = await doc.embedFont(StandardFonts.Helvetica);

  // Landscape Arch-like sheet (842 x 595 A4 Landscape pts)
  const page = doc.addPage([842, 595]);
  const { width, height } = page.getSize();

  page.drawRectangle({ x: 0, y: 0, width, height, color: rgb(0.996, 0.992, 0.98) });

  // Outer blueprint border
  page.drawRectangle({
    x: 24,
    y: 24,
    width: width - 48,
    height: height - 48,
    borderColor: rgb(0.18, 0.15, 0.12),
    borderWidth: 2,
  });

  // Grid circles & structural lines A, B, C, D
  const gridX = [90, 260, 430, 600];
  const labels = ['A', 'B', 'C', 'D'];
  gridX.forEach((x, idx) => {
    page.drawLine({
      start: { x, y: 60 },
      end: { x, y: height - 65 },
      thickness: 0.6,
      dashArray: [6, 4],
      color: rgb(0.65, 0.6, 0.54),
    });
    page.drawCircle({
      x,
      y: height - 48,
      size: 12,
      color: rgb(0.99, 0.96, 0.91),
      borderColor: rgb(0.85, 0.51, 0),
      borderWidth: 1,
    });
    page.drawText(labels[idx], { x: x - 4, y: height - 52, size: 10, font: bold, color: rgb(0.18, 0.15, 0.12) });
  });

  // Floorplan architectural walls
  page.drawRectangle({
    x: 90,
    y: 110,
    width: 510,
    height: 390,
    borderColor: rgb(0.18, 0.15, 0.12),
    borderWidth: 2.5,
  });
  page.drawLine({ start: { x: 90, y: 290 }, end: { x: 600, y: 290 }, thickness: 2, color: rgb(0.18, 0.15, 0.12) });
  page.drawLine({ start: { x: 90, y: 345 }, end: { x: 600, y: 345 }, thickness: 2, color: rgb(0.18, 0.15, 0.12) });
  page.drawLine({ start: { x: 260, y: 345 }, end: { x: 260, y: 500 }, thickness: 1.8, color: rgb(0.18, 0.15, 0.12) });
  page.drawLine({ start: { x: 430, y: 345 }, end: { x: 430, y: 500 }, thickness: 1.8, color: rgb(0.18, 0.15, 0.12) });
  page.drawLine({ start: { x: 340, y: 110 }, end: { x: 340, y: 290 }, thickness: 1.8, color: rgb(0.18, 0.15, 0.12) });

  // Labels inside rooms
  page.drawText('CORRIDOR 100', { x: 295, y: 312, size: 10, font: bold, color: rgb(0.43, 0.4, 0.35) });
  page.drawText('CONFERENCE 101', { x: 130, y: 420, size: 10, font: bold, color: rgb(0.25, 0.22, 0.19) });
  page.drawText('MEP CORE 102', { x: 300, y: 420, size: 10, font: bold, color: rgb(0.25, 0.22, 0.19) });
  page.drawText('LOBBY 103', { x: 165, y: 195, size: 11, font: bold, color: rgb(0.25, 0.22, 0.19) });
  page.drawText('DETAIL 3 / S-201', { x: 465, y: 200, size: 9, font: bold, color: rgb(0.85, 0.51, 0) });

  // Title Block
  page.drawRectangle({
    x: 625,
    y: 24,
    width: width - 649,
    height: 155,
    color: rgb(0.98, 0.96, 0.94),
    borderColor: rgb(0.18, 0.15, 0.12),
    borderWidth: 1.5,
  });
  page.drawText('WARM PAPER PROJECTS', { x: 638, y: 155, size: 10, font: bold, color: rgb(0.85, 0.51, 0) });
  page.drawText(sheetNumber, { x: 638, y: 125, size: 22, font: bold, color: rgb(0.18, 0.15, 0.12) });
  page.drawText(title.slice(0, 26), { x: 638, y: 98, size: 10, font: bold, color: rgb(0.25, 0.22, 0.19) });
  page.drawText(`SCALE: ${scaleText}`, { x: 638, y: 74, size: 9, font: regular, color: rgb(0.43, 0.4, 0.35) });
  page.drawText(`REVISION: ${revision}`, { x: 638, y: 56, size: 9, font: bold, color: rgb(0.12, 0.53, 0.9) });
  page.drawText('DATE: 2026-12-01', { x: 638, y: 38, size: 8, font: regular, color: rgb(0.43, 0.4, 0.35) });

  return await doc.save({ useObjectStreams: true });
}

export async function generateReviewCertificatePdf(params: {
  projectName: string;
  reviewSetName: string;
  sheetSummaries: { sheetNumber: string; title: string; revision: string; sha256?: string }[];
  approvals: ReviewApproval[];
}): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const regular = await doc.embedFont(StandardFonts.Helvetica);

  const page = doc.addPage([612, 792]);
  page.drawRectangle({ x: 0, y: 0, width: 612, height: 792, color: rgb(0.996, 0.99, 0.975) });
  page.drawRectangle({ x: 36, y: 700, width: 540, height: 56, color: rgb(0.96, 0.65, 0.14) });
  page.drawText('WARM PAPER — FORMAL REVIEW CERTIFICATE', {
    x: 52,
    y: 722,
    size: 16,
    font: bold,
    color: rgb(0.18, 0.15, 0.12),
  });

  page.drawText(`Project: ${params.projectName}`, { x: 40, y: 668, size: 12, font: bold, color: rgb(0.18, 0.15, 0.12) });
  page.drawText(`Review Package: ${params.reviewSetName}`, { x: 40, y: 648, size: 11, font: regular, color: rgb(0.25, 0.22, 0.19) });
  page.drawText(`Generated: ${new Date().toISOString()}`, { x: 40, y: 630, size: 10, font: regular, color: rgb(0.43, 0.4, 0.35) });

  let y = 590;
  page.drawText('Reviewed Drawing Sheets:', { x: 40, y, size: 12, font: bold, color: rgb(0.18, 0.15, 0.12) });
  y -= 20;
  for (const s of params.sheetSummaries) {
    page.drawText(`${s.sheetNumber} (${s.revision}) - ${s.title}`, {
      x: 48,
      y,
      size: 10,
      font: regular,
      color: rgb(0.25, 0.22, 0.19),
    });
    y -= 16;
  }

  y -= 18;
  page.drawText('Reviewer Sign-Off Ledger:', { x: 40, y, size: 12, font: bold, color: rgb(0.18, 0.15, 0.12) });
  y -= 22;

  for (const app of params.approvals) {
    if (y < 90) break;
    page.drawRectangle({
      x: 40,
      y: y - 48,
      width: 532,
      height: 58,
      borderColor: rgb(0.92, 0.89, 0.85),
      borderWidth: 1,
      color: rgb(1, 1, 1),
    });
    page.drawText(`${app.reviewerName}  |  Decision: ${app.decision}`, {
      x: 50,
      y: y - 10,
      size: 10,
      font: bold,
      color: rgb(0.18, 0.15, 0.12),
    });
    page.drawText(`Comments: ${app.comments || 'None'}  (${app.signedAt})`, {
      x: 50,
      y: y - 26,
      size: 9,
      font: regular,
      color: rgb(0.43, 0.4, 0.35),
    });
    if (app.signatureDataUrl) {
      try {
        const sigBytes = await fetch(app.signatureDataUrl).then((r) => r.arrayBuffer());
        const embedded = await doc.embedPng(sigBytes);
        page.drawImage(embedded, { x: 460, y: y - 42, width: 96, height: 40 });
      } catch {
        // Skip invalid signature image
      }
    }
    y -= 70;
  }

  return await doc.save({ useObjectStreams: true });
}
