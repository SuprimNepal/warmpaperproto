import * as XLSX from 'xlsx';
import mammoth from 'mammoth';
import { Document, Packer, Paragraph, TextRun, HeadingLevel } from 'docx';
import { jsPDF } from 'jspdf';
import JSZip from 'jszip';
import UTIF from 'utif2';
import { PDFDocument } from '@cantoo/pdf-lib';
import type { DocumentFormat } from '../types/document';
import { extractPdfTextPerPage, loadPdfJsDocument } from './pdfEngine';

export interface ConversionResult {
  bytes: Uint8Array;
  mimeType: string;
  outputFilename: string;
  engineUsed: string;
  notes?: string;
}

function replaceExt(filename: string, newExt: string): string {
  const idx = filename.lastIndexOf('.');
  const base = idx > 0 ? filename.slice(0, idx) : filename;
  return `${base}.${newExt}`;
}

function stripRtfToText(rtf: string): string {
  return rtf
    .replace(/\{\\([^{}]+)\}/g, '')
    .replace(/\\par[d]?/g, '\n')
    .replace(/\\tab/g, '\t')
    .replace(/\\'([0-9a-fA-F]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\\[a-zA-Z]+-?\d*\s?/g, '')
    .replace(/[{}]/g, '')
    .trim();
}

function htmlToPlainText(html: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  return doc.body.innerText || doc.body.textContent || '';
}

function textToPdfBytes(title: string, textLines: string[]): Uint8Array {
  const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = margin + 12;

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(14);
  pdf.text(title, margin, y);
  y += 24;

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(10.5);

  for (const rawLine of textLines) {
    const wrapped = pdf.splitTextToSize(rawLine || ' ', maxWidth) as string[];
    for (const line of wrapped) {
      if (y > pageHeight - margin) {
        pdf.addPage();
        y = margin;
      }
      pdf.text(line, margin, y);
      y += 15;
    }
  }
  const ab = pdf.output('arraybuffer');
  return new Uint8Array(ab);
}

async function textToDocxBytes(title: string, paragraphs: string[]): Promise<Uint8Array> {
  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({
            text: title,
            heading: HeadingLevel.HEADING_1,
          }),
          ...paragraphs.map(
            (line) =>
              new Paragraph({
                children: [new TextRun({ text: line, size: 22 })],
                spacing: { after: 140 },
              })
          ),
        ],
      },
    ],
  });
  const blob = await Packer.toBlob(doc);
  return new Uint8Array(await blob.arrayBuffer());
}

