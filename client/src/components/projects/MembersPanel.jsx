import React, { useState } from 'react';
import { UserPlus, Trash2, Mail } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatFullDate } from '../../lib/utils';
import { Avatar } from '../ui/Avatar';
import { RoleBadge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Field, Input, Select } from '../ui/Input';
import { ConfirmDialog } from '../ui/Modal';

export function MembersPanel({ project }) {
  const {
    tasks,
    currentUser,
    getUserById,
    addProjectMember,
    updateMemberRole,
    removeProjectMember,
  } = useApp();

  const [email, setEmail] = useState('');
  const [role, setRole] = useState('member');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [pendingRemoval, setPendingRemoval] = useState(null);

  const currentMemberRecord = project.members.find((m) => m.userId === currentUser?.id);
  const isOwner = currentMemberRecord?.role === 'owner';
  const canManage = isOwner || currentMemberRecord?.role === 'admin';

  const handleInvite = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim()) {
      setError('Please enter an email address.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await addProjectMember(project.id, email, role);
      if (res.error) {
        setError(res.error);
        return;
      }
      setEmail('');
      setRole('member');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Add member card */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h3 className="text-sm font-semibold text-navy-900">Invite Team Member</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Add registered TaskFlow users by email to collaborate on boards and receive task assignments.
            </p>
          </div>
        </div>

        <form onSubmit={handleInvite} className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
          <Field label="Email address" htmlFor="invite-email" className="sm:col-span-6">
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                id="invite-email"
                type="email"
                placeholder="teammate@taskflow.app"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
                className="pl-9"
              />
            </div>
          </Field>

          <Field label="Role" htmlFor="invite-role" className="sm:col-span-3">
            <Select
              id="invite-role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </Select>
          </Field>

          <div className="sm:col-span-3">
            <Button type="submit" className="w-full" disabled={!canManage || submitting}>
              <UserPlus className="h-4 w-4" />
              {submitting ? 'Adding...' : 'Add Member'}
            </Button>
          </div>
        </form>

        {error && (
          <p className="mt-2.5 text-xs font-medium text-rose-600">{error}</p>
        )}
      </div>

      {/* Members Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <h3 className="text-sm font-semibold text-navy-900">
            Project Members ({project.members.length})
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-2.5">Member</th>
                <th className="px-4 py-2.5">Title</th>
                <th className="px-4 py-2.5">Role</th>
                <th className="px-4 py-2.5">Assigned</th>
                <th className="px-4 py-2.5">Joined</th>
                <th className="px-5 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {project.members.map((member) => {
                const user = getUserById(member.userId);
                if (!user) return null;
                const assignedCount = tasks.filter(
                  (t) => t.projectId === project.id && t.assigneeId === user.id
                ).length;

                return (
                  <tr key={member.userId} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar user={user} size="md" showTitle={false} />
                        <div>
                          <p className="font-medium text-navy-900">
                            {user.fullName}
                            {user.id === currentUser?.id && (
                              <span className="ml-1.5 text-[11px] font-normal text-slate-400">
                                (You)
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-slate-500">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {user.jobTitle || '—'}
                    </td>
                    <td className="px-4 py-3">
                      {isOwner && member.role !== 'owner' ? (
                        <Select
                          value={member.role}
                          onChange={(e) =>
                            updateMemberRole(project.id, member.userId, e.target.value)
                          }
                          wrapperClassName="w-28"
                          className="h-8 text-xs"
                          aria-label={`Role for ${user.fullName}`}
                        >
                          <option value="admin">Admin</option>
                          <option value="member">Member</option>
                        </Select>
                      ) : (
                        <RoleBadge role={member.role} />
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 tabular-nums">
                      {assignedCount} {assignedCount === 1 ? 'task' : 'tasks'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 tabular-nums">
                      {formatFullDate(member.joinedAt)}
                    </td>
                    <td className="px-5 py-3 text-right">
                      {canManage && member.role !== 'owner' ? (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setPendingRemoval({ member, user })}
                          title={`Remove ${user.fullName}`}
                          aria-label={`Remove ${user.fullName}`}
                          className="text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      ) : (
                        <span className="text-xs text-slate-300">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(pendingRemoval)}
        onClose={() => setPendingRemoval(null)}
        title="Remove project member"
        description={
          pendingRemoval
            ? `Remove ${pendingRemoval.user.fullName} from "${project.name}"? Any tasks assigned to them in this project will become unassigned.`
            : ''
        }
        confirmLabel="Remove Member"
        onConfirm={() => {
          if (pendingRemoval) {
            removeProjectMember(project.id, pendingRemoval.user.id);
          }
        }}
      />
    </div>
  );
}
