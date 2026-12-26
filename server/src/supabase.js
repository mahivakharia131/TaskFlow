import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

export const env = {
  port: Number(process.env.PORT) || 5000,
  clientOrigins: (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  supabaseUrl: (process.env.SUPABASE_URL || '').trim(),
  supabaseAnonKey: (process.env.SUPABASE_ANON_KEY || '').trim(),
  supabaseServiceRoleKey: (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim(),
};

export const isSupabaseConfigured = Boolean(
  env.supabaseUrl &&
    env.supabaseAnonKey &&
    !env.supabaseAnonKey.startsWith('YOUR_')
);

export const isAdminConfigured = Boolean(
  env.supabaseUrl &&
    env.supabaseServiceRoleKey &&
    !env.supabaseServiceRoleKey.startsWith('YOUR_')
);

const authOptions = { auth: { autoRefreshToken: false, persistSession: false } };

export const supabaseAdmin = isAdminConfigured
  ? createClient(env.supabaseUrl, env.supabaseServiceRoleKey, authOptions)
  : null;

export function createUserClient(accessToken) {
  return createClient(env.supabaseUrl, env.supabaseAnonKey, {
    ...authOptions,
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
}

export async function requireAuth(req, res, next) {
  try {
    if (!isSupabaseConfigured) {
      return res.status(503).json({
        error: 'Supabase is not configured on the server. Add SUPABASE_ANON_KEY in server/.env.',
      });
    }

    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (!token) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    const db = createUserClient(token);
    const { data, error } = await db.auth.getUser(token);
    if (error || !data?.user) {
      return res.status(401).json({ error: 'Invalid or expired session.' });
    }

    req.user = data.user;
    req.db = db;
    return next();
  } catch (err) {
    return next(err);
  }
}
