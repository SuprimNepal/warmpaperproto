import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  ArrowLeft,
  UploadCloud,
  ChevronDown,
  CheckCircle2,
  RefreshCw,
  Download,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { ALL_SUPPORTED_FORMATS, type DocumentFormat } from '../../types/document';
import { convertDocument } from '../../services/converterEngine';
import { getBlob, saveAndExportFile } from '../../services/storage';

export const ConverterView: React.FC = () => {
  const {
    setCurrentView,
    documents,
    addDocumentWithBytes,
    openDocumentInStudio,
    conversionServerUrl,
  } = useApp();

  const [selectedExistingId, setSelectedExistingId] = useState<string>(documents[0]?.id || '');
  const [uploadedFile, setUploadedFile] = useState<{
    name: string;
    format: DocumentFormat;
    bytes: Uint8Array;
  } | null>(null);
  const [targetFormat, setTargetFormat] = useState<DocumentFormat>('docx');
  const [isConverting, setIsConverting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resultInfo, setResultInfo] = useState<{
    docId: string;
    filename: string;
    engineUsed: string;
    bytes: Uint8Array;
    mimeType: string;
    notes?: string;
  } | null>(null);

  const detectFormatFromName = (name: string): DocumentFormat => {
    const ext = name.split('.').pop()?.toLowerCase() || 'txt';
    const valid = ALL_SUPPORTED_FORMATS.find((f) => f.ext === ext);
    return valid ? valid.ext : 'txt';
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const bytes = new Uint8Array(await file.arrayBuffer());
    const fmt = detectFormatFromName(file.name);
    setUploadedFile({ name: file.name, format: fmt, bytes });
    setErrorMsg(null);
  };

  const handleConvert = async () => {
    setErrorMsg(null);
    setIsConverting(true);
    try {
      let srcBytes: Uint8Array | undefined;
      let srcName = 'document.pdf';
      let srcFormat: DocumentFormat = 'pdf';

      if (uploadedFile) {
        srcBytes = uploadedFile.bytes;
        srcName = uploadedFile.name;
        srcFormat = uploadedFile.format;
      } else {
        const existing = documents.find((d) => d.id === selectedExistingId);
        if (!existing) throw new Error('Please upload or select a document first.');
        srcBytes = await getBlob(existing.id);
        srcName = existing.title;
        srcFormat = existing.format;
      }

      if (!srcBytes) throw new Error('Could not read file bytes from local storage.');

      const res = await convertDocument(
        srcBytes,
        srcName,
        srcFormat,
        targetFormat,
        conversionServerUrl || undefined
      );

      const savedDoc = await addDocumentWithBytes(
        {
          id: `doc-conv-${Date.now()}`,
          title: res.outputFilename,
          format: targetFormat,
          mimeType: res.mimeType,
          sizeBytes: res.bytes.byteLength,
          updatedAt: 'Just now',
          pageCount: 1,
          source: 'local',
        },
        res.bytes
      );

      setResultInfo({
        docId: savedDoc.id,
        filename: res.outputFilename,
        engineUsed: res.engineUsed,
        bytes: res.bytes,
        mimeType: res.mimeType,
        notes: res.notes,
      });

      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#F5A623', '#43A047', '#1E88E5', '#FAF6F0'],
      });
    } catch (err) {
      setErrorMsg((err as Error).message || 'Conversion failed.');
    } finally {
      setIsConverting(false);
    }
  };

  return (
    <div className="flex flex-col justify-between min-h-screen p-4 max-w-2xl mx-auto pb-24">
      {/* Header */}
      <div className="flex items-center gap-3 pt-2">
        <button
          onClick={() => {
            if (resultInfo) setResultInfo(null);
            else setCurrentView('home');
          }}
          className="w-10 h-10 rounded-full bg-white border border-[#EBE4D8] flex items-center justify-center text-[#2D261E] hover:bg-[#FAF6F0] transition-colors"
        >
          <ArrowLeft size={18} />
        </button>
        <h1 className="text-xl font-extrabold text-[#2D261E]">Converter</h1>
      </div>

      {resultInfo ? (
        <div className="my-auto flex flex-col items-center text-center px-4 py-8">
          <div className="w-24 h-24 rounded-full bg-[#E8F5E9] text-[#43A047] flex items-center justify-center mb-6 warm-shadow-md">
            <CheckCircle2 size={54} className="stroke-[2.5]" />
          </div>

          <h2 className="text-2xl font-extrabold text-[#2D261E] mb-2">
            Conversion Successful!
          </h2>
          <p className="text-sm font-semibold text-[#2D261E] mb-1">{resultInfo.filename}</p>
          <p className="text-xs text-[#6E6559] max-w-xs mb-2">
            Engine: {resultInfo.engineUsed} ({Math.max(1, Math.round(resultInfo.bytes.byteLength / 1024))} KB)
          </p>
          {resultInfo.notes && (
            <p className="text-[11px] text-[#D98200] mb-6">{resultInfo.notes}</p>
          )}

          <div className="w-full max-w-sm flex flex-col gap-3 mt-4">
            <button
              onClick={async () => {
                if (targetFormat === 'pdf') {
                  openDocumentInStudio(resultInfo.docId);
                } else {
                  await saveAndExportFile(resultInfo.bytes, resultInfo.filename, resultInfo.mimeType);
                }
              }}
              className="w-full py-3.5 bg-[#F5A623] hover:bg-[#EAA023] text-[#2D261E] font-bold rounded-2xl warm-shadow-sm transition-all flex items-center justify-center gap-2"
            >
              <Download size={16} />
              <span>{targetFormat === 'pdf' ? 'Open File in PDF Studio' : 'Download / Share File'}</span>
            </button>
            <button
              onClick={async () => {
                await saveAndExportFile(resultInfo.bytes, resultInfo.filename, resultInfo.mimeType);
              }}
              className="w-full py-3 bg-white border border-[#EBE4D8] text-[#2D261E] font-bold rounded-2xl text-xs"
            >
              Export Copy to Device
            </button>
            <button
              onClick={() => {
                setResultInfo(null);
                setCurrentView('documents');
              }}
              className="w-full py-3.5 bg-[#F2EDE4] hover:bg-[#E8E0D2] text-[#2D261E] font-bold rounded-2xl transition-all"
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        <div className="my-auto flex flex-col items-center text-center max-w-md mx-auto w-full py-6">
          <div className="flex items-center gap-4 mb-5">
            <div className="w-14 h-14 rounded-2xl bg-[#E53935] text-white flex items-center justify-center font-bold text-sm warm-shadow-md uppercase">
              {uploadedFile?.format || documents.find((d) => d.id === selectedExistingId)?.format || 'PDF'}
            </div>
            <div className="w-8 h-8 rounded-full bg-white border border-[#EBE4D8] flex items-center justify-center text-[#6E6559]">
              <RefreshCw size={16} className={isConverting ? 'animate-spin' : ''} />
            </div>
            <div className="w-14 h-14 rounded-2xl bg-[#1E88E5] text-white flex items-center justify-center font-bold text-xs warm-shadow-md uppercase">
              {targetFormat}
            </div>
          </div>

          <h2 className="text-2xl font-extrabold text-[#2D261E] mb-1">
            Convert Any Document to Any Format
          </h2>
          <p className="text-xs text-[#6E6559] mb-6">
            PDF, DOCX, XLSX, PPTX, TXT, RTF, HTML, JPG, PNG, WEBP, TIFF, CSV, ODT, ODS, ODP
          </p>

          {errorMsg && (
            <div className="w-full mb-4 p-3 rounded-2xl bg-[#FDE8E8] border border-[#E53935]/30 text-xs text-[#D32F2F] font-semibold text-left">
              {errorMsg}
            </div>
          )}

          {/* Upload File */}
          <div className="w-full text-left mb-3">
            <label className="text-xs font-bold text-[#6E6559] mb-1.5 block">
              Upload From Device
            </label>
            <label className="w-full p-4 rounded-2xl bg-white border-2 border-dashed border-[#EBE4D8] hover:border-[#F5A623] transition-colors flex flex-col items-center justify-center gap-1 cursor-pointer">
              <UploadCloud size={24} className="text-[#F5A623]" />
              <span className="text-xs font-bold text-[#2D261E]">
                {uploadedFile ? uploadedFile.name : 'Tap to upload or browse'}
              </span>
              <span className="text-[11px] text-[#9C9184]">
                Supports all 19 document, spreadsheet, presentation & image formats
              </span>
              <input
                type="file"
                accept=".pdf,.docx,.doc,.xlsx,.xls,.pptx,.ppt,.txt,.rtf,.html,.htm,.jpg,.jpeg,.png,.webp,.tiff,.tif,.csv,.odt,.ods,.odp"
                className="hidden"
                onChange={handleFilePick}
              />
            </label>
          </div>

          {/* Or Pick From My Documents */}
          <div className="w-full text-left mb-4">
            <label className="text-xs font-bold text-[#6E6559] mb-1.5 block">
              Or Convert Existing Document
            </label>
            <select
              value={selectedExistingId}
              onChange={(e) => {
                setSelectedExistingId(e.target.value);
                setUploadedFile(null);
              }}
              className="w-full px-4 py-2.5 bg-white border border-[#EBE4D8] rounded-2xl text-xs font-semibold text-[#2D261E]"
            >
              {documents.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title} ({d.size})
                </option>
              ))}
            </select>
          </div>

          {/* Output Format Picker */}
          <div className="w-full text-left mb-6">
            <label className="text-xs font-bold text-[#6E6559] mb-1.5 block">
              Output Format
            </label>
            <div className="relative">
              <select
                value={targetFormat}
                onChange={(e) => setTargetFormat(e.target.value as DocumentFormat)}
                className="w-full appearance-none px-4 py-3 bg-white border border-[#EBE4D8] rounded-2xl text-xs font-semibold text-[#2D261E] focus:outline-none focus:border-[#F5A623] warm-shadow-sm cursor-pointer"
              >
                {ALL_SUPPORTED_FORMATS.map((f) => (
                  <option key={f.ext} value={f.ext}>
                    {f.label} — {f.group}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={16}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#6E6559] pointer-events-none"
              />
            </div>
          </div>

          <button
            onClick={handleConvert}
            disabled={isConverting}
            className="w-full py-4 bg-[#F5A623] hover:bg-[#EAA023] active:bg-[#D98200] text-[#2D261E] font-extrabold text-sm rounded-2xl warm-shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-60"
          >
            {isConverting ? (
              <>
                <RefreshCw size={18} className="animate-spin" />
                <span>Converting Document...</span>
              </>
            ) : (
              <>
                <span>Convert Now</span>
                <span className="text-base">→</span>
              </>
            )}
          </button>
        </div>
      )}

      <div className="text-[11px] text-[#9C9184] text-center pt-2">
        Powered by PDF.js, PDF-Lib, Mammoth, SheetJS, JSZip, UTIF2 & optional LibreOffice Worker
      </div>
    </div>
  );
};
