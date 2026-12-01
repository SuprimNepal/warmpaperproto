import type { PermissionKey, RoleName, TeamMember } from '../types/team';

const ALL_PERMISSIONS: PermissionKey[] = [
  'org.manage',
  'team.invite',
  'team.revoke',
  'project.create',
  'project.archive',
  'drawing.upload',
  'drawing.delete',
  'drawing.view',
  'markup.public',
  'markup.private',
  'markup.publish',
  'markup.delete_others',
  'task.create',
  'task.edit',
  'issue.verify',
  'comment.post',
  'review.manage',
  'review.approve',
  'export.download',
  'audit.view',
];

export const ROLE_PERMISSION_MAP: Record<RoleName, PermissionKey[]> = {
  Owner: ALL_PERMISSIONS,
  Administrator: ALL_PERMISSIONS.filter((p) => p !== 'org.manage'),
  'Project Manager': [
    'project.create',
    'project.archive',
    'drawing.upload',
    'drawing.delete',
    'drawing.view',
    'markup.public',
    'markup.private',
    'markup.publish',
    'markup.delete_others',
    'task.create',
    'task.edit',
    'issue.verify',
    'comment.post',
    'review.manage',
    'review.approve',
    'export.download',
    'audit.view',
  ],
  Collaborator: [
    'drawing.upload',
    'drawing.view',
    'markup.public',
    'markup.private',
    'markup.publish',
    'task.create',
    'task.edit',
    'comment.post',
    'export.download',
  ],
  Reviewer: [
    'drawing.view',
    'markup.public',
    'markup.private',
    'task.create',
    'issue.verify',
    'comment.post',
    'review.approve',
    'export.download',
  ],
  Reader: ['drawing.view', 'markup.private', 'comment.post', 'export.download'],
  Guest: ['drawing.view'],
};

export function hasPermission(role: RoleName, permission: PermissionKey): boolean {
  const perms = ROLE_PERMISSION_MAP[role] || [];
  return perms.includes(permission);
}

export function isMemberAccessActive(member: TeamMember): boolean {
  if (member.status === 'Revoked' || member.status === 'Expired') return false;
  if (member.expiresAt && new Date(member.expiresAt).getTime() < Date.now()) {
    return false;
  }
  return true;
}

export const ROLE_DESCRIPTIONS: Record<RoleName, string> = {
  Owner: 'Full organizational control, billing, security, and root deletion.',
  Administrator: 'Organization setup, team invitations, templates, and audit access.',
  'Project Manager': 'Create/archive projects, manage packages, reviews, and tasks.',
  Collaborator: 'Upload drawings, create public/private markups, edit tasks.',
  Reviewer: 'Perform formal reviews, approve/reject sheets, verify issues.',
  Reader: 'Read-only access to drawings, public markups, and assigned threads.',
  Guest: 'Time-limited, watermarked read-only access to scoped sheets.',
};
