import { describe, expect, it } from 'vitest';
import {
  compressPdf,
  convertToPdfAArchive,
  createSampleBlueprintPdf,
  createSampleProjectReportPdf,
  deletePagesFromPdf,
  duplicatePdfPage,
  encryptPdfWithPassword,
  fillAcroFormFields,
  flattenAnnotationsOntoPdf,
  getAcroFormFields,
  insertPageIntoPdf,
  mergePdfs,
  reorderPdfPages,
  rotatePdfPages,
  splitPdfByRanges,
  stampHeadersFootersWatermark,
} from '../services/pdfEngine';
import {
  computeCalibratedDistance,
  computeCalibratedPerimeterAndArea,
  computeProtractorAngle,
  pointsToCatmullRomSvgPath,
  snapPointToGrid,
} from '../services/geometry';
import { hasPermission } from '../services/rbac';
import { parseBlueprintTitleBlock } from '../services/ocrEngine';
import { classifyDocumentText, localGroundedQA, localSummarizeText } from '../services/aiEngine';
import { convertDocument } from '../services/converterEngine';

describe('Warm Paper PDF Processing Engine', () => {
  it('generates valid sample PDFs with interactive AcroForms', async () => {
    const report = await createSampleProjectReportPdf();
    expect(report.byteLength).toBeGreaterThan(1000);
    const fields = await getAcroFormFields(report);
    expect(fields.length).toBeGreaterThanOrEqual(3);
    expect(fields.map((f) => f.name)).toContain('reviewer_name');

    const filled = await fillAcroFormFields(report, {
      reviewer_name: 'Jane Doe',
      approved_construction: true,
    });
    const updatedFields = await getAcroFormFields(filled);
    expect(updatedFields.find((f) => f.name === 'reviewer_name')?.value).toBe('Jane Doe');
  });

  it('supports merge, split, duplicate, delete, reorder, rotate, and insert grid page', async () => {
    const a = await createSampleBlueprintPdf('A-101', 'Floor Plan', 'Rev A', '1:100');
    const b = await createSampleBlueprintPdf('S-201', 'Foundation', 'Rev A', '1:50');
    const merged = await mergePdfs([a, b]);
    expect(merged.byteLength).toBeGreaterThan(a.byteLength);

    const dup = await duplicatePdfPage(merged, 1);
    const rotated = await rotatePdfPages(dup, [1, 2], 90);
    const inserted = await insertPageIntoPdf(rotated, 2, 'grid');
    const reordered = await reorderPdfPages(inserted, [2, 1, 3, 4]);
    const deleted = await deletePagesFromPdf(reordered, [4]);
    const splits = await splitPdfByRanges(deleted, [[1], [2, 3]]);
    expect(splits.length).toBe(2);
    expect(splits[0].byteLength).toBeGreaterThan(500);
    expect(splits[1].byteLength).toBeGreaterThan(500);
  });

  it('supports flattening annotations, watermarks, PDF/A metadata, and password encryption', async () => {
    const base = await createSampleBlueprintPdf('A-101', 'Floor Plan', 'Rev C', '1/4" = 1\'-0"');
    const flattened = await flattenAnnotationsOntoPdf(base, [
      {
        id: 'a1',
        documentId: 'doc',
        pageNumber: 1,
        layerId: 'layer-public',
        type: 'pen',
        points: [
          { u: 0.1, v: 0.1, pressure: 0.5 },
          { u: 0.3, v: 0.3, pressure: 0.8 },
        ],
        color: '#F5A623',
        strokeWidth: 3,
        opacity: 1,
        lineStyle: 'solid',
        hatchPattern: 'none',
        zIndex: 1,
        authorId: 'u1',
        authorName: 'Alex',
        createdAt: 'now',
        updatedAt: 'now',
      },
      {
        id: 'a2',
        documentId: 'doc',
        pageNumber: 1,
        layerId: 'layer-public',
        type: 'stamp',
        points: [{ u: 0.5, v: 0.5, pressure: 0.5 }],
        color: '#2E7D32',
        strokeWidth: 2,
        opacity: 1,
        lineStyle: 'solid',
        hatchPattern: 'none',
        stampLabel: 'APPROVED',
        zIndex: 2,
        authorId: 'u1',
        authorName: 'Alex',
        createdAt: 'now',
        updatedAt: 'now',
      },
    ]);
    expect(flattened.byteLength).toBeGreaterThan(base.byteLength);

    const stamped = await stampHeadersFootersWatermark(flattened, {
      headerText: 'WARM PAPER',
      footerText: 'Submittal',
      includePageNumbers: true,
      batesPrefix: 'WP-',
      watermarkText: 'CONFIDENTIAL',
    });
    const pdfa = await convertToPdfAArchive(stamped, 'Archive A-101');
    const compressed = await compressPdf(stamped, 'lossless');
    const encrypted = await encryptPdfWithPassword(compressed, 'secret123');
    expect(pdfa.byteLength).toBeGreaterThan(1000);
    const headerStr = new TextDecoder().decode(encrypted.slice(0, 8));
    expect(headerStr).toContain('%PDF');
    expect(encrypted.byteLength).toBeGreaterThan(1000);
  });
});

