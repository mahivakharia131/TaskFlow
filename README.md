# TaskFlow

A full-stack project management web application built for the CodeAlpha Full Stack Development internship. Teams can organize group projects, manage Kanban boards, assign tasks, track priorities and deadlines, and discuss work directly inside task cards with persistent Supabase PostgreSQL storage.

## Features

- User registration, login, logout, and persistent sessions via Supabase Auth
- Protected routes and user profile management
- Personal dashboard with KPI cards, assigned tasks, upcoming deadlines, and active projects
- Create, edit, archive, restore, and delete group projects
- Multiple boards per project with Kanban (drag-and-drop) and list views
- Task CRUD with statuses (`To Do`, `In Progress`, `Completed`), priorities, due dates, filters, and search
- Team member management (invite registered users by email, assign roles, remove members)
- Task comments with create, edit, and delete permissions
- Express REST API with JWT verification, Zod validation, and PostgreSQL Row Level Security (RLS)
- Responsive desktop and mobile interface

## Tech Stack

- **Frontend:** React, Vite, Tailwind CSS, React Router, `@dnd-kit`, `lucide-react`, `@supabase/supabase-js`
- **Backend:** Node.js, Express.js, `@supabase/supabase-js`, `zod`, `helmet`, `cors`, `dotenv`
- **Database & Auth:** Supabase PostgreSQL (triggers, indexes, RLS) and Supabase Authentication

## Project Structure

```text
TaskFlow - CodeAlpha/
├── client/                  # React + Vite + Tailwind CSS frontend
│   ├── src/
│   │   ├── components/      # Reusable UI, layout, projects, boards & tasks components
│   │   ├── context/         # Auth & workspace state provider (AppContext)
│   │   ├── lib/             # Supabase Auth client, API helper & utilities
│   │   └── pages/           # Login, Register, Dashboard, Projects, ProjectDetail, Profile
│   ├── .env.example
│   └── package.json
├── server/                  # Node.js + Express.js REST API
│   ├── src/
│   │   ├── index.js         # Express app setup, CORS, helmet & health check
│   │   ├── supabase.js      # User-scoped RLS client, server-only admin client & auth middleware
│   │   └── routes.js        # REST API endpoints with Zod validation & role checks
│   ├── .env.example
│   └── package.json
├── supabase/
│   └── schema.sql           # Database tables, constraints, indexes, triggers, grants & RLS
├── .gitignore
└── README.md
```

## Database Setup

1. Create a new project in the [Supabase Dashboard](https://supabase.com/dashboard).
2. Open **SQL Editor → New query**, paste the contents of `supabase/schema.sql`, and click **Run** (intended for a fresh project).
3. In **Authentication → URL Configuration**, set:
   - **Site URL:** `http://localhost:5173`
   - **Redirect URLs:** `http://localhost:5173/**` and `http://127.0.0.1:5173/**`
4. Optional for local testing: in **Authentication → Sign In / Providers → Email**, turn **Confirm email** off so newly registered users can sign in immediately.

## Local Setup & Environment Variables

### 1. Install dependencies

```bash
cd server && npm install
cd ../client && npm install
```

### 2. Configure environment files

Copy each `.env.example` file to `.env` and fill in your credentials from Supabase **Project Settings → API Keys**:

**`server/.env`**

```env
PORT=5000
CLIENT_URL=http://localhost:5173,http://127.0.0.1:5173
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=YOUR_SUPABASE_SECRET_OR_SERVICE_ROLE_KEY
```

**`client/.env`**

```env
VITE_API_BASE_URL=http://localhost:5000/api
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
```

> **Security:** Never place `SUPABASE_SERVICE_ROLE_KEY` in `client/.env` or commit `.env` files. On the backend, the service-role client is used strictly to look up registered users by email when inviting project members; all other operations run with the authenticated user's JWT and RLS.

## Running Locally

Start the backend and frontend in separate terminals:

```bash
# Terminal 1 — Backend API (http://localhost:5000)
cd server
npm run dev

# Terminal 2 — Frontend (http://localhost:5173)
cd client
npm run dev
```

Verify the backend is running at `http://localhost:5000/api/health`.

## Production Build (Frontend)

```bash
cd client
npm run build
```
