-- contribution_log: written only by the tasks trigger, never changed afterwards.
-- Users: A = creator, B = member, C = outsider.
begin;
create extension if not exists pgtap with schema extensions;

select plan(22);

-- ---------- setup (as postgres) ----------
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'a@test.dev'),
  ('22222222-2222-2222-2222-222222222222', 'b@test.dev'),
  ('33333333-3333-3333-3333-333333333333', 'c@test.dev');

insert into public.groups (id, name, created_by) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Bio Lab', '11111111-1111-1111-1111-111111111111');

insert into public.group_members (group_id, user_id) values
  ('aaaaaaaa-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222');

-- T1 is owned by B and sized M. T2 has no owner.
insert into public.tasks (id, group_id, title, owner_id, effort_size) values
  ('bbbbbbbb-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001',
   'Write intro', '22222222-2222-2222-2222-222222222222', 'M'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000001',
   'Format references', null, null);

-- ---------- as B (member, owner of T1) ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);

update public.tasks set status = 'in_progress' where id = 'bbbbbbbb-0000-0000-0000-000000000001';
select is((select count(*)::int from public.contribution_log), 0, 'no log row before a task is done');

update public.tasks set status = 'done' where id = 'bbbbbbbb-0000-0000-0000-000000000001';
select is((select count(*)::int from public.contribution_log), 1, 'marking done writes exactly one row');
select is(
  (select user_id from public.contribution_log),
  '22222222-2222-2222-2222-222222222222'::uuid,
  'the row credits the task owner'
);
select is((select effort_size::text from public.contribution_log), 'M', 'the row snapshots effort size');
select ok(
  (select completed_at is not null from public.tasks where id = 'bbbbbbbb-0000-0000-0000-000000000001'),
  'completed_at is set when the task is done'
);

update public.tasks set completed_at = '2000-01-01'
where id = 'bbbbbbbb-0000-0000-0000-000000000001';
select ok(
  (select completed_at > '2001-01-01' from public.tasks where id = 'bbbbbbbb-0000-0000-0000-000000000001'),
  'clients cannot backdate completed_at'
);

update public.tasks set effort_size = 'L' where id = 'bbbbbbbb-0000-0000-0000-000000000001';
select is(
  (select effort_size::text from public.contribution_log where event_type = 'completed'),
  'M',
  'resizing a task later does not change the logged snapshot'
);

update public.tasks set status = 'in_review' where id = 'bbbbbbbb-0000-0000-0000-000000000001';
select is((select count(*)::int from public.contribution_log), 2, 'reopening adds a row instead of deleting one');
select is(
  (select corrects_entry_id from public.contribution_log where event_type = 'reopened'),
  (select id from public.contribution_log where event_type = 'completed'),
  'the reopened row points at the completion it corrects'
);
select ok(
  (select completed_at is null from public.tasks where id = 'bbbbbbbb-0000-0000-0000-000000000001'),
  'completed_at is cleared when the task leaves done'
);

update public.tasks set status = 'done' where id = 'bbbbbbbb-0000-0000-0000-000000000001';
select is((select count(*)::int from public.contribution_log), 3, 'completing again adds a new row');

update public.tasks set status = 'todo' where id = 'bbbbbbbb-0000-0000-0000-000000000001';
select is(
  (select count(distinct corrects_entry_id)::int from public.contribution_log where event_type = 'reopened'),
  2,
  'each reopen corrects a different completion'
);

select throws_ok(
  $$ insert into public.contribution_log (group_id, task_id, user_id, event_type)
     values ('aaaaaaaa-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000001',
             '22222222-2222-2222-2222-222222222222', 'completed') $$,
  '42501', 'permission denied for table contribution_log',
  'clients cannot insert log rows'
);
select throws_ok(
  $$ update public.contribution_log set effort_size = 'L' $$,
  '42501', 'permission denied for table contribution_log',
  'clients cannot update log rows'
);
select throws_ok(
  $$ delete from public.contribution_log $$,
  '42501', 'permission denied for table contribution_log',
  'clients cannot delete log rows'
);

-- ---------- as A: completing an unowned task credits whoever did it ----------
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

update public.tasks set status = 'done' where id = 'bbbbbbbb-0000-0000-0000-000000000002';
select is(
  (select user_id from public.contribution_log where task_id = 'bbbbbbbb-0000-0000-0000-000000000002'),
  '11111111-1111-1111-1111-111111111111'::uuid,
  'with no owner, the user who marked it done is credited'
);

-- ---------- as C (outsider) ----------
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
select is((select count(*)::int from public.contribution_log), 0, 'outsiders cannot read the log');

-- ---------- as postgres: even the most privileged role cannot rewrite history ----------
reset role;

select throws_ok(
  $$ update public.contribution_log set effort_size = 'S' $$,
  'P0001', 'contribution_log is append-only; add a correcting row instead',
  'UPDATE is rejected for every role'
);
select throws_ok(
  $$ delete from public.contribution_log $$,
  'P0001', 'contribution_log is append-only; add a correcting row instead',
  'DELETE is rejected for every role'
);
select throws_ok(
  $$ truncate public.contribution_log $$,
  'P0001', 'contribution_log is append-only; add a correcting row instead',
  'TRUNCATE is rejected for every role'
);
select throws_ok(
  $$ delete from public.tasks where id = 'bbbbbbbb-0000-0000-0000-000000000001' $$,
  '23503', null,
  'a task with contribution history cannot be deleted'
);

insert into public.tasks (id, group_id, title, owner_id, status) values
  ('bbbbbbbb-0000-0000-0000-000000000003', 'aaaaaaaa-0000-0000-0000-000000000001',
   'Already done', '22222222-2222-2222-2222-222222222222', 'done');
select is(
  (select count(*)::int from public.contribution_log where task_id = 'bbbbbbbb-0000-0000-0000-000000000003'),
  1,
  'a task created as done is also logged'
);

select * from finish();
rollback;
