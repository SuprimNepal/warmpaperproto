import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Search,
  Plus,
  Download,
  Settings2,
  MapPin,
  MessageSquare,
  X,
} from 'lucide-react';
import type { TaskPin, TaskPriority } from '../../types/task';
import { saveAndExportFile } from '../../services/storage';

export const TasksView: React.FC = () => {
  const {
    taskPins,
    addTaskPin,
    updateTaskPin,
    setSelectedPin,
    setSelectedSheet,
    setCurrentView,
    selectedProject,
    projects,
    taskConfig,
    setTaskConfig,
    teamMembers,
    currentUser,
    canCurrentUser,
  } = useApp();

  const [kindTab, setKindTab] = useState<'all' | 'task' | 'issue'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'due' | 'priority' | 'number'>('number');
  const [createOpen, setCreateOpen] = useState(false);
  const [adminConfigOpen, setAdminConfigOpen] = useState(false);

  // Create form
  const [newTitle, setNewTitle] = useState('');
  const [newKind, setNewKind] = useState<'task' | 'issue'>('task');
  const [newCategory, setNewCategory] = useState(taskConfig.categories[0]);
  const [newPriority, setNewPriority] = useState<TaskPriority>('medium');
  const [newAssigneeId, setNewAssigneeId] = useState(teamMembers[0]?.id || 'usr-1');
  const [newDue, setNewDue] = useState('2026-12-15');
  const [newListName, setNewListName] = useState(taskConfig.taskLists[0]);
  const [newStatusName, setNewStatusName] = useState('');

  const priorityRank: Record<TaskPriority, number> = { critical: 4, high: 3, medium: 2, low: 1 };

  const filtered = taskPins
    .filter((t) => {
      if (kindTab !== 'all' && t.kind !== kindTab) return false;
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (
        searchQuery &&
        !`${t.taskNumber} ${t.title} ${t.category} ${t.assignee.name}`
          .toLowerCase()
          .includes(searchQuery.toLowerCase())
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'priority') return priorityRank[b.priority] - priorityRank[a.priority];
      if (sortBy === 'due') return a.dueDate.localeCompare(b.dueDate);
      return b.taskNumber.localeCompare(a.taskNumber);
    });

  const handleExportRegister = async () => {
    const rows = [
      ['ID', 'Kind', 'Title', 'List', 'Category', 'Status', 'Priority', 'Assignee', 'Due Date'],
      ...filtered.map((t) => [
        t.taskNumber,
        t.kind,
        t.title,
        t.listName,
        t.category,
        t.status,
        t.priority,
        t.assignee.name,
        t.dueDate,
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    await saveAndExportFile(new TextEncoder().encode(csv), 'WarmPaper_Tasks_Issues.csv', 'text/csv');
  };

  return (
    <div className="flex flex-col gap-5 p-4 max-w-4xl mx-auto pb-24">
      <div className="flex items-center justify-between pt-2 flex-wrap gap-2">
        <div>
          <h1 className="text-2xl font-extrabold text-[#2D261E]">Tasks & Issues</h1>
          <p className="text-xs text-[#6E6559]">
            Centralized blueprint pin register, templates & issue tracking
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setAdminConfigOpen(true)}
            className="px-3 py-2 bg-white border border-[#EBE4D8] rounded-xl text-xs font-bold flex items-center gap-1"
          >
            <Settings2 size={14} /> Customize
          </button>
          <button
            onClick={handleExportRegister}
            className="px-3 py-2 bg-white border border-[#EBE4D8] rounded-xl text-xs font-bold flex items-center gap-1"
          >
            <Download size={14} /> Export CSV
          </button>
          {canCurrentUser('task.create') && (
            <button
              onClick={() => setCreateOpen(true)}
              className="px-3.5 py-2 bg-[#F5A623] text-[#2D261E] text-xs font-extrabold rounded-xl flex items-center gap-1"
            >
              <Plus size={14} /> New Item
            </button>
          )}
        </div>
      </div>

      {/* Separate Tasks vs Issues Tabs */}
      <div className="flex items-center gap-2">
        {[
          { id: 'all', label: `All (${taskPins.length})` },
          { id: 'task', label: `Tasks (${taskPins.filter((t) => t.kind === 'task').length})` },
          { id: 'issue', label: `Issues (${taskPins.filter((t) => t.kind === 'issue').length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setKindTab(tab.id as typeof kindTab)}
            className={`px-4 py-2 rounded-full text-xs font-bold ${
              kindTab === tab.id
                ? 'bg-[#2D261E] text-white'
                : 'bg-white border border-[#EBE4D8] text-[#6E6559]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Filters & Sort */}
      <div className="grid sm:grid-cols-4 gap-2">
        <div className="relative sm:col-span-2">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9C9184]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search ID, title, assignee..."
            className="w-full pl-9 pr-3 py-2 bg-white border border-[#EBE4D8] rounded-xl text-xs"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 bg-white border border-[#EBE4D8] rounded-xl text-xs font-semibold"
        >
          <option value="all">All Statuses</option>
          {taskConfig.statuses.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          className="px-3 py-2 bg-white border border-[#EBE4D8] rounded-xl text-xs font-semibold"
        >
          <option value="number">Sort: ID</option>
          <option value="priority">Sort: Priority</option>
          <option value="due">Sort: Due Date</option>
        </select>
      </div>

      {/* Task & Issue Cards */}
      <div className="space-y-2.5">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="p-4 rounded-2xl bg-white border border-[#EBE4D8] warm-shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-[#FEF6E8] text-[#D98200] border border-[#F5A623]/30">
                  {item.taskNumber}
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#FAF6F0] text-[#6E6559] uppercase">
                  {item.kind} • {item.category}
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                    item.priority === 'critical'
                      ? 'bg-[#FDE8E8] text-[#D32F2F]'
                      : item.priority === 'high'
                      ? 'bg-[#FFF3E0] text-[#FB8C00]'
                      : 'bg-[#E3F2FD] text-[#1E88E5]'
                  }`}
                >
                  {item.priority}
                </span>
              </div>
              <div className="font-bold text-sm text-[#2D261E]">{item.title}</div>
              <div className="text-xs text-[#6E6559]">
                Assignee: <strong>{item.assignee.name}</strong> • Due: {item.dueDate} • List: {item.listName}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <select
                value={item.status}
                disabled={!canCurrentUser('task.edit')}
                onChange={(e) => updateTaskPin(item.id, { status: e.target.value })}
                className="px-2.5 py-1.5 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs font-bold"
              >
                {taskConfig.statuses.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.label}
                  </option>
                ))}
              </select>

              {item.sheetId && (
                <button
                  onClick={() => {
                    const proj = projects.find((p) => p.id === item.projectId) || selectedProject;
                    const sheet = proj?.sheets.find((s) => s.id === item.sheetId);
                    if (sheet) setSelectedSheet(sheet);
                    setSelectedPin(item);
                    setCurrentView('drawing_canvas');
                  }}
                  className="px-3 py-1.5 bg-[#F5A623] text-[#2D261E] text-xs font-bold rounded-xl flex items-center gap-1"
                >
                  <MapPin size={13} /> Locate Pin
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Create Task / Issue Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-[#2D261E]/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[#EBE4D8] warm-shadow-lg w-full max-w-md p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-[#2D261E]">Create Task or Issue</h3>
              <button onClick={() => setCreateOpen(false)} className="text-[#9C9184]">
                <X size={18} />
              </button>
            </div>
            <div className="flex gap-2">
              {(['task', 'issue'] as const).map((k) => (
                <button
                  key={k}
                  onClick={() => setNewKind(k)}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold capitalize ${
                    newKind === k ? 'bg-[#F5A623] text-[#2D261E]' : 'bg-[#FAF6F0] text-[#6E6559]'
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Title..."
              className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs font-semibold"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="px-3 py-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs font-semibold"
              >
                {taskConfig.categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as TaskPriority)}
                className="px-3 py-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs font-semibold"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newAssigneeId}
                onChange={(e) => setNewAssigneeId(e.target.value)}
                className="px-3 py-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs font-semibold"
              >
                {teamMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={newDue}
                onChange={(e) => setNewDue(e.target.value)}
                className="px-3 py-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs font-semibold"
              />
            </div>
            <button
              onClick={() => {
                if (!newTitle.trim()) return;
                const assignee = teamMembers.find((m) => m.id === newAssigneeId) || currentUser;
                const pin: TaskPin = {
                  id: `pin-${Date.now()}`,
                  kind: newKind,
                  projectId: selectedProject?.id || 'prj-1',
                  listName: newListName,
                  taskNumber: `${newKind === 'issue' ? '#ISSUE' : '#TSK'}-${Math.floor(200 + Math.random() * 799)}`,
                  title: newTitle.trim(),
                  description: 'Created from centralized register.',
                  sheetId: selectedProject?.sheets[0]?.id,
                  pageNumber: 1,
                  coordU: 0.5,
                  coordV: 0.5,
                  status: 'open',
                  priority: newPriority,
                  category: newCategory,
                  type: 'Architectural',
                  tags: [newCategory],
                  assignee: { id: assignee.id, name: assignee.name, trade: assignee.trade },
                  dueDate: newDue,
                  attachments: [],
                  comments: [],
                  activityHistory: [{ id: `act-${Date.now()}`, actorName: currentUser.name, action: 'Created', timestamp: 'Just now' }],
                  linkedDocumentIds: [],
                  linkedTaskIds: [],
                  commentsCount: 0,
                  photosCount: 0,
                  createdAt: 'Just now',
                  updatedAt: 'Just now',
                };
                addTaskPin(pin);
                setNewTitle('');
                setCreateOpen(false);
              }}
              className="w-full py-2.5 bg-[#F5A623] text-[#2D261E] text-xs font-extrabold rounded-xl"
            >
              Create {newKind === 'issue' ? 'Issue' : 'Task'}
            </button>
          </div>
        </div>
      )}

      {/* Admin Custom Configuration Modal */}
      {adminConfigOpen && (
        <div className="fixed inset-0 z-50 bg-[#2D261E]/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[#EBE4D8] warm-shadow-lg w-full max-w-md p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-[#2D261E]">Admin Task & Workflow Config</h3>
              <button onClick={() => setAdminConfigOpen(false)} className="text-[#9C9184]">
                <X size={18} />
              </button>
            </div>
            <div className="text-xs font-bold text-[#6E6559]">
              Custom Lists: {taskConfig.taskLists.join(', ')}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newStatusName}
                onChange={(e) => setNewStatusName(e.target.value)}
                placeholder="Add custom status (e.g. Awaiting RFI)..."
                className="flex-1 px-3 py-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs"
              />
              <button
                onClick={() => {
                  if (!newStatusName.trim()) return;
                  setTaskConfig({
                    ...taskConfig,
                    statuses: [
                      ...taskConfig.statuses,
                      { id: newStatusName.toLowerCase().replace(/\s+/g, '_'), label: newStatusName.trim(), color: '#8E24AA' },
                    ],
                  });
                  setNewStatusName('');
                }}
                className="px-3 py-2 bg-[#F5A623] text-[#2D261E] text-xs font-bold rounded-xl"
              >
                Add
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
