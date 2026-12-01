-- Core schema: enums, tables, and integrity triggers.
-- RLS policies live in the next migration; contribution_log in the one after.

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.member_role        as enum ('creator', 'member');
create type public.task_status        as enum ('todo', 'in_progress', 'in_review', 'done');
create type public.effort_size        as enum ('S', 'M', 'L');
create type public.task_source        as enum ('manual', 'ai');
create type public.task_priority      as enum ('high', 'medium', 'low');
create type public.contribution_event as enum ('completed', 'reopened');

-- ---------------------------------------------------------------------------
-- Shared helper: keep updated_at current
-- ---------------------------------------------------------------------------
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles: one row per auth user, created automatically on sign-up
-- ---------------------------------------------------------------------------
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Runs as the function owner because the signing-up user has no profile yet.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name',
      split_part(new.email, '@', 1),
      ''
    )
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- groups
-- ---------------------------------------------------------------------------
create table public.groups (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(trim(name)) > 0),
  course      text,
  description text,
  color       text,
  icon        text,
  due_date    date,
  created_by  uuid not null default auth.uid() references public.profiles (id),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index groups_created_by_idx on public.groups (created_by);

create trigger groups_updated_at
  before update on public.groups
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- group_members
-- ---------------------------------------------------------------------------
create table public.group_members (
  group_id  uuid not null references public.groups (id) on delete cascade,
  user_id   uuid not null references public.profiles (id) on delete cascade,
  role      public.member_role not null default 'member',
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create index group_members_user_id_idx on public.group_members (user_id);

-- Whoever creates a group becomes its creator member. Runs as owner because
-- clients have no INSERT policy on group_members.
create function public.add_group_creator()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.group_members (group_id, user_id, role)
  values (new.id, new.created_by, 'creator');
  return new;
end;
$$;

create trigger groups_add_creator
  after insert on public.groups
  for each row execute function public.add_group_creator();

-- ---------------------------------------------------------------------------
-- invites
-- ---------------------------------------------------------------------------
create table public.invites (
  id         uuid primary key default gen_random_uuid(),
  group_id   uuid not null references public.groups (id) on delete cascade,
  token      text not null unique default encode(extensions.gen_random_bytes(18), 'hex'),
  expires_at timestamptz not null default (now() + interval '7 days'),
  revoked    boolean not null default false,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index invites_group_id_idx on public.invites (group_id);

-- ---------------------------------------------------------------------------
-- tasks
-- ---------------------------------------------------------------------------
create table public.tasks (
  id           uuid primary key default gen_random_uuid(),
  group_id     uuid not null references public.groups (id) on delete cascade,
  title        text not null check (length(trim(title)) > 0),
  description  text,
  status       public.task_status   not null default 'todo',
  priority     public.task_priority not null default 'medium',
  owner_id     uuid references public.profiles (id) on delete set null,
  due_date     date,
  effort_size  public.effort_size,                       -- null until the group sizes it
  effort_hours numeric(5, 1) check (effort_hours >= 0),  -- optional, drives workload bars
  source       public.task_source not null default 'manual',
  completed_at timestamptz,                               -- set by trigger, not by clients
  created_by   uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index tasks_group_id_idx on public.tasks (group_id);
create index tasks_owner_id_idx on public.tasks (owner_id);

create trigger tasks_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

-- A task can only be owned by a member of its group. A CHECK constraint
-- cannot look at another table, so this is a trigger.
create function public.check_task_owner_is_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.owner_id is not null and not exists (
    select 1 from public.group_members
    where group_id = new.group_id and user_id = new.owner_id
  ) then
    raise exception 'task owner must be a member of the group'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger tasks_owner_is_member
  before insert or update of owner_id, group_id on public.tasks
  for each row execute function public.check_task_owner_is_member();

-- ---------------------------------------------------------------------------
-- task_comments
-- ---------------------------------------------------------------------------
create table public.task_comments (
  id         uuid primary key default gen_random_uuid(),
  task_id    uuid not null references public.tasks (id) on delete cascade,
  author_id  uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body       text not null check (length(trim(body)) > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index task_comments_task_id_idx on public.task_comments (task_id);
create index task_comments_author_id_idx on public.task_comments (author_id);

create trigger task_comments_updated_at
  before update on public.task_comments
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- member_skills: per group, so hours reflect what someone gives this project
-- ---------------------------------------------------------------------------
create table public.member_skills (
  group_id           uuid not null,
  user_id            uuid not null,
  skills             text[] not null default '{}',
  availability_hours integer check (availability_hours between 0 and 168),
  updated_at         timestamptz not null default now(),
  primary key (group_id, user_id),
  -- Only members can have a row; leaving the group removes it.
  foreign key (group_id, user_id)
    references public.group_members (group_id, user_id) on delete cascade
);

create index member_skills_user_id_idx on public.member_skills (user_id);

create trigger member_skills_updated_at
  before update on public.member_skills
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- check_ins: one per member per week
-- ---------------------------------------------------------------------------
create table public.check_ins (
  id         uuid primary key default gen_random_uuid(),
  group_id   uuid not null,
  user_id    uuid not null,
  week_start date not null,
  done       text,
  next       text,
  blocked    text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (group_id, user_id, week_start),
  foreign key (group_id, user_id)
    references public.group_members (group_id, user_id) on delete cascade
);

create index check_ins_user_id_idx on public.check_ins (user_id);

create trigger check_ins_updated_at
  before update on public.check_ins
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- nudges_sent: the unique constraint stops the same nudge going out twice
-- ---------------------------------------------------------------------------
create table public.nudges_sent (
  id      uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  type    text not null,
  sent_at timestamptz not null default now(),
  unique (task_id, user_id, type)
);

create index nudges_sent_user_id_idx on public.nudges_sent (user_id);
