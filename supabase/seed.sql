-- Local development data. Loaded by `npm run db:reset`. Never runs in production.
-- Test users match the people in src/mocks/data.ts. Sign in with a magic link:
--   alex@evenly.test, jamie@evenly.test, sam@evenly.test, taylor@evenly.test
-- Links arrive in Mailpit at http://127.0.0.1:54324 (nothing is really sent).

-- ---------------------------------------------------------------------------
-- Users (the profiles rows are created by the on_auth_user_created trigger)
-- ---------------------------------------------------------------------------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
select
  '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated',
  u.email, '', now(),
  '{"provider":"email","providers":["email"]}',
  jsonb_build_object('full_name', u.full_name),
  now(), now(), '', '', '', ''
from (values
  ('5eed0000-0000-0000-0000-000000000001'::uuid, 'alex@evenly.test',   'Alex Morgan'),
  ('5eed0000-0000-0000-0000-000000000002'::uuid, 'jamie@evenly.test',  'Jamie Chen'),
  ('5eed0000-0000-0000-0000-000000000003'::uuid, 'sam@evenly.test',    'Sam Rivera'),
  ('5eed0000-0000-0000-0000-000000000004'::uuid, 'taylor@evenly.test', 'Taylor Brooks')
) as u (id, email, full_name);

-- Supabase Auth needs an email identity per user to allow magic-link sign-in.
insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
select
  u.id::text, u.id,
  jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
  'email', now(), now()
from auth.users u
where u.email like '%@evenly.test';

-- ---------------------------------------------------------------------------
-- A sample group. Alex creates it, so the trigger makes Alex the creator.
-- ---------------------------------------------------------------------------
insert into public.groups (id, name, course, description, color, icon, due_date, created_by)
values (
  '5eed0000-0000-0000-0000-00000000a001',
  'Campus Commons',
  'CSC 375 · Human–Computer Interaction',
  'Making it easier for students to find their people. A thoughtful redesign of the campus events experience.',
  'blue', 'code', '2026-12-08',
  '5eed0000-0000-0000-0000-000000000001'
);

insert into public.group_members (group_id, user_id) values
  ('5eed0000-0000-0000-0000-00000000a001', '5eed0000-0000-0000-0000-000000000002'),
  ('5eed0000-0000-0000-0000-00000000a001', '5eed0000-0000-0000-0000-000000000003'),
  ('5eed0000-0000-0000-0000-00000000a001', '5eed0000-0000-0000-0000-000000000004');

-- Tasks. The one created as 'done' also gets a contribution_log row via trigger.
insert into public.tasks (group_id, title, status, priority, owner_id, due_date, effort_size, effort_hours)
values
  ('5eed0000-0000-0000-0000-00000000a001', 'Map the student journey',         'in_progress', 'high',
   '5eed0000-0000-0000-0000-000000000001', '2026-11-30', 'M', 4),
  ('5eed0000-0000-0000-0000-00000000a001', 'Build the event card prototype',  'todo',        'high',
   '5eed0000-0000-0000-0000-000000000002', '2026-12-03', 'L', 6),
  ('5eed0000-0000-0000-0000-00000000a001', 'Review interview findings',       'in_review',   'medium',
   '5eed0000-0000-0000-0000-000000000003', '2026-11-28', 'S', 2),
  ('5eed0000-0000-0000-0000-00000000a001', 'Write the research brief',        'done',        'medium',
   '5eed0000-0000-0000-0000-000000000004', '2026-11-20', 'M', 3);

-- Group-specific capacity and a few unassigned tasks for allocation development.
insert into public.member_skills(group_id,user_id,skills,availability_hours) values
 ('5eed0000-0000-0000-0000-00000000a001','5eed0000-0000-0000-0000-000000000001',array['Research','UI design'],10),
 ('5eed0000-0000-0000-0000-00000000a001','5eed0000-0000-0000-0000-000000000002',array['Development','Data analysis'],12),
 ('5eed0000-0000-0000-0000-00000000a001','5eed0000-0000-0000-0000-000000000003',array['Writing','Research'],8),
 ('5eed0000-0000-0000-0000-00000000a001','5eed0000-0000-0000-0000-000000000004',array['Prototyping','Presenting'],10);
insert into public.tasks(id,group_id,title,description,status,priority,due_date,effort_hours) values
 ('5eed0000-0000-0000-0000-00000000b001','5eed0000-0000-0000-0000-00000000a001','Plan usability testing','Draft participant tasks and prepare a short prototype testing session.','todo','medium','2026-11-29',4),
 ('5eed0000-0000-0000-0000-00000000b002','5eed0000-0000-0000-0000-00000000a001','Prepare the presentation outline','Organize our research, design decisions, and testing results into a presentation.','todo','medium','2026-12-04',2),
 ('5eed0000-0000-0000-0000-00000000b003','5eed0000-0000-0000-0000-00000000a001','Document accessibility findings','Collect accessibility issues from the prototype review. Confirm the scope and effort with the team.','todo','low',null,null);
