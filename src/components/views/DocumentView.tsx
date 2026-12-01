import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { PdfViewerCanvas } from '../common/PdfViewerCanvas';
import { AiAssistantModal } from '../common/AiAssistantModal';

interface DocumentViewProps {
  editModeInitial?: boolean;
}

export const DocumentView: React.FC<DocumentViewProps> = ({ editModeInitial = false }) => {
  const { setCurrentView, selectedDocument, documents } = useApp();
  const [aiOpen, setAiOpen] = useState(false);

  const activeDoc = selectedDocument || documents.find((d) => d.format === 'pdf') || documents[0];

  if (!activeDoc) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-[#FAF6F0]">
        <p className="text-sm font-bold text-[#2D261E] mb-3">No document selected.</p>
        <button
          onClick={() => setCurrentView('documents')}
          className="px-4 py-2 bg-[#F5A623] text-[#2D261E] rounded-xl text-xs font-bold"
        >
          Browse My Documents
        </button>
      </div>
    );
  }

  return (
    <>
      <PdfViewerCanvas
        documentId={activeDoc.id}
        title={activeDoc.title}
        initialEditMode={editModeInitial}
        onBack={() => setCurrentView('home')}
        onOpenAiAssist={() => setAiOpen(true)}
      />
      <AiAssistantModal
        isOpen={aiOpen}
        onClose={() => setAiOpen(false)}
        documentId={activeDoc.id}
      />
    </>
  );
};
