import React, { useState, useMemo } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  useDroppable,
  closestCorners,
} from '@dnd-kit/core';
import { Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { STATUS_OPTIONS, STATUS_META, cn } from '../../lib/utils';
import { DraggableTaskCard, TaskCardBody } from './TaskCard';

function KanbanColumn({
  status,
  tasks,
  projectKey,
  commentCountMap,
  getUserById,
  onAddTask,
  onOpenTask,
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  const meta = STATUS_META[status];

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'flex min-w-[290px] flex-1 flex-col rounded-xl border border-slate-200 border-t-2 bg-slate-100/70 transition-colors duration-150',
        meta.columnAccent,
        isOver && 'border-navy-700 bg-navy-50/70 ring-1 ring-navy-700/20'
      )}
    >
      {/* Column Header */}
      <div className="flex items-center justify-between px-3.5 py-3 border-b border-slate-200/70 bg-white/80 rounded-t-[10px]">
        <div className="flex items-center gap-2">
          <span className={cn('h-2 w-2 rounded-full', meta.dotClass)} />
          <h3 className="text-xs font-semibold uppercase tracking-wide text-navy-900">
            {meta.label}
          </h3>
          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-slate-100 px-1.5 text-[11px] font-semibold text-slate-600 tabular-nums">
            {tasks.length}
          </span>
        </div>
        <button
          type="button"
          onClick={() => onAddTask(status)}
          title={`Add task to ${meta.label}`}
          aria-label={`Add task to ${meta.label}`}
          className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-navy-700 transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      {/* Cards list */}
      <div className="flex flex-1 flex-col gap-2.5 p-3 min-h-[220px]">
        {tasks.map((task) => (
          <DraggableTaskCard
            key={task.id}
            task={task}
            projectKey={projectKey}
            assignee={getUserById(task.assigneeId)}
            commentCount={commentCountMap[task.id] || 0}
            onOpen={onOpenTask}
          />
        ))}

        {tasks.length === 0 && (
          <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-slate-300/80 px-4 py-8 text-center">
            <p className="text-xs text-slate-400">
              {isOver ? 'Release to drop task here' : 'No tasks in this column'}
            </p>
            <button
              type="button"
              onClick={() => onAddTask(status)}
              className="mt-2 text-xs font-medium text-navy-700 hover:text-navy-900 hover:underline cursor-pointer"
            >
              + Add a task
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function KanbanBoard({ project, tasks, onAddTask, onOpenTask }) {
  const { comments, getUserById, moveTaskStatus, addToast } = useApp();
  const [activeTaskId, setActiveTaskId] = useState(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(KeyboardSensor)
  );

  const commentCountMap = useMemo(() => {
    const map = {};
    comments.forEach((c) => {
      map[c.taskId] = (map[c.taskId] || 0) + 1;
    });
    return map;
  }, [comments]);

  const activeTask = activeTaskId ? tasks.find((t) => t.id === activeTaskId) : null;

  const handleDragStart = (event) => {
    setActiveTaskId(event.active.id);
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    setActiveTaskId(null);
    if (!over) return;

    const targetStatus = over.id;
    if (!STATUS_META[targetStatus]) return;

    const task = tasks.find((t) => t.id === active.id);
    if (task && task.status !== targetStatus) {
      moveTaskStatus(task.id, targetStatus);
      addToast(`Moved "${task.title}" to ${STATUS_META[targetStatus].label}.`, 'info');
    }
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveTaskId(null)}
    >
      <div className="flex gap-4 overflow-x-auto pb-4 -mx-1 px-1">
        {STATUS_OPTIONS.map((col) => {
          const columnTasks = tasks.filter((t) => t.status === col.value);
          return (
            <KanbanColumn
              key={col.value}
              status={col.value}
              tasks={columnTasks}
              projectKey={project.keyPrefix}
              commentCountMap={commentCountMap}
              getUserById={getUserById}
              onAddTask={onAddTask}
              onOpenTask={onOpenTask}
            />
          );
        })}
      </div>

      <DragOverlay dropAnimation={null}>
        {activeTask ? (
          <div className="w-[300px]">
            <TaskCardBody
              task={activeTask}
              projectKey={project.keyPrefix}
              assignee={getUserById(activeTask.assigneeId)}
              commentCount={commentCountMap[activeTask.id] || 0}
              isDragging
            />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