describe('Geometry, Engineering Measurements, RBAC, OCR & AI', () => {
  it('calculates calibrated distances, areas, protractor angles, and Catmull-Rom paths', () => {
    const cal = {
      documentId: 'd1',
      pageNumber: 1,
      unit: 'm' as const,
      scaleLabel: '1:100',
      unitsPerNormalizedWidth: 100,
    };
    const dist = computeCalibratedDistance(
      { u: 0.1, v: 0.2, pressure: 0.5 },
      { u: 0.3, v: 0.2, pressure: 0.5 },
      1.0,
      cal
    );
    expect(dist.rawUnits).toBeCloseTo(20, 4);
    expect(dist.formatted).toBe('20.00 m');

    const area = computeCalibratedPerimeterAndArea(
      [
        { u: 0, v: 0, pressure: 0.5 },
        { u: 0.1, v: 0, pressure: 0.5 },
        { u: 0.1, v: 0.1, pressure: 0.5 },
        { u: 0, v: 0.1, pressure: 0.5 },
      ],
      1.0,
      cal
    );
    expect(area.areaVal).toBeCloseTo(100, 3);

    const angle = computeProtractorAngle(
      { u: 1, v: 0, pressure: 0.5 },
      { u: 0, v: 0, pressure: 0.5 },
      { u: 0, v: 1, pressure: 0.5 },
      1.0
    );
    expect(angle).toBeCloseTo(90, 1);

    const path = pointsToCatmullRomSvgPath(
      [
        { u: 0.1, v: 0.1, pressure: 0.5 },
        { u: 0.2, v: 0.3, pressure: 0.5 },
        { u: 0.4, v: 0.2, pressure: 0.5 },
      ],
      100,
      100
    );
    expect(path).toContain('C ');

    const snapped = snapPointToGrid(0.11, 0.19, 'square', 1.0);
    expect(snapped.u).toBeCloseTo(0.12, 4);
  });

  it('enforces 7-tier RBAC permissions accurately', () => {
    expect(hasPermission('Owner', 'org.manage')).toBe(true);
    expect(hasPermission('Administrator', 'org.manage')).toBe(false);
    expect(hasPermission('Reviewer', 'review.approve')).toBe(true);
    expect(hasPermission('Collaborator', 'review.approve')).toBe(false);
    expect(hasPermission('Reader', 'markup.public')).toBe(false);
    expect(hasPermission('Guest', 'export.download')).toBe(false);
  });

  it('parses blueprint title blocks and performs local AI QA & classification', () => {
    const parsed = parseBlueprintTitleBlock('WARM PAPER\nSHEET A-101\nGROUND FLOOR PLAN\nREV C\nSCALE: 1/4" = 1\'-0"');
    expect(parsed.sheetNumber).toBe('A-101');
    expect(parsed.revision).toBe('Rev C');

    const cls = classifyDocumentText('A-101_Floor_Plan.pdf', 'Structural scale rev elevation');
    expect(cls.category).toContain('Blueprint');

    const qa = localGroundedQA('shear wall opening', [
      'Verify structural shear wall opening at Grid B-4 on Sheet A-101.',
    ]);
    expect(qa.citations[0]?.page).toBe(1);

    const sum = localSummarizeText(['First sentence about structural engineering.', 'Second sentence about Warm Paper PDF tools.']);
    expect(sum.length).toBeGreaterThan(10);
  });

  it('converts CSV and TXT across real formats (XLSX, PDF, DOCX, HTML, RTF)', async () => {
    const csv = new TextEncoder().encode('Sheet,Scale,Rev\nA-101,1:100,Rev C\n');
    const xlsxRes = await convertDocument(csv, 'schedule.csv', 'csv', 'xlsx');
    expect(xlsxRes.bytes[0]).toBe(0x50); // PK zip header for XLSX
    expect(xlsxRes.bytes[1]).toBe(0x4b);

    const txt = new TextEncoder().encode('Warm Paper genuine conversion test.');
    const docxRes = await convertDocument(txt, 'notes.txt', 'txt', 'docx');
    expect(docxRes.bytes[0]).toBe(0x50); // PK zip header for DOCX
    expect(docxRes.bytes[1]).toBe(0x4b);

    const htmlRes = await convertDocument(txt, 'notes.txt', 'txt', 'html');
    expect(new TextDecoder().decode(htmlRes.bytes)).toContain('<pre>');
  });
});
