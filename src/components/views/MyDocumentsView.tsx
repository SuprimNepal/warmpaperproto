import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { FormatBadge } from '../common/FormatBadge';
import {
  ArrowLeft,
  Search,
  UploadCloud,
  Download,
  Trash2,
  Star,
} from 'lucide-react';
import { ALL_SUPPORTED_FORMATS, type DocumentFormat } from '../../types/document';
import { getBlob, saveAndExportFile } from '../../services/storage';
import { loadPdfJsDocument } from '../../services/pdfEngine';

export const MyDocumentsView: React.FC = () => {
  const {
    setCurrentView,
    documents,
    openDocumentInStudio,
    addDocumentWithBytes,
    deleteDocument,
  } = useApp();

  const [activeFilter, setActiveFilter] = useState<'All' | 'PDF' | 'Word' | 'Excel' | 'More'>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filterTabs: ('All' | 'PDF' | 'Word' | 'Excel' | 'More')[] = ['All', 'PDF', 'Word', 'Excel', 'More'];

  const filteredDocs = documents.filter((doc) => {
    const matchesSearch = doc.title.toLowerCase().includes(searchQuery.toLowerCase());
    if (activeFilter === 'All') return matchesSearch;
    if (activeFilter === 'PDF') return matchesSearch && doc.format === 'pdf';
    if (activeFilter === 'Word') return matchesSearch && ['docx', 'doc', 'odt', 'rtf'].includes(doc.format);
    if (activeFilter === 'Excel') return matchesSearch && ['xlsx', 'xls', 'csv', 'ods'].includes(doc.format);
    return matchesSearch && !['pdf', 'docx', 'doc', 'xlsx', 'xls', 'csv'].includes(doc.format);
  });

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    for (const file of Array.from(files)) {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const ext = file.name.split('.').pop()?.toLowerCase() || 'txt';
      const fmt = (ALL_SUPPORTED_FORMATS.find((f) => f.ext === ext)?.ext || 'txt') as DocumentFormat;
      let pageCount = 1;
      if (fmt === 'pdf') {
        try {
          const pdf = await loadPdfJsDocument(bytes);
          pageCount = pdf.numPages;
          await pdf.destroy();
        } catch {
          pageCount = 1;
        }
      }
      await addDocumentWithBytes(
        {
          id: `doc-up-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          title: file.name,
          format: fmt,
          mimeType: file.type || 'application/octet-stream',
          sizeBytes: bytes.byteLength,
          updatedAt: 'Just now',
          pageCount,
          source: 'local',
        },
        bytes
      );
    }
  };

  return (
    <div className="flex flex-col gap-5 p-4 max-w-3xl mx-auto pb-24">
      <div className="flex items-center justify-between pt-2">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setCurrentView('home')}
            className="w-10 h-10 rounded-full bg-white border border-[#EBE4D8] flex items-center justify-center text-[#2D261E] hover:bg-[#FAF6F0]"
          >
            <ArrowLeft size={18} />
          </button>
          <h1 className="text-xl font-extrabold text-[#2D261E]">My Documents</h1>
        </div>

        <label className="px-3.5 py-2 bg-[#F5A623] hover:bg-[#EAA023] text-[#2D261E] text-xs font-extrabold rounded-xl warm-shadow-sm flex items-center gap-1.5 cursor-pointer">
          <UploadCloud size={15} />
          <span>Import File</span>
          <input
            type="file"
            multiple
            accept=".pdf,.docx,.doc,.xlsx,.xls,.pptx,.ppt,.txt,.rtf,.html,.jpg,.jpeg,.png,.webp,.tiff,.csv,.odt,.ods,.odp"
            className="hidden"
            onChange={handleUploadFile}
          />
        </label>
      </div>

      {/* Search bar */}
      <div className="relative">
        <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9C9184]" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search documents by name..."
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#EBE4D8] rounded-2xl text-xs font-medium"
        />
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {filterTabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveFilter(tab)}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
              activeFilter === tab
                ? 'bg-[#F5A623] text-[#2D261E] warm-shadow-sm'
                : 'bg-white border border-[#EBE4D8] text-[#6E6559] hover:bg-[#FAF6F0]'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Document List */}
      <div className="flex flex-col gap-2.5">
        {filteredDocs.map((doc) => (
          <div
            key={doc.id}
            onClick={() => {
              if (doc.format === 'pdf') openDocumentInStudio(doc.id);
              else setCurrentView('converter');
            }}
            className="flex items-center justify-between p-3.5 rounded-2xl bg-white border border-[#EBE4D8] warm-shadow-sm hover:border-[#F5A623] transition-all cursor-pointer group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <FormatBadge format={doc.format} />
              <div className="min-w-0">
                <div className="font-bold text-sm text-[#2D261E] group-hover:text-[#F5A623] truncate">
                  {doc.title}
                </div>
                <div className="text-xs text-[#6E6559]">
                  {doc.size} • {doc.pageCount}p • {doc.updatedAt}
                  {doc.encrypted ? ' • 🔒 Protected' : ''}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={async (e) => {
                  e.stopPropagation();
                  const bytes = await getBlob(doc.id);
                  if (bytes) await saveAndExportFile(bytes, doc.title, doc.mimeType);
                }}
                title="Download / Share"
                className="p-2 text-[#6E6559] hover:text-[#2D261E] rounded-full hover:bg-[#FAF6F0]"
              >
                <Download size={15} />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  deleteDocument(doc.id);
                }}
                title="Delete"
                className="p-2 text-[#9C9184] hover:text-[#E53935] rounded-full hover:bg-[#FDE8E8]"
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
