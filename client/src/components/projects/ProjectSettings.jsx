import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Archive, RotateCcw, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PROJECT_COLORS, cn } from '../../lib/utils';
import { Button } from '../ui/Button';
import { Field, Input, Textarea } from '../ui/Input';
import { ConfirmDialog } from '../ui/Modal';

export function ProjectSettings({ project }) {
  const { updateProject, deleteProject } = useApp();
  const navigate = useNavigate();

  const [name, setName] = useState(project.name);
  const [keyPrefix, setKeyPrefix] = useState(project.keyPrefix);
  const [description, setDescription] = useState(project.description || '');
  const [color, setColor] = useState(project.color || PROJECT_COLORS[0].value);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  useEffect(() => {
    setName(project.name);
    setKeyPrefix(project.keyPrefix);
    setDescription(project.description || '');
    setColor(project.color || PROJECT_COLORS[0].value);
  }, [project]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) return;
    await updateProject(project.id, {
      name: name.trim(),
      keyPrefix: (keyPrefix.trim() || project.keyPrefix).toUpperCase().slice(0, 6),
      description: description.trim(),
      color,
    });
  };

  const toggleArchive = async () => {
    await updateProject(project.id, {
      status: project.status === 'archived' ? 'active' : 'archived',
    });
  };

  return (
    <div className="max-w-2xl space-y-6">
      <form
        onSubmit={handleSave}
        className="rounded-xl border border-slate-200 bg-white overflow-hidden"
      >
        <div className="border-b border-slate-200 px-5 py-4">
          <h3 className="text-sm font-semibold text-navy-900">General Settings</h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Update how this project appears across dashboards and boards.
          </p>
        </div>

        <div className="space-y-4 p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label="Project name" htmlFor="set-name" required className="sm:col-span-2">
              <Input
                id="set-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </Field>
            <Field label="Task key" htmlFor="set-key">
              <Input
                id="set-key"
                value={keyPrefix}
                onChange={(e) =>
                  setKeyPrefix(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))
                }
                className="font-mono uppercase"
              />
            </Field>
          </div>

          <Field label="Description" htmlFor="set-desc">
            <Textarea
              id="set-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
            />
          </Field>

          <Field label="Accent color">
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              {PROJECT_COLORS.map((swatch) => {
                const active = color === swatch.value;
                return (
                  <button
                    key={swatch.value}
                    type="button"
                    onClick={() => setColor(swatch.value)}
                    style={{ backgroundColor: swatch.value }}
                    title={swatch.name}
                    aria-label={`Set color to ${swatch.name}`}
                    className={cn(
                      'flex h-7 w-7 items-center justify-center rounded-full text-white transition-transform cursor-pointer',
                      active ? 'ring-2 ring-offset-2 ring-navy-700 scale-105' : 'hover:scale-105'
                    )}
                  >
                    {active && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                  </button>
                );
              })}
            </div>
          </Field>
        </div>

        <div className="flex justify-end border-t border-slate-200 bg-slate-50/70 px-5 py-3">
          <Button type="submit">Save Changes</Button>
        </div>
      </form>

      {/* Project Lifecycle / Danger Zone */}
      <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-200 overflow-hidden">
        <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h4 className="text-sm font-semibold text-navy-900">
              {project.status === 'archived' ? 'Restore Project' : 'Archive Project'}
            </h4>
            <p className="mt-0.5 text-xs text-slate-500">
              {project.status === 'archived'
                ? 'Return this project to the active sidebar and dashboard views.'
                : 'Hide this project from active lists while preserving all boards and tasks.'}
            </p>
          </div>
          <Button variant="secondary" onClick={toggleArchive} className="shrink-0">
            {project.status === 'archived' ? (
              <>
                <RotateCcw className="h-3.5 w-3.5" />
                Restore
              </>
            ) : (
              <>
                <Archive className="h-3.5 w-3.5" />
                Archive
              </>
            )}
          </Button>
        </div>

        <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between bg-rose-50/40">
          <div>
            <h4 className="text-sm font-semibold text-rose-700">Delete Project</h4>
            <p className="mt-0.5 text-xs text-rose-600/80">
              Permanently remove this project along with all its boards, tasks, and comments.
            </p>
          </div>
          <Button
            variant="danger-outline"
            onClick={() => setDeleteConfirmOpen(true)}
            className="shrink-0"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete Project
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        title="Delete project permanently?"
        description={`This will permanently delete "${project.name}" and all associated boards, tasks, and comments. This action cannot be undone.`}
        confirmLabel="Delete Project"
        onConfirm={async () => {
          await deleteProject(project.id);
          navigate('/projects');
        }}
      />
    </div>
  );
}
