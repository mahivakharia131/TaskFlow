import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, supabaseAdmin } from './supabase.js';

const router = Router();
router.use(requireAuth);

const inviteHits = new Map();
const INVITE_WINDOW_MS = 15 * 60 * 1000;
const INVITE_MAX = 15;

function enforceInviteRateLimit(key) {
  const now = Date.now();
  if (inviteHits.size > 500) {
    for (const [k, list] of inviteHits) {
      const kept = list.filter((ts) => now - ts < INVITE_WINDOW_MS);
      if (kept.length) inviteHits.set(k, kept);
      else inviteHits.delete(k);
    }
  }
  const recent = (inviteHits.get(key) || []).filter((ts) => now - ts < INVITE_WINDOW_MS);
  if (recent.length >= INVITE_MAX) {
    throw httpError(429, 'Too many member invitations. Please wait before trying again.');
  }
  recent.push(now);
  inviteHits.set(key, recent);
}

const uuidSchema = z.string().uuid();
const statusSchema = z.enum(['todo', 'in_progress', 'completed']);
const prioritySchema = z.enum(['low', 'medium', 'high', 'urgent']);
const roleSchema = z.enum(['admin', 'member']);
const projectStatusSchema = z.enum(['active', 'archived']);
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional();

const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(1).max(100),
  jobTitle: z.string().trim().max(80).optional().default(''),
});

const projectCreateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  keyPrefix: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{2,6}$/),
  description: z.string().trim().max(1000).optional().default(''),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional().default('#1E3A5F'),
});

const projectUpdateSchema = projectCreateSchema.partial().extend({
  status: projectStatusSchema.optional(),
});

const memberAddSchema = z.object({
  email: z.string().trim().email(),
  role: roleSchema.optional().default('member'),
});

const boardCreateSchema = z.object({
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(500).optional().default(''),
});

const taskCreateSchema = z.object({
  projectId: uuidSchema,
  boardId: uuidSchema,
  title: z.string().trim().min(2).max(140),
  description: z.string().trim().max(4000).optional().default(''),
  status: statusSchema.optional().default('todo'),
  priority: prioritySchema.optional().default('medium'),
  dueDate: dateSchema,
  assigneeId: uuidSchema.nullable().optional(),
});

const taskUpdateSchema = z.object({
  title: z.string().trim().min(2).max(140).optional(),
  description: z.string().trim().max(4000).optional(),
  status: statusSchema.optional(),
  priority: prioritySchema.optional(),
  dueDate: dateSchema,
  assigneeId: uuidSchema.nullable().optional(),
  position: z.number().int().min(0).optional(),
});

const commentSchema = z.object({
  content: z.string().trim().min(1).max(2000),
});

const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function parse(schema, input) {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw httpError(400, result.error.issues[0]?.message || 'Invalid request data.');
  }
  return result.data;
}

function assertUuid(value, label = 'ID') {
  if (!uuidSchema.safeParse(value).success) {
    throw httpError(400, `Invalid ${label}.`);
  }
}

function mapDbError(error, fallback = 'Database operation failed.') {
  if (!error) return httpError(500, fallback);
  if (error.code === '23505') return httpError(409, 'A matching record already exists.');
  if (error.code === '23503') return httpError(400, 'Referenced record does not exist.');
  if (error.code === '42501') return httpError(403, 'You do not have permission for this action.');
  if (error.code === 'PGRST116') return httpError(404, 'Record not found.');
  if (error.message?.includes('Assignee must be a member')) {
    return httpError(400, 'Assignee must be a member of the project.');
  }
  return httpError(400, error.message || fallback);
}

const mapProfile = (p) => ({
  id: p.id,
  email: p.email,
  fullName: p.full_name,
  jobTitle: p.job_title || '',
  avatarColor: p.avatar_color || '#1E3A5F',
});

const mapProject = (p, members = []) => ({
  id: p.id,
  name: p.name,
  keyPrefix: p.key_prefix,
  description: p.description || '',
  color: p.color || '#1E3A5F',
  status: p.status,
  ownerId: p.owner_id,
  createdAt: p.created_at,
  members: members.map((m) => ({
    userId: m.user_id,
    role: m.role,
    joinedAt: m.joined_at,
  })),
});

const mapBoard = (b) => ({
  id: b.id,
  projectId: b.project_id,
  name: b.name,
  description: b.description || '',
  position: b.position,
});

