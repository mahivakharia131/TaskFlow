create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null check (char_length(trim(full_name)) >= 1),
  job_title text not null default '',
  avatar_color text not null default '#1E3A5F' check (avatar_color ~ '^#[0-9A-Fa-f]{6}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 100),
  key_prefix text not null check (key_prefix ~ '^[A-Z0-9]{2,6}$'),
  description text not null default '',
  color text not null default '#1E3A5F' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  status text not null default 'active' check (status in ('active', 'archived')),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.project_members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'member')),
  joined_at timestamptz not null default now(),
  unique (project_id, user_id)
);

create table public.boards (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  description text not null default '',
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, project_id)
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  board_id uuid not null,
  task_number integer not null,
  title text not null check (char_length(trim(title)) between 2 and 140),
  description text not null default '',
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'completed')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  due_date date,
  position integer not null default 0,
  assignee_id uuid references public.profiles(id) on delete set null,
  created_by uuid not null references public.profiles(id) on delete restrict,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, task_number),
  foreign key (board_id, project_id) references public.boards(id, project_id) on delete cascade
);

create table public.task_comments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (char_length(trim(content)) between 1 and 2000),
  is_edited boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_project_members_user on public.project_members(user_id);
create index idx_project_members_project on public.project_members(project_id);
create index idx_boards_project on public.boards(project_id, position);
create index idx_tasks_board_status on public.tasks(board_id, status, position);
create index idx_tasks_project on public.tasks(project_id);
create index idx_tasks_assignee_due on public.tasks(assignee_id, status, due_date);
create index idx_task_comments_task on public.task_comments(task_id, created_at);

create or replace function private.is_project_member(p_project_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.project_members
    where project_id = p_project_id and user_id = (select auth.uid())
  );
$$;

create or replace function private.is_project_admin(p_project_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.project_members
    where project_id = p_project_id
      and user_id = (select auth.uid())
      and role in ('owner', 'admin')
  );
$$;

create or replace function private.is_project_owner(p_project_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.project_members
    where project_id = p_project_id
      and user_id = (select auth.uid())
      and role = 'owner'
  );
$$;

create or replace function private.shares_project_with(p_user_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.project_members me
    join public.project_members other on other.project_id = me.project_id
    where me.user_id = (select auth.uid()) and other.user_id = p_user_id
  );
$$;

create or replace function private.set_updated_at()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function private.handle_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  palette text[] := array['#1E3A5F', '#0F766E', '#2563EB', '#475569', '#6D28D9', '#B45309'];
begin
  insert into public.profiles (id, email, full_name, job_title, avatar_color)
  values (
    new.id,
    lower(new.email),
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    coalesce(trim(new.raw_user_meta_data ->> 'job_title'), ''),
    palette[1 + (abs(hashtext(new.id::text)) % array_length(palette, 1))]
  );
  return new;
end;
$$;

create or replace function private.handle_new_project()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.project_members (project_id, user_id, role)
  values (new.id, new.owner_id, 'owner')
  on conflict (project_id, user_id) do nothing;

  insert into public.boards (project_id, name, description, position)
  values (new.id, 'Main Board', 'Primary project workflow board.', 0);

  return new;
end;
$$;

create or replace function private.prepare_task_insert()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform pg_advisory_xact_lock(hashtext(new.project_id::text));
  select coalesce(max(task_number), 0) + 1 into new.task_number
  from public.tasks where project_id = new.project_id;

  if new.assignee_id is not null and not exists (
    select 1 from public.project_members
    where project_id = new.project_id and user_id = new.assignee_id
  ) then
    raise exception 'Assignee must be a member of the project';
  end if;

  if new.status = 'completed' then
    new.completed_at := coalesce(new.completed_at, now());
  else
    new.completed_at := null;
  end if;

  return new;
end;
$$;

create or replace function private.prepare_task_update()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.id is distinct from old.id
    or new.project_id is distinct from old.project_id
    or new.created_by is distinct from old.created_by
    or new.task_number is distinct from old.task_number then
    raise exception 'Task identity, project, creator, and number cannot be modified';
  end if;

  if new.assignee_id is not null and new.assignee_id is distinct from old.assignee_id then
    if not exists (
      select 1 from public.project_members
      where project_id = new.project_id and user_id = new.assignee_id
    ) then
      raise exception 'Assignee must be a member of the project';
    end if;
  end if;

  if new.status = 'completed' and old.status <> 'completed' then
    new.completed_at := now();
  elsif new.status <> 'completed' then
    new.completed_at := null;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

create or replace function private.guard_immutable_columns()
returns trigger
language plpgsql set search_path = ''
as $$
declare
  col text;
  old_j jsonb := to_jsonb(old);
  new_j jsonb := to_jsonb(new);
begin
  foreach col in array tg_argv loop
    if (new_j -> col) is distinct from (old_j -> col) then
      raise exception 'Column "%" on "%" cannot be modified', col, tg_table_name;
    end if;
  end loop;
  return new;
