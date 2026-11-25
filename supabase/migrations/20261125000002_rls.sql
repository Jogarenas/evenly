-- Row-level security. Rule: group data is readable only by members of that group.
-- Policies are written for the `authenticated` role; `anon` gets nothing.

-- ---------------------------------------------------------------------------
-- Membership helpers
-- SECURITY DEFINER so they can read group_members without triggering
-- group_members' own policies (which would recurse).
-- ---------------------------------------------------------------------------
create function public.is_group_member(gid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.group_members
    where group_id = gid and user_id = (select auth.uid())
  );
$$;

create function public.is_group_creator(gid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.group_members
    where group_id = gid and user_id = (select auth.uid()) and role = 'creator'
  );
$$;

-- True when the current user and `uid` share at least one group.
create function public.shares_group_with(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.group_members mine
    join public.group_members theirs on theirs.group_id = mine.group_id
    where mine.user_id = (select auth.uid()) and theirs.user_id = uid
  );
$$;

revoke execute on function public.is_group_member(uuid)   from public, anon;
revoke execute on function public.is_group_creator(uuid)  from public, anon;
revoke execute on function public.shares_group_with(uuid) from public, anon;
grant  execute on function public.is_group_member(uuid)   to authenticated;
grant  execute on function public.is_group_creator(uuid)  to authenticated;
grant  execute on function public.shares_group_with(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Enable RLS everywhere
-- ---------------------------------------------------------------------------
alter table public.profiles      enable row level security;
alter table public.groups        enable row level security;
alter table public.group_members enable row level security;
alter table public.invites       enable row level security;
alter table public.tasks         enable row level security;
alter table public.task_comments enable row level security;
alter table public.member_skills enable row level security;
alter table public.check_ins     enable row level security;
alter table public.nudges_sent   enable row level security;

-- ---------------------------------------------------------------------------
-- profiles: yourself + people you share a group with. Rows are created by
-- the sign-up trigger, so there is no INSERT policy.
-- ---------------------------------------------------------------------------
create policy "profiles: read self and groupmates"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.shares_group_with(id));

create policy "profiles: update self"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- groups
-- `or created_by = auth.uid()` lets the creator read the row back in the same
-- INSERT ... RETURNING, before the membership trigger's row is visible.
-- ---------------------------------------------------------------------------
create policy "groups: members read"
  on public.groups for select to authenticated
  using (public.is_group_member(id) or created_by = (select auth.uid()));

create policy "groups: anyone signed in creates as themselves"
  on public.groups for insert to authenticated
  with check (created_by = (select auth.uid()));

create policy "groups: creator updates"
  on public.groups for update to authenticated
  using (public.is_group_creator(id))
  with check (public.is_group_creator(id));

create policy "groups: creator deletes"
  on public.groups for delete to authenticated
  using (public.is_group_creator(id));

-- ---------------------------------------------------------------------------
-- group_members: members read. Rows are added by the creator trigger (and,
-- later, the invite-accept function). A member may leave; the creator may not.
-- ---------------------------------------------------------------------------
create policy "group_members: members read"
  on public.group_members for select to authenticated
  using (public.is_group_member(group_id));

create policy "group_members: leave group"
  on public.group_members for delete to authenticated
  using (user_id = (select auth.uid()) and role = 'member');

-- ---------------------------------------------------------------------------
-- invites: creator only. Revoke by setting revoked = true (no DELETE).
-- ---------------------------------------------------------------------------
create policy "invites: creator reads"
  on public.invites for select to authenticated
  using (public.is_group_creator(group_id));

create policy "invites: creator creates"
  on public.invites for insert to authenticated
  with check (public.is_group_creator(group_id));

create policy "invites: creator updates"
  on public.invites for update to authenticated
  using (public.is_group_creator(group_id))
  with check (public.is_group_creator(group_id));

-- ---------------------------------------------------------------------------
-- tasks: any member of the group
-- ---------------------------------------------------------------------------
create policy "tasks: members read"
  on public.tasks for select to authenticated
  using (public.is_group_member(group_id));

create policy "tasks: members create"
  on public.tasks for insert to authenticated
  with check (public.is_group_member(group_id));

create policy "tasks: members update"
  on public.tasks for update to authenticated
  using (public.is_group_member(group_id))
  with check (public.is_group_member(group_id));

create policy "tasks: members delete"
  on public.tasks for delete to authenticated
  using (public.is_group_member(group_id));

-- ---------------------------------------------------------------------------
-- task_comments: members of the task's group read and post; authors edit
-- ---------------------------------------------------------------------------
create policy "task_comments: members read"
  on public.task_comments for select to authenticated
  using (exists (
    select 1 from public.tasks t
    where t.id = task_id and public.is_group_member(t.group_id)
  ));

create policy "task_comments: members post as themselves"
  on public.task_comments for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and exists (
      select 1 from public.tasks t
      where t.id = task_id and public.is_group_member(t.group_id)
    )
  );

create policy "task_comments: author edits"
  on public.task_comments for update to authenticated
  using (author_id = (select auth.uid()))
  with check (author_id = (select auth.uid()));

create policy "task_comments: author deletes"
  on public.task_comments for delete to authenticated
  using (author_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- member_skills: members read; each user writes their own row
-- ---------------------------------------------------------------------------
create policy "member_skills: members read"
  on public.member_skills for select to authenticated
  using (public.is_group_member(group_id));

create policy "member_skills: write own"
  on public.member_skills for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_group_member(group_id));

create policy "member_skills: update own"
  on public.member_skills for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.is_group_member(group_id));

create policy "member_skills: delete own"
  on public.member_skills for delete to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- check_ins: members read; each user writes their own
-- ---------------------------------------------------------------------------
create policy "check_ins: members read"
  on public.check_ins for select to authenticated
  using (public.is_group_member(group_id));

create policy "check_ins: write own"
  on public.check_ins for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_group_member(group_id));

create policy "check_ins: update own"
  on public.check_ins for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.is_group_member(group_id));

create policy "check_ins: delete own"
  on public.check_ins for delete to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- nudges_sent: read-only for clients. The server writes these with the
-- service-role key (which bypasses RLS).
-- ---------------------------------------------------------------------------
create policy "nudges_sent: members read"
  on public.nudges_sent for select to authenticated
  using (exists (
    select 1 from public.tasks t
    where t.id = task_id and public.is_group_member(t.group_id)
  ));
