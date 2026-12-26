import React, { createContext, useContext, useState, useCallback, useEffect, useMemo } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { apiRequest } from '../lib/api';
import { createId, generateKeyPrefix } from '../lib/utils';

const AppContext = createContext(null);

const EMPTY_DATA = {
  currentUser: null,
  users: [],
  projects: [],
  boards: [],
  tasks: [],
  comments: [],
};

export function AppProvider({ children }) {
  const [session, setSession] = useState(null);
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState('');
  const [data, setData] = useState(EMPTY_DATA);
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'success') => {
    const id = createId('toast');
    setToasts((prev) => [...prev, { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshWorkspace = useCallback(async () => {
    if (!supabase) return;
    setDataLoading(true);
    setDataError('');
    try {
      const payload = await apiRequest('/workspace');
      setData({
        currentUser: payload.currentUser,
        users: payload.users || [],
        projects: payload.projects || [],
        boards: payload.boards || [],
        tasks: payload.tasks || [],
        comments: payload.comments || [],
      });
    } catch (err) {
      setDataError(err.message || 'Failed to load workspace data.');
      addToast(err.message || 'Failed to load workspace data.', 'error');
    } finally {
      setDataLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    if (!supabase) return;
    let active = true;

    supabase.auth.getSession().then(({ data: sessionData }) => {
      if (!active) return;
      setSession(sessionData?.session || null);
      setAuthReady(true);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      if (!nextSession) {
        setData(EMPTY_DATA);
        setDataError('');
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (session?.access_token) {
      refreshWorkspace();
    }
  }, [session?.access_token, refreshWorkspace]);

  const isAuthenticated = Boolean(session?.user);

  const currentUser = useMemo(() => {
    if (data.currentUser) return data.currentUser;
    if (!session?.user) return null;
    return {
      id: session.user.id,
      email: session.user.email || '',
      fullName:
        session.user.user_metadata?.full_name ||
        session.user.email?.split('@')[0] ||
        'User',
      jobTitle: session.user.user_metadata?.job_title || '',
      avatarColor: '#1E3A5F',
    };
  }, [data.currentUser, session]);

  const getUserById = useCallback(
    (userId) => data.users.find((u) => u.id === userId) || null,
    [data.users]
  );

  // ---------- Auth ----------
  const login = useCallback(
    async (email, password) => {
      if (!supabase) {
        return { error: 'Supabase is not configured. Add VITE_SUPABASE_ANON_KEY in client/.env.' };
      }
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) return { error: error.message };
      addToast('Signed in to TaskFlow.');
      return { error: null };
    },
    [addToast]
  );

  const register = useCallback(
    async ({ fullName, email, password, jobTitle }) => {
      if (!supabase) {
        return { error: 'Supabase is not configured. Add VITE_SUPABASE_ANON_KEY in client/.env.' };
      }
      if (!fullName?.trim() || !email?.trim() || !password) {
        return { error: 'All required fields must be filled in.' };
      }
      if (password.length < 8) {
        return { error: 'Password must be at least 8 characters long.' };
      }

      const { data: res, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            job_title: jobTitle?.trim() || '',
          },
        },
      });
      if (error) return { error: error.message };
      if (!res.session) {
        return {
          error: null,
          needsConfirmation: true,
        };
      }
      addToast(`Welcome to TaskFlow, ${fullName.trim().split(' ')[0]}.`);
      return { error: null, needsConfirmation: false };
    },
    [addToast]
  );

  const logout = useCallback(async () => {
    if (supabase) await supabase.auth.signOut();
    setSession(null);
    setData(EMPTY_DATA);
    addToast('Signed out successfully.', 'info');
  }, [addToast]);

  const updateProfile = useCallback(
    async ({ fullName, jobTitle }) => {
      const { user } = await apiRequest('/me', {
        method: 'PATCH',
        body: { fullName: fullName.trim(), jobTitle: jobTitle?.trim() || '' },
      });
      setData((prev) => ({
        ...prev,
        currentUser: user,
        users: prev.users.map((u) => (u.id === user.id ? user : u)),
      }));
      addToast('Profile updated.');
      return user;
    },
    [addToast]
  );

  // ---------- Projects ----------
  const createProject = useCallback(
    async ({ name, description, keyPrefix, color }) => {
      const { project, boards } = await apiRequest('/projects', {
        method: 'POST',
        body: {
          name: name.trim(),
          keyPrefix: (keyPrefix?.trim() || generateKeyPrefix(name)).toUpperCase().slice(0, 6),
          description: description?.trim() || '',
          color: color || '#1E3A5F',
        },
      });
      setData((prev) => ({
        ...prev,
        projects: [project, ...prev.projects],
        boards: [...prev.boards, ...(boards || [])],
      }));
      addToast(`Project "${project.name}" created.`);
      return project;
    },
    [addToast]
  );

  const updateProject = useCallback(
    async (projectId, updates) => {
      try {
        const { project } = await apiRequest(`/projects/${projectId}`, {
          method: 'PATCH',
          body: updates,
        });
        setData((prev) => ({
          ...prev,
          projects: prev.projects.map((p) => (p.id === projectId ? project : p)),
        }));
        addToast('Project settings saved.');
        return project;
      } catch (err) {
        addToast(err.message, 'error');
        throw err;
      }
    },
    [addToast]
  );

  const deleteProject = useCallback(
    async (projectId) => {
      try {
        await apiRequest(`/projects/${projectId}`, { method: 'DELETE' });
        setData((prev) => {
          const removedTaskIds = new Set(
            prev.tasks.filter((t) => t.projectId === projectId).map((t) => t.id)
          );
          return {
            ...prev,
            projects: prev.projects.filter((p) => p.id !== projectId),
            boards: prev.boards.filter((b) => b.projectId !== projectId),
            tasks: prev.tasks.filter((t) => t.projectId !== projectId),
            comments: prev.comments.filter((c) => !removedTaskIds.has(c.taskId)),
          };
        });
        addToast('Project deleted.', 'info');
      } catch (err) {
        addToast(err.message, 'error');
        throw err;
      }
    },
    [addToast]
  );

  // ---------- Members ----------
  const addProjectMember = useCallback(
    async (projectId, email, role = 'member') => {
      try {
        const { member, user } = await apiRequest(`/projects/${projectId}/members`, {
          method: 'POST',
          body: { email: email.trim(), role },
        });
        setData((prev) => ({
          ...prev,
          users: prev.users.some((u) => u.id === user.id) ? prev.users : [...prev.users, user],
          projects: prev.projects.map((p) =>
            p.id === projectId ? { ...p, members: [...p.members, member] } : p
          ),
        }));
        addToast(`Added ${user.fullName} to the project.`);
        return { error: null };
      } catch (err) {
        return { error: err.message };
      }
    },
    [addToast]
  );

  const updateMemberRole = useCallback(
    async (projectId, userId, role) => {
      try {
        const { member } = await apiRequest(`/projects/${projectId}/members/${userId}`, {
          method: 'PATCH',
          body: { role },
        });
        setData((prev) => ({
          ...prev,
          projects: prev.projects.map((p) =>
            p.id === projectId
              ? {
                  ...p,
                  members: p.members.map((m) => (m.userId === userId ? member : m)),
                }
              : p
          ),
        }));
        addToast('Member role updated.');
      } catch (err) {
        addToast(err.message, 'error');
      }
    },
    [addToast]
  );

  const removeProjectMember = useCallback(
    async (projectId, userId) => {
      try {
        await apiRequest(`/projects/${projectId}/members/${userId}`, { method: 'DELETE' });
        setData((prev) => ({
          ...prev,
          projects: prev.projects.map((p) =>
            p.id === projectId
              ? { ...p, members: p.members.filter((m) => m.userId !== userId) }
              : p
          ),
          tasks: prev.tasks.map((t) =>
            t.projectId === projectId && t.assigneeId === userId
              ? { ...t, assigneeId: null }
              : t
          ),
        }));
        addToast('Member removed from project.', 'info');
      } catch (err) {
        addToast(err.message, 'error');
      }
    },
    [addToast]
  );

  // ---------- Boards ----------
  const createBoard = useCallback(
    async (projectId, { name, description }) => {
      try {
        const { board } = await apiRequest(`/projects/${projectId}/boards`, {
          method: 'POST',
          body: { name: name.trim(), description: description?.trim() || '' },
        });
        setData((prev) => ({ ...prev, boards: [...prev.boards, board] }));
        addToast(`Board "${board.name}" created.`);
        return board;
      } catch (err) {
        addToast(err.message, 'error');
        throw err;
      }
    },
    [addToast]
  );

  const deleteBoard = useCallback(
    async (boardId) => {
      try {
        await apiRequest(`/boards/${boardId}`, { method: 'DELETE' });
        setData((prev) => {
          const removedTaskIds = new Set(
            prev.tasks.filter((t) => t.boardId === boardId).map((t) => t.id)
          );
          return {
            ...prev,
            boards: prev.boards.filter((b) => b.id !== boardId),
            tasks: prev.tasks.filter((t) => t.boardId !== boardId),
            comments: prev.comments.filter((c) => !removedTaskIds.has(c.taskId)),
          };
        });
        addToast('Board deleted.', 'info');
      } catch (err) {
        addToast(err.message, 'error');
      }
    },
    [addToast]
  );

  // ---------- Tasks ----------
  const createTask = useCallback(
    async ({ projectId, boardId, title, description, status, priority, dueDate, assigneeId }) => {
      const { task } = await apiRequest('/tasks', {
        method: 'POST',
        body: {
          projectId,
          boardId,
          title: title.trim(),
          description: description?.trim() || '',
          status: status || 'todo',
          priority: priority || 'medium',
          dueDate: dueDate || null,
          assigneeId: assigneeId || null,
        },
      });
      setData((prev) => ({ ...prev, tasks: [task, ...prev.tasks] }));
      addToast('Task created.');
      return task;
    },
    [addToast]
  );

  const updateTask = useCallback(
    async (taskId, updates, silent = false) => {
      try {
        const body = { ...updates };
        if ('dueDate' in body) body.dueDate = body.dueDate || null;
        if ('assigneeId' in body) body.assigneeId = body.assigneeId || null;

        const { task } = await apiRequest(`/tasks/${taskId}`, {
          method: 'PATCH',
          body,
        });
        setData((prev) => ({
          ...prev,
          tasks: prev.tasks.map((t) => (t.id === taskId ? task : t)),
        }));
        if (!silent) addToast('Task updated.');
        return task;
      } catch (err) {
        addToast(err.message, 'error');
        throw err;
      }
    },
    [addToast]
  );

  const moveTaskStatus = useCallback(
    async (taskId, newStatus) => {
      let previousStatus = null;
      setData((prev) => {
        const existing = prev.tasks.find((t) => t.id === taskId);
        if (!existing || existing.status === newStatus) return prev;
        previousStatus = existing.status;
        return {
          ...prev,
          tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t)),
        };
      });
      if (!previousStatus) return;

      try {
        const { task } = await apiRequest(`/tasks/${taskId}`, {
          method: 'PATCH',
          body: { status: newStatus },
        });
        setData((prev) => ({
          ...prev,
          tasks: prev.tasks.map((t) => (t.id === taskId ? task : t)),
        }));
      } catch (err) {
        // Revert optimistic update on failure
        setData((prev) => ({
          ...prev,
          tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, status: previousStatus } : t)),
        }));
        addToast(err.message, 'error');
      }
    },
    [addToast]
  );

  const deleteTask = useCallback(
    async (taskId) => {
      try {
        await apiRequest(`/tasks/${taskId}`, { method: 'DELETE' });
        setData((prev) => ({
          ...prev,
          tasks: prev.tasks.filter((t) => t.id !== taskId),
          comments: prev.comments.filter((c) => c.taskId !== taskId),
        }));
        addToast('Task deleted.', 'info');
      } catch (err) {
        addToast(err.message, 'error');
        throw err;
      }
    },
    [addToast]
  );

  // ---------- Comments ----------
  const addComment = useCallback(
    async (taskId, content) => {
      const trimmed = content.trim();
      if (!trimmed) return;
      try {
        const { comment } = await apiRequest(`/tasks/${taskId}/comments`, {
          method: 'POST',
          body: { content: trimmed },
        });
        setData((prev) => ({ ...prev, comments: [...prev.comments, comment] }));
        addToast('Comment posted.');
        return comment;
      } catch (err) {
        addToast(err.message, 'error');
        throw err;
      }
    },
    [addToast]
  );

  const updateComment = useCallback(
    async (commentId, content) => {
      const trimmed = content.trim();
      if (!trimmed) return;
      try {
        const { comment } = await apiRequest(`/comments/${commentId}`, {
          method: 'PATCH',
          body: { content: trimmed },
        });
        setData((prev) => ({
          ...prev,
          comments: prev.comments.map((c) => (c.id === commentId ? comment : c)),
        }));
        addToast('Comment updated.');
        return comment;
      } catch (err) {
        addToast(err.message, 'error');
        throw err;
      }
    },
    [addToast]
  );

  const deleteComment = useCallback(
    async (commentId) => {
      try {
        await apiRequest(`/comments/${commentId}`, { method: 'DELETE' });
        setData((prev) => ({
          ...prev,
          comments: prev.comments.filter((c) => c.id !== commentId),
        }));
        addToast('Comment deleted.', 'info');
      } catch (err) {
        addToast(err.message, 'error');
      }
    },
    [addToast]
  );

  const value = {
    isSupabaseConfigured,
    authReady,
    dataLoading,
    dataError,
    isAuthenticated,
    currentUser,
    users: data.users,
    projects: data.projects,
    boards: data.boards,
    tasks: data.tasks,
    comments: data.comments,
    toasts,
    dismissToast,
    addToast,
    refreshWorkspace,
    getUserById,
    login,
    register,
    logout,
    updateProfile,
    createProject,
    updateProject,
    deleteProject,
    addProjectMember,
    updateMemberRole,
    removeProjectMember,
    createBoard,
    deleteBoard,
    createTask,
    updateTask,
    moveTaskStatus,
    deleteTask,
    addComment,
    updateComment,
    deleteComment,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>');
  return ctx;
}