const mapTask = (t) => ({
  id: t.id,
  projectId: t.project_id,
  boardId: t.board_id,
  taskNumber: t.task_number,
  title: t.title,
  description: t.description || '',
  status: t.status,
  priority: t.priority,
  dueDate: t.due_date || '',
  position: t.position,
  assigneeId: t.assignee_id || null,
  createdBy: t.created_by,
  completedAt: t.completed_at,
  createdAt: t.created_at,
  updatedAt: t.updated_at,
});

const mapComment = (c) => ({
  id: c.id,
  taskId: c.task_id,
  authorId: c.author_id,
  content: c.content,
  isEdited: c.is_edited,
  createdAt: c.created_at,
});

async function getMemberRole(db, projectId, userId) {
  const { data } = await db
    .from('project_members')
    .select('role')
    .eq('project_id', projectId)
    .eq('user_id', userId)
    .maybeSingle();
  return data?.role || null;
}

// ---------- Profile & Bootstrap ----------
router.get(
  '/me',
  asyncHandler(async (req, res) => {
    const { data, error } = await req.db
      .from('profiles')
      .select('*')
      .eq('id', req.user.id)
      .single();
    if (error) throw mapDbError(error, 'Profile not found.');
    res.json({ user: mapProfile(data) });
  })
);

router.patch(
  '/me',
  asyncHandler(async (req, res) => {
    const body = parse(profileUpdateSchema, req.body);
    const { data, error } = await req.db
      .from('profiles')
      .update({ full_name: body.fullName, job_title: body.jobTitle })
      .eq('id', req.user.id)
      .select('*')
      .single();
    if (error) throw mapDbError(error);
    res.json({ user: mapProfile(data) });
  })
);

router.get(
  '/workspace',
  asyncHandler(async (req, res) => {
    const [meRes, projectsRes, membersRes, profilesRes, boardsRes, tasksRes, commentsRes] =
      await Promise.all([
        req.db.from('profiles').select('*').eq('id', req.user.id).single(),
        req.db.from('projects').select('*').order('created_at', { ascending: false }),
        req.db.from('project_members').select('*').order('joined_at', { ascending: true }),
        req.db.from('profiles').select('*'),
        req.db.from('boards').select('*').order('position', { ascending: true }),
        req.db.from('tasks').select('*').order('created_at', { ascending: false }),
        req.db.from('task_comments').select('*').order('created_at', { ascending: true }),
      ]);

    const firstError =
      meRes.error ||
      projectsRes.error ||
      membersRes.error ||
      profilesRes.error ||
      boardsRes.error ||
      tasksRes.error ||
      commentsRes.error;
    if (firstError) throw mapDbError(firstError);

    const membersByProject = new Map();
    for (const m of membersRes.data || []) {
      if (!membersByProject.has(m.project_id)) membersByProject.set(m.project_id, []);
      membersByProject.get(m.project_id).push(m);
    }

    res.json({
      currentUser: mapProfile(meRes.data),
      users: (profilesRes.data || []).map(mapProfile),
      projects: (projectsRes.data || []).map((p) => mapProject(p, membersByProject.get(p.id) || [])),
      boards: (boardsRes.data || []).map(mapBoard),
      tasks: (tasksRes.data || []).map(mapTask),
      comments: (commentsRes.data || []).map(mapComment),
    });
  })
);

// ---------- Projects ----------
router.post(
  '/projects',
  asyncHandler(async (req, res) => {
    const body = parse(projectCreateSchema, req.body);
    const { data: project, error } = await req.db
      .from('projects')
      .insert({
        name: body.name,
        key_prefix: body.keyPrefix,
        description: body.description,
        color: body.color,
        owner_id: req.user.id,
      })
      .select('*')
      .single();
    if (error) throw mapDbError(error);

    // Fetch trigger-created owner membership and default Main Board
    const [membersRes, boardsRes] = await Promise.all([
      req.db.from('project_members').select('*').eq('project_id', project.id),
      req.db.from('boards').select('*').eq('project_id', project.id).order('position'),
    ]);

    res.status(201).json({
      project: mapProject(project, membersRes.data || []),
      boards: (boardsRes.data || []).map(mapBoard),
    });
  })
);

