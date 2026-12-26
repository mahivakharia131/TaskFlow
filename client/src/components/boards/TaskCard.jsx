import React from 'react';
import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { Calendar, MessageSquare, GripVertical } from 'lucide-react';
import { cn, formatDate, isOverdue } from '../../lib/utils';
import { PriorityBadge } from '../ui/Badge';
import { Avatar } from '../ui/Avatar';

export function TaskCardBody({ task, projectKey, assignee, commentCount = 0, isDragging = false, dragHandleProps, onClick }) {
  const overdue = isOverdue(task.dueDate, task.status);

  return (
    <div
      onClick={onClick}
      className={cn(
        'group rounded-lg border border-slate-200 bg-white p-3.5 transition-all duration-150 select-none',
        isDragging
          ? 'border-navy-700 shadow-lg ring-2 ring-navy-700/15 rotate-[0.5deg]'
          : 'hover:border-slate-300 hover:shadow-xs cursor-pointer'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="font-mono text-[11px] font-medium text-slate-400">
          {projectKey}-{task.taskNumber}
        </span>
        <div className="flex items-center gap-1.5">
          <PriorityBadge priority={task.priority} />
          {dragHandleProps && (
            <button
              type="button"
              {...dragHandleProps}
              onClick={(e) => e.stopPropagation()}
              aria-label="Drag task card"
              className="rounded p-0.5 text-slate-300 hover:bg-slate-100 hover:text-slate-600 cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
            >
              <GripVertical className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <h4
        className={cn(
          'mt-2 text-sm font-medium leading-snug text-navy-900',
          task.status === 'completed' && 'text-slate-500 line-through'
        )}
      >
        {task.title}
      </h4>

      {task.description && (
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
          {task.description}
        </p>
      )}

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
        <div className="flex items-center gap-3 text-[11px] text-slate-500 tabular-nums">
          {task.dueDate && (
            <span
              className={cn(
                'inline-flex items-center gap-1',
                overdue && 'font-medium text-rose-600'
              )}
            >
              <Calendar className="h-3 w-3" />
              {formatDate(task.dueDate)}
            </span>
          )}
          <span className="inline-flex items-center gap-1 text-slate-400">
            <MessageSquare className="h-3 w-3" />
            {commentCount}
          </span>
        </div>

        {assignee ? (
          <Avatar user={assignee} size="sm" />
        ) : (
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-dashed border-slate-300 text-[10px] font-medium text-slate-400" title="Unassigned">
            —
          </span>
        )}
      </div>
    </div>
  );
}

export function DraggableTaskCard({ task, projectKey, assignee, commentCount, onOpen }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: task.id,
    data: { task },
  });

  const style = transform
    ? { transform: CSS.Translate.toString(transform) }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={cn(isDragging && 'opacity-35')}
    >
      <TaskCardBody
        task={task}
        projectKey={projectKey}
        assignee={assignee}
        commentCount={commentCount}
        onClick={() => onOpen(task)}
      />
    </div>
  );
}
