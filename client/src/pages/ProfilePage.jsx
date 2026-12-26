import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Avatar } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { Field, Input } from '../components/ui/Input';

export function ProfilePage() {
  const { currentUser, updateProfile } = useApp();
  const [fullName, setFullName] = useState(currentUser?.fullName || '');
  const [jobTitle, setJobTitle] = useState(currentUser?.jobTitle || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setFullName(currentUser?.fullName || '');
    setJobTitle(currentUser?.jobTitle || '');
  }, [currentUser]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    setError('');
    setSaving(true);
    try {
      await updateProfile({ fullName, jobTitle });
    } catch (err) {
      setError(err.message || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-navy-900">
          Profile & Preferences
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Manage your display name and role across shared project boards.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-xl border border-slate-200 bg-white overflow-hidden"
      >
        <div className="flex items-center gap-4 border-b border-slate-200 px-5 py-5">
          <Avatar user={currentUser} size="xl" showTitle={false} />
          <div>
            <p className="text-base font-semibold text-navy-900">{currentUser?.fullName}</p>
            <p className="text-xs text-slate-500">{currentUser?.email}</p>
          </div>
        </div>

        <div className="space-y-4 p-5">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <Field label="Full name" htmlFor="prof-name" required>
            <Input
              id="prof-name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </Field>

          <Field label="Email address" htmlFor="prof-email" hint="Managed via Supabase Authentication">
            <Input id="prof-email" value={currentUser?.email || ''} disabled />
          </Field>

          <Field label="Job title / Role" htmlFor="prof-title">
            <Input
              id="prof-title"
              placeholder="e.g. Full Stack Developer"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
            />
          </Field>
        </div>

        <div className="flex justify-end border-t border-slate-200 bg-slate-50/70 px-5 py-3">
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Save Profile'}
          </Button>
        </div>
      </form>
    </div>
  );
}
