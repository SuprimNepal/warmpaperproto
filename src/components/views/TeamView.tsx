import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Users, UserPlus, Shield, History, Ban } from 'lucide-react';
import type { RoleName } from '../../types/team';
import { ROLE_DESCRIPTIONS, ROLE_PERMISSION_MAP } from '../../services/rbac';

const ALL_ROLES: RoleName[] = [
  'Owner',
  'Administrator',
  'Project Manager',
  'Collaborator',
  'Reviewer',
  'Reader',
  'Guest',
];

export const TeamView: React.FC = () => {
  const {
    organization,
    teamMembers,
    currentUser,
    setCurrentUser,
    canCurrentUser,
    inviteMember,
    updateMemberRole,
    revokeMember,
    permissionAudit,
  } = useApp();

  const [invName, setInvName] = useState('');
  const [invEmail, setInvEmail] = useState('');
  const [invRole, setInvRole] = useState<RoleName>('Collaborator');
  const [invExpiry, setInvExpiry] = useState('');

  return (
    <div className="flex flex-col gap-6 p-4 max-w-4xl mx-auto pb-24">
      <div className="pt-2 flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-2xl font-extrabold text-[#2D261E]">Team & Permissions</h1>
          <p className="text-xs text-[#6E6559]">
            {organization.name} ({organization.plan}) • RBAC Role Enforcement
          </p>
        </div>
        <div className="px-3 py-1.5 bg-[#FEF6E8] border border-[#F5A623]/40 rounded-xl text-xs font-bold text-[#2D261E]">
          Active Persona: {currentUser.name} ({currentUser.role})
        </div>
      </div>

      {/* Invite Member / Guest */}
      {canCurrentUser('team.invite') && (
        <div className="bg-white rounded-3xl border border-[#EBE4D8] p-4 warm-shadow-sm space-y-3">
          <h2 className="font-bold text-sm text-[#2D261E] flex items-center gap-2">
            <UserPlus size={16} className="text-[#F5A623]" /> Invite Member or Temporary Guest
          </h2>
          <div className="grid sm:grid-cols-4 gap-2">
            <input
              type="text"
              value={invName}
              onChange={(e) => setInvName(e.target.value)}
              placeholder="Full Name"
              className="px-3 py-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs"
            />
            <input
              type="email"
              value={invEmail}
              onChange={(e) => setInvEmail(e.target.value)}
              placeholder="Email address"
              className="px-3 py-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs"
            />
            <select
              value={invRole}
              onChange={(e) => setInvRole(e.target.value as RoleName)}
              className="px-3 py-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs font-bold"
            >
              {ALL_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={invExpiry}
              onChange={(e) => setInvExpiry(e.target.value)}
              title="Optional Guest Expiration Date"
              className="px-3 py-2 bg-[#FAF6F0] border border-[#EBE4D8] rounded-xl text-xs"
            />
          </div>
          <button
            onClick={() => {
              if (!invName.trim() || !invEmail.trim()) return;
              inviteMember(invName.trim(), invEmail.trim(), invRole, invExpiry || undefined);
              setInvName('');
              setInvEmail('');
              setInvExpiry('');
            }}
            className="px-4 py-2 bg-[#F5A623] text-[#2D261E] text-xs font-extrabold rounded-xl"
          >
            Send Invitation
          </button>
        </div>
      )}

      {/* Team Members Directory */}
      <div className="bg-white rounded-3xl border border-[#EBE4D8] p-4 warm-shadow-sm space-y-2.5">
        <h2 className="font-bold text-sm text-[#2D261E] flex items-center gap-2 mb-2">
          <Users size={16} className="text-[#1E88E5]" /> Members ({teamMembers.length})
        </h2>
        {teamMembers.map((m) => (
          <div
            key={m.id}
            className="p-3 rounded-2xl bg-[#FAF6F0] border border-[#EBE4D8] flex flex-wrap items-center justify-between gap-2"
          >
            <div>
              <div className="font-bold text-xs text-[#2D261E] flex items-center gap-2">
                <span>{m.name}</span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    m.status === 'Revoked'
                      ? 'bg-[#FDE8E8] text-[#D32F2F]'
                      : 'bg-[#E8F5E9] text-[#2E7D32]'
                  }`}
                >
                  {m.status}
                </span>
                {m.expiresAt && (
                  <span className="text-[10px] text-[#D98200] font-semibold">
                    Expires {m.expiresAt}
                  </span>
                )}
              </div>
              <div className="text-[11px] text-[#6E6559]">
                {m.email} {m.trade ? `• ${m.trade}` : ''}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentUser(m)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                  currentUser.id === m.id
                    ? 'bg-[#2D261E] text-white border-[#2D261E]'
                    : 'bg-white border-[#EBE4D8] text-[#6E6559]'
                }`}
              >
                {currentUser.id === m.id ? 'Current User' : 'Preview As'}
              </button>

              {canCurrentUser('team.invite') && (
                <select
                  value={m.role}
                  onChange={(e) => updateMemberRole(m.id, e.target.value as RoleName)}
                  className="px-2 py-1 bg-white border border-[#EBE4D8] rounded-lg text-[11px] font-bold"
                >
                  {ALL_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              )}

              {canCurrentUser('team.revoke') && m.id !== currentUser.id && m.status !== 'Revoked' && (
                <button
                  onClick={() => revokeMember(m.id)}
                  title="Revoke Access"
                  className="p-1.5 text-[#E53935] hover:bg-[#FDE8E8] rounded-lg"
                >
                  <Ban size={14} />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Role Matrix Summary */}
      <div className="bg-white rounded-3xl border border-[#EBE4D8] p-4 warm-shadow-sm space-y-2">
        <h2 className="font-bold text-sm text-[#2D261E] flex items-center gap-2">
          <Shield size={16} className="text-[#43A047]" /> Configured Role Capabilities
        </h2>
        <div className="grid sm:grid-cols-2 gap-2">
          {ALL_ROLES.map((role) => (
            <div key={role} className="p-3 bg-[#FAF6F0] rounded-2xl border border-[#EBE4D8]">
              <div className="font-extrabold text-xs text-[#2D261E]">{role}</div>
              <div className="text-[11px] text-[#6E6559] mb-1">{ROLE_DESCRIPTIONS[role]}</div>
              <div className="text-[10px] font-semibold text-[#D98200]">
                {ROLE_PERMISSION_MAP[role].length} permissions enabled
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Permission Audit History */}
      <div className="bg-white rounded-3xl border border-[#EBE4D8] p-4 warm-shadow-sm space-y-2">
        <h2 className="font-bold text-sm text-[#2D261E] flex items-center gap-2">
          <History size={16} className="text-[#6E6559]" /> Permission Audit History
        </h2>
        {permissionAudit.map((entry) => (
          <div key={entry.id} className="p-2.5 bg-[#FAF6F0] rounded-xl text-xs flex justify-between gap-2">
            <span>
              <strong>{entry.actorName}</strong>: {entry.action} ({entry.targetName})
            </span>
            <span className="text-[10px] text-[#9C9184] shrink-0">{entry.timestamp}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
