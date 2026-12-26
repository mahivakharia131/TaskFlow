import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env, isSupabaseConfigured, isAdminConfigured } from './supabase.js';
import routes from './routes.js';

const app = express();

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.clientOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: false,
  })
);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    ...(process.env.NODE_ENV !== 'production'
      ? {
          supabaseConfigured: isSupabaseConfigured,
          adminConfigured: isAdminConfigured,
        }
      : {}),
    timestamp: new Date().toISOString(),
  });
});

app.use('/api', routes);

app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found.' });
});

app.use((err, req, res, _next) => {
  const status = err.status || (err.message === 'Not allowed by CORS' ? 403 : 500);
  if (status >= 500) {
    console.error('[TaskFlow API Error]', err.message);
  }
  res.status(status).json({
    error: status >= 500 ? 'Internal server error.' : err.message,
  });
});

app.listen(env.port, () => {
  console.log(`TaskFlow API listening on http://localhost:${env.port}`);
  if (!isSupabaseConfigured) {
    console.warn('Warning: SUPABASE_ANON_KEY is not set in server/.env yet.');
  }
  if (!isAdminConfigured) {
    console.warn(
      'Warning: SUPABASE_SERVICE_ROLE_KEY is not set in server/.env (needed for inviting members by email).'
    );
  }
});