router.patch(
  '/projects/:projectId',
  asyncHandler(async (req, res) => {
    assertUuid(req.params.projectId, 'project ID');
    const body = parse(projectUpdateSchema, req.body);
    const updates = {};
    if (body.name !== undefined) updates.name = body.name;
    if (body.keyPrefix !== undefined) updates.key_prefix = body.keyPrefix;
    if (body.description !== undefined) updates.description = body.description;
    if (body.color !== undefined) updates.color = body.color;
    if (body.status !== undefined) updates.status = body.status;
    if (Object.keys(updates).length === 0) {
      throw httpError(400, 'No valid fields provided to update.');
    }

    const { data, error } = await req.db
      .from('projects')
      .update(updates)
      .eq('id', req.params.projectId)
      .select('*')
      .single();
    if (error) throw mapDbError(error);

    const { data: members } = await req.db
      .from('project_members')
      .select('*')
      .eq('project_id', data.id);
    res.json({ project: mapProject(data, members || []) });
  })
);

router.delete(
  '/projects/:projectId',
  asyncHandler(async (req, res) => {
    assertUuid(req.params.projectId, 'project ID');
    const role = await getMemberRole(req.db, req.params.projectId, req.user.id);
    if (role !== 'owner') throw httpError(403, 'Only the project owner can delete this project.');

    const { data, error } = await req.db
      .from('projects')
      .delete()
      .eq('id', req.params.projectId)
      .select('id')
      .maybeSingle();
    if (error) throw mapDbError(error);
    if (!data) throw httpError(404, 'Project not found or permission denied.');
    res.json({ deleted: true });
  })
);

// ---------- Members ----------
router.post(
  '/projects/:projectId/members',
  asyncHandler(async (req, res) => {
    assertUuid(req.params.projectId, 'project ID');
    const role = await getMemberRole(req.db, req.params.projectId, req.user.id);
    if (role !== 'owner' && role !== 'admin') {
      throw httpError(403, 'Only owners and admins can add project members.');
    }

    enforceInviteRateLimit(`${req.user.id}:${req.ip}`);

    const body = parse(memberAddSchema, req.body);
    if (!supabaseAdmin) {
      throw httpError(
        503,
        'Server SUPABASE_SERVICE_ROLE_KEY is required to look up users by email.'
      );
    }

    const { data: targetProfile, error: lookupError } = await supabaseAdmin
      .from('profiles')
      .select('id, email, full_name, job_title, avatar_color')
      .eq('email', body.email.toLowerCase())
      .maybeSingle();

    if (lookupError) throw mapDbError(lookupError);
    if (!targetProfile) {
      throw httpError(404, 'No registered user found for that email address.');
    }

    const { data: inserted, error } = await req.db
      .from('project_members')
      .insert({
        project_id: req.params.projectId,
        user_id: targetProfile.id,
        role: body.role,
      })
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw httpError(409, 'That user is already a member of this project.');
      }
      throw mapDbError(error);
    }

    res.status(201).json({
      member: {
        userId: inserted.user_id,
        role: inserted.role,
        joinedAt: inserted.joined_at,
      },
      user: mapProfile(targetProfile),
    });
  })
);

router.patch(
  '/projects/:projectId/members/:userId',
  asyncHandler(async (req, res) => {
    assertUuid(req.params.projectId, 'project ID');
    assertUuid(req.params.userId, 'user ID');
    const body = parse(z.object({ role: roleSchema }), req.body);

    const { data, error } = await req.db
      .from('project_members')
      .update({ role: body.role })
      .eq('project_id', req.params.projectId)
      .eq('user_id', req.params.userId)
      .select('*')
      .maybeSingle();
    if (error) throw mapDbError(error);
    if (!data) throw httpError(403, 'Member not found or role change not permitted.');

    res.json({
      member: { userId: data.user_id, role: data.role, joinedAt: data.joined_at },
    });
  })
);

router.delete(
  '/projects/:projectId/members/:userId',
  asyncHandler(async (req, res) => {
    assertUuid(req.params.projectId, 'project ID');
    assertUuid(req.params.userId, 'user ID');

    const { data, error } = await req.db
      .from('project_members')
      .delete()
      .eq('project_id', req.params.projectId)
      .eq('user_id', req.params.userId)
      .select('id')
      .maybeSingle();
    if (error) throw mapDbError(error);
    if (!data) throw httpError(403, 'Member not found or removal not permitted.');
    res.json({ deleted: true });
  })
);

// ---------- Boards ----------
router.post(
  '/projects/:projectId/boards',
  asyncHandler(async (req, res) => {
    assertUuid(req.params.projectId, 'project ID');
    const body = parse(boardCreateSchema, req.body);

    const { data: existing } = await req.db
      .from('boards')
      .select('position')
      .eq('project_id', req.params.projectId)
      .order('position', { ascending: false })
      .limit(1);

    const nextPos = (existing?.[0]?.position ?? -1) + 1;
    const { data, error } = await req.db
      .from('boards')
      .insert({
        project_id: req.params.projectId,
        name: body.name,
        description: body.description,
        position: nextPos,
      })
      .select('*')
      .single();
    if (error) throw mapDbError(error);
    res.status(201).json({ board: mapBoard(data) });
  })
);

