import React, { useState, useEffect } from 'react';
import { Check } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PROJECT_COLORS, generateKeyPrefix, cn } from '../../lib/utils';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Field, Input, Textarea } from '../ui/Input';

export function CreateProjectModal({ open, onClose, onCreated }) {
  const { createProject } = useApp();

  const [name, setName] = useState('');
  const [keyPrefix, setKeyPrefix] = useState('');
  const [keyTouched, setKeyTouched] = useState(false);
  const [description, setDescription] = useState('');
  const [color, setColor] = useState(PROJECT_COLORS[0].value);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setName('');
      setKeyPrefix('');
      setKeyTouched(false);
      setDescription('');
      setColor(PROJECT_COLORS[0].value);
      setSubmitting(false);
      setError('');
    }
  }, [open]);

  const handleNameChange = (value) => {
    setName(value);
    if (!keyTouched) {
      setKeyPrefix(value.trim() ? generateKeyPrefix(value) : '');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Project name must be at least 2 characters.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const project = await createProject({
        name,
        keyPrefix: keyPrefix || generateKeyPrefix(name),
        description,
        color,
      });
      if (onCreated) {
        onCreated(project);
      } else {
        onClose?.();
      }
    } catch (err) {
      setError(err.message || 'Could not create project.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create new project"
      description="Set up a shared workspace with a default Kanban board. You can invite teammates by email from the Members tab."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="create-project-form" disabled={submitting}>
            {submitting ? 'Creating...' : 'Create Project'}
          </Button>
        </>
      }
    >
      <form id="create-project-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <Field label="Project name" htmlFor="prj-name" required className="sm:col-span-2">
            <Input
              id="prj-name"
              placeholder="e.g. Q1 Marketing Site"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              maxLength={80}
              required
              autoFocus
            />
          </Field>

          <Field label="Task key" htmlFor="prj-key" hint="e.g. QMS-1">
            <Input
              id="prj-key"
              placeholder="QMS"
              value={keyPrefix}
              onChange={(e) => {
                setKeyTouched(true);
                setKeyPrefix(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6));
              }}
              className="font-mono uppercase"
              maxLength={6}
            />
          </Field>
        </div>

        <Field label="Description" htmlFor="prj-desc">
          <Textarea
            id="prj-desc"
            placeholder="Briefly describe the project goals, scope, or deliverables..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
          />
        </Field>

        <Field label="Project accent color">
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            {PROJECT_COLORS.map((swatch) => {
              const active = color === swatch.value;
              return (
                <button
                  key={swatch.value}
                  type="button"
                  onClick={() => setColor(swatch.value)}
                  title={swatch.name}
                  aria-label={`Select ${swatch.name} color`}
                  style={{ backgroundColor: swatch.value }}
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
      </form>
    </Modal>
  );
}
