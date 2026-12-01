import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Search, Plus, Trash2 } from 'lucide-react';
import type { StickyNote } from '../../types/note';

export const NotesView: React.FC = () => {
  const { stickyNotes, addStickyNote, deleteStickyNote } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newBullet, setNewBullet] = useState('');
  const [newColor, setNewColor] = useState<'yellow' | 'lavender' | 'green' | 'peach'>('yellow');

  const filteredNotes = stickyNotes.filter(
    (n) =>
      n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.bullets.some((b) => b.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const getNoteCardStyle = (color: 'yellow' | 'lavender' | 'green' | 'peach') => {
    switch (color) {
      case 'yellow':
        return 'bg-[#FEF9E7] border-[#F9E79F] text-[#7D6608]';
      case 'lavender':
        return 'bg-[#F3EBF6] border-[#E1BEE7] text-[#4A235A]';
      case 'green':
        return 'bg-[#EBF5ED] border-[#C8E6C9] text-[#1B5E20]';
      case 'peach':
      default:
        return 'bg-[#FDF0EB] border-[#FFCCBC] text-[#7E2A0C]';
    }
  };

  const handleCreateNote = () => {
    if (!newTitle.trim()) return;
    const note: StickyNote = {
      id: `note-${Date.now()}`,
      title: newTitle,
      category: 'Project ideas',
      bullets: newBullet.trim() ? [newBullet] : ['New idea item'],
      color: newColor,
      timeAgo: 'Just now',
      createdAt: new Date().toISOString(),
    };
    addStickyNote(note);
    setNewTitle('');
    setNewBullet('');
    setIsModalOpen(false);
  };

  return (
    <div className="flex flex-col gap-5 p-4 max-w-2xl mx-auto pb-24 relative min-h-screen">
      {/* Header matching Reference UI Screen 8 */}
      <div className="pt-2">
        <h1 className="text-2xl font-extrabold text-[#2D261E]">Notes</h1>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9C9184]" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search notes..."
          className="w-full pl-11 pr-4 py-3 bg-white border border-[#EBE4D8] rounded-2xl text-sm placeholder-[#9C9184] text-[#2D261E] focus:outline-none focus:border-[#F5A623] warm-shadow-sm transition-all"
        />
      </div>

      {/* Sticky Notes Grid matching Reference UI Screen 8 */}
      <div className="grid grid-cols-2 gap-3.5">
        {filteredNotes.map((note) => (
          <div
            key={note.id}
            className={`p-4 rounded-3xl border warm-shadow-sm flex flex-col justify-between min-h-[140px] transition-transform hover:scale-[1.02] cursor-pointer ${getNoteCardStyle(
              note.color
            )}`}
          >
            <div>
              <div className="flex items-start justify-between gap-2 mb-2">
                <h3 className="font-extrabold text-sm text-[#2D261E]">{note.title}</h3>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteStickyNote(note.id);
                  }}
                  title="Delete Note"
                  className="p-1 text-[#6E6559] hover:text-[#E53935] rounded-lg"
                >
                  <Trash2 size={13} />
                </button>
              </div>
              <ul className="text-xs space-y-1 font-medium text-[#2D261E]/80">
                {note.bullets.map((b, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <span className="text-[10px] leading-tight">•</span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="text-[10px] font-semibold text-[#6E6559] mt-3">
              {note.timeAgo}
            </div>
          </div>
        ))}
      </div>

      {/* Floating Action Button (+) matching Reference UI Screen 8 */}
      <button
        onClick={() => setIsModalOpen(true)}
        className="fixed bottom-20 right-6 w-14 h-14 rounded-full bg-[#F5A623] hover:bg-[#EAA023] active:bg-[#D98200] text-[#2D261E] flex items-center justify-center warm-shadow-lg transition-transform hover:scale-110 active:scale-95 z-40 cursor-pointer"
      >
        <Plus size={28} className="stroke-[2.5]" />
      </button>

      {/* New Note Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-[#2D261E]/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-sm bg-white rounded-3xl p-5 border border-[#EBE4D8] warm-shadow-lg flex flex-col gap-4">
            <h3 className="text-lg font-extrabold text-[#2D261E]">Create Sticky Note</h3>
            <input
              type="text"
              placeholder="Note Title (e.g. Project Ideas)"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#FAF6F0] rounded-xl border border-[#EBE4D8] text-xs font-semibold text-[#2D261E] focus:outline-none focus:border-[#F5A623]"
            />
            <textarea
              placeholder="Note details or bullet point..."
              value={newBullet}
              onChange={(e) => setNewBullet(e.target.value)}
              rows={3}
              className="w-full px-3.5 py-2.5 bg-[#FAF6F0] rounded-xl border border-[#EBE4D8] text-xs font-medium text-[#2D261E] focus:outline-none focus:border-[#F5A623] resize-none"
            />
            <div className="flex items-center gap-2">
              {(['yellow', 'lavender', 'green', 'peach'] as const).map((c) => (
                <button
                  key={c}
                  onClick={() => setNewColor(c)}
                  className={`w-7 h-7 rounded-full border border-black/10 ${
                    c === 'yellow'
                      ? 'bg-[#FEF9E7]'
                      : c === 'lavender'
                      ? 'bg-[#F3EBF6]'
                      : c === 'green'
                      ? 'bg-[#EBF5ED]'
                      : 'bg-[#FDF0EB]'
                  } ${newColor === c ? 'ring-2 ring-[#F5A623]' : ''}`}
                />
              ))}
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 text-xs font-bold text-[#6E6559] hover:bg-[#FAF6F0] rounded-xl"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateNote}
                className="px-5 py-2 bg-[#F5A623] text-[#2D261E] text-xs font-bold rounded-xl warm-shadow-sm"
              >
                Save Note
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