router.delete(
  '/boards/:boardId',
  asyncHandler(async (req, res) => {
    assertUuid(req.params.boardId, 'board ID');
    const { data, error } = await req.db
      .from('boards')
      .delete()
      .eq('id', req.params.boardId)
      .select('id')
      .maybeSingle();
    if (error) throw mapDbError(error);
    if (!data) throw httpError(403, 'Board not found or deletion not permitted.');
    res.json({ deleted: true });
  })
);

// ---------- Tasks ----------
router.post(
  '/tasks',
  asyncHandler(async (req, res) => {
    const body = parse(taskCreateSchema, req.body);
    const { data, error } = await req.db
      .from('tasks')
      .insert({
        project_id: body.projectId,
        board_id: body.boardId,
        task_number: 0, // assigned atomically by trigger
        title: body.title,
        description: body.description,
        status: body.status,
        priority: body.priority,
        due_date: body.dueDate || null,
        assignee_id: body.assigneeId || null,
        created_by: req.user.id,
      })
      .select('*')
      .single();
    if (error) throw mapDbError(error);
    res.status(201).json({ task: mapTask(data) });
  })
);

router.patch(
  '/tasks/:taskId',
  asyncHandler(async (req, res) => {
    assertUuid(req.params.taskId, 'task ID');
    const body = parse(taskUpdateSchema, req.body);
    const updates = {};
    if (body.title !== undefined) updates.title = body.title;
    if (body.description !== undefined) updates.description = body.description;
    if (body.status !== undefined) updates.status = body.status;
    if (body.priority !== undefined) updates.priority = body.priority;
    if (body.dueDate !== undefined) updates.due_date = body.dueDate || null;
    if (body.assigneeId !== undefined) updates.assignee_id = body.assigneeId || null;
    if (body.position !== undefined) updates.position = body.position;
    if (Object.keys(updates).length === 0) {
      throw httpError(400, 'No valid fields provided to update.');
    }

    const { data, error } = await req.db
      .from('tasks')
      .update(updates)
      .eq('id', req.params.taskId)
      .select('*')
      .single();
    if (error) throw mapDbError(error);
    res.json({ task: mapTask(data) });
  })
);

router.delete(
  '/tasks/:taskId',
  asyncHandler(async (req, res) => {
    assertUuid(req.params.taskId, 'task ID');
    const { data, error } = await req.db
      .from('tasks')
      .delete()
      .eq('id', req.params.taskId)
      .select('id')
      .maybeSingle();
    if (error) throw mapDbError(error);
    if (!data) throw httpError(404, 'Task not found or deletion not permitted.');
    res.json({ deleted: true });
  })
);

// ---------- Comments ----------
router.post(
  '/tasks/:taskId/comments',
  asyncHandler(async (req, res) => {
    assertUuid(req.params.taskId, 'task ID');
    const body = parse(commentSchema, req.body);
    const { data, error } = await req.db
      .from('task_comments')
      .insert({
        task_id: req.params.taskId,
        author_id: req.user.id,
        content: body.content,
      })
      .select('*')
      .single();
    if (error) throw mapDbError(error);
    res.status(201).json({ comment: mapComment(data) });
  })
);

router.patch(
  '/comments/:commentId',
  asyncHandler(async (req, res) => {
    assertUuid(req.params.commentId, 'comment ID');
    const body = parse(commentSchema, req.body);
    const { data, error } = await req.db
      .from('task_comments')
      .update({ content: body.content, is_edited: true })
      .eq('id', req.params.commentId)
      .select('*')
      .single();
    if (error) throw mapDbError(error);
    res.json({ comment: mapComment(data) });
  })
);

router.delete(
  '/comments/:commentId',
  asyncHandler(async (req, res) => {
    assertUuid(req.params.commentId, 'comment ID');
    const { data, error } = await req.db
      .from('task_comments')
      .delete()
      .eq('id', req.params.commentId)
      .select('id')
      .maybeSingle();
    if (error) throw mapDbError(error);
    if (!data) throw httpError(403, 'Comment not found or deletion not permitted.');
    res.json({ deleted: true });
  })
);

export default router;
