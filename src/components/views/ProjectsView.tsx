import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  FolderKanban,
  ArrowRight,
  Upload,
  Plus,
  Compass,
  Archive,
  RotateCcw,
  Search,
  FileCheck2,
  Download,
  X,
} from 'lucide-react';
import type { Discipline, DrawingSheet, ReviewSet, ReviewStatus } from '../../types/project';
import {
  createSampleBlueprintPdf,
  extractPagesFromPdf,
  extractPdfTextPerPage,
  generateReviewCertificatePdf,
  loadPdfJsDocument,
} from '../../services/pdfEngine';
import { parseBlueprintTitleBlock } from '../../services/ocrEngine';
import { getBlob, saveAndExportFile, saveBlob } from '../../services/storage';

export const ProjectsView: React.FC = () => {
  const {
    projects,
    selectedProject,
    setSelectedProject,
    setSelectedSheet,
    setCurrentView,
    addProject,
    archiveProject,
    addSheetToProject,
    addReviewSet,
    updateReviewSet,
    workspaces,
    selectedWorkspaceId,
    currentUser,
    canCurrentUser,
    taskPins,
    savedSignatures,
    taskConfig,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sheetSearch, setSheetSearch] = useState('');
  const [disciplineFilter, setDisciplineFilter] = useState<string>('All');
  const [createOpen, setCreateOpen] = useState(false);
  const [newProjName, setNewProjName] = useState('');
  const [newProjCode, setNewProjCode] = useState('PRJ-2026-NEW');
  const [newProjDesc, setNewProjDesc] = useState('');
  const [packageStatus, setPackageStatus] = useState<string | null>(null);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [newReviewName, setNewReviewName] = useState('100% Design Development Review');

  const visibleProjects = projects.filter((p) => {
    const matchSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.code.toLowerCase().includes(searchQuery.toLowerCase());
    const matchStatus =
      statusFilter === 'all'
        ? p.status !== 'Archived'
        : p.status.toLowerCase() === statusFilter.toLowerCase();
    return matchSearch && matchStatus;
  });

  const activeProject = selectedProject || visibleProjects[0] || projects[0];

  const filteredSheets = (activeProject?.sheets || []).filter((s) => {
    const matchText =
      s.sheetNumber.toLowerCase().includes(sheetSearch.toLowerCase()) ||
      s.title.toLowerCase().includes(sheetSearch.toLowerCase()) ||
      s.tags.some((t) => t.toLowerCase().includes(sheetSearch.toLowerCase()));
    const matchDisc = disciplineFilter === 'All' || s.discipline === disciplineFilter;
    return matchText && matchDisc;
  });

  const handleUploadDrawingPackage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeProject) return;
    setPackageStatus(`Ingesting ${file.name}...`);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const pdf = await loadPdfJsDocument(bytes);
      const total = pdf.numPages;
      await pdf.destroy();
      const pagesText = await extractPdfTextPerPage(bytes).catch(() => []);

      for (let i = 1; i <= Math.min(total, 20); i++) {
        const singleBytes = await extractPagesFromPdf(bytes, [i]);
        const docId = `doc-sheet-${Date.now()}-${i}`;
        await saveBlob(docId, singleBytes);
        const parsed = parseBlueprintTitleBlock(pagesText[i - 1] || '');
        const sheetNum = parsed.sheetNumber || `A-${100 + activeProject.sheets.length + i}`;
        const sheetTitle = parsed.title || `${file.name.replace(/\.pdf$/i, '')} Sheet ${i}`;
        const disc: Discipline = sheetNum.startsWith('S')
          ? 'Structural'
          : sheetNum.startsWith('M')
          ? 'MEP'
          : sheetNum.startsWith('E')
          ? 'Electrical'
          : 'Architectural';

        const newSheet: DrawingSheet = {
          id: `sheet-${Date.now()}-${i}`,
          projectId: activeProject.id,
          documentId: docId,
          sheetNumber: sheetNum,
          title: sheetTitle,
          discipline: disc,
          tags: [disc, 'Package'],
          revision: parsed.revision || 'Rev A',
          revisionIndex: 1,
          revisions: [
            {
              id: `rev-${Date.now()}-${i}`,
              revisionIndex: 1,
              revisionLabel: parsed.revision || 'Rev A',
              documentId: docId,
              uploadedBy: currentUser.name,
              uploadedAt: new Date().toISOString().slice(0, 10),
            },
          ],
          assignedReviewerIds: [currentUser.id],
          reviewStatus: 'Needs Review',
          date: new Date().toISOString().slice(0, 10),
          scale: parsed.scale || '1/4" = 1\'-0"',
        };
        addSheetToProject(activeProject.id, newSheet);
      }
      setPackageStatus(`Split & indexed ${Math.min(total, 20)} sheet(s) from ${file.name}.`);
    } catch (err) {
      setPackageStatus(`Package ingest failed: ${(err as Error).message}`);
    }
  };

  const handleCreateBlankSheet = async () => {
    if (!activeProject) return;
    const sheetNum = `A-${101 + activeProject.sheets.length}`;
    const bytes = await createSampleBlueprintPdf(sheetNum, 'New Blank Engineering Sheet', 'Rev A', '1/4" = 1\'-0"');
    const docId = `doc-blank-${Date.now()}`;
    await saveBlob(docId, bytes);
    const sheet: DrawingSheet = {
      id: `sheet-${Date.now()}`,
      projectId: activeProject.id,
      documentId: docId,
      sheetNumber: sheetNum,
      title: 'New Blank Engineering Sheet',
      discipline: 'Architectural',
      tags: ['Draft'],
      revision: 'Rev A',
      revisionIndex: 1,
      revisions: [
        {
          id: `rev-${Date.now()}`,
          revisionIndex: 1,
          revisionLabel: 'Rev A',
          documentId: docId,
          uploadedBy: currentUser.name,
          uploadedAt: new Date().toISOString().slice(0, 10),
        },
      ],
      assignedReviewerIds: [],
      reviewStatus: 'Needs Review',
      date: new Date().toISOString().slice(0, 10),
      scale: '1/4" = 1\'-0"',
    };
    addSheetToProject(activeProject.id, sheet);
    setSelectedSheet(sheet);
    setCurrentView('drawing_canvas');
  };

  const handleExportProjectReport = async () => {
    if (!activeProject) return;
    const rows = [
      ['Project Code', 'Project Name', 'Sheet', 'Title', 'Discipline', 'Revision', 'Review Status'],
      ...activeProject.sheets.map((s) => [
        activeProject.code,
        activeProject.name,
        s.sheetNumber,
        s.title,
        s.discipline,
        s.revision,
        s.reviewStatus,
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    await saveAndExportFile(
      new TextEncoder().encode(csv),
      `${activeProject.code}_Drawing_Register.csv`,
      'text/csv'
    );
  };

  const handleSignOffReview = async (reviewSet: ReviewSet, decision: ReviewStatus) => {
    if (!activeProject) return;
    const updated: ReviewSet = {
      ...reviewSet,
      status: decision,
      approvals: [
        ...reviewSet.approvals,
        {
          id: `app-${Date.now()}`,
          reviewSetId: reviewSet.id,
          sheetId: reviewSet.sheetIds[0] || '',
          revisionLabel: 'Current',
          reviewerId: currentUser.id,
          reviewerName: currentUser.name,
          decision,
          comments: `Signed off as ${decision}`,
          signatureDataUrl: savedSignatures[0],
          signedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
        },
      ],
    };
    updateReviewSet(activeProject.id, updated);
  };

  const handleExportReviewCertificate = async (reviewSet: ReviewSet) => {
    if (!activeProject) return;
    const pdfBytes = await generateReviewCertificatePdf({
      projectName: activeProject.name,
      reviewSetName: reviewSet.name,
      sheetSummaries: activeProject.sheets
        .filter((s) => reviewSet.sheetIds.includes(s.id))
        .map((s) => ({ sheetNumber: s.sheetNumber, title: s.title, revision: s.revision })),
      approvals: reviewSet.approvals,
    });
    await saveAndExportFile(pdfBytes, `${reviewSet.name.replace(/\s+/g, '_')}_Certificate.pdf`, 'application/pdf');
  };

  return (
    <div className="flex flex-col gap-5 p-4 max-w-4xl mx-auto pb-24">
      <div className="flex items-center justify-between pt-2 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#2D261E]">Projects & Drawings</h1>
          <p className="text-xs text-[#6E6559]">
            Engineering packages, revisions, spatial pins & review approvals
          </p>
        </div>
        <div className="flex items-center gap-2">
          {canCurrentUser('project.create') && (
            <button
              onClick={() => setCreateOpen(true)}
              className="px-3.5 py-2 bg-white border border-[#EBE4D8] text-[#2D261E] text-xs font-bold rounded-xl flex items-center gap-1.5"
            >
              <Plus size={14} /> New Project
            </button>
          )}
          <button
            onClick={() => activeProject?.sheets[0] && setCurrentView('drawing_canvas')}
            className="px-3.5 py-2 bg-[#F5A623] hover:bg-[#EAA023] text-[#2D261E] text-xs font-extrabold rounded-xl warm-shadow-sm flex items-center gap-1.5"
          >
            <Compass size={14} /> Open Canvas
          </button>
        </div>
      </div>

      {/* Project Search & Status Filter */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9C9184]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search projects..."
            className="w-full pl-9 pr-3 py-2 bg-white border border-[#EBE4D8] rounded-xl text-xs"
          />
        </div>
        {['all', 'In Review', 'Active', 'Archived'].map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-2 rounded-xl text-xs font-bold capitalize ${
              statusFilter === st
                ? 'bg-[#F5A623] text-[#2D261E]'
                : 'bg-white border border-[#EBE4D8] text-[#6E6559]'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {/* Project Selector Chips */}
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {visibleProjects.map((p) => (
          <button
            key={p.id}
            onClick={() => {
              setSelectedProject(p);
              setSelectedSheet(p.sheets[0] || null);
            }}
            className={`px-3.5 py-2 rounded-2xl text-xs font-bold border shrink-0 transition-all ${
              activeProject?.id === p.id
                ? 'bg-[#2D261E] text-white border-[#2D261E]'
                : 'bg-white border-[#EBE4D8] text-[#2D261E]'
            }`}
          >
            {p.code} • {p.name}
          </button>
        ))}
      </div>

      {activeProject && (
        <div className="p-5 rounded-3xl bg-white border border-[#EBE4D8] warm-shadow-md space-y-5">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#FEF6E8] text-[#D98200] border border-[#F5A623]/30">
                  {activeProject.code}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#E8F5E9] text-[#2E7D32]">
                  {activeProject.status}
                </span>
              </div>
              <h2 className="text-lg font-extrabold text-[#2D261E]">{activeProject.name}</h2>
              <p className="text-xs text-[#6E6559]">{activeProject.description}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleExportProjectReport}
                className="px-3 py-1.5 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-[11px] font-bold flex items-center gap-1"
              >
                <Download size={13} /> Register CSV
              </button>
              {canCurrentUser('project.archive') && (
                <button
                  onClick={() => archiveProject(activeProject.id, activeProject.status === 'Archived')}
                  className="px-3 py-1.5 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-[11px] font-bold flex items-center gap-1"
                >
                  {activeProject.status === 'Archived' ? (
                    <>
                      <RotateCcw size={13} /> Restore
                    </>
                  ) : (
                    <>
                      <Archive size={13} /> Archive
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Activity Dashboard Stats */}
          <div className="grid grid-cols-3 gap-2 p-3 bg-[#FAF6F0] rounded-2xl border border-[#EBE4D8] text-center">
            <div>
              <div className="text-base font-extrabold text-[#2D261E]">{activeProject.sheets.length}</div>
              <div className="text-[10px] font-semibold text-[#6E6559]">Drawing Sheets</div>
            </div>
            <div>
              <div className="text-base font-extrabold text-[#F5A623]">
                {taskPins.filter((t) => t.projectId === activeProject.id && t.status !== 'completed').length}
              </div>
              <div className="text-[10px] font-semibold text-[#6E6559]">Open Pins</div>
            </div>
            <div>
              <div className="text-base font-extrabold text-[#2D261E]">{activeProject.reviewSets.length}</div>
              <div className="text-[10px] font-semibold text-[#6E6559]">Review Sets</div>
            </div>
          </div>

          {/* Drawing Actions */}
          <div className="flex flex-wrap items-center gap-2">
            {canCurrentUser('drawing.upload') && (
              <>
                <label className="px-3.5 py-2 bg-[#F5A623] text-[#2D261E] text-xs font-extrabold rounded-xl flex items-center gap-1.5 cursor-pointer">
                  <Upload size={14} /> Upload Drawing Package (Auto-Split + OCR)
                  <input type="file" accept="application/pdf" className="hidden" onChange={handleUploadDrawingPackage} />
                </label>
                <button
                  onClick={handleCreateBlankSheet}
                  className="px-3.5 py-2 bg-[#FAF6F0] border border-[#EBE4D8] text-[#2D261E] text-xs font-bold rounded-xl"
                >
                  + Blank Sheet
                </button>
              </>
            )}
          </div>

          {packageStatus && (
            <div className="p-2.5 bg-[#FEF6E8] border border-[#F5A623]/40 rounded-xl text-xs font-semibold text-[#2D261E]">
              {packageStatus}
            </div>
          )}

          {/* Drawing Search & Discipline Filter */}
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={sheetSearch}
              onChange={(e) => setSheetSearch(e.target.value)}
              placeholder="Filter sheets by number, title, or tag..."
              className="flex-1 min-w-[180px] px-3 py-1.5 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs"
            />
            <select
              value={disciplineFilter}
              onChange={(e) => setDisciplineFilter(e.target.value)}
              className="px-3 py-1.5 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs font-bold"
            >
              <option value="All">All Disciplines</option>
              <option value="Architectural">Architectural</option>
              <option value="Structural">Structural</option>
              <option value="MEP">MEP</option>
              <option value="Electrical">Electrical</option>
              <option value="Civil">Civil</option>
            </select>
          </div>

          {/* Sheets List */}
          <div className="space-y-2">
            {filteredSheets.map((sheet) => (
              <div
                key={sheet.id}
                onClick={() => {
                  setSelectedProject(activeProject);
                  setSelectedSheet(sheet);
                  setCurrentView('drawing_canvas');
                }}
                className="flex items-center justify-between p-3 rounded-2xl bg-[#FAF6F0]/70 border border-[#EBE4D8] hover:border-[#F5A623] hover:bg-white transition-all cursor-pointer group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#2D261E] text-white flex items-center justify-center text-xs font-extrabold shrink-0">
                    {sheet.sheetNumber}
                  </div>
                  <div>
                    <div className="font-bold text-xs text-[#2D261E] group-hover:text-[#F5A623]">
                      {sheet.title}
                    </div>
                    <div className="text-[10px] text-[#6E6559]">
                      {sheet.discipline} • Scale: {sheet.scale} • {sheet.reviewStatus}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#E3F2FD] text-[#1E88E5]">
                    {sheet.revision}
                  </span>
                  <button
                    onClick={async (e) => {
                      e.stopPropagation();
                      const b = await getBlob(sheet.documentId);
                      if (b) await saveAndExportFile(b, `${sheet.sheetNumber}_${sheet.revision}.pdf`, 'application/pdf');
                    }}
                    className="p-1.5 text-[#6E6559] hover:text-[#2D261E]"
                    title="Export Sheet PDF"
                  >
                    <Download size={14} />
                  </button>
                  <ArrowRight size={14} className="text-[#9C9184]" />
                </div>
              </div>
            ))}
          </div>

          {/* Review & Approval Sets */}
          <div className="pt-3 border-t border-[#F3EDE4] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-[#2D261E] flex items-center gap-1.5">
                <FileCheck2 size={16} className="text-[#F5A623]" />
                Review & Approval Workflows
              </h3>
              {canCurrentUser('review.manage') && (
                <button
                  onClick={() => setReviewModalOpen(true)}
                  className="px-3 py-1 bg-[#FAF6F0] border border-[#EBE4D8] rounded-lg text-[11px] font-bold"
                >
                  + New Review Set
                </button>
              )}
            </div>

            {activeProject.reviewSets.map((rs) => (
              <div key={rs.id} className="p-3.5 rounded-2xl bg-[#FAF6F0] border border-[#EBE4D8] space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-bold text-xs text-[#2D261E]">{rs.name}</div>
                    <div className="text-[10px] text-[#6E6559]">
                      Deadline: {rs.deadline} • Status: <strong>{rs.status}</strong> • Sign-offs: {rs.approvals.length}
                    </div>
                  </div>
                  <button
                    onClick={() => handleExportReviewCertificate(rs)}
                    className="px-2.5 py-1 bg-white border border-[#EBE4D8] rounded-lg text-[10px] font-bold flex items-center gap-1"
                  >
                    <Download size={12} /> Certificate PDF
                  </button>
                </div>

                {canCurrentUser('review.approve') && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {taskConfig.reviewStatuses.map((st) => (
                      <button
                        key={st.id}
                        onClick={() => handleSignOffReview(rs, st.label)}
                        className="px-2.5 py-1 rounded-lg bg-white border border-[#EBE4D8] hover:border-[#F5A623] text-[10px] font-bold"
                      >
                        Mark {st.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Create Project Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-[#2D261E]/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[#EBE4D8] warm-shadow-lg w-full max-w-sm p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-[#2D261E]">Create Engineering Project</h3>
              <button onClick={() => setCreateOpen(false)} className="text-[#9C9184]">
                <X size={18} />
              </button>
            </div>
            <input
              type="text"
              value={newProjCode}
              onChange={(e) => setNewProjCode(e.target.value)}
              placeholder="Project Code"
              className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs font-bold"
            />
            <input
              type="text"
              value={newProjName}
              onChange={(e) => setNewProjName(e.target.value)}
              placeholder="Project Name"
              className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs font-bold"
            />
            <textarea
              rows={2}
              value={newProjDesc}
              onChange={(e) => setNewProjDesc(e.target.value)}
              placeholder="Project description..."
              className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs"
            />
            <button
              onClick={() => {
                if (!newProjName.trim()) return;
                addProject({
                  workspaceId: selectedWorkspaceId || workspaces[0].id,
                  code: newProjCode.trim(),
                  name: newProjName.trim(),
                  description: newProjDesc.trim() || 'New collaborative engineering workspace.',
                  ownerId: currentUser.id,
                  ownerName: currentUser.name,
                  status: 'Active',
                  memberIds: [currentUser.id],
                  currentDiscipline: 'Architectural',
                });
                setNewProjName('');
                setCreateOpen(false);
              }}
              className="w-full py-2.5 bg-[#F5A623] text-[#2D261E] text-xs font-extrabold rounded-xl"
            >
              Create Project
            </button>
          </div>
        </div>
      )}

      {/* New Review Set Modal */}
      {reviewModalOpen && activeProject && (
        <div className="fixed inset-0 z-50 bg-[#2D261E]/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[#EBE4D8] warm-shadow-lg w-full max-w-sm p-5 space-y-3">
            <h3 className="font-extrabold text-sm text-[#2D261E]">Create Review Package</h3>
            <input
              type="text"
              value={newReviewName}
              onChange={(e) => setNewReviewName(e.target.value)}
              className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs font-bold"
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setReviewModalOpen(false)} className="px-3 py-1.5 text-xs font-bold text-[#6E6559]">
                Cancel
              </button>
              <button
                onClick={() => {
                  addReviewSet(activeProject.id, {
                    id: `rset-${Date.now()}`,
                    projectId: activeProject.id,
                    name: newReviewName,
                    deadline: '2026-12-20',
                    status: 'Needs Review',
                    sheetIds: activeProject.sheets.map((s) => s.id),
                    reviewerIds: [currentUser.id],
                    approvals: [],
                    createdBy: currentUser.name,
                    createdAt: new Date().toISOString().slice(0, 10),
                  });
                  setReviewModalOpen(false);
                }}
                className="px-4 py-1.5 bg-[#F5A623] text-[#2D261E] text-xs font-bold rounded-xl"
              >
                Create Review Set
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
