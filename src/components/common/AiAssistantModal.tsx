import React, { useState } from 'react';
import { X, Sparkles, ShieldAlert, FileText, CheckSquare, GitCompare, Languages } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  classifyDocumentText,
  compareDocumentTexts,
  extractTasksFromDocumentText,
  localGrammarAndRewrite,
  localGroundedQA,
  localSummarizeText,
  runExternalAIAssist,
} from '../../services/aiEngine';
import { runOcrOnPdf } from '../../services/ocrEngine';
import { getBlob } from '../../services/storage';

interface AiAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  documentId: string;
}

export const AiAssistantModal: React.FC<AiAssistantModalProps> = ({
  isOpen,
  onClose,
  documentId,
}) => {
  const {
    documents,
    aiSettings,
    setAiSettings,
    addStickyNote,
    addTaskPin,
    selectedProject,
    currentUser,
    updateDocumentBytes,
  } = useApp();

  const [tab, setTab] = useState<'summary' | 'qa' | 'rewrite' | 'tasks' | 'compare' | 'ocr'>('summary');
  const [question, setQuestion] = useState('');
  const [rewriteInput, setRewriteInput] = useState('');
  const [compareDocId, setCompareDocId] = useState<string>('');
  const [output, setOutput] = useState<string>('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const doc = documents.find((d) => d.id === documentId);
  const pagesText = doc?.extractedText || [];

  const handleSummarize = async () => {
    setLoading(true);
    try {
      if (aiSettings.externalConsentGranted && aiSettings.apiKey) {
        const res = await runExternalAIAssist('Summarize this document concisely with page numbers.', pagesText.join('\n'), aiSettings);
        setOutput(res);
      } else {
        const cls = classifyDocumentText(doc?.title || '', pagesText.join(' '));
        const sum = localSummarizeText(pagesText);
        setOutput(`Classification: ${cls.category} (${Math.round(cls.confidence * 100)}%)\nTags: ${cls.tags.join(', ')}\n\nExtractive Summary:\n${sum}`);
      }
    } catch (e) {
      setOutput((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleAsk = async () => {
    if (!question.trim()) return;
    setLoading(true);
    try {
      if (aiSettings.externalConsentGranted && aiSettings.apiKey) {
        const res = await runExternalAIAssist(question, pagesText.join('\n'), aiSettings);
        setOutput(res);
      } else {
        const res = localGroundedQA(question, pagesText);
        setOutput(res.answer);
      }
    } catch (e) {
      setOutput((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleExtractTasks = () => {
    const candidates = extractTasksFromDocumentText(pagesText);
    if (candidates.length === 0) {
      setOutput('No actionable items detected in extracted text.');
      return;
    }
    candidates.forEach((c, idx) => {
      addTaskPin({
        id: `pin-ai-${Date.now()}-${idx}`,
        kind: 'task',
        projectId: selectedProject?.id || 'prj-1',
        listName: 'AI Extracted Tasks',
        taskNumber: `#TSK-${Math.floor(200 + Math.random() * 700)}`,
        title: c.title,
        description: `Extracted from ${doc?.title}`,
        coordU: 0.5,
        coordV: 0.5,
        status: 'open',
        priority: c.priority,
        category: 'Design Modification',
        type: 'Architectural',
        tags: ['AI-Extracted'],
        assignee: { id: currentUser.id, name: currentUser.name },
        dueDate: '2026-12-15',
        attachments: [],
        comments: [],
        activityHistory: [{ id: `act-${Date.now()}`, actorName: 'AI Assistant', action: 'Extracted from document', timestamp: 'Just now' }],
        linkedDocumentIds: [documentId],
        linkedTaskIds: [],
        commentsCount: 0,
        photosCount: 0,
        createdAt: 'Just now',
        updatedAt: 'Just now',
      });
    });
    setOutput(`Extracted and created ${candidates.length} tasks:\n` + candidates.map((c) => `• [${c.priority.toUpperCase()}] ${c.title}`).join('\n'));
  };

  const handleRunOcr = async () => {
    const bytes = await getBlob(documentId);
    if (!bytes) return;
    setLoading(true);
    setOutput('Running Tesseract.js OCR...');
    try {
      const ocrPages = await runOcrOnPdf(bytes, 3, (p, t, pct) => {
        setOutput(`OCR Page ${p}/${t}: ${pct}%`);
      });
      await updateDocumentBytes(documentId, bytes, { extractedText: ocrPages, ocrCompleted: true });
      setOutput(`OCR Complete across ${ocrPages.length} page(s):\n\n` + ocrPages.join('\n---\n'));
    } catch (e) {
      setOutput(`OCR failed: ${(e as Error).message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#2D261E]/45 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl border border-[#EBE4D8] warm-shadow-lg w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden">
        <div className="p-4 border-b border-[#F3EDE4] flex items-center justify-between bg-[#FEF6E8]">
          <div className="flex items-center gap-2">
            <Sparkles size={18} className="text-[#D98200]" />
            <h3 className="font-extrabold text-sm text-[#2D261E]">Warm Paper AI & Smart Productivity</h3>
          </div>
          <button onClick={onClose} className="p-1 text-[#6E6559] hover:text-[#2D261E]">
            <X size={18} />
          </button>
        </div>

        {/* Privacy Consent Gate */}
        <div className="px-4 py-2.5 bg-[#FAF6F0] border-b border-[#EBE4D8] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[11px] text-[#6E6559]">
            <ShieldAlert size={14} className="text-[#1E88E5] shrink-0" />
            <span>
              {aiSettings.externalConsentGranted
                ? 'External AI consent granted (BYOK endpoint).'
                : 'Local privacy mode active. Zero data leaves your device.'}
            </span>
          </div>
          <button
            onClick={() =>
              setAiSettings({
                ...aiSettings,
                externalConsentGranted: !aiSettings.externalConsentGranted,
                consentedAt: !aiSettings.externalConsentGranted ? new Date().toISOString() : undefined,
              })
            }
            className="px-2.5 py-1 rounded-lg bg-white border border-[#EBE4D8] text-[10px] font-bold text-[#2D261E] shrink-0"
          >
            {aiSettings.externalConsentGranted ? 'Revoke External' : 'Grant Consent'}
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="flex gap-1.5 px-4 py-2 border-b border-[#F3EDE4] overflow-x-auto no-scrollbar">
          {[
            { id: 'summary', label: 'Summarize & Classify' },
            { id: 'qa', label: 'Document Q&A' },
            { id: 'tasks', label: 'Extract Tasks' },
            { id: 'rewrite', label: 'Rewrite / Grammar' },
            { id: 'compare', label: 'Compare' },
            { id: 'ocr', label: 'OCR Scan' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold shrink-0 ${
                tab === t.id ? 'bg-[#F5A623] text-[#2D261E]' : 'bg-[#FAF6F0] text-[#6E6559]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="p-4 flex-1 overflow-y-auto space-y-3">
          {tab === 'summary' && (
            <div className="flex gap-2">
              <button
                onClick={handleSummarize}
                disabled={loading}
                className="flex-1 py-2.5 bg-[#F5A623] text-[#2D261E] text-xs font-bold rounded-xl"
              >
                {loading ? 'Processing...' : 'Summarize & Auto-Classify'}
              </button>
              {output && (
                <button
                  onClick={() => {
                    addStickyNote({
                      id: `note-ai-${Date.now()}`,
                      title: `AI Summary: ${doc?.title}`,
                      category: 'Meeting Notes',
                      bullets: output.split('\n').filter(Boolean).slice(0, 4),
                      color: 'yellow',
                      timeAgo: 'Just now',
                      createdAt: new Date().toISOString(),
                    });
                  }}
                  className="px-3 py-2.5 bg-[#2D261E] text-white text-xs font-bold rounded-xl"
                >
                  Save as Note
                </button>
              )}
            </div>
          )}

          {tab === 'qa' && (
            <div className="flex gap-2">
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask a question about this document..."
                className="flex-1 px-3 py-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs"
              />
              <button
                onClick={handleAsk}
                disabled={loading}
                className="px-4 py-2 bg-[#F5A623] text-[#2D261E] text-xs font-bold rounded-xl"
              >
                Ask
              </button>
            </div>
          )}

          {tab === 'tasks' && (
            <button
              onClick={handleExtractTasks}
              className="w-full py-2.5 bg-[#F5A623] text-[#2D261E] text-xs font-bold rounded-xl flex items-center justify-center gap-1.5"
            >
              <CheckSquare size={14} /> Extract Tasks & Add to Project Register
            </button>
          )}

          {tab === 'rewrite' && (
            <div className="space-y-2">
              <textarea
                rows={3}
                value={rewriteInput}
                onChange={(e) => setRewriteInput(e.target.value)}
                placeholder="Paste text to fix grammar, rewrite concisely, or translate (with external AI consent)..."
                className="w-full p-3 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs"
              />
              <div className="flex gap-2 flex-wrap">
                <button
                  onClick={() => setOutput(localGrammarAndRewrite(rewriteInput, 'grammar'))}
                  className="px-3 py-1.5 bg-[#F5A623] text-[#2D261E] text-xs font-bold rounded-xl"
                >
                  Fix Grammar
                </button>
                <button
                  onClick={() => setOutput(localGrammarAndRewrite(rewriteInput, 'formal'))}
                  className="px-3 py-1.5 bg-[#FAF6F0] border border-[#EBE4D8] text-xs font-bold rounded-xl"
                >
                  Formal Tone
                </button>
                <button
                  onClick={() => setOutput(localGrammarAndRewrite(rewriteInput, 'concise'))}
                  className="px-3 py-1.5 bg-[#FAF6F0] border border-[#EBE4D8] text-xs font-bold rounded-xl"
                >
                  Concise
                </button>
                <button
                  onClick={async () => {
                    try {
                      const res = await runExternalAIAssist('Translate to Spanish professionally:', rewriteInput, aiSettings);
                      setOutput(res);
                    } catch (e) {
                      setOutput((e as Error).message);
                    }
                  }}
                  className="px-3 py-1.5 bg-[#E3F2FD] text-[#1E88E5] text-xs font-bold rounded-xl flex items-center gap-1"
                >
                  <Languages size={12} /> Translate (ES)
                </button>
              </div>
            </div>
          )}

          {tab === 'compare' && (
            <div className="space-y-2">
              <select
                value={compareDocId}
                onChange={(e) => setCompareDocId(e.target.value)}
                className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs font-semibold"
              >
                <option value="">Select second document to compare...</option>
                {documents
                  .filter((d) => d.id !== documentId)
                  .map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title}
                    </option>
                  ))}
              </select>
              <button
                onClick={() => {
                  const other = documents.find((d) => d.id === compareDocId);
                  if (!other) return;
                  const diff = compareDocumentTexts(
                    pagesText.join('\n'),
                    (other.extractedText || []).join('\n')
                  );
                  setOutput(
                    diff
                      .map((d) => `${d.type === 'added' ? '+ ' : d.type === 'removed' ? '- ' : '  '}${d.text}`)
                      .join('\n') || 'No text differences detected.'
                  );
                }}
                className="w-full py-2 bg-[#F5A623] text-[#2D261E] text-xs font-bold rounded-xl flex items-center justify-center gap-1.5"
              >
                <GitCompare size={14} /> Run Text Comparison
              </button>
            </div>
          )}

          {tab === 'ocr' && (
            <button
              onClick={handleRunOcr}
              disabled={loading}
              className="w-full py-2.5 bg-[#F5A623] text-[#2D261E] text-xs font-bold rounded-xl flex items-center justify-center gap-1.5"
            >
              <FileText size={14} /> Run Offline Tesseract OCR on PDF
            </button>
          )}

          {output && (
            <pre className="p-3.5 bg-[#FAF6F0] border border-[#EBE4D8] rounded-2xl text-xs text-[#2D261E] whitespace-pre-wrap font-sans leading-relaxed">
              {output}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
};
