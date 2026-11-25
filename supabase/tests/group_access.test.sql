-- Group data is readable only by members; creators manage invites.
-- Users: A = creator, B = member, C = outsider.
begin;
create extension if not exists pgtap with schema extensions;

select plan(22);

-- ---------- setup (as postgres, bypasses RLS) ----------
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'a@test.dev'),
  ('22222222-2222-2222-2222-222222222222', 'b@test.dev'),
  ('33333333-3333-3333-3333-333333333333', 'c@test.dev');

insert into public.groups (id, name, created_by) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Bio Lab', '11111111-1111-1111-1111-111111111111');

insert into public.group_members (group_id, user_id) values
  ('aaaaaaaa-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222');

insert into public.tasks (id, group_id, title) values
  ('bbbbbbbb-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'Write intro');

-- ---------- as B (member) ----------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);

select is((select count(*)::int from public.groups), 1, 'member sees their group');
select is((select count(*)::int from public.tasks), 1, 'member sees the group''s tasks');
select is((select count(*)::int from public.group_members), 2, 'member sees the member list');
select is((select count(*)::int from public.profiles), 2, 'member sees own and groupmates'' profiles only');

select lives_ok(
  $$ insert into public.tasks (group_id, title)
     values ('aaaaaaaa-0000-0000-0000-000000000001', 'Collect data') $$,
  'member can create a task'
);

select throws_ok(
  $$ update public.tasks set owner_id = '33333333-3333-3333-3333-333333333333'
     where id = 'bbbbbbbb-0000-0000-0000-000000000001' $$,
  '23514', 'task owner must be a member of the group',
  'a task cannot be assigned to a non-member'
);

select is((select count(*)::int from public.invites), 0, 'non-creator member cannot see invites');

select throws_ok(
  $$ insert into public.invites (group_id) values ('aaaaaaaa-0000-0000-0000-000000000001') $$,
  '42501', 'new row violates row-level security policy for table "invites"',
  'non-creator member cannot create invites'
);

-- B tries to rename A; RLS should make this a no-op (checked below as postgres).
update public.profiles set display_name = 'hacked'
where id = '11111111-1111-1111-1111-111111111111';

-- ---------- as A (creator) ----------
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

select lives_ok(
  $$ insert into public.invites (group_id) values ('aaaaaaaa-0000-0000-0000-000000000001') $$,
  'creator can create an invite'
);
select is((select count(*)::int from public.invites), 1, 'creator can see invites');

-- ---------- as C (outsider) ----------
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);

select is((select count(*)::int from public.groups), 0, 'outsider sees no groups');
select is((select count(*)::int from public.tasks), 0, 'outsider sees no tasks');
select is((select count(*)::int from public.group_members), 0, 'outsider sees no members');
select is((select count(*)::int from public.profiles), 1, 'outsider sees only their own profile');

select throws_ok(
  $$ insert into public.tasks (group_id, title)
     values ('aaaaaaaa-0000-0000-0000-000000000001', 'Sneaky task') $$,
  '42501', 'new row violates row-level security policy for table "tasks"',
  'outsider cannot add tasks to another group'
);

-- Outsider tries to edit a task they cannot see (checked below as postgres).
update public.tasks set title = 'hacked' where id = 'bbbbbbbb-0000-0000-0000-000000000001';

select lives_ok(
  $$ insert into public.groups (name, created_by) values ('C group', auth.uid()) returning id $$,
  'any signed-in user can create a group and read it back'
);
select is((select count(*)::int from public.groups), 1, 'new creator sees their new group');
select is(
  (select role::text from public.group_members where user_id = auth.uid()),
  'creator',
  'creating a group makes you its creator member'
);
select throws_ok(
  $$ insert into public.groups (name, created_by)
     values ('Impersonated', '11111111-1111-1111-1111-111111111111') $$,
  '42501', 'new row violates row-level security policy for table "groups"',
  'cannot create a group on someone else''s behalf'
);

-- ---------- as anon (signed out) ----------
set local role anon;
select is((select count(*)::int from public.tasks), 0, 'signed-out visitors see nothing');

-- ---------- back to postgres: confirm blocked writes changed nothing ----------
reset role;
select is(
  (select title from public.tasks where id = 'bbbbbbbb-0000-0000-0000-000000000001'),
  'Write intro',
  'outsider update had no effect'
);
select isnt(
  (select display_name from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  'hacked',
  'members cannot edit other people''s profiles'
);

select * from finish();
rollback;
