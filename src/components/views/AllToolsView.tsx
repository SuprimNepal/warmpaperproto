import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  ArrowLeft,
  Search,
  Layers,
  Scissors,
  Minimize2,
  Grid,
  Edit3,
  Highlighter,
  Feather,
  FileSignature,
  Ruler,
  Compass,
  Lock,
  FileCheck2,
  Stamp,
  ScanText,
  FileInput,
  ArrowRight,
  X,
} from 'lucide-react';
import {
  compressPdf,
  convertToPdfAArchive,
  encryptPdfWithPassword,
  extractPagesFromPdf,
  flattenAnnotationsOntoPdf,
  mergePdfs,
  splitPdfByRanges,
  stampHeadersFootersWatermark,
} from '../../services/pdfEngine';
import { runOcrOnPdf } from '../../services/ocrEngine';
import { formatBytes, getBlob, saveAndExportFile } from '../../services/storage';

type ActivePdfModal =
  | null
  | 'merge'
  | 'split'
  | 'compress'
  | 'encrypt'
  | 'pdfa'
  | 'watermark'
  | 'ocr'
  | 'extract';

export const AllToolsView: React.FC = () => {
  const {
    setCurrentView,
    documents,
    addDocumentWithBytes,
    openDocumentInStudio,
    annotations,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [modal, setModal] = useState<ActivePdfModal>(null);
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);
  const [singleDocId, setSingleDocId] = useState<string>(
    documents.find((d) => d.format === 'pdf')?.id || ''
  );
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Tool parameters
  const [rangeInput, setRangeInput] = useState('1');
  const [compressLevel, setCompressLevel] = useState<'lossless' | 'balanced' | 'compact'>('balanced');
  const [pdfPassword, setPdfPassword] = useState('');
  const [headerText, setHeaderText] = useState('WARM PAPER CONFIDENTIAL');
  const [footerText, setFooterText] = useState('Project Submittal');
  const [batesPrefix, setBatesPrefix] = useState('WP-');
  const [watermarkText, setWatermarkText] = useState('FOR REVIEW');

  const pdfDocs = documents.filter((d) => d.format === 'pdf');

  const openToolModal = (type: ActivePdfModal) => {
    setStatusMsg(null);
    setSingleDocId(pdfDocs[0]?.id || '');
    setSelectedDocIds(pdfDocs.slice(0, 2).map((d) => d.id));
    setModal(type);
  };

  const runPdfAction = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      if (modal === 'merge') {
        if (selectedDocIds.length < 2) throw new Error('Select at least 2 PDF files to merge.');
        const buffers: Uint8Array[] = [];
        for (const id of selectedDocIds) {
          const b = await getBlob(id);
          if (b) buffers.push(b);
        }
        const merged = await mergePdfs(buffers);
        const created = await addDocumentWithBytes(
          {
            id: `doc-merge-${Date.now()}`,
            title: `Merged_${Date.now()}.pdf`,
            format: 'pdf',
            mimeType: 'application/pdf',
            sizeBytes: merged.byteLength,
            updatedAt: 'Just now',
            pageCount: buffers.length,
            source: 'local',
          },
          merged
        );
        setStatusMsg(`Merged ${selectedDocIds.length} PDFs → ${created.title} (${created.size}).`);
      } else {
        const doc = pdfDocs.find((d) => d.id === singleDocId);
        if (!doc) throw new Error('Select a PDF document.');
        const bytes = await getBlob(doc.id);
        if (!bytes) throw new Error('Missing PDF bytes.');

        if (modal === 'split') {
          const chunks = rangeInput
            .split(',')
            .map((part) => {
              const trimmed = part.trim();
              if (trimmed.includes('-')) {
                const [a, b] = trimmed.split('-').map((n) => parseInt(n.trim(), 10));
                const arr: number[] = [];
                for (let i = a; i <= b; i++) arr.push(i);
                return arr;
              }
              const single = parseInt(trimmed, 10);
              return Number.isFinite(single) ? [single] : [];
            })
            .filter((arr) => arr.length > 0);
          const outputs = await splitPdfByRanges(bytes, chunks.length ? chunks : [[1]]);
          for (let i = 0; i < outputs.length; i++) {
            await addDocumentWithBytes(
              {
                id: `doc-split-${Date.now()}-${i}`,
                title: `${doc.title.replace(/\.pdf$/i, '')}_part${i + 1}.pdf`,
                format: 'pdf',
                mimeType: 'application/pdf',
                sizeBytes: outputs[i].byteLength,
                updatedAt: 'Just now',
                pageCount: chunks[i]?.length || 1,
                source: 'local',
              },
              outputs[i]
            );
          }
          setStatusMsg(`Split into ${outputs.length} new PDF file(s) in My Documents.`);
        } else if (modal === 'extract') {
          const pages = rangeInput
            .split(',')
            .map((n) => parseInt(n.trim(), 10))
            .filter((n) => Number.isFinite(n) && n > 0);
          const out = await extractPagesFromPdf(bytes, pages.length ? pages : [1]);
          const created = await addDocumentWithBytes(
            {
              id: `doc-extract-${Date.now()}`,
              title: `${doc.title.replace(/\.pdf$/i, '')}_extracted.pdf`,
              format: 'pdf',
              mimeType: 'application/pdf',
              sizeBytes: out.byteLength,
              updatedAt: 'Just now',
              pageCount: pages.length || 1,
              source: 'local',
            },
            out
          );
          setStatusMsg(`Extracted pages into ${created.title} (${created.size}).`);
        } else if (modal === 'compress') {
          const out = await compressPdf(bytes, compressLevel);
          const created = await addDocumentWithBytes(
            {
              id: `doc-comp-${Date.now()}`,
              title: `${doc.title.replace(/\.pdf$/i, '')}_compressed.pdf`,
              format: 'pdf',
              mimeType: 'application/pdf',
              sizeBytes: out.byteLength,
              updatedAt: 'Just now',
              pageCount: doc.pageCount,
              source: 'local',
            },
            out
          );
          setStatusMsg(
            `Compressed from ${formatBytes(bytes.byteLength)} → ${formatBytes(out.byteLength)} (${created.title}).`
          );
        } else if (modal === 'encrypt') {
          if (!pdfPassword.trim()) throw new Error('Enter a password to encrypt the PDF.');
          const out = await encryptPdfWithPassword(bytes, pdfPassword.trim());
          const created = await addDocumentWithBytes(
            {
              id: `doc-enc-${Date.now()}`,
              title: `${doc.title.replace(/\.pdf$/i, '')}_protected.pdf`,
              format: 'pdf',
              mimeType: 'application/pdf',
              sizeBytes: out.byteLength,
              updatedAt: 'Just now',
              pageCount: doc.pageCount,
              encrypted: true,
              source: 'local',
            },
            out
          );
          await saveAndExportFile(out, created.title, 'application/pdf');
          setStatusMsg(`Encrypted PDF created and exported: ${created.title}`);
        } else if (modal === 'pdfa') {
          const out = await convertToPdfAArchive(bytes, doc.title);
          const created = await addDocumentWithBytes(
            {
              id: `doc-pdfa-${Date.now()}`,
              title: `${doc.title.replace(/\.pdf$/i, '')}_PDFA.pdf`,
              format: 'pdf',
              mimeType: 'application/pdf',
              sizeBytes: out.byteLength,
              updatedAt: 'Just now',
              pageCount: doc.pageCount,
              source: 'local',
            },
            out
          );
          await saveAndExportFile(out, created.title, 'application/pdf');
          setStatusMsg(`Exported PDF/A-1b compliant archive: ${created.title}`);
        } else if (modal === 'watermark') {
          const out = await stampHeadersFootersWatermark(bytes, {
            headerText,
            footerText,
            includePageNumbers: true,
            batesPrefix,
            watermarkText,
            watermarkOpacity: 0.22,
            watermarkAngle: 35,
          });
          const created = await addDocumentWithBytes(
            {
              id: `doc-wm-${Date.now()}`,
              title: `${doc.title.replace(/\.pdf$/i, '')}_stamped.pdf`,
              format: 'pdf',
              mimeType: 'application/pdf',
              sizeBytes: out.byteLength,
              updatedAt: 'Just now',
              pageCount: doc.pageCount,
              source: 'local',
            },
            out
          );
          setStatusMsg(`Stamped headers, footers, Bates & watermark → ${created.title}`);
        } else if (modal === 'ocr') {
          setStatusMsg('Initializing Tesseract.js OCR engine...');
          const pages = await runOcrOnPdf(bytes, 3, (p, t, pct) => {
            setStatusMsg(`Recognizing Page ${p}/${t}: ${pct}%`);
          });
          setStatusMsg(`OCR Extracted ${pages.join(' ').length} characters across ${pages.length} page(s)!`);
        }
      }
    } catch (err) {
      setStatusMsg(`Error: ${(err as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  const conversionTools = [
    { label: 'PDF to Word', icon: 'W', color: 'bg-[#1E88E5]', action: () => setCurrentView('converter') },
    { label: 'Word to PDF', icon: 'W', color: 'bg-[#1E88E5]', action: () => setCurrentView('converter') },
    { label: 'PDF to Excel', icon: 'X', color: 'bg-[#43A047]', action: () => setCurrentView('converter') },
    { label: 'Images to PDF', icon: 'IMG', color: 'bg-[#8E24AA]', action: () => setCurrentView('converter') },
  ];

  const documentTools = [
    { label: 'Merge PDF', icon: Layers, color: 'text-[#8E24AA]', bg: 'bg-[#F3E5F5]', action: () => openToolModal('merge') },
    { label: 'Split PDF', icon: Scissors, color: 'text-[#43A047]', bg: 'bg-[#E8F5E9]', action: () => openToolModal('split') },
    { label: 'Compress PDF', icon: Minimize2, color: 'text-[#1E88E5]', bg: 'bg-[#E3F2FD]', action: () => openToolModal('compress') },
    { label: 'Extract Pages', icon: Grid, color: 'text-[#2D261E]', bg: 'bg-[#F2EDE4]', action: () => openToolModal('extract') },
    { label: 'Password Lock', icon: Lock, color: 'text-[#E53935]', bg: 'bg-[#FDE8E8]', action: () => openToolModal('encrypt') },
    { label: 'PDF/A Archive', icon: FileCheck2, color: 'text-[#2E7D32]', bg: 'bg-[#E8F5E9]', action: () => openToolModal('pdfa') },
    { label: 'Watermarks', icon: Stamp, color: 'text-[#D98200]', bg: 'bg-[#FEF6E8]', action: () => openToolModal('watermark') },
    { label: 'OCR Scan', icon: ScanText, color: 'text-[#1E88E5]', bg: 'bg-[#E3F2FD]', action: () => openToolModal('ocr') },
  ];

  const editTools = [
    { label: 'Edit PDF', icon: Edit3, color: 'text-[#E53935]', bg: 'bg-[#FDE8E8]', action: () => pdfDocs[0] && openDocumentInStudio(pdfDocs[0].id, true) },
    { label: 'Annotate', icon: Feather, color: 'text-[#F5A623]', bg: 'bg-[#FEF6E8]', action: () => pdfDocs[0] && openDocumentInStudio(pdfDocs[0].id, true) },
    { label: 'Highlight', icon: Highlighter, color: 'text-[#F5A623]', bg: 'bg-[#FEF6E8]', action: () => pdfDocs[0] && openDocumentInStudio(pdfDocs[0].id, true) },
    { label: 'Fill Forms', icon: FileInput, color: 'text-[#8E24AA]', bg: 'bg-[#F3E5F5]', action: () => pdfDocs[0] && openDocumentInStudio(pdfDocs[0].id, true) },
  ];

  const engineeringTools = [
    { label: 'Calibrate Scale', icon: Compass, color: 'text-[#D98200]', bg: 'bg-[#FEF6E8]', action: () => setCurrentView('drawing_canvas') },
    { label: 'Length Measure', icon: Ruler, color: 'text-[#1E88E5]', bg: 'bg-[#E3F2FD]', action: () => setCurrentView('drawing_canvas') },
    { label: 'Flatten Marks', icon: FileSignature, color: 'text-[#43A047]', bg: 'bg-[#E8F5E9]', action: async () => {
      if (!pdfDocs[0]) return;
      const b = await getBlob(pdfDocs[0].id);
      if (!b) return;
      const flat = await flattenAnnotationsOntoPdf(b, annotations.filter((a) => a.documentId === pdfDocs[0].id));
      await saveAndExportFile(flat, `Flattened_${pdfDocs[0].title}`, 'application/pdf');
    } },
    { label: 'Revision Diff', icon: Layers, color: 'text-[#E53935]', bg: 'bg-[#FDE8E8]', action: () => setCurrentView('drawing_canvas') },
  ];

  const matchFilter = (label: string) =>
    !searchQuery.trim() || label.toLowerCase().includes(searchQuery.toLowerCase());

  return (
    <div className="flex flex-col gap-6 p-4 max-w-3xl mx-auto pb-24">
      <div className="flex items-center gap-3 pt-2">
        <button
          onClick={() => setCurrentView('home')}
          className="w-10 h-10 rounded-full bg-white border border-[#EBE4D8] flex items-center justify-center text-[#2D261E] hover:bg-[#FAF6F0]"
        >
          <ArrowLeft size={18} />
        </button>
        <h1 className="text-xl font-extrabold text-[#2D261E]">All Tools</h1>
      </div>

      <div className="relative">
        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9C9184]" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search for tools (merge, split, OCR, PDF/A, watermark)..."
          className="w-full pl-11 pr-4 py-3 bg-white border border-[#EBE4D8] rounded-2xl text-sm placeholder-[#9C9184] text-[#2D261E] focus:outline-none focus:border-[#F5A623] warm-shadow-sm"
        />
      </div>

      {/* PDF Conversion */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold text-base text-[#2D261E]">PDF Conversion (19 Formats)</h2>
          <button
            onClick={() => setCurrentView('converter')}
            className="text-xs font-semibold text-[#6E6559] hover:text-[#2D261E] flex items-center gap-1"
          >
            <span>Open Converter</span>
            <ArrowRight size={12} />
          </button>
        </div>
        <div className="grid grid-cols-4 gap-3">
          {conversionTools.filter((t) => matchFilter(t.label)).map((tool, idx) => (
            <button
              key={idx}
              onClick={tool.action}
              className="flex flex-col items-center gap-2 p-2.5 rounded-2xl bg-white border border-[#EBE4D8] warm-shadow-sm hover:border-[#F5A623] transition-all cursor-pointer"
            >
              <div className={`w-12 h-12 rounded-xl ${tool.color} text-white font-extrabold flex items-center justify-center text-sm shadow-sm`}>
                {tool.icon}
              </div>
              <span className="text-[11px] font-semibold text-[#2D261E] text-center leading-tight">
                {tool.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Document Processing Tools */}
      <div>
        <h2 className="font-bold text-base text-[#2D261E] mb-3">PDF Processing & Security</h2>
        <div className="grid grid-cols-4 gap-3">
          {documentTools.filter((t) => matchFilter(t.label)).map((tool, idx) => {
            const Icon = tool.icon;
            return (
              <button
                key={idx}
                onClick={tool.action}
                className="flex flex-col items-center gap-2 p-2.5 rounded-2xl bg-white border border-[#EBE4D8] warm-shadow-sm hover:border-[#F5A623] transition-all cursor-pointer"
              >
                <div className={`w-12 h-12 rounded-xl ${tool.bg} ${tool.color} flex items-center justify-center`}>
                  <Icon size={20} />
                </div>
                <span className="text-[11px] font-semibold text-[#2D261E] text-center leading-tight">
                  {tool.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Edit & Annotate */}
      <div>
        <h2 className="font-bold text-base text-[#2D261E] mb-3">Edit, Annotate & Forms</h2>
        <div className="grid grid-cols-4 gap-3">
          {editTools.filter((t) => matchFilter(t.label)).map((tool, idx) => {
            const Icon = tool.icon;
            return (
              <button
                key={idx}
                onClick={tool.action}
                className="flex flex-col items-center gap-2 p-2.5 rounded-2xl bg-white border border-[#EBE4D8] warm-shadow-sm hover:border-[#F5A623] transition-all cursor-pointer"
              >
                <div className={`w-12 h-12 rounded-xl ${tool.bg} ${tool.color} flex items-center justify-center`}>
                  <Icon size={20} />
                </div>
                <span className="text-[11px] font-semibold text-[#2D261E] text-center leading-tight">
                  {tool.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Engineering Takeoff */}
      <div>
        <h2 className="font-bold text-base text-[#2D261E] mb-3">Engineering & Blueprint Takeoff</h2>
        <div className="grid grid-cols-4 gap-3">
          {engineeringTools.filter((t) => matchFilter(t.label)).map((tool, idx) => {
            const Icon = tool.icon;
            return (
              <button
                key={idx}
                onClick={tool.action}
                className="flex flex-col items-center gap-2 p-2.5 rounded-2xl bg-white border border-[#EBE4D8] warm-shadow-sm hover:border-[#F5A623] transition-all cursor-pointer"
              >
                <div className={`w-12 h-12 rounded-xl ${tool.bg} ${tool.color} flex items-center justify-center`}>
                  <Icon size={20} />
                </div>
                <span className="text-[11px] font-semibold text-[#2D261E] text-center leading-tight">
                  {tool.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Real PDF Processing Workbench Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 bg-[#2D261E]/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[#EBE4D8] warm-shadow-lg w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-[#2D261E] uppercase">{modal} PDF</h3>
              <button onClick={() => setModal(null)} className="text-[#9C9184] hover:text-[#2D261E]">
                <X size={18} />
              </button>
            </div>

            {modal === 'merge' ? (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                <p className="text-xs text-[#6E6559]">Select 2 or more PDFs to merge in order:</p>
                {pdfDocs.map((d) => (
                  <label key={d.id} className="flex items-center gap-2 p-2 bg-[#FAF6F0] rounded-xl text-xs font-semibold">
                    <input
                      type="checkbox"
                      checked={selectedDocIds.includes(d.id)}
                      onChange={(e) => {
                        if (e.target.checked) setSelectedDocIds((p) => [...p, d.id]);
                        else setSelectedDocIds((p) => p.filter((x) => x !== d.id));
                      }}
                    />
                    <span className="truncate">{d.title}</span>
                  </label>
                ))}
              </div>
            ) : (
              <div>
                <label className="text-xs font-bold text-[#6E6559] block mb-1">Target PDF</label>
                <select
                  value={singleDocId}
                  onChange={(e) => setSingleDocId(e.target.value)}
                  className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs font-semibold"
                >
                  {pdfDocs.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title} ({d.pageCount}p • {d.size})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {(modal === 'split' || modal === 'extract') && (
              <div>
                <label className="text-xs font-bold text-[#6E6559] block mb-1">
                  {modal === 'split' ? 'Comma-separated ranges (e.g. 1-1, 2-2)' : 'Pages to extract (e.g. 1, 2)'}
                </label>
                <input
                  type="text"
                  value={rangeInput}
                  onChange={(e) => setRangeInput(e.target.value)}
                  className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs font-semibold"
                />
              </div>
            )}

            {modal === 'compress' && (
              <div>
                <label className="text-xs font-bold text-[#6E6559] block mb-1">Compression Profile</label>
                <select
                  value={compressLevel}
                  onChange={(e) => setCompressLevel(e.target.value as typeof compressLevel)}
                  className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs font-semibold"
                >
                  <option value="lossless">Lossless Object Stream Optimization</option>
                  <option value="balanced">Balanced (1.35x DPI, 78% Quality)</option>
                  <option value="compact">Compact Email Ready (0.95x DPI, 56% Quality)</option>
                </select>
              </div>
            )}

            {modal === 'encrypt' && (
              <div>
                <label className="text-xs font-bold text-[#6E6559] block mb-1">Document Open Password</label>
                <input
                  type="password"
                  value={pdfPassword}
                  onChange={(e) => setPdfPassword(e.target.value)}
                  placeholder="Enter strong password"
                  className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs"
                />
              </div>
            )}

            {modal === 'watermark' && (
              <div className="space-y-2">
                <input
                  type="text"
                  value={headerText}
                  onChange={(e) => setHeaderText(e.target.value)}
                  placeholder="Header text"
                  className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs"
                />
                <input
                  type="text"
                  value={footerText}
                  onChange={(e) => setFooterText(e.target.value)}
                  placeholder="Footer text"
                  className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs"
                />
                <input
                  type="text"
                  value={batesPrefix}
                  onChange={(e) => setBatesPrefix(e.target.value)}
                  placeholder="Bates prefix (e.g. WP-)"
                  className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs"
                />
                <input
                  type="text"
                  value={watermarkText}
                  onChange={(e) => setWatermarkText(e.target.value)}
                  placeholder="Diagonal Watermark"
                  className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs"
                />
              </div>
            )}

            {statusMsg && (
              <div className="p-3 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs font-semibold text-[#2D261E]">
                {statusMsg}
              </div>
            )}

            <button
              onClick={runPdfAction}
              disabled={busy}
              className="w-full py-3 bg-[#F5A623] text-[#2D261E] text-xs font-extrabold rounded-xl disabled:opacity-60"
            >
              {busy ? 'Processing PDF Bytes...' : 'Execute PDF Operation'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
