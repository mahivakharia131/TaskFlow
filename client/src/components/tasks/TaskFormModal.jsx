import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { STATUS_OPTIONS, PRIORITY_OPTIONS } from '../../lib/utils';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Field, Input, Textarea, Select } from '../ui/Input';

export function TaskFormModal({
  open,
  onClose,
  project,
  boardId,
  initialStatus = 'todo',
  task = null, // When provided, modal edits the existing task
}) {
  const { createTask, updateTask, getUserById } = useApp();
  const isEditing = Boolean(task);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState(initialStatus);
  const [priority, setPriority] = useState('medium');
  const [dueDate, setDueDate] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (task) {
      setTitle(task.title || '');
      setDescription(task.description || '');
      setStatus(task.status || 'todo');
      setPriority(task.priority || 'medium');
      setDueDate(task.dueDate || '');
      setAssigneeId(task.assigneeId || '');
    } else {
      setTitle('');
      setDescription('');
      setStatus(initialStatus || 'todo');
      setPriority('medium');
      setDueDate('');
      setAssigneeId('');
    }
    setSubmitting(false);
    setError('');
  }, [open, task, initialStatus]);

  const projectMembers = (project?.members || [])
    .map((m) => getUserById(m.userId))
    .filter(Boolean);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (title.trim().length < 2) {
      setError('Task title must be at least 2 characters.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      if (isEditing) {
        await updateTask(task.id, {
          title: title.trim(),
          description: description.trim(),
          status,
          priority,
          dueDate,
          assigneeId: assigneeId || null,
        });
      } else {
        await createTask({
          projectId: project.id,
          boardId,
          title,
          description,
          status,
          priority,
          dueDate,
          assigneeId: assigneeId || null,
        });
      }
      onClose?.();
    } catch (err) {
      setError(err.message || 'Could not save task.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit Task' : 'Create Task'}
      description={
        isEditing
          ? `${project?.keyPrefix}-${task?.taskNumber} · ${project?.name}`
          : `Add a new task card to ${project?.name}`
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="task-form" disabled={submitting}>
            {submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Task'}
          </Button>
        </>
      }
    >
      <form id="task-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <Field label="Title" htmlFor="task-title" required>
          <Input
            id="task-title"
            placeholder="e.g. Build project board filter bar"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={140}
            required
            autoFocus
          />
        </Field>

        <Field label="Description" htmlFor="task-desc">
          <Textarea
            id="task-desc"
            placeholder="Add acceptance criteria, links, or implementation context..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
          />
        </Field>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <Field label="Status" htmlFor="task-status">
            <Select
              id="task-status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Priority" htmlFor="task-priority">
            <Select
              id="task-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              {PRIORITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <Field label="Assignee" htmlFor="task-assignee">
            <Select
              id="task-assignee"
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
            >
              <option value="">Unassigned</option>
              {projectMembers.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.fullName}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Due date" htmlFor="task-due">
            <Input
              id="task-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </Field>
        </div>
      </form>
    </Modal>
  );
}
