-- contribution_log: the unchangeable record of who did what.
--   * Rows are written only by a trigger on tasks, never by client code.
--   * Append-only: no UPDATE/DELETE policies, privileges revoked, and a
--     trigger that rejects UPDATE/DELETE/TRUNCATE for every role.
--   * Corrections are new rows that point at the row they correct.

create table public.contribution_log (
  id                uuid primary key default gen_random_uuid(),
  -- No ON DELETE CASCADE on purpose: a cascade would try to delete log rows
  -- (which the trigger rejects). Tasks and groups with history are kept.
  group_id          uuid not null references public.groups (id),
  task_id           uuid not null references public.tasks (id),
  user_id           uuid not null references public.profiles (id),
  event_type        public.contribution_event not null,
  effort_size       public.effort_size,              -- snapshot at the time of the event
  corrects_entry_id uuid references public.contribution_log (id),
  created_at        timestamptz not null default now(),
  -- A 'reopened' row must say which entry it corrects; a 'completed' row must not.
  constraint contribution_log_correction_shape check (
    (event_type = 'reopened') = (corrects_entry_id is not null)
  )
);

create index contribution_log_group_id_idx on public.contribution_log (group_id);
create index contribution_log_task_id_idx  on public.contribution_log (task_id);
create index contribution_log_user_id_idx  on public.contribution_log (user_id);
create index contribution_log_corrects_idx on public.contribution_log (corrects_entry_id);

alter table public.contribution_log enable row level security;

create policy "contribution_log: members read"
  on public.contribution_log for select to authenticated
  using (public.is_group_member(group_id));

-- Belt and braces: clients cannot even attempt writes.
revoke insert, update, delete, truncate on public.contribution_log from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Append-only guard (applies to every role, including service_role/postgres)
-- ---------------------------------------------------------------------------
create function public.reject_contribution_log_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'contribution_log is append-only; add a correcting row instead'
    using errcode = 'P0001';
end;
$$;

create trigger contribution_log_no_update
  before update on public.contribution_log
  for each row execute function public.reject_contribution_log_change();

create trigger contribution_log_no_delete
  before delete on public.contribution_log
  for each row execute function public.reject_contribution_log_change();

create trigger contribution_log_no_truncate
  before truncate on public.contribution_log
  for each statement execute function public.reject_contribution_log_change();

-- ---------------------------------------------------------------------------
-- tasks.completed_at is owned by the database: set when a task becomes done,
-- kept while it stays done, cleared when it leaves done. Client values ignored.
-- ---------------------------------------------------------------------------
create function public.set_task_completed_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'done' then
    if tg_op = 'UPDATE' and old.status = 'done' then
      new.completed_at := old.completed_at;
    else
      new.completed_at := now();
    end if;
  else
    new.completed_at := null;
  end if;
  return new;
end;
$$;

create trigger tasks_set_completed_at
  before insert or update on public.tasks
  for each row execute function public.set_task_completed_at();

-- ---------------------------------------------------------------------------
-- Write log rows when a task enters or leaves done.
-- SECURITY DEFINER because clients have no INSERT privilege on the log.
-- ---------------------------------------------------------------------------
create function public.log_task_contribution()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  credited uuid;
  last_completed public.contribution_log%rowtype;
begin
  -- Task became done: credit the owner (or whoever marked it done).
  if new.status = 'done' and (tg_op = 'INSERT' or old.status <> 'done') then
    credited := coalesce(new.owner_id, auth.uid());
    if credited is null then
      raise exception 'a task needs an owner before it can be marked done'
        using errcode = 'check_violation';
    end if;

    insert into public.contribution_log (group_id, task_id, user_id, event_type, effort_size)
    values (new.group_id, new.id, credited, 'completed', new.effort_size);

  -- Task left done: add a correction that reverses the latest completion.
  elsif tg_op = 'UPDATE' and old.status = 'done' and new.status <> 'done' then
    -- The completion that has not been corrected yet (there is at most one).
    select l.* into last_completed
    from public.contribution_log l
    where l.task_id = new.id
      and l.event_type = 'completed'
      and not exists (
        select 1 from public.contribution_log c where c.corrects_entry_id = l.id
      )
    order by l.created_at desc
    limit 1;

    if found then
      insert into public.contribution_log
        (group_id, task_id, user_id, event_type, effort_size, corrects_entry_id)
      values
        (new.group_id, new.id, last_completed.user_id, 'reopened',
         last_completed.effort_size, last_completed.id);
    end if;
  end if;

  return null;
end;
$$;

create trigger tasks_log_contribution
  after insert or update of status on public.tasks
  for each row execute function public.log_task_contribution();
