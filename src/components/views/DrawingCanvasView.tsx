import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { PdfViewerCanvas } from '../common/PdfViewerCanvas';
import { AiAssistantModal } from '../common/AiAssistantModal';
import {
  MapPin,
  MessageSquare,
  Send,
  Paperclip,
  GitCompare,
  Upload,
  CheckCircle2,
  X,
} from 'lucide-react';
import type { TaskPin } from '../../types/task';
import { saveBlob } from '../../services/storage';

export const DrawingCanvasView: React.FC = () => {
  const {
    setCurrentView,
    selectedProject,
    selectedSheet,
    setSelectedSheet,
    updateProjectSheet,
    taskPins,
    selectedPin,
    setSelectedPin,
    addTaskPin,
    updateTaskPin,
    addTaskComment,
    isOverlayDiffEnabled,
    setIsOverlayDiffEnabled,
    compareRevisionDocId,
    setCompareRevisionDocId,
    currentUser,
    canCurrentUser,
    taskConfig,
  } = useApp();

  const [aiOpen, setAiOpen] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [createPinCoords, setCreatePinCoords] = useState<{ u: number; v: number; page: number } | null>(null);
  const [newPinTitle, setNewPinTitle] = useState('');
  const [newPinKind, setNewPinKind] = useState<'task' | 'issue'>('issue');
  const [newPinPriority, setNewPinPriority] = useState<TaskPin['priority']>('high');

  const sheets = selectedProject?.sheets || [];
  const activeSheet = selectedSheet || sheets[0];

  if (!activeSheet || !selectedProject) {
    return (
      <div className="min-h-screen bg-[#FAF6F0] flex flex-col items-center justify-center p-6">
        <p className="text-sm font-bold text-[#2D261E] mb-3">No drawing sheet selected.</p>
        <button
          onClick={() => setCurrentView('projects')}
          className="px-4 py-2 bg-[#F5A623] text-[#2D261E] text-xs font-bold rounded-xl"
        >
          Back to Projects
        </button>
      </div>
    );
  }

  const sheetPins = taskPins.filter((p) => p.sheetId === activeSheet.id);

  const handleUploadNewRevision = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const bytes = new Uint8Array(await file.arrayBuffer());
    const nextIdx = activeSheet.revisionIndex + 1;
    const nextLabel = `Rev ${String.fromCharCode(64 + nextIdx)}`;
    const revDocId = `doc-rev-${Date.now()}`;
    await saveBlob(revDocId, bytes);

    const prevDocId = activeSheet.documentId;
    const updated = {
      ...activeSheet,
      documentId: revDocId,
      revision: nextLabel,
      revisionIndex: nextIdx,
      date: new Date().toISOString().slice(0, 10),
      revisions: [
        ...activeSheet.revisions,
        {
          id: `rev-${Date.now()}`,
          revisionIndex: nextIdx,
          revisionLabel: nextLabel,
          documentId: revDocId,
          uploadedBy: currentUser.name,
          uploadedAt: new Date().toISOString().slice(0, 10),
          notes: `Uploaded ${file.name}`,
        },
      ],
    };
    updateProjectSheet(selectedProject.id, updated);
    setCompareRevisionDocId(prevDocId);
    setIsOverlayDiffEnabled(true);
  };

  const handleConfirmPin = () => {
    if (!createPinCoords || !newPinTitle.trim()) return;
    const prefix = newPinKind === 'issue' ? '#ISSUE' : '#TSK';
    const pin: TaskPin = {
      id: `pin-${Date.now()}`,
      kind: newPinKind,
      projectId: selectedProject.id,
      listName: taskConfig.taskLists[0] || 'General Tasks',
      taskNumber: `${prefix}-${Math.floor(100 + Math.random() * 899)}`,
      title: newPinTitle.trim(),
      description: `Anchored on ${activeSheet.sheetNumber} (${activeSheet.revision})`,
      sheetId: activeSheet.id,
      revisionId: activeSheet.revisions[activeSheet.revisions.length - 1]?.id,
      pageNumber: createPinCoords.page,
      coordU: createPinCoords.u,
      coordV: createPinCoords.v,
      status: 'open',
      priority: newPinPriority,
      category: newPinKind === 'issue' ? 'Punch List' : 'Design Modification',
      type: activeSheet.discipline,
      tags: [activeSheet.discipline],
      assignee: { id: currentUser.id, name: currentUser.name, trade: currentUser.trade },
      dueDate: '2026-12-15',
      attachments: [],
      comments: [],
      activityHistory: [
        {
          id: `act-${Date.now()}`,
          actorName: currentUser.name,
          action: `Pinned ${newPinKind} onto ${activeSheet.sheetNumber}`,
          timestamp: 'Just now',
        },
      ],
      linkedDocumentIds: [activeSheet.documentId],
      linkedTaskIds: [],
      commentsCount: 0,
      photosCount: 0,
      createdAt: 'Just now',
      updatedAt: 'Just now',
    };
    addTaskPin(pin);
    setSelectedPin(pin);
    setNewPinTitle('');
    setCreatePinCoords(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#25201A]">
      {/* Engineering Sheet Switcher & Revision Strip */}
      <div className="bg-[#FAF6F0] border-b border-[#EBE4D8] px-3 py-1.5 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-1.5 shrink-0">
          {sheets.map((s) => (
            <button
              key={s.id}
              onClick={() => setSelectedSheet(s)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                s.id === activeSheet.id
                  ? 'bg-[#2D261E] text-white'
                  : 'bg-white border border-[#EBE4D8] text-[#6E6559]'
              }`}
            >
              {s.sheetNumber} ({s.revision})
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Revision Comparison Picker */}
          {activeSheet.revisions.length > 1 && (
            <button
              onClick={() => {
                const prior = activeSheet.revisions[activeSheet.revisions.length - 2];
                setCompareRevisionDocId(prior?.documentId || null);
                setIsOverlayDiffEnabled(!isOverlayDiffEnabled);
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 border ${
                isOverlayDiffEnabled
                  ? 'bg-[#E53935] text-white border-[#B71C1C]'
                  : 'bg-white border-[#EBE4D8] text-[#2D261E]'
              }`}
            >
              <GitCompare size={13} />
              <span>{isOverlayDiffEnabled ? 'Diff Active' : 'Compare Revisions'}</span>
            </button>
          )}

          {/* Upload New Revision */}
          {canCurrentUser('drawing.upload') && (
            <label className="px-2.5 py-1 rounded-lg bg-[#FEF6E8] border border-[#F5A623]/40 text-[#D98200] text-[11px] font-bold flex items-center gap-1 cursor-pointer">
              <Upload size={13} />
              <span>New Rev</span>
              <input type="file" accept="application/pdf" className="hidden" onChange={handleUploadNewRevision} />
            </label>
          )}

          {/* Linked Drawing Hyperlink Quick Jump */}
          {activeSheet.hyperlinks && activeSheet.hyperlinks.length > 0 && (
            <button
              onClick={() => {
                const target = sheets.find((s) => s.id === activeSheet.hyperlinks![0].targetSheetId);
                if (target) setSelectedSheet(target);
              }}
              className="px-2.5 py-1 rounded-lg bg-[#E3F2FD] text-[#1E88E5] text-[11px] font-bold"
            >
              Jump: {activeSheet.hyperlinks[0].label}
            </button>
          )}
        </div>
      </div>

      {/* Main Collaborative PDF Canvas */}
      <div className="flex-1 relative">
        <PdfViewerCanvas
          documentId={activeSheet.documentId}
          title={`${activeSheet.sheetNumber} — ${activeSheet.title} (${activeSheet.revision})`}
          isBlueprintMode={true}
          sheetId={activeSheet.id}
          revisionId={activeSheet.revisions[activeSheet.revisions.length - 1]?.id}
          compareDocId={compareRevisionDocId}
          pins={sheetPins}
          onSelectPin={(p) => setSelectedPin(p)}
          onDropPin={(u, v, page) => setCreatePinCoords({ u, v, page })}
          onBack={() => setCurrentView('projects')}
          initialEditMode={true}
          onOpenAiAssist={() => setAiOpen(true)}
        />
      </div>

      {/* Create Pin Modal */}
      {createPinCoords && (
        <div className="fixed inset-0 z-50 bg-[#2D261E]/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[#EBE4D8] warm-shadow-lg w-full max-w-sm p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-[#2D261E] flex items-center gap-1.5">
                <MapPin size={16} className="text-[#F5A623]" /> Drop Location Pin
              </h3>
              <button onClick={() => setCreatePinCoords(null)} className="text-[#9C9184]">
                <X size={16} />
              </button>
            </div>
            <div className="flex gap-2">
              {(['issue', 'task'] as const).map((k) => (
                <button
                  key={k}
                  onClick={() => setNewPinKind(k)}
                  className={`flex-1 py-1.5 rounded-xl text-xs font-bold capitalize ${
                    newPinKind === k ? 'bg-[#F5A623] text-[#2D261E]' : 'bg-[#FAF6F0] text-[#6E6559]'
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={newPinTitle}
              onChange={(e) => setNewPinTitle(e.target.value)}
              placeholder="Title (e.g. Relocate Sprinkler Head)"
              className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs font-semibold"
            />
            <select
              value={newPinPriority}
              onChange={(e) => setNewPinPriority(e.target.value as TaskPin['priority'])}
              className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs font-semibold"
            >
              <option value="low">Low Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="high">High Priority</option>
              <option value="critical">Critical / Safety</option>
            </select>
            <button
              onClick={handleConfirmPin}
              className="w-full py-2.5 bg-[#F5A623] text-[#2D261E] text-xs font-extrabold rounded-xl"
            >
              Save Pin on {activeSheet.sheetNumber}
            </button>
          </div>
        </div>
      )}

      {/* Selected Pin Discussion & Attachments Inspector */}
      {selectedPin && (
        <div className="fixed right-3 bottom-16 z-40 w-80 max-w-[92vw] bg-white rounded-3xl border border-[#EBE4D8] warm-shadow-lg p-4 flex flex-col gap-3 max-h-[68vh]">
          <div className="flex items-center justify-between">
            <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-[#FEF6E8] text-[#D98200] border border-[#F5A623]/30">
              {selectedPin.taskNumber} • {selectedPin.kind.toUpperCase()}
            </span>
            <button onClick={() => setSelectedPin(null)} className="text-xs text-[#9C9184]">
              ✕
            </button>
          </div>

          <div>
            <h4 className="font-extrabold text-sm text-[#2D261E]">{selectedPin.title}</h4>
            <p className="text-xs text-[#6E6559] mt-0.5">{selectedPin.description}</p>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedPin.status}
              onChange={(e) => updateTaskPin(selectedPin.id, { status: e.target.value })}
              className="flex-1 px-2.5 py-1.5 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs font-bold"
            >
              {taskConfig.statuses.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.label}
                </option>
              ))}
            </select>
            <label className="px-2.5 py-1.5 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer">
              <Paperclip size={12} /> Photo
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const r = new FileReader();
                  r.onload = () => {
                    if (typeof r.result === 'string') {
                      updateTaskPin(selectedPin.id, {
                        photosCount: selectedPin.photosCount + 1,
                        attachments: [
                          ...selectedPin.attachments,
                          {
                            id: `att-${Date.now()}`,
                            name: file.name,
                            mimeType: file.type,
                            size: `${Math.round(file.size / 1024)} KB`,
                            dataUrl: r.result,
                            isPhoto: true,
                            createdAt: 'Just now',
                          },
                        ],
                      });
                    }
                  };
                  r.readAsDataURL(file);
                }}
              />
            </label>
          </div>

          {selectedPin.attachments.length > 0 && (
            <div className="flex gap-2 overflow-x-auto">
              {selectedPin.attachments.map((att) => (
                <img
                  key={att.id}
                  src={att.dataUrl}
                  alt={att.name}
                  className="w-16 h-16 rounded-xl object-cover border border-[#EBE4D8]"
                />
              ))}
            </div>
          )}

          {/* Threaded Comments */}
          <div className="flex-1 overflow-y-auto space-y-2 border-t border-[#F3EDE4] pt-2">
            {selectedPin.comments.length === 0 ? (
              <p className="text-[11px] text-[#9C9184]">No comments yet. Use @name to mention teammates.</p>
            ) : (
              selectedPin.comments.map((c) => (
                <div key={c.id} className="p-2 bg-[#FAF6F0] rounded-xl text-xs">
                  <div className="font-bold text-[#2D261E]">{c.authorName}</div>
                  <div className="text-[#6E6559]">{c.body}</div>
                </div>
              ))
            )}
          </div>

          {canCurrentUser('comment.post') && (
            <div className="flex gap-1.5">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Reply or @mention..."
                className="flex-1 px-3 py-1.5 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs"
              />
              <button
                onClick={() => {
                  if (!commentText.trim()) return;
                  const mentions = Array.from(commentText.matchAll(/@([A-Za-z]+(?:\s[A-Za-z]+)?)/g)).map(
                    (m) => m[1]
                  );
                  addTaskComment(selectedPin.id, {
                    authorId: currentUser.id,
                    authorName: currentUser.name,
                    body: commentText.trim(),
                    mentions,
                  });
                  setCommentText('');
                }}
                className="p-2 bg-[#F5A623] text-[#2D261E] rounded-xl"
              >
                <Send size={14} />
              </button>
            </div>
          )}
        </div>
      )}

      <AiAssistantModal
        isOpen={aiOpen}
        onClose={() => setAiOpen(false)}
        documentId={activeSheet.documentId}
      />
    </div>
  );
};
