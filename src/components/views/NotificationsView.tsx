import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Bell, CheckCheck, AtSign, FileCheck2, MapPin, RefreshCw } from 'lucide-react';

export const NotificationsView: React.FC = () => {
  const {
    notifications,
    markAllNotificationsRead,
    setCurrentView,
    projects,
    setSelectedProject,
    setSelectedSheet,
    taskPins,
    setSelectedPin,
  } = useApp();

  const [filter, setFilter] = useState<string>('all');

  const filtered = notifications.filter((n) => filter === 'all' || n.category === filter);

  const getIcon = (cat: string) => {
    if (cat === 'mention') return <AtSign size={16} className="text-[#1E88E5]" />;
    if (cat === 'review') return <FileCheck2 size={16} className="text-[#43A047]" />;
    if (cat === 'task') return <MapPin size={16} className="text-[#F5A623]" />;
    if (cat === 'sync') return <RefreshCw size={16} className="text-[#8E24AA]" />;
    return <Bell size={16} className="text-[#6E6559]" />;
  };

  return (
    <div className="flex flex-col gap-5 p-4 max-w-3xl mx-auto pb-24">
      <div className="pt-2 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-[#2D261E]">Notifications</h1>
          <p className="text-xs text-[#6E6559]">@Mentions, review deadlines, tasks & sync alerts</p>
        </div>
        <button
          onClick={markAllNotificationsRead}
          className="px-3 py-1.5 bg-white border border-[#EBE4D8] rounded-xl text-xs font-bold flex items-center gap-1.5"
        >
          <CheckCheck size={14} className="text-[#43A047]" /> Mark all read
        </button>
      </div>

      <div className="flex gap-2 overflow-x-auto no-scrollbar">
        {['all', 'mention', 'review', 'task', 'revision', 'sync'].map((cat) => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold capitalize ${
              filter === cat
                ? 'bg-[#F5A623] text-[#2D261E]'
                : 'bg-white border border-[#EBE4D8] text-[#6E6559]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="space-y-2.5">
        {filtered.length === 0 ? (
          <div className="p-8 bg-white rounded-3xl border border-[#EBE4D8] text-center text-xs text-[#6E6559]">
            No notifications in this category.
          </div>
        ) : (
          filtered.map((n) => (
            <div
              key={n.id}
              onClick={() => {
                if (n.targetProjectId) {
                  const p = projects.find((pr) => pr.id === n.targetProjectId);
                  if (p) {
                    setSelectedProject(p);
                    if (n.targetSheetId) {
                      const s = p.sheets.find((sh) => sh.id === n.targetSheetId);
                      if (s) setSelectedSheet(s);
                    }
                  }
                }
                if (n.targetPinId) {
                  const pin = taskPins.find((tp) => tp.id === n.targetPinId);
                  if (pin) setSelectedPin(pin);
                }
                if (n.targetView) setCurrentView(n.targetView as never);
              }}
              className={`p-4 rounded-2xl border warm-shadow-sm flex items-start gap-3 cursor-pointer transition-all hover:border-[#F5A623] ${
                n.read ? 'bg-white border-[#EBE4D8]' : 'bg-[#FEF6E8] border-[#F5A623]/40'
              }`}
            >
              <div className="w-9 h-9 rounded-xl bg-white border border-[#EBE4D8] flex items-center justify-center shrink-0">
                {getIcon(n.category)}
              </div>
              <div className="flex-1">
                <div className="font-bold text-xs text-[#2D261E]">{n.title}</div>
                <div className="text-xs text-[#6E6559] mt-0.5">{n.body}</div>
                <div className="text-[10px] text-[#9C9184] mt-1">{n.createdAt}</div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
