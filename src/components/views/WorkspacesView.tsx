import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Building2, Plus, Link2, CheckCircle2, FolderKanban } from 'lucide-react';

export const WorkspacesView: React.FC = () => {
  const {
    workspaces,
    selectedWorkspaceId,
    setSelectedWorkspaceId,
    addWorkspace,
    projects,
    setCurrentView,
    integrations,
    updateIntegration,
  } = useApp();

  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [configuringId, setConfiguringId] = useState<string | null>(null);
  const [clientIdInput, setClientIdInput] = useState('');
  const [webhookInput, setWebhookInput] = useState('');

  return (
    <div className="flex flex-col gap-6 p-4 max-w-4xl mx-auto pb-24">
      <div className="pt-2">
        <h1 className="text-2xl font-extrabold text-[#2D261E]">Workspaces & Integrations</h1>
        <p className="text-xs text-[#6E6559]">
          Organize division workspaces and authorize external cloud & AEC connectors
        </p>
      </div>

      {/* Create Workspace */}
      <div className="bg-white rounded-3xl border border-[#EBE4D8] p-4 warm-shadow-sm space-y-3">
        <h2 className="font-bold text-sm text-[#2D261E] flex items-center gap-2">
          <Building2 size={16} className="text-[#F5A623]" /> Organization Workspaces
        </h2>
        <div className="grid sm:grid-cols-2 gap-3">
          {workspaces.map((ws) => {
            const count = projects.filter((p) => p.workspaceId === ws.id).length;
            const active = ws.id === selectedWorkspaceId;
            return (
              <div
                key={ws.id}
                onClick={() => {
                  setSelectedWorkspaceId(ws.id);
                  setCurrentView('projects');
                }}
                className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                  active ? 'bg-[#FEF6E8] border-[#F5A623]' : 'bg-[#FAF6F0] border-[#EBE4D8] hover:border-[#F5A623]'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-extrabold text-sm text-[#2D261E]">{ws.name}</span>
                  <span className="px-2 py-0.5 rounded-full bg-white text-[10px] font-bold text-[#6E6559] border border-[#EBE4D8]">
                    {count} project(s)
                  </span>
                </div>
                <p className="text-xs text-[#6E6559]">{ws.description}</p>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-2 pt-2 border-t border-[#F3EDE4]">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New workspace name..."
            className="flex-1 min-w-[160px] px-3 py-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs"
          />
          <input
            type="text"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Description..."
            className="flex-1 min-w-[160px] px-3 py-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs"
          />
          <button
            onClick={() => {
              if (!newName.trim()) return;
              addWorkspace(newName.trim(), newDesc.trim() || 'Engineering workspace');
              setNewName('');
              setNewDesc('');
            }}
            className="px-4 py-2 bg-[#F5A623] text-[#2D261E] text-xs font-extrabold rounded-xl flex items-center gap-1"
          >
            <Plus size={14} /> Add Workspace
          </button>
        </div>
      </div>

      {/* Authorized External Integrations */}
      <div className="bg-white rounded-3xl border border-[#EBE4D8] p-4 warm-shadow-sm space-y-3">
        <div>
          <h2 className="font-bold text-sm text-[#2D261E] flex items-center gap-2">
            <Link2 size={16} className="text-[#1E88E5]" /> Authorized Ecosystem Integrations
          </h2>
          <p className="text-[11px] text-[#6E6559]">
            Uses official OAuth2 PKCE & Webhook APIs only. Credentials are stored locally unless synced.
          </p>
        </div>

        <div className="space-y-2.5">
          {integrations.map((intg) => (
            <div key={intg.id} className="p-3.5 rounded-2xl bg-[#FAF6F0] border border-[#EBE4D8] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-xs text-[#2D261E]">{intg.name}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-white border border-[#EBE4D8] text-[#6E6559]">
                      {intg.category} • {intg.authMode}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#6E6559] mt-0.5">{intg.description}</p>
                </div>

                <button
                  onClick={() => {
                    if (intg.connected) {
                      updateIntegration(intg.id, { connected: false });
                    } else {
                      setConfiguringId(configuringId === intg.id ? null : intg.id);
                      setClientIdInput(intg.apiClientId || '');
                      setWebhookInput(intg.webhookUrl || '');
                    }
                  }}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold shrink-0 flex items-center gap-1 ${
                    intg.connected
                      ? 'bg-[#E8F5E9] text-[#2E7D32] border border-[#C8E6C9]'
                      : 'bg-[#F5A623] text-[#2D261E]'
                  }`}
                >
                  {intg.connected ? (
                    <>
                      <CheckCircle2 size={13} /> Connected (Disconnect)
                    </>
                  ) : (
                    'Configure API'
                  )}
                </button>
              </div>

              {configuringId === intg.id && !intg.connected && (
                <div className="pt-2 border-t border-[#EBE4D8] flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={clientIdInput}
                    onChange={(e) => setClientIdInput(e.target.value)}
                    placeholder="OAuth2 Client ID / App Key"
                    className="flex-1 min-w-[160px] px-3 py-1.5 bg-white border border-[#EBE4D8] rounded-xl text-xs"
                  />
                  <input
                    type="text"
                    value={webhookInput}
                    onChange={(e) => setWebhookInput(e.target.value)}
                    placeholder="Webhook / Callback URL (optional)"
                    className="flex-1 min-w-[160px] px-3 py-1.5 bg-white border border-[#EBE4D8] rounded-xl text-xs"
                  />
                  <button
                    onClick={() => {
                      updateIntegration(intg.id, {
                        connected: true,
                        apiClientId: clientIdInput.trim() || 'configured-client',
                        webhookUrl: webhookInput.trim(),
                        lastSyncAt: new Date().toLocaleTimeString(),
                      });
                      setConfiguringId(null);
                    }}
                    className="px-4 py-1.5 bg-[#2D261E] text-white text-xs font-bold rounded-xl"
                  >
                    Save & Authorize
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