end;
$$;

create or replace function private.sync_user_email()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.email is distinct from old.email and new.email is not null then
    update public.profiles
    set email = lower(new.email), updated_at = now()
    where id = new.id;
  end if;
  return new;
end;
$$;

create or replace function private.unassign_removed_member_tasks()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.tasks
  set assignee_id = null, updated_at = now()
  where project_id = old.project_id and assignee_id = old.user_id;
  return old;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

create trigger on_auth_user_email_updated
  after update of email on auth.users
  for each row execute function private.sync_user_email();

create trigger on_project_created
  after insert on public.projects
  for each row execute function private.handle_new_project();

create trigger trg_profiles_updated before update on public.profiles
  for each row execute function private.set_updated_at();
create trigger trg_projects_guard before update on public.projects
  for each row execute function private.guard_immutable_columns('id', 'owner_id');
create trigger trg_projects_updated before update on public.projects
  for each row execute function private.set_updated_at();
create trigger trg_boards_guard before update on public.boards
  for each row execute function private.guard_immutable_columns('id', 'project_id');
create trigger trg_boards_updated before update on public.boards
  for each row execute function private.set_updated_at();
create trigger trg_comments_guard before update on public.task_comments
  for each row execute function private.guard_immutable_columns('id', 'task_id', 'author_id');
create trigger trg_comments_updated before update on public.task_comments
  for each row execute function private.set_updated_at();

create trigger trg_tasks_before_insert before insert on public.tasks
  for each row execute function private.prepare_task_insert();
create trigger trg_tasks_before_update before update on public.tasks
  for each row execute function private.prepare_task_update();

create trigger trg_member_removed after delete on public.project_members
  for each row execute function private.unassign_removed_member_tasks();

revoke all on
  public.profiles,
  public.projects,
  public.project_members,
  public.boards,
  public.tasks,
  public.task_comments
from anon;

revoke all on public.profiles from authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, job_title, avatar_color) on public.profiles to authenticated;

grant select, insert, update, delete on
  public.projects,
  public.project_members,
  public.boards,
  public.tasks,
  public.task_comments
to authenticated;

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.boards enable row level security;
alter table public.tasks enable row level security;
alter table public.task_comments enable row level security;

create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or private.shares_project_with(id));
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy projects_select on public.projects for select to authenticated
  using (owner_id = (select auth.uid()) or private.is_project_member(id));
create policy projects_insert on public.projects for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy projects_update on public.projects for update to authenticated
  using (private.is_project_admin(id))
  with check (private.is_project_admin(id));
create policy projects_delete on public.projects for delete to authenticated
  using (private.is_project_owner(id));

create policy members_select on public.project_members for select to authenticated
  using (private.is_project_member(project_id));
create policy members_insert on public.project_members for insert to authenticated
  with check (private.is_project_admin(project_id) and role in ('admin', 'member'));
create policy members_update on public.project_members for update to authenticated
  using (private.is_project_owner(project_id) and role <> 'owner')
  with check (private.is_project_owner(project_id) and role in ('admin', 'member'));
create policy members_delete on public.project_members for delete to authenticated
  using (role <> 'owner' and (private.is_project_admin(project_id) or user_id = (select auth.uid())));

create policy boards_select on public.boards for select to authenticated
  using (private.is_project_member(project_id));
create policy boards_insert on public.boards for insert to authenticated
  with check (private.is_project_member(project_id));
create policy boards_update on public.boards for update to authenticated
  using (private.is_project_member(project_id))
  with check (private.is_project_member(project_id));
create policy boards_delete on public.boards for delete to authenticated
  using (private.is_project_admin(project_id));

create policy tasks_select on public.tasks for select to authenticated
  using (private.is_project_member(project_id));
create policy tasks_insert on public.tasks for insert to authenticated
  with check (private.is_project_member(project_id) and created_by = (select auth.uid()));
create policy tasks_update on public.tasks for update to authenticated
  using (private.is_project_member(project_id))
  with check (private.is_project_member(project_id));
create policy tasks_delete on public.tasks for delete to authenticated
  using (private.is_project_member(project_id));

create policy comments_select on public.task_comments for select to authenticated
  using (exists (
    select 1 from public.tasks t
    where t.id = task_id and private.is_project_member(t.project_id)
  ));
create policy comments_insert on public.task_comments for insert to authenticated
  with check (
    author_id = (select auth.uid()) and exists (
      select 1 from public.tasks t
      where t.id = task_id and private.is_project_member(t.project_id)
    )
  );
create policy comments_update on public.task_comments for update to authenticated
  using (author_id = (select auth.uid()))
  with check (author_id = (select auth.uid()));
create policy comments_delete on public.task_comments for delete to authenticated
  using (
    author_id = (select auth.uid()) or exists (
      select 1 from public.tasks t
      where t.id = task_id and private.is_project_admin(t.project_id)
    )
  );
