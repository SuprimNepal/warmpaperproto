import { createWorker } from 'tesseract.js';
import { renderPdfPageToDataUrl, loadPdfJsDocument } from './pdfEngine';

export interface TitleBlockMetadata {
  sheetNumber?: string;
  revision?: string;
  scale?: string;
  title?: string;
  rawText: string;
}

export async function runOcrOnImageDataUrl(
  dataUrl: string,
  onProgress?: (pct: number) => void
): Promise<string> {
  const worker = await createWorker('eng', 1, {
    logger: (m) => {
      if (m.status === 'recognizing text' && onProgress) {
        onProgress(Math.round((m.progress || 0) * 100));
      }
    },
  });
  try {
    const { data } = await worker.recognize(dataUrl);
    return data.text || '';
  } finally {
    await worker.terminate();
  }
}

export async function runOcrOnPdf(
  bytes: Uint8Array,
  maxPages = 5,
  onProgress?: (page: number, total: number, pct: number) => void
): Promise<string[]> {
  const pdfDoc = await loadPdfJsDocument(bytes);
  const total = Math.min(pdfDoc.numPages, maxPages);
  await pdfDoc.destroy();

  const results: string[] = [];
  for (let p = 1; p <= total; p++) {
    const { dataUrl } = await renderPdfPageToDataUrl(bytes, p, 2.0, 'image/png');
    const text = await runOcrOnImageDataUrl(dataUrl, (pct) => {
      onProgress?.(p, total, pct);
    });
    results.push(text);
  }
  return results;
}

export function parseBlueprintTitleBlock(text: string): TitleBlockMetadata {
  const sheetMatch = text.match(/\b([ASMPECFL]{1,3}-\d{2,4}[A-Z]?)\b/);
  const revMatch = text.match(/\bREV(?:ISION)?[:\s#-]*([A-Z0-9]{1,3})\b/i);
  const scaleMatch = text.match(/(?:SCALE[:\s]*)?(\d+\/\d+["”]\s*=\s*\d+['’]-\d+["”]|1\s*:\s*\d+)/i);
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 4);

  return {
    sheetNumber: sheetMatch?.[1],
    revision: revMatch ? `Rev ${revMatch[1].toUpperCase()}` : undefined,
    scale: scaleMatch?.[1],
    title: lines.find((l) => /plan|detail|section|elevation|riser|foundation|schedule/i.test(l)),
    rawText: text,
  };
}
