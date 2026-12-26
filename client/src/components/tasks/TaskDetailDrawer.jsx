import React, { useState } from 'react';
import { Pencil, Trash2, Calendar, UserCheck, Flag, Activity, Clock } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  STATUS_OPTIONS,
  PRIORITY_OPTIONS,
  formatFullDate,
  isOverdue,
  cn,
} from '../../lib/utils';
import { Drawer } from '../ui/Drawer';
import { Button } from '../ui/Button';
import { Select, Input } from '../ui/Input';
import { Avatar } from '../ui/Avatar';
import { ConfirmDialog } from '../ui/Modal';
import { TaskFormModal } from './TaskFormModal';
import { TaskComments } from './TaskComments';

export function TaskDetailDrawer({ task, open, onClose }) {
  const { projects, boards, currentUser, getUserById, updateTask, deleteTask } = useApp();
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  if (!task) return null;

  const project = projects.find((p) => p.id === task.projectId);
  const board = boards.find((b) => b.id === task.boardId);
  const creator = getUserById(task.createdBy);
  const assignee = getUserById(task.assigneeId);
  const myRole = project?.members?.find((m) => m.userId === currentUser?.id)?.role;
  const canModerate = myRole === 'owner' || myRole === 'admin';
  const projectMembers = (project?.members || [])
    .map((m) => getUserById(m.userId))
    .filter(Boolean);
  const overdue = isOverdue(task.dueDate, task.status);

  return (
    <>
      <Drawer
        open={open}
        onClose={onClose}
        subtitle={
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: project?.color || '#1E3A5F' }}
            />
            <span>{project?.name}</span>
            <span>·</span>
            <span>{board?.name}</span>
            <span>·</span>
            <span className="font-mono font-medium text-slate-600">
              {project?.keyPrefix}-{task.taskNumber}
            </span>
          </span>
        }
        title={task.title}
        headerActions={
          <>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setEditModalOpen(true)}
              className="text-slate-600"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Edit</span>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setDeleteConfirmOpen(true)}
              title="Delete task"
              aria-label="Delete task"
              className="text-slate-400 hover:bg-rose-50 hover:text-rose-600"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </>
        }
      >
        <div className="divide-y divide-slate-200">
          {/* Task title & description */}
          <div className="px-5 py-5 space-y-3">
            <h3 className="text-lg font-semibold leading-snug text-navy-900">
              {task.title}
            </h3>
            {task.description ? (
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-600">
                {task.description}
              </p>
            ) : (
              <button
                type="button"
                onClick={() => setEditModalOpen(true)}
                className="text-xs text-slate-400 italic hover:text-navy-700 cursor-pointer"
              >
                No description yet. Click Edit to add context or acceptance criteria.
              </button>
            )}
          </div>

          {/* Interactive metadata grid */}
          <div className="grid grid-cols-1 gap-4 bg-slate-50/60 px-5 py-4 sm:grid-cols-2">
            <div className="space-y-1">
              <label
                htmlFor="drawer-status"
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
              >
                <Activity className="h-3.5 w-3.5" />
                Status
              </label>
              <Select
                id="drawer-status"
                value={task.status}
                onChange={(e) => updateTask(task.id, { status: e.target.value })}
                className="h-8.5 text-xs font-medium"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="drawer-priority"
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
              >
                <Flag className="h-3.5 w-3.5" />
                Priority
              </label>
              <Select
                id="drawer-priority"
                value={task.priority}
                onChange={(e) => updateTask(task.id, { priority: e.target.value })}
                className="h-8.5 text-xs font-medium"
              >
                {PRIORITY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="drawer-assignee"
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
              >
                <UserCheck className="h-3.5 w-3.5" />
                Assignee
              </label>
              <div className="flex items-center gap-2">
                {assignee && <Avatar user={assignee} size="sm" showTitle={false} />}
                <Select
                  id="drawer-assignee"
                  value={task.assigneeId || ''}
                  onChange={(e) =>
                    updateTask(task.id, { assigneeId: e.target.value || null })
                  }
                  wrapperClassName="flex-1 min-w-0"
                  className="h-8.5 text-xs font-medium"
                >
                  <option value="">Unassigned</option>
                  {projectMembers.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.fullName}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="drawer-due"
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
              >
                <Calendar className="h-3.5 w-3.5" />
                Due Date
                {overdue && (
                  <span className="ml-1 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700 normal-case">
                    Overdue
                  </span>
                )}
              </label>
              <Input
                id="drawer-due"
                type="date"
                value={task.dueDate || ''}
                onChange={(e) => updateTask(task.id, { dueDate: e.target.value })}
                className={cn(
                  'h-8.5 text-xs font-medium',
                  overdue && 'border-rose-300 text-rose-700'
                )}
              />
            </div>
          </div>

          {/* Audit metadata */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-slate-400" />
              Created {formatFullDate(task.createdAt)}
              {creator ? ` by ${creator.fullName}` : ''}
            </span>
            <span>Updated {formatFullDate(task.updatedAt)}</span>
          </div>

          {/* Comments thread */}
          <div className="px-5 py-5">
            <TaskComments taskId={task.id} canModerate={canModerate} />
          </div>
        </div>
      </Drawer>

      <TaskFormModal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        project={project}
        boardId={task.boardId}
        task={task}
      />

      <ConfirmDialog
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        title="Delete task?"
        description={`Delete "${task.title}" and all of its comments? This action cannot be undone.`}
        confirmLabel="Delete Task"
        onConfirm={() => {
          deleteTask(task.id);
          onClose?.();
        }}
      />
    </>
  );
}
