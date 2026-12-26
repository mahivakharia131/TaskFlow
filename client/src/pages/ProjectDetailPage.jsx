import React, { useMemo, useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  Search,
  LayoutGrid,
  List,
  Users,
  Settings,
  Kanban,
  Calendar,
  MessageSquare,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { cn, PRIORITY_OPTIONS, formatDate, isOverdue } from '../lib/utils';
import { Button } from '../components/ui/Button';
import { Input, Select, Field, Textarea } from '../components/ui/Input';
import { Avatar, AvatarGroup } from '../components/ui/Avatar';
import { StatusBadge, PriorityBadge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { EmptyState } from '../components/ui/EmptyState';
import { KanbanBoard } from '../components/boards/KanbanBoard';
import { MembersPanel } from '../components/projects/MembersPanel';
import { ProjectSettings } from '../components/projects/ProjectSettings';
import { TaskFormModal } from '../components/tasks/TaskFormModal';
import { TaskDetailDrawer } from '../components/tasks/TaskDetailDrawer';

export function ProjectDetailPage() {
  const { projectId } = useParams();
  const { projects, boards, tasks, comments, getUserById, createBoard } = useApp();

  const project = projects.find((p) => p.id === projectId);
  const projectBoards = useMemo(
    () => boards.filter((b) => b.projectId === projectId),
    [boards, projectId]
  );

  const [activeTab, setActiveTab] = useState('board'); // 'board' | 'members' | 'settings'
  const [viewMode, setViewMode] = useState('kanban'); // 'kanban' | 'list'
  const [activeBoardId, setActiveBoardId] = useState(projectBoards[0]?.id || '');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [assigneeFilter, setAssigneeFilter] = useState('all');

  // Modals / Drawers
  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const [createTaskStatus, setCreateTaskStatus] = useState('todo');
  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [newBoardOpen, setNewBoardOpen] = useState(false);
  const [newBoardName, setNewBoardName] = useState('');
  const [newBoardDesc, setNewBoardDesc] = useState('');

  useEffect(() => {
    if (!projectBoards.some((b) => b.id === activeBoardId)) {
      setActiveBoardId(projectBoards[0]?.id || '');
    }
  }, [projectBoards, activeBoardId]);

  const activeBoard = projectBoards.find((b) => b.id === activeBoardId) || projectBoards[0];

  const boardTasks = useMemo(() => {
    if (!activeBoard) return [];
    return tasks.filter((t) => {
      if (t.boardId !== activeBoard.id) return false;
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (assigneeFilter === 'unassigned' && t.assigneeId) return false;
      if (assigneeFilter !== 'all' && assigneeFilter !== 'unassigned' && t.assigneeId !== assigneeFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          t.title.toLowerCase().includes(q) ||
          (t.description || '').toLowerCase().includes(q) ||
          `${project?.keyPrefix}-${t.taskNumber}`.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [tasks, activeBoard, priorityFilter, assigneeFilter, searchQuery, project?.keyPrefix]);

  const projectMembers = useMemo(
    () => (project?.members || []).map((m) => getUserById(m.userId)).filter(Boolean),
    [project?.members, getUserById]
  );

  const commentCountMap = useMemo(() => {
    const map = {};
    comments.forEach((c) => {
      map[c.taskId] = (map[c.taskId] || 0) + 1;
    });
    return map;
  }, [comments]);

  const selectedTask = tasks.find((t) => t.id === selectedTaskId) || null;

  if (!project) {
    return (
      <EmptyState
        icon={Kanban}
        title="Project not found"
        description="This project may have been deleted or the URL may be incorrect."
        action={
          <Link to="/projects">
            <Button variant="secondary">Back to Projects</Button>
          </Link>
        }
      />
    );
  }

  const handleCreateBoard = async (e) => {
    e.preventDefault();
    if (!newBoardName.trim()) return;
    const board = await createBoard(project.id, { name: newBoardName, description: newBoardDesc });
    if (board?.id) setActiveBoardId(board.id);
    setNewBoardName('');
    setNewBoardDesc('');
    setNewBoardOpen(false);
  };

  const openAddTask = (status = 'todo') => {
    setCreateTaskStatus(status);
    setCreateTaskOpen(true);
  };

  const hasFilters =
    searchQuery.trim() !== '' || priorityFilter !== 'all' || assigneeFilter !== 'all';

  return (
    <div className="space-y-5">
      {/* Breadcrumb & Project Header */}
      <div className="space-y-3">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-navy-900 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Projects
        </Link>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3 min-w-0">
            <div
              className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white"
              style={{ backgroundColor: project.color || '#1E3A5F' }}
            >
              {project.keyPrefix}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-semibold tracking-tight text-navy-900">
                  {project.name}
                </h2>
                {project.status === 'archived' && (
                  <span className="rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                    Archived
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-sm text-slate-500 max-w-2xl">
                {project.description || 'Manage boards, task execution, and team assignments.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('members')}
              className="cursor-pointer rounded-full focus-visible:outline-navy-700"
              title="Manage team members"
            >
              <AvatarGroup users={projectMembers} max={4} size="md" />
            </button>
            {activeTab === 'board' && activeBoard && (
              <Button onClick={() => openAddTask('todo')}>
                <Plus className="h-4 w-4" />
                Add Task
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Primary Workspace Tabs */}
      <div className="border-b border-slate-200">
        <nav className="-mb-px flex items-center gap-6 overflow-x-auto">
          {[
            { id: 'board', label: 'Boards', icon: Kanban },
            { id: 'members', label: `Members (${projectMembers.length})`, icon: Users },
            { id: 'settings', label: 'Settings', icon: Settings },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'inline-flex items-center gap-2 border-b-2 pb-3 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer',
                  active
                    ? 'border-navy-700 text-navy-900'
                    : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800'
                )}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'board' && (
        <div className="space-y-4">
          {/* Board Switcher + View Toggle */}
          <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 overflow-x-auto">
                {projectBoards.map((board) => (
                  <button
                    key={board.id}
                    type="button"
                    onClick={() => setActiveBoardId(board.id)}
                    className={cn(
                      'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer',
                      activeBoard?.id === board.id
                        ? 'bg-navy-50 text-navy-800 border border-navy-100'
                        : 'text-slate-600 border border-transparent hover:bg-slate-100 hover:text-navy-900'
                    )}
                  >
                    {board.name}
                  </button>
                ))}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setNewBoardOpen(true)}
                className="text-slate-500"
              >
                <Plus className="h-3.5 w-3.5" />
                New Board
              </Button>
            </div>

            <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5 self-start lg:self-auto">
              <button
                type="button"
                onClick={() => setViewMode('kanban')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
                  viewMode === 'kanban'
                    ? 'bg-white text-navy-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                )}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Board
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
                  viewMode === 'list'
                    ? 'bg-white text-navy-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                )}
              >
                <List className="h-3.5 w-3.5" />
                List
              </button>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <Input
                placeholder="Search tasks by title or key..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8.5 text-xs"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                wrapperClassName="w-40"
                className="text-xs"
                aria-label="Filter by priority"
              >
                <option value="all">All Priorities</option>
                {PRIORITY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>

              <Select
                value={assigneeFilter}
                onChange={(e) => setAssigneeFilter(e.target.value)}
                wrapperClassName="w-44"
                className="text-xs"
                aria-label="Filter by assignee"
              >
                <option value="all">All Assignees</option>
                <option value="unassigned">Unassigned</option>
                {projectMembers.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.fullName}
                  </option>
                ))}
              </Select>

              {hasFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setPriorityFilter('all');
                    setAssigneeFilter('all');
                  }}
                  className="px-2 text-xs font-medium text-navy-700 hover:underline cursor-pointer"
                >
                  Reset filters
                </button>
              )}
            </div>
          </div>

          {/* Kanban or List View */}
          {viewMode === 'kanban' ? (
            <KanbanBoard
              project={project}
              tasks={boardTasks}
              onAddTask={openAddTask}
              onOpenTask={(t) => setSelectedTaskId(t.id)}
            />
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              {boardTasks.length === 0 ? (
                <div className="px-5 py-12 text-center text-sm text-slate-500">
                  No tasks match your current filters.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-4 py-2.5">Key</th>
                        <th className="px-4 py-2.5">Task</th>
                        <th className="px-4 py-2.5">Status</th>
                        <th className="px-4 py-2.5">Priority</th>
                        <th className="px-4 py-2.5">Assignee</th>
                        <th className="px-4 py-2.5">Due Date</th>
                        <th className="px-4 py-2.5 text-right">Comments</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {boardTasks.map((task) => {
                        const assignee = getUserById(task.assigneeId);
                        const overdue = isOverdue(task.dueDate, task.status);
                        return (
                          <tr
                            key={task.id}
                            onClick={() => setSelectedTaskId(task.id)}
                            className="hover:bg-slate-50 transition-colors cursor-pointer"
                          >
                            <td className="px-4 py-3 font-mono text-xs text-slate-400 whitespace-nowrap">
                              {project.keyPrefix}-{task.taskNumber}
                            </td>
                            <td className="px-4 py-3 font-medium text-navy-900 max-w-md truncate">
                              {task.title}
                            </td>
                            <td className="px-4 py-3">
                              <StatusBadge status={task.status} />
                            </td>
                            <td className="px-4 py-3">
                              <PriorityBadge priority={task.priority} />
                            </td>
                            <td className="px-4 py-3">
                              {assignee ? (
                                <div className="flex items-center gap-2">
                                  <Avatar user={assignee} size="xs" showTitle={false} />
                                  <span className="text-xs text-slate-700 whitespace-nowrap">
                                    {assignee.fullName}
                                  </span>
                                </div>
                              ) : (
                                <span className="text-xs text-slate-400">Unassigned</span>
                              )}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              {task.dueDate ? (
                                <span
                                  className={cn(
                                    'inline-flex items-center gap-1 text-xs tabular-nums',
                                    overdue ? 'font-medium text-rose-600' : 'text-slate-600'
                                  )}
                                >
                                  <Calendar className="h-3 w-3" />
                                  {formatDate(task.dueDate)}
                                </span>
                              ) : (
                                <span className="text-xs text-slate-400">—</span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <span className="inline-flex items-center gap-1 text-xs text-slate-500 tabular-nums">
                                <MessageSquare className="h-3 w-3" />
                                {commentCountMap[task.id] || 0}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {activeTab === 'members' && <MembersPanel project={project} />}
      {activeTab === 'settings' && <ProjectSettings project={project} />}

      {/* Create Task Modal */}
      {activeBoard && (
        <TaskFormModal
          open={createTaskOpen}
          onClose={() => setCreateTaskOpen(false)}
          project={project}
          boardId={activeBoard.id}
          initialStatus={createTaskStatus}
        />
      )}

      {/* Task Detail Slide-Over Drawer */}
      <TaskDetailDrawer
        task={selectedTask}
        open={Boolean(selectedTask)}
        onClose={() => setSelectedTaskId(null)}
      />

      {/* New Board Modal */}
      <Modal
        open={newBoardOpen}
        onClose={() => setNewBoardOpen(false)}
        title="Create project board"
        description={`Organize a new sprint or workflow inside ${project.name}.`}
        maxWidth="max-w-md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setNewBoardOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="create-board-form">
              Create Board
            </Button>
          </>
        }
      >
        <form id="create-board-form" onSubmit={handleCreateBoard} className="space-y-4">
          <Field label="Board name" htmlFor="brd-name" required>
            <Input
              id="brd-name"
              placeholder="e.g. Sprint 5, Bug Triage, Launch"
              value={newBoardName}
              onChange={(e) => setNewBoardName(e.target.value)}
              required
              autoFocus
            />
          </Field>
          <Field label="Description" htmlFor="brd-desc">
            <Textarea
              id="brd-desc"
              placeholder="Optional summary for this board..."
              value={newBoardDesc}
              onChange={(e) => setNewBoardDesc(e.target.value)}
              rows={2}
            />
          </Field>
        </form>
      </Modal>
    </div>
  );
}
