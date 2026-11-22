import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { FormatBadge } from '../common/FormatBadge';
import {
  ArrowLeft,
  Search,
  MoreVertical,
  Plus,
  Filter,
} from 'lucide-react';
import type { DocumentFormat } from '../../types/document';

export const MyDocumentsView: React.FC = () => {
  const { setCurrentView, documents, setSelectedDocument } = useApp();
  const [activeFilter, setActiveFilter] = useState<'All' | 'PDF' | 'Word' | 'Excel' | 'More'>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filterTabs: ('All' | 'PDF' | 'Word' | 'Excel' | 'More')[] = ['All', 'PDF', 'Word', 'Excel', 'More'];

  const filteredDocs = documents.filter((doc) => {
    const matchesSearch = doc.title.toLowerCase().includes(searchQuery.toLowerCase());
    if (activeFilter === 'All') return matchesSearch;
    if (activeFilter === 'PDF') return matchesSearch && doc.format === 'pdf';
    if (activeFilter === 'Word') return matchesSearch && doc.format === 'docx';
    if (activeFilter === 'Excel') return matchesSearch && doc.format === 'xlsx';
    return matchesSearch;
  });

  return (
    <div className="flex flex-col gap-5 p-4 max-w-2xl mx-auto pb-24">
      {/* Top Header matching Reference UI Screen 7 */}
      <div className="flex items-center justify-between pt-2">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setCurrentView('home')}
            className="w-10 h-10 rounded-full bg-white border border-[#EBE4D8] flex items-center justify-center text-[#2D261E] hover:bg-[#FAF6F0] transition-colors"
          >
            <ArrowLeft size={18} />
          </button>
          <h1 className="text-xl font-extrabold text-[#2D261E]">My Documents</h1>
        </div>
        <div className="flex items-center gap-2">
          <button className="w-10 h-10 rounded-full bg-white border border-[#EBE4D8] flex items-center justify-center text-[#2D261E] hover:bg-[#FAF6F0] transition-colors">
            <Search size={18} />
          </button>
          <button className="w-10 h-10 rounded-full bg-white border border-[#EBE4D8] flex items-center justify-center text-[#2D261E] hover:bg-[#FAF6F0] transition-colors">
            <MoreVertical size={18} />
          </button>
        </div>
      </div>

      {/* Filter Tabs matching Reference UI Screen 7: All, PDF, Word, Excel, More */}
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
      <div className="flex flex-col gap-2">
        {filteredDocs.map((doc) => (
          <div
            key={doc.id}
            onClick={() => {
              setSelectedDocument(doc);
              if (doc.title === 'Blueprint.pdf') {
                setCurrentView('drawing_canvas');
              } else {
                setCurrentView('pdf_studio');
              }
            }}
            className="flex items-center justify-between p-3.5 rounded-2xl bg-white border border-[#EBE4D8] warm-shadow-sm hover:border-[#F5A623] transition-all cursor-pointer group"
          >
            <div className="flex items-center gap-3">
              <FormatBadge format={doc.format} />
              <div>
                <div className="font-bold text-sm text-[#2D261E] group-hover:text-[#F5A623] transition-colors">
                  {doc.title}
                </div>
                <div className="text-xs text-[#6E6559]">
                  {doc.size} • {doc.updatedAt}
                </div>
              </div>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
              }}
              className="p-1.5 text-[#9C9184] hover:text-[#2D261E] rounded-full hover:bg-[#FAF6F0]"
            >
              <MoreVertical size={16} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

