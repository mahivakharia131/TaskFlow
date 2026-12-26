import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FolderKanban,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Calendar,
  Plus,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { cn, formatDate, isOverdue, isDueSoon } from '../lib/utils';
import { StatusBadge, PriorityBadge } from '../components/ui/Badge';
import { AvatarGroup } from '../components/ui/Avatar';
import { Button } from '../components/ui/Button';
import { TaskDetailDrawer } from '../components/tasks/TaskDetailDrawer';
import { CreateProjectModal } from '../components/projects/CreateProjectModal';

function MetricCard({ label, value, caption, icon: Icon, iconTone }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 transition-colors hover:border-slate-300">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500">{label}</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-navy-900 tabular-nums">
            {value}
          </p>
        </div>
        <div
          className={cn(
            'flex h-9 w-9 items-center justify-center rounded-lg border',
            iconTone
          )}
        >
          <Icon className="h-4.5 w-4.5" />
        </div>
      </div>
      <p className="mt-2.5 text-xs text-slate-500">{caption}</p>
    </div>
  );
}

export function DashboardPage() {
  const { currentUser, projects, tasks, getUserById } = useApp();
  const [taskFilter, setTaskFilter] = useState('all');
  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [createProjectOpen, setCreateProjectOpen] = useState(false);

  const activeProjects = useMemo(
    () => projects.filter((p) => p.status === 'active'),
    [projects]
  );

  const myTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.assigneeId === currentUser?.id)
        .sort((a, b) => {
          if (a.status === 'completed' && b.status !== 'completed') return 1;
          if (a.status !== 'completed' && b.status === 'completed') return -1;
          return (a.dueDate || '9999-99-99').localeCompare(b.dueDate || '9999-99-99');
        }),
    [tasks, currentUser?.id]
  );

  const filteredMyTasks = useMemo(() => {
    if (taskFilter === 'all') return myTasks;
    return myTasks.filter((t) => t.status === taskFilter);
  }, [myTasks, taskFilter]);

  const metrics = useMemo(() => {
    const inProgress = myTasks.filter((t) => t.status === 'in_progress').length;
    const completed = myTasks.filter((t) => t.status === 'completed').length;
    const overdue = myTasks.filter((t) => isOverdue(t.dueDate, t.status)).length;
    const dueSoon = myTasks.filter((t) => isDueSoon(t.dueDate, t.status, 4)).length;
    return { inProgress, completed, overdue, dueSoon };
  }, [myTasks]);

  const upcomingDeadlines = useMemo(() => {
    return tasks
      .filter((t) => t.status !== 'completed' && t.dueDate)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 5);
  }, [tasks]);

  const projectMap = useMemo(() => {
    const map = {};
    projects.forEach((p) => {
      map[p.id] = p;
    });
    return map;
  }, [projects]);

  const selectedTask = tasks.find((t) => t.id === selectedTaskId) || null;
  const firstName = currentUser?.fullName?.split(' ')[0] || 'there';

  return (
    <div className="space-y-6">
      {/* Greeting header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-navy-900">
            Good to see you, {firstName}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Here is an overview of your active projects, tasks, and upcoming deadlines.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/projects">
            <Button variant="secondary" size="sm">
              View All Projects
            </Button>
          </Link>
          <Button size="sm" onClick={() => setCreateProjectOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            Create Project
          </Button>
        </div>
      </div>

      {/* KPI Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Active Projects"
          value={activeProjects.length}
          caption={`${projects.length} total across workspace`}
          icon={FolderKanban}
          iconTone="bg-navy-50 border-navy-100 text-navy-700"
        />
        <MetricCard
          label="In Progress"
          value={metrics.inProgress}
          caption={`Of ${myTasks.length} tasks assigned to you`}
          icon={Clock}
          iconTone="bg-blue-50 border-blue-200 text-blue-700"
        />
        <MetricCard
          label="Completed Tasks"
          value={metrics.completed}
          caption="Finished deliverables assigned to you"
          icon={CheckCircle2}
          iconTone="bg-emerald-50 border-emerald-200 text-emerald-700"
        />
        <MetricCard
          label="Overdue / Due Soon"
          value={metrics.overdue + metrics.dueSoon}
          caption={`${metrics.overdue} overdue · ${metrics.dueSoon} due in next 4 days`}
          icon={AlertTriangle}
          iconTone={
            metrics.overdue > 0
              ? 'bg-rose-50 border-rose-200 text-rose-700'
              : 'bg-amber-50 border-amber-200 text-amber-700'
          }
        />
      </div>

      {/* Main grid: My Tasks + Upcoming Deadlines */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* My Assigned Tasks */}
        <section className="xl:col-span-2 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-sm font-semibold text-navy-900">My Assigned Tasks</h3>
              <p className="text-xs text-slate-500">Click any task to inspect details or add comments.</p>
            </div>
            <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5 self-start sm:self-auto">
              {[
                { id: 'all', label: 'All' },
                { id: 'todo', label: 'To Do' },
                { id: 'in_progress', label: 'In Progress' },
                { id: 'completed', label: 'Done' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTaskFilter(tab.id)}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
                    taskFilter === tab.id
                      ? 'bg-white text-navy-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredMyTasks.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <p className="text-sm font-medium text-navy-900">No tasks match this filter</p>
              <p className="mt-1 text-xs text-slate-500">
                Try switching the status tab or opening a project board to add tasks.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredMyTasks.map((task) => {
                const project = projectMap[task.projectId];
                const overdue = isOverdue(task.dueDate, task.status);
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => setSelectedTaskId(task.id)}
                    className="flex w-full flex-col gap-2 px-5 py-3.5 text-left transition-colors hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between cursor-pointer"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="shrink-0 font-mono text-[11px] font-medium text-slate-400">
                          {project?.keyPrefix}-{task.taskNumber}
                        </span>
                        <span
                          className={cn(
                            'truncate text-sm font-medium text-navy-900',
                            task.status === 'completed' && 'line-through text-slate-400'
                          )}
                        >
                          {task.title}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: project?.color || '#1E3A5F' }}
                        />
                        <span className="truncate">{project?.name}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <PriorityBadge priority={task.priority} />
                      <StatusBadge status={task.status} />
                      {task.dueDate && (
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 text-xs tabular-nums',
                            overdue ? 'font-medium text-rose-600' : 'text-slate-500'
                          )}
                        >
                          <Calendar className="h-3 w-3" />
                          {formatDate(task.dueDate)}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Upcoming Deadlines */}
        <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4">
            <h3 className="text-sm font-semibold text-navy-900">Upcoming Deadlines</h3>
            <p className="text-xs text-slate-500">Open tasks ordered by due date.</p>
          </div>

          <div className="divide-y divide-slate-100">
            {upcomingDeadlines.length === 0 ? (
              <div className="px-5 py-10 text-center text-xs text-slate-500">
                No upcoming deadlines right now.
              </div>
            ) : (
              upcomingDeadlines.map((task) => {
                const project = projectMap[task.projectId];
                const overdue = isOverdue(task.dueDate, task.status);
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => setSelectedTaskId(task.id)}
                    className="flex w-full items-start justify-between gap-3 px-5 py-3.5 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-navy-900">{task.title}</p>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {project?.name}
                      </p>
                    </div>
                    <span
                      className={cn(
                        'shrink-0 rounded-md border px-2 py-0.5 text-[11px] font-medium tabular-nums',
                        overdue
                          ? 'border-rose-200 bg-rose-50 text-rose-700'
                          : 'border-slate-200 bg-slate-50 text-slate-600'
                      )}
                    >
                      {overdue ? 'Overdue · ' : ''}
                      {formatDate(task.dueDate)}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* Recent Projects Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-navy-900">Active Projects</h3>
          <Link
            to="/projects"
            className="inline-flex items-center gap-1 text-xs font-medium text-navy-700 hover:text-navy-900"
          >
            <span>Manage projects</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {activeProjects.map((project) => {
            const pTasks = tasks.filter((t) => t.projectId === project.id);
            const doneCount = pTasks.filter((t) => t.status === 'completed').length;
            const pct = pTasks.length > 0 ? Math.round((doneCount / pTasks.length) * 100) : 0;
            const members = project.members.map((m) => getUserById(m.userId)).filter(Boolean);

            return (
              <Link
                key={project.id}
                to={`/projects/${project.id}`}
                className="group rounded-xl border border-slate-200 bg-white p-5 transition-all duration-150 hover:border-slate-300 hover:shadow-xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold text-white"
                      style={{ backgroundColor: project.color || '#1E3A5F' }}
                    >
                      {project.keyPrefix}
                    </span>
                    <div className="min-w-0">
                      <h4 className="truncate text-sm font-semibold text-navy-900 group-hover:text-navy-700">
                        {project.name}
                      </h4>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {pTasks.length} {pTasks.length === 1 ? 'task' : 'tasks'}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-slate-300 transition-colors group-hover:text-navy-700" />
                </div>

                <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-500">
                  {project.description || 'No description provided.'}
                </p>

                <div className="mt-4">
                  <div className="mb-1.5 flex items-center justify-between text-[11px]">
                    <span className="font-medium text-slate-600">Progress</span>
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
                  <span className="text-[11px] text-slate-500 tabular-nums">
                    {doneCount}/{pTasks.length} completed
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <TaskDetailDrawer
        task={selectedTask}
        open={Boolean(selectedTask)}
        onClose={() => setSelectedTaskId(null)}
      />

      <CreateProjectModal
        open={createProjectOpen}
        onClose={() => setCreateProjectOpen(false)}
      />
    </div>
  );
}
