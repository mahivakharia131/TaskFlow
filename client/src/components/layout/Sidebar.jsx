import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderKanban,
  UserCircle2,
  LogOut,
  Plus,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { cn } from '../../lib/utils';
import { BrandLogo } from './BrandLogo';
import { Avatar } from '../ui/Avatar';

const navItemClass = ({ isActive }) =>
  cn(
    'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150',
    isActive
      ? 'bg-navy-50 text-navy-800 border border-navy-100/80'
      : 'text-slate-600 border border-transparent hover:bg-slate-100 hover:text-navy-900'
  );

export function Sidebar({ open, onClose, onCreateProject }) {
  const { projects, currentUser, logout } = useApp();
  const navigate = useNavigate();

  const activeProjects = projects.filter((p) => p.status === 'active').slice(0, 6);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const sidebarContent = (
    <div className="flex h-full flex-col border-r border-slate-200 bg-white">
      {/* Brand header */}
      <div className="flex h-14 items-center justify-between border-b border-slate-200 px-4 shrink-0">
        <NavLink to="/dashboard" onClick={onClose} className="focus-visible:rounded-lg">
          <BrandLogo />
        </NavLink>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation menu"
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:hidden cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Main navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <div className="space-y-1">
          <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Menu
          </p>
          <NavLink to="/dashboard" onClick={onClose} className={navItemClass}>
            <LayoutDashboard className="h-4 w-4 shrink-0" />
            <span>Dashboard</span>
          </NavLink>
          <NavLink to="/projects" end onClick={onClose} className={navItemClass}>
            <FolderKanban className="h-4 w-4 shrink-0" />
            <span>Projects</span>
          </NavLink>
          <NavLink to="/profile" onClick={onClose} className={navItemClass}>
            <UserCircle2 className="h-4 w-4 shrink-0" />
            <span>Profile</span>
          </NavLink>
        </div>

        {/* Active projects quick links */}
        <div className="space-y-1">
          <div className="flex items-center justify-between px-3 pb-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Active Projects
            </p>
            <button
              type="button"
              onClick={() => {
                onClose?.();
                onCreateProject?.();
              }}
              title="Create new project"
              aria-label="Create new project"
              className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-navy-700 transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
          {activeProjects.length === 0 ? (
            <p className="px-3 py-2 text-xs text-slate-400">No active projects yet.</p>
          ) : (
            activeProjects.map((project) => (
              <NavLink
                key={project.id}
                to={`/projects/${project.id}`}
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-sm transition-colors duration-150',
                    isActive
                      ? 'bg-navy-50 font-medium text-navy-800'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-navy-900'
                  )
                }
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: project.color || '#1E3A5F' }}
                />
                <span className="truncate">{project.name}</span>
              </NavLink>
            ))
          )}
        </div>
      </nav>

      {/* User footer */}
      <div className="border-t border-slate-200 p-3 shrink-0">
        <div className="flex items-center gap-2.5 rounded-lg p-1.5">
          <NavLink
            to="/profile"
            onClick={onClose}
            className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg hover:bg-slate-50 p-1 -m-1 transition-colors"
          >
            <Avatar user={currentUser} size="md" showTitle={false} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-navy-900">
                {currentUser?.fullName}
              </p>
              <p className="truncate text-[11px] text-slate-500">
                {currentUser?.jobTitle || currentUser?.email}
              </p>
            </div>
          </NavLink>
          <button
            type="button"
            onClick={handleLogout}
            title="Sign out"
            aria-label="Sign out"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-600 transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-60">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over sidebar */}
      {open && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={onClose}
          />
          <aside className="relative z-10 h-full w-64 max-w-[82vw] shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