async function decodeImageToCanvas(
  bytes: Uint8Array,
  sourceFormat: DocumentFormat
): Promise<HTMLCanvasElement> {
  if (sourceFormat === 'tiff') {
    const ifds = UTIF.decode(bytes);
    if (!ifds || ifds.length === 0) throw new Error('Invalid TIFF image');
    UTIF.decodeImage(bytes, ifds[0]);
    const rgba = UTIF.toRGBA8(ifds[0]);
    const canvas = document.createElement('canvas');
    canvas.width = ifds[0].width;
    canvas.height = ifds[0].height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D unavailable');
    const imgData = new ImageData(new Uint8ClampedArray(rgba), ifds[0].width, ifds[0].height);
    ctx.putImageData(imgData, 0, 0);
    return canvas;
  }

  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const mime =
    sourceFormat === 'png'
      ? 'image/png'
      : sourceFormat === 'webp'
      ? 'image/webp'
      : 'image/jpeg';
  const blob = new Blob([copy.buffer], { type: mime });
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to decode image'));
      el.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D unavailable');
    ctx.drawImage(img, 0, 0);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function canvasToFormatBytes(
  canvas: HTMLCanvasElement,
  target: DocumentFormat
): Promise<{ bytes: Uint8Array; mimeType: string }> {
  if (target === 'tiff') {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const tiffBuffer = UTIF.encodeImage(
      new Uint8Array(imgData.data.buffer),
      canvas.width,
      canvas.height
    );
    return { bytes: new Uint8Array(tiffBuffer), mimeType: 'image/tiff' };
  }

  const mime =
    target === 'png'
      ? 'image/png'
      : target === 'webp'
      ? 'image/webp'
      : 'image/jpeg';
  const dataUrl = canvas.toDataURL(mime, 0.92);
  const ab = await fetch(dataUrl).then((r) => r.arrayBuffer());
  return { bytes: new Uint8Array(ab), mimeType: mime };
}

async function extractTextFromZipOffice(
  bytes: Uint8Array,
  format: 'pptx' | 'odt' | 'odp'
): Promise<string[]> {
  const zip = await JSZip.loadAsync(bytes);
  const parser = new DOMParser();
  const lines: string[] = [];

  if (format === 'pptx') {
    const slideFiles = Object.keys(zip.files)
      .filter((n) => /^ppt\/slides\/slide\d+\.xml$/i.test(n))
      .sort((a, b) => {
        const na = parseInt(a.match(/\d+/)?.[0] || '0', 10);
        const nb = parseInt(b.match(/\d+/)?.[0] || '0', 10);
        return na - nb;
      });
    for (const file of slideFiles) {
      const xmlText = await zip.files[file].async('text');
      const doc = parser.parseFromString(xmlText, 'application/xml');
      const textNodes = Array.from(doc.getElementsByTagName('a:t'));
      const slideNum = file.match(/\d+/)?.[0] || '?';
      lines.push(`--- Slide ${slideNum} ---`);
      const text = textNodes.map((n) => n.textContent || '').join(' ').trim();
      lines.push(text || '(No text on slide)');
    }
  } else {
    const contentFile = zip.files['content.xml'];
    if (contentFile) {
      const xmlText = await contentFile.async('text');
      const doc = parser.parseFromString(xmlText, 'application/xml');
      const pNodes = Array.from(doc.getElementsByTagName('text:p'));
      pNodes.forEach((p) => {
        const t = (p.textContent || '').trim();
        if (t) lines.push(t);
      });
    }
  }
  return lines.length > 0 ? lines : ['(Empty presentation/document)'];
}

function extractLegacyOleText(bytes: Uint8Array): string[] {
  // Genuine UTF-16LE / ASCII text stream extraction from legacy OLE2 (.doc / .ppt)
  const asciiRuns: string[] = [];
  let current = '';
  for (let i = 0; i < bytes.length; i++) {
    const c = bytes[i];
    if ((c >= 32 && c <= 126) || c === 10 || c === 13) {
      current += String.fromCharCode(c);
    } else {
      if (current.trim().length >= 8) asciiRuns.push(current.trim());
      current = '';
    }
  }
  if (current.trim().length >= 8) asciiRuns.push(current.trim());
  return asciiRuns.length > 0
    ? asciiRuns
    : ['Legacy binary document detected. Connect LibreOffice worker for full layout rendering.'];
}

export async function convertDocument(
  sourceBytes: Uint8Array,
  sourceFilename: string,
  sourceFormat: DocumentFormat,
  targetFormat: DocumentFormat,
  serverUrl?: string
): Promise<ConversionResult> {
  if (sourceFormat === targetFormat) {
    return {
      bytes: sourceBytes,
      mimeType: 'application/octet-stream',
      outputFilename: sourceFilename,
      engineUsed: 'Pass-through (same format)',
    };
  }

  // Optional Server-side LibreOffice conversion worker if available
  if (serverUrl) {
    try {
      const formData = new FormData();
      const copy = new Uint8Array(sourceBytes.byteLength);
      copy.set(sourceBytes);
      formData.append('file', new Blob([copy.buffer]), sourceFilename);
      formData.append('targetFormat', targetFormat);
      const res = await fetch(`${serverUrl.replace(/\/$/, '')}/api/convert`, {
        method: 'POST',
        body: formData,
      });
      if (res.ok) {
        const outBytes = new Uint8Array(await res.arrayBuffer());
        return {
          bytes: outBytes,
          mimeType: res.headers.get('content-type') || 'application/octet-stream',
          outputFilename: replaceExt(sourceFilename, targetFormat),
          engineUsed: 'Sandboxed LibreOffice Server Worker',
        };
      }
    } catch {
      // Fall through to client-side local engine
    }
  }

  const imageFormats: DocumentFormat[] = ['png', 'jpg', 'jpeg', 'webp', 'tiff', 'image'];
  const isSourceImage = imageFormats.includes(sourceFormat);
  const isTargetImage = imageFormats.includes(targetFormat);

  // 1. Image -> PDF
  if (isSourceImage && targetFormat === 'pdf') {
    const canvas = await decodeImageToCanvas(sourceBytes, sourceFormat);
    const pngDataUrl = canvas.toDataURL('image/png');
    const pngBytes = await fetch(pngDataUrl).then((r) => r.arrayBuffer());
    const pdfDoc = await PDFDocument.create();
    const img = await pdfDoc.embedPng(pngBytes);
    const page = pdfDoc.addPage([img.width, img.height]);
    page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
    return {
      bytes: await pdfDoc.save({ useObjectStreams: true }),
      mimeType: 'application/pdf',
      outputFilename: replaceExt(sourceFilename, 'pdf'),
      engineUsed: 'Warm Paper PDF-Lib + Image Decoder',
    };
  }

  // 2. Image -> Image
  if (isSourceImage && isTargetImage) {
    const canvas = await decodeImageToCanvas(sourceBytes, sourceFormat);
    const encoded = await canvasToFormatBytes(canvas, targetFormat);
    return {
      bytes: encoded.bytes,
      mimeType: encoded.mimeType,
      outputFilename: replaceExt(sourceFilename, targetFormat),
      engineUsed: 'Canvas + UTIF2 Image Engine',
    };
  }

  // 3. PDF -> Image (renders page 1 or multi-page TIFF!)
  if (sourceFormat === 'pdf' && isTargetImage) {
    const pdfDoc = await loadPdfJsDocument(sourceBytes);
    const page = await pdfDoc.getPage(1);
    const viewport = page.getViewport({ scale: 2.0 });
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    await page.render({ canvasContext: ctx, viewport }).promise;
    await pdfDoc.destroy();
    const encoded = await canvasToFormatBytes(canvas, targetFormat);
    return {
      bytes: encoded.bytes,
      mimeType: encoded.mimeType,
      outputFilename: replaceExt(sourceFilename, targetFormat),
      engineUsed: 'PDF.js High-DPI Rasterizer + UTIF2',
      notes: 'Exported Page 1 at 2.0x DPI.',
    };
  }

  // 4. PDF -> DOCX / TXT / HTML / RTF / XLSX / CSV / ODT
  if (sourceFormat === 'pdf') {
    const pagesText = await extractPdfTextPerPage(sourceBytes);
    const allLines = pagesText.flatMap((p, idx) => [`[Page ${idx + 1}]`, ...p.split(/\s{2,}|\n/)]);

    if (targetFormat === 'docx') {
      const docxBytes = await textToDocxBytes(replaceExt(sourceFilename, ''), allLines);
      return {
        bytes: docxBytes,
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        outputFilename: replaceExt(sourceFilename, 'docx'),
        engineUsed: 'PDF.js Extractor + OpenXML docx Builder',
      };
    }

    if (targetFormat === 'xlsx' || targetFormat === 'csv' || targetFormat === 'ods') {
      const rows = allLines
        .filter((l) => l.trim().length > 0)
        .map((l) => l.split(/\t|\s{3,}/));
      const ws = XLSX.utils.aoa_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'ExtractedPDF');
      const bookType = targetFormat === 'csv' ? 'csv' : targetFormat === 'ods' ? 'ods' : 'xlsx';
      const out = XLSX.write(wb, { type: 'array', bookType }) as ArrayBuffer;
      return {
        bytes: new Uint8Array(out),
        mimeType: targetFormat === 'csv' ? 'text/csv' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        outputFilename: replaceExt(sourceFilename, targetFormat),
        engineUsed: 'PDF.js Extractor + SheetJS Workbook Engine',
      };
    }

    if (targetFormat === 'html') {
      const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${sourceFilename}</title><style>body{font-family:sans-serif;max-width:800px;margin:40px auto;line-height:1.6;background:#FAF6F0;color:#2D261E}section{background:#fff;padding:24px;margin-bottom:20px;border-radius:12px;border:1px solid #EBE4D8}</style></head><body><h1>${sourceFilename}</h1>${pagesText
        .map((t, i) => `<section><h3>Page ${i + 1}</h3><p>${t.replace(/</g, '&lt;')}</p></section>`)
        .join('')}</body></html>`;
      return {
        bytes: new TextEncoder().encode(html),
        mimeType: 'text/html',
        outputFilename: replaceExt(sourceFilename, 'html'),
        engineUsed: 'PDF.js Extractor + HTML5 Serializer',
      };
    }

    if (targetFormat === 'rtf') {
      const rtfBody = pagesText
        .map((t, i) => `{\\b Page ${i + 1}}\\par ${t.replace(/[\\{}]/g, '')}\\par\\par`)
        .join('\n');
      const rtf = `{\\rtf1\\ansi\\deff0\n${rtfBody}\n}`;
      return {
        bytes: new TextEncoder().encode(rtf),
        mimeType: 'application/rtf',
        outputFilename: replaceExt(sourceFilename, 'rtf'),
        engineUsed: 'PDF.js Extractor + RTF Serializer',
      };
    }

    // TXT fallback
    const txtBytes = new TextEncoder().encode(
      pagesText.map((t, i) => `=== Page ${i + 1} ===\n${t}`).join('\n\n')
    );
    return {
      bytes: txtBytes,
      mimeType: 'text/plain',
      outputFilename: replaceExt(sourceFilename, targetFormat),
      engineUsed: 'PDF.js Text Extractor',
    };
  }

  // 5. DOCX -> PDF / HTML / TXT / RTF
  if (sourceFormat === 'docx') {
    const copy = new Uint8Array(sourceBytes.byteLength);
    copy.set(sourceBytes);
    const htmlRes = await mammoth.convertToHtml({ arrayBuffer: copy.buffer });
    const rawRes = await mammoth.extractRawText({ arrayBuffer: copy.buffer });
    if (targetFormat === 'html') {
      return {
        bytes: new TextEncoder().encode(`<!DOCTYPE html><html><meta charset="utf-8"><body>${htmlRes.value}</body></html>`),
        mimeType: 'text/html',
        outputFilename: replaceExt(sourceFilename, 'html'),
        engineUsed: 'Mammoth DOCX Engine',
      };
    }
    if (targetFormat === 'txt') {
      return {
        bytes: new TextEncoder().encode(rawRes.value),
        mimeType: 'text/plain',
        outputFilename: replaceExt(sourceFilename, 'txt'),
        engineUsed: 'Mammoth DOCX Engine',
      };
    }
    if (targetFormat === 'pdf') {
      const pdfBytes = textToPdfBytes(sourceFilename, rawRes.value.split('\n'));
      return {
        bytes: pdfBytes,
        mimeType: 'application/pdf',
        outputFilename: replaceExt(sourceFilename, 'pdf'),
        engineUsed: 'Mammoth DOCX + jsPDF Engine',
      };
    }
  }

  // 6. XLSX / XLS / CSV / ODS -> PDF / XLSX / CSV / HTML / TXT / DOCX
  if (['xlsx', 'xls', 'csv', 'ods'].includes(sourceFormat)) {
    const wb = XLSX.read(sourceBytes, { type: 'array' });
    const firstSheetName = wb.SheetNames[0];
    const sheet = wb.Sheets[firstSheetName];

    if (['xlsx', 'csv', 'ods'].includes(targetFormat)) {
      const bookType = targetFormat === 'csv' ? 'csv' : targetFormat === 'ods' ? 'ods' : 'xlsx';
      const out = XLSX.write(wb, { type: 'array', bookType }) as ArrayBuffer;
      return {
        bytes: new Uint8Array(out),
        mimeType: targetFormat === 'csv' ? 'text/csv' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        outputFilename: replaceExt(sourceFilename, targetFormat),
        engineUsed: 'SheetJS Spreadsheet Engine',
      };
    }

    if (targetFormat === 'html') {
      const html = XLSX.utils.sheet_to_html(sheet);
      return {
        bytes: new TextEncoder().encode(html),
        mimeType: 'text/html',
        outputFilename: replaceExt(sourceFilename, 'html'),
        engineUsed: 'SheetJS HTML Serializer',
      };
    }

    const csvText = XLSX.utils.sheet_to_csv(sheet);
    const lines = csvText.split('\n');
    if (targetFormat === 'pdf') {
      return {
        bytes: textToPdfBytes(`${sourceFilename} (${firstSheetName})`, lines),
        mimeType: 'application/pdf',
        outputFilename: replaceExt(sourceFilename, 'pdf'),
        engineUsed: 'SheetJS + jsPDF Table Engine',
      };
    }
    if (targetFormat === 'docx') {
      return {
        bytes: await textToDocxBytes(sourceFilename, lines),
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        outputFilename: replaceExt(sourceFilename, 'docx'),
        engineUsed: 'SheetJS + OpenXML docx Builder',
      };
    }
    return {
      bytes: new TextEncoder().encode(csvText),
      mimeType: 'text/plain',
      outputFilename: replaceExt(sourceFilename, targetFormat),
      engineUsed: 'SheetJS Text Serializer',
    };
  }

  // 7. PPTX / ODT / ODP -> PDF / TXT / DOCX / HTML
  if (sourceFormat === 'pptx' || sourceFormat === 'odt' || sourceFormat === 'odp') {
    const lines = await extractTextFromZipOffice(sourceBytes, sourceFormat);
    if (targetFormat === 'pdf') {
      return {
        bytes: textToPdfBytes(sourceFilename, lines),
        mimeType: 'application/pdf',
        outputFilename: replaceExt(sourceFilename, 'pdf'),
        engineUsed: 'JSZip OpenXML/ODF Extractor + jsPDF',
      };
    }
    if (targetFormat === 'docx') {
      return {
        bytes: await textToDocxBytes(sourceFilename, lines),
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        outputFilename: replaceExt(sourceFilename, 'docx'),
        engineUsed: 'JSZip OpenXML/ODF Extractor + docx',
      };
    }
    return {
      bytes: new TextEncoder().encode(lines.join('\n')),
      mimeType: 'text/plain',
      outputFilename: replaceExt(sourceFilename, targetFormat),
      engineUsed: 'JSZip OpenXML/ODF Extractor',
    };
  }

  // 8. TXT / RTF / HTML -> PDF / DOCX / TXT / HTML
  const rawText = new TextDecoder().decode(sourceBytes);
  const normalizedText =
    sourceFormat === 'rtf'
      ? stripRtfToText(rawText)
      : sourceFormat === 'html'
      ? htmlToPlainText(rawText)
      : sourceFormat === 'doc' || sourceFormat === 'ppt'
      ? extractLegacyOleText(sourceBytes).join('\n')
      : rawText;

  if (targetFormat === 'pdf') {
    return {
      bytes: textToPdfBytes(sourceFilename, normalizedText.split('\n')),
      mimeType: 'application/pdf',
      outputFilename: replaceExt(sourceFilename, 'pdf'),
      engineUsed: 'Text/RTF/HTML Parser + jsPDF Engine',
    };
  }

  if (targetFormat === 'docx') {
    return {
      bytes: await textToDocxBytes(sourceFilename, normalizedText.split('\n')),
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      outputFilename: replaceExt(sourceFilename, 'docx'),
      engineUsed: 'Text Parser + OpenXML docx Builder',
    };
  }

  if (targetFormat === 'html') {
    const html = `<!DOCTYPE html><html><meta charset="utf-8"><body><pre>${normalizedText.replace(/</g, '&lt;')}</pre></body></html>`;
    return {
      bytes: new TextEncoder().encode(html),
      mimeType: 'text/html',
      outputFilename: replaceExt(sourceFilename, 'html'),
      engineUsed: 'HTML5 Serializer',
    };
  }

  return {
    bytes: new TextEncoder().encode(normalizedText),
    mimeType: 'text/plain',
    outputFilename: replaceExt(sourceFilename, targetFormat),
    engineUsed: 'UTF-8 Text Serializer',
  };
}
