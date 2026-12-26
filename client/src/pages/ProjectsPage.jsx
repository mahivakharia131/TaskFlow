import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Plus, ArrowRight, FolderKanban } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { cn } from '../lib/utils';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { AvatarGroup } from '../components/ui/Avatar';
import { EmptyState } from '../components/ui/EmptyState';
import { CreateProjectModal } from '../components/projects/CreateProjectModal';

export function ProjectsPage() {
  const { projects, tasks, boards, getUserById } = useApp();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('active');
  const [createOpen, setCreateOpen] = useState(false);

  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.keyPrefix.toLowerCase().includes(q) ||
          (p.description || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [projects, query, statusFilter]);

  const counts = useMemo(
    () => ({
      active: projects.filter((p) => p.status === 'active').length,
      archived: projects.filter((p) => p.status === 'archived').length,
      all: projects.length,
    }),
    [projects]
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-navy-900">
            Projects
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Create and manage group workspaces, boards, and team memberships.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" />
          Create Project
        </Button>
      </div>

      {/* Filter bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 self-start">
          {[
            { id: 'active', label: `Active (${counts.active})` },
            { id: 'archived', label: `Archived (${counts.archived})` },
            { id: 'all', label: `All (${counts.all})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={cn(
                'rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer tabular-nums',
                statusFilter === tab.id
                  ? 'bg-navy-50 text-navy-800'
                  : 'text-slate-500 hover:text-navy-900'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Search projects..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {/* Grid */}
      {filteredProjects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title={query ? 'No projects match your search' : 'No projects here yet'}
          description={
            query
              ? 'Try clearing your search term or switching the status filter.'
              : 'Create your first group project to start organizing boards and tasks.'
          }
          action={
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              Create Project
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredProjects.map((project) => {
            const pTasks = tasks.filter((t) => t.projectId === project.id);
            const doneCount = pTasks.filter((t) => t.status === 'completed').length;
            const inProgCount = pTasks.filter((t) => t.status === 'in_progress').length;
            const boardCount = boards.filter((b) => b.projectId === project.id).length;
            const pct = pTasks.length > 0 ? Math.round((doneCount / pTasks.length) * 100) : 0;
            const members = project.members.map((m) => getUserById(m.userId)).filter(Boolean);

            return (
              <Link
                key={project.id}
                to={`/projects/${project.id}`}
                className="group flex flex-col rounded-xl border border-slate-200 bg-white p-5 transition-all duration-150 hover:border-slate-300 hover:shadow-xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white"
                      style={{ backgroundColor: project.color || '#1E3A5F' }}
                    >
                      {project.keyPrefix}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="truncate text-sm font-semibold text-navy-900 group-hover:text-navy-700">
                          {project.name}
                        </h3>
                        {project.status === 'archived' && (
                          <span className="shrink-0 rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                            Archived
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                        {boardCount} {boardCount === 1 ? 'board' : 'boards'} · {pTasks.length}{' '}
                        {pTasks.length === 1 ? 'task' : 'tasks'}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-slate-300 transition-colors group-hover:text-navy-700" />
                </div>

                <p className="mt-3 flex-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
                  {project.description || 'No description provided for this project.'}
                </p>

                <div className="mt-4 space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-500 tabular-nums">
                      {inProgCount} in progress · {doneCount} completed
                    </span>
                    <span className="font-semibold text-navy-900 tabular-nums">{pct}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${pct}%`, backgroundColor: project.color || '#1E3A5F' }}
                    />
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <AvatarGroup users={members} max={4} size="sm" />
                  <span className="text-[11px] font-medium text-slate-500">
                    {members.length} {members.length === 1 ? 'member' : 'members'}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <CreateProjectModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(project) => {
          setCreateOpen(false);
          navigate(`/projects/${project.id}`);
        }}
      />
    </div>
  );
}
