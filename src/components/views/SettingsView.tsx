import React from 'react';
import { useApp } from '../../context/AppContext';
import {
  ShieldCheck,
  ChevronRight,
  Sun,
  BookOpen,
  Globe,
  RefreshCw,
  Sparkles,
  Server,
  Info,
} from 'lucide-react';

export const SettingsView: React.FC = () => {
  const {
    readerMode,
    setReaderMode,
    isOnline,
    syncStatus,
    offlineQueue,
    syncOfflineQueue,
    resolveMutationConflict,
    aiSettings,
    setAiSettings,
    wsEndpoint,
    setWsEndpoint,
    conversionServerUrl,
    setConversionServerUrl,
  } = useApp();

  const queuedCount = offlineQueue.filter((m) => m.status === 'queued').length;
  const conflicts = offlineQueue.filter((m) => m.status === 'conflict');

  return (
    <div className="flex flex-col gap-6 p-4 max-w-3xl mx-auto pb-24">
      <div className="pt-2">
        <h1 className="text-2xl font-extrabold text-[#2D261E]">Settings</h1>
      </div>

      {/* Privacy Banner matching Reference UI */}
      <div className="p-4 rounded-3xl bg-[#E3F2FD]/70 border border-[#BBDEFB] flex items-center gap-3.5 warm-shadow-sm">
        <div className="w-10 h-10 rounded-2xl bg-[#1E88E5] text-white flex items-center justify-center shrink-0">
          <ShieldCheck size={22} />
        </div>
        <div>
          <div className="font-extrabold text-sm text-[#1E88E5]">
            Your privacy is our priority
          </div>
          <div className="text-xs text-[#6E6559]">
            Local IndexedDB storage works offline with zero tracking. External AI & sync require explicit consent.
          </div>
        </div>
      </div>

      {/* Preferences */}
      <div>
        <h2 className="text-xs font-bold text-[#9C9184] uppercase tracking-wider mb-2 ml-1">
          Appearance & Reader
        </h2>
        <div className="bg-white rounded-2xl border border-[#EBE4D8] overflow-hidden warm-shadow-sm divide-y divide-[#F3EDE4]">
          <div className="flex items-center justify-between p-4">
            <div className="flex items-center gap-3 text-sm font-bold text-[#2D261E]">
              <Sun size={18} className="text-[#F5A623]" />
              <span>Theme Identity</span>
            </div>
            <span className="text-xs font-semibold text-[#6E6559]">Warm Paper Cream</span>
          </div>

          <div
            onClick={() => {
              const modes: ('paper' | 'light' | 'sepia' | 'blueprint' | 'night')[] = [
                'paper',
                'light',
                'sepia',
                'blueprint',
                'night',
              ];
              setReaderMode(modes[(modes.indexOf(readerMode) + 1) % modes.length]);
            }}
            className="flex items-center justify-between p-4 hover:bg-[#FAF6F0] cursor-pointer"
          >
            <div className="flex items-center gap-3 text-sm font-bold text-[#2D261E]">
              <BookOpen size={18} className="text-[#43A047]" />
              <span>Reader Mode</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs">
              <span className="capitalize font-bold text-[#F5A623]">{readerMode}</span>
              <ChevronRight size={16} className="text-[#9C9184]" />
            </div>
          </div>

          <div className="flex items-center justify-between p-4">
            <div className="flex items-center gap-3 text-sm font-bold text-[#2D261E]">
              <Globe size={18} className="text-[#1E88E5]" />
              <span>Language</span>
            </div>
            <span className="text-xs font-semibold text-[#6E6559]">English (US)</span>
          </div>
        </div>
      </div>

      {/* Offline Sync & Conflict Resolution */}
      <div>
        <h2 className="text-xs font-bold text-[#9C9184] uppercase tracking-wider mb-2 ml-1">
          Offline Synchronization Engine
        </h2>
        <div className="bg-white rounded-2xl border border-[#EBE4D8] p-4 warm-shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <RefreshCw size={18} className={syncStatus === 'syncing' ? 'animate-spin text-[#F5A623]' : 'text-[#43A047]'} />
              <div>
                <div className="text-xs font-extrabold text-[#2D261E]">
                  Status: {isOnline ? (syncStatus === 'syncing' ? 'Syncing...' : 'Online & Synced') : 'Offline Mode'}
                </div>
                <div className="text-[11px] text-[#6E6559]">
                  {queuedCount} queued change(s) • {offlineQueue.length} total local mutations
                </div>
              </div>
            </div>
            <button
              onClick={syncOfflineQueue}
              className="px-3 py-1.5 bg-[#F5A623] text-[#2D261E] text-xs font-bold rounded-xl"
            >
              Sync Now
            </button>
          </div>

          {conflicts.map((c) => (
            <div key={c.id} className="p-2.5 bg-[#FDE8E8] rounded-xl text-xs flex items-center justify-between">
              <span>Conflict on {c.entityType} ({c.conflictReason || 'Concurrent edit'})</span>
              <div className="flex gap-1">
                <button
                  onClick={() => resolveMutationConflict(c.id, 'keep_local')}
                  className="px-2 py-1 bg-white rounded text-[10px] font-bold"
                >
                  Keep Local
                </button>
                <button
                  onClick={() => resolveMutationConflict(c.id, 'discard')}
                  className="px-2 py-1 bg-[#D32F2F] text-white rounded text-[10px] font-bold"
                >
                  Discard
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* AI Privacy & BYOK Endpoint */}
      <div>
        <h2 className="text-xs font-bold text-[#9C9184] uppercase tracking-wider mb-2 ml-1">
          AI Privacy & Provider Settings
        </h2>
        <div className="bg-white rounded-2xl border border-[#EBE4D8] p-4 warm-shadow-sm space-y-3">
          <label className="flex items-center justify-between text-xs font-bold text-[#2D261E] cursor-pointer">
            <span className="flex items-center gap-2">
              <Sparkles size={16} className="text-[#F5A623]" />
              Allow External AI Document Processing (Explicit Consent)
            </span>
            <input
              type="checkbox"
              checked={aiSettings.externalConsentGranted}
              onChange={(e) =>
                setAiSettings({
                  ...aiSettings,
                  externalConsentGranted: e.target.checked,
                  consentedAt: e.target.checked ? new Date().toISOString() : undefined,
                })
              }
            />
          </label>

          {aiSettings.externalConsentGranted && (
            <div className="grid sm:grid-cols-2 gap-2 pt-2 border-t border-[#F3EDE4]">
              <select
                value={aiSettings.provider}
                onChange={(e) => setAiSettings({ ...aiSettings, provider: e.target.value as typeof aiSettings.provider })}
                className="px-3 py-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs font-semibold"
              >
                <option value="openai_compatible">OpenAI-Compatible / Local Ollama</option>
                <option value="gemini_api">Google Gemini API</option>
                <option value="local_extractive">Local Extractive Only</option>
              </select>
              <input
                type="text"
                value={aiSettings.model}
                onChange={(e) => setAiSettings({ ...aiSettings, model: e.target.value })}
                placeholder="Model (e.g. gpt-4o-mini / gemini-2.5-flash)"
                className="px-3 py-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs"
              />
              <input
                type="text"
                value={aiSettings.apiBaseUrl}
                onChange={(e) => setAiSettings({ ...aiSettings, apiBaseUrl: e.target.value })}
                placeholder="API Base URL"
                className="px-3 py-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs"
              />
              <input
                type="password"
                value={aiSettings.apiKey}
                onChange={(e) => setAiSettings({ ...aiSettings, apiKey: e.target.value })}
                placeholder="API Key (stored locally)"
                className="px-3 py-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs"
              />
            </div>
          )}
        </div>
      </div>

      {/* Optional Self-Hosted Collaboration & LibreOffice Server */}
      <div>
        <h2 className="text-xs font-bold text-[#9C9184] uppercase tracking-wider mb-2 ml-1">
          Optional Backend Collaboration & Conversion Server
        </h2>
        <div className="bg-white rounded-2xl border border-[#EBE4D8] p-4 warm-shadow-sm space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#2D261E] mb-1">
            <Server size={15} className="text-[#6E6559]" /> Self-Hosted Endpoints (Optional)
          </div>
          <input
            type="text"
            value={wsEndpoint}
            onChange={(e) => setWsEndpoint(e.target.value)}
            placeholder="Yjs WebSocket URL (e.g. ws://localhost:4000)"
            className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs"
          />
          <input
            type="text"
            value={conversionServerUrl}
            onChange={(e) => setConversionServerUrl(e.target.value)}
            placeholder="LibreOffice Conversion API URL (e.g. http://localhost:4000)"
            className="w-full px-3 py-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs"
          />
        </div>
      </div>

      {/* About & Play Store Disclosure */}
      <div className="bg-white rounded-2xl border border-[#EBE4D8] p-4 warm-shadow-sm space-y-1">
        <div className="flex items-center justify-between text-xs font-bold text-[#2D261E]">
          <span className="flex items-center gap-2">
            <Info size={16} className="text-[#F5A623]" /> Warm Paper Android & Web v1.0.0
          </span>
          <span className="text-[#6E6559]">com.warmpaper.app</span>
        </div>
        <p className="text-[11px] text-[#6E6559]">
          Data Safety: Documents, annotations, signatures, and notes remain stored locally on-device unless you explicitly connect a sync server or cloud integration.
        </p>
      </div>
    </div>
  );
};
