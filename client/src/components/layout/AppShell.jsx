import React, { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Menu, Plus, RefreshCw } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Sidebar } from './Sidebar';
import { BrandLogo } from './BrandLogo';
import { Button } from '../ui/Button';
import { CreateProjectModal } from '../projects/CreateProjectModal';

export function AppShell() {
  const { dataLoading, dataError, refreshWorkspace } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [createProjectOpen, setCreateProjectOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const getHeaderTitle = () => {
    if (location.pathname.startsWith('/dashboard')) return 'Dashboard';
    if (location.pathname === '/projects') return 'Projects';
    if (location.pathname.startsWith('/projects/')) return 'Project Workspace';
    if (location.pathname.startsWith('/profile')) return 'Profile & Preferences';
    return 'TaskFlow';
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onCreateProject={() => setCreateProjectOpen(true)}
      />

      <div className="flex min-h-screen flex-col lg:pl-60">
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 backdrop-blur-xs px-4 sm:px-6 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="lg:hidden">
              <BrandLogo compact />
            </div>
            <h1 className="truncate text-sm font-semibold text-navy-900">
              {getHeaderTitle()}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={() => setCreateProjectOpen(true)}
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">New Project</span>
              <span className="sm:hidden">New</span>
            </Button>
          </div>
        </header>

        {/* Main page content */}
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-[1400px]">
            {dataError && (
              <div className="mb-5 flex flex-col gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700 sm:flex-row sm:items-center sm:justify-between">
                <span>{dataError}</span>
                <Button variant="secondary" size="sm" onClick={refreshWorkspace}>
                  <RefreshCw className="h-3.5 w-3.5" />
                  Retry
                </Button>
              </div>
            )}
            {dataLoading ? (
              <div className="flex min-h-[260px] items-center justify-center rounded-xl border border-slate-200 bg-white text-sm text-slate-500">
                Loading workspace data...
              </div>
            ) : (
              <Outlet />
            )}
          </div>
        </main>
      </div>

      <CreateProjectModal
        open={createProjectOpen}
        onClose={() => setCreateProjectOpen(false)}
        onCreated={(project) => {
          setCreateProjectOpen(false);
          navigate(`/projects/${project.id}`);
        }}
      />
    </div>
  );
}
