begin;
create extension if not exists pgtap with schema extensions;
select no_plan();
insert into auth.users(id,email) values
 ('11111111-1111-1111-1111-111111111111','alex-meeting@test.dev'),
 ('22222222-2222-2222-2222-222222222222','sam-meeting@test.dev'),
 ('33333333-3333-3333-3333-333333333333','outsider-meeting@test.dev');
insert into public.groups(id,name,due_date,created_by) values
 ('aaaaaaaa-0000-0000-0000-000000000001','Meeting project','2026-12-31','11111111-1111-1111-1111-111111111111');
insert into public.group_members(group_id,user_id) values
 ('aaaaaaaa-0000-0000-0000-000000000001','22222222-2222-2222-2222-222222222222');
insert into public.tasks(id,group_id,title) values
 ('bbbbbbbb-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001','Write the research summary');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}',true);
select set_config('test.meeting',public.meeting_save(
 'aaaaaaaa-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000001',null,null,'Weekly meeting','2026-11-23',
 'Alex will write the research summary by Friday. Someone should prepare the slides.')::text,true);
select is((current_setting('test.meeting')::jsonb->>'revision')::integer,1,'saving notes starts a versioned meeting');
select is((select count(*)::int from public.tasks),1,'saving notes never creates a task');
select is((select count(*)::int from public.meeting_notes),1,'group member can read the saved meeting');
select is(public.meeting_save(
 'aaaaaaaa-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000001',null,null,'Weekly meeting','2026-11-23',
 'Alex will write the research summary by Friday. Someone should prepare the slides.'),current_setting('test.meeting')::jsonb,'save replay returns the original meeting instead of creating another');
select throws_ok($$select public.meeting_save('aaaaaaaa-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000001',null,null,'Changed payload','2026-11-23','Other notes')$$,'40001','Request key reused with different input','a mutation receipt cannot be reused for different notes');
select set_config('test.draft',public.meeting_store_draft(
 'aaaaaaaa-0000-0000-0000-000000000001',(current_setting('test.meeting')::jsonb->>'id')::uuid,1,'dddddddd-0000-0000-0000-000000000001',
 '[{"id":"eeeeeeee-0000-0000-0000-000000000001","title":"Write research summary","description":"Summarize findings","ownerId":"11111111-1111-1111-1111-111111111111","dueDate":null,"priority":"Medium","effort":null,"sourceEvidence":"Alex will write the research summary by Friday.","ownerEvidence":"Alex will write the research summary","ownerResolution":"resolved","duplicateMatches":[]},{"id":"eeeeeeee-0000-0000-0000-000000000002","title":"Prepare the slides","description":"Organize slides","ownerId":null,"dueDate":null,"priority":"Medium","effort":null,"sourceEvidence":"Someone should prepare the slides.","ownerEvidence":null,"ownerResolution":"unclear","duplicateMatches":[]}]'::jsonb)::text,true);
select is((select count(*)::int from public.tasks),1,'extraction drafts create no board tasks');
select is(current_setting('test.draft')::jsonb#>>'{items,0,duplicateMatches,0,matchType}','similar','server finds a conservative lexical duplicate even when the caller sends no warning');
select is(current_setting('test.draft')::jsonb#>>'{items,1,ownerResolution}','unclear','unclear owner remains explicit in persisted draft');
select throws_ok($$select public.meeting_store_draft('aaaaaaaa-0000-0000-0000-000000000001',(current_setting('test.meeting')::jsonb->>'id')::uuid,1,'dddddddd-0000-0000-0000-000000000099','{}'::jsonb)$$,'22023','Invalid draft','direct RPC rejects a non-array draft');
select throws_ok($$select public.meeting_store_draft('aaaaaaaa-0000-0000-0000-000000000001',(current_setting('test.meeting')::jsonb->>'id')::uuid,1,'dddddddd-0000-0000-0000-000000000099','[{"id":"eeeeeeee-0000-0000-0000-000000000003","title":"Invented task","description":"","ownerId":null,"dueDate":null,"priority":"Medium","effort":null,"sourceEvidence":"Not present in notes","ownerEvidence":null,"ownerResolution":"unclear"}]'::jsonb)$$,'22023','Invalid draft action','direct RPC rejects actions with invented source evidence');
select set_config('test.slides','[{"id":"eeeeeeee-0000-0000-0000-000000000002","title":"Prepare the slides","description":"Organize slides","ownerId":null,"dueDate":null,"priority":"Medium","effort":null,"keepUnassigned":true,"duplicateAcknowledged":false,"acknowledgedDuplicateIds":[]}]',true);
select set_config('test.research','[{"id":"eeeeeeee-0000-0000-0000-000000000001","title":"Write research summary","description":"Summarize findings","ownerId":"11111111-1111-1111-1111-111111111111","dueDate":null,"priority":"Medium","effort":null,"keepUnassigned":false,"duplicateAcknowledged":false,"acknowledgedDuplicateIds":[]}]',true);
select throws_ok($$select public.meeting_confirm_actions('aaaaaaaa-0000-0000-0000-000000000001','ffffffff-0000-0000-0000-000000000001','dddddddd-0000-0000-0000-000000000001',1,jsonb_set(current_setting('test.slides')::jsonb,'{0,keepUnassigned}','false'::jsonb))$$,'22023','Resolve or explicitly leave owner unassigned','confirmation cannot silently resolve an unclear owner');
select throws_ok($$select public.meeting_confirm_actions('aaaaaaaa-0000-0000-0000-000000000001','ffffffff-0000-0000-0000-000000000001','dddddddd-0000-0000-0000-000000000001',1,current_setting('test.research')::jsonb)$$,'40001','Duplicate tasks need renewed review','confirmation rechecks existing duplicates inside the write transaction');
select throws_ok($$select public.meeting_confirm_actions('aaaaaaaa-0000-0000-0000-000000000001','ffffffff-0000-0000-0000-000000000001','dddddddd-0000-0000-0000-000000000001',1,'[{"id":"eeeeeeee-0000-0000-0000-000000000002","title":"Prepare the slides"}]'::jsonb)$$,'22023','Invalid reviewed action','direct RPC rejects missing reviewed fields');
-- First item would succeed; the second has a non-member owner. Both must roll back.
select throws_ok($$select public.meeting_confirm_actions('aaaaaaaa-0000-0000-0000-000000000001','ffffffff-0000-0000-0000-000000000001','dddddddd-0000-0000-0000-000000000001',1,current_setting('test.slides')::jsonb||'[{"id":"eeeeeeee-0000-0000-0000-000000000001","title":"Write research summary","description":"Summarize findings","ownerId":"33333333-3333-3333-3333-333333333333","dueDate":null,"priority":"Medium","effort":null,"keepUnassigned":false,"duplicateAcknowledged":true,"acknowledgedDuplicateIds":["bbbbbbbb-0000-0000-0000-000000000001"]}]'::jsonb)$$,'23514','task owner must be a member of the group','membership errors roll back the entire selected batch');
select is((select count(*)::int from public.tasks),1,'failed confirmation leaves no partial tasks');
select is((select count(*)::int from public.meeting_action_acceptances),0,'failed confirmation leaves no partial acceptance records');
select set_config('test.accepted',public.meeting_confirm_actions('aaaaaaaa-0000-0000-0000-000000000001','ffffffff-0000-0000-0000-000000000002','dddddddd-0000-0000-0000-000000000001',1,current_setting('test.slides')::jsonb)::text,true);
select is((select count(*)::int from public.tasks),2,'only the selected action is inserted');
select is((select owner_id from public.tasks where title='Prepare the slides'),null::uuid,'explicitly unassigned tasks remain unassigned');
select is((select status::text||':'||source::text from public.tasks where title='Prepare the slides'),'todo:ai','confirmed actions enter To Do with AI provenance');
select is(public.meeting_confirm_actions('aaaaaaaa-0000-0000-0000-000000000001','ffffffff-0000-0000-0000-000000000002','dddddddd-0000-0000-0000-000000000001',1,current_setting('test.slides')::jsonb),current_setting('test.accepted')::jsonb,'same confirmation request replays the saved result');
select is(public.meeting_confirm_actions('aaaaaaaa-0000-0000-0000-000000000001','ffffffff-0000-0000-0000-000000000003','dddddddd-0000-0000-0000-000000000001',1,current_setting('test.slides')::jsonb),current_setting('test.accepted')::jsonb,'a second reviewer request for the same source item also reuses its task');
select is((select count(*)::int from public.tasks),2,'replays never duplicate board tasks');
select is(jsonb_array_length(public.meeting_get('aaaaaaaa-0000-0000-0000-000000000001',(current_setting('test.meeting')::jsonb->>'id')::uuid)#>'{draft,acceptedItemIds}'),1,'reloading the notes retains accepted action state');
select lives_ok($$select public.meeting_save('aaaaaaaa-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000002',(current_setting('test.meeting')::jsonb->>'id')::uuid,1,'Weekly meeting','2026-11-23','Updated source notes.')$$,'editing saved notes increments the source revision');
select is(public.meeting_confirm_actions('aaaaaaaa-0000-0000-0000-000000000001','ffffffff-0000-0000-0000-000000000002','dddddddd-0000-0000-0000-000000000001',1,current_setting('test.slides')::jsonb),current_setting('test.accepted')::jsonb,'matching receipt replay wins over later source changes');
select throws_ok($$select public.meeting_confirm_actions('aaaaaaaa-0000-0000-0000-000000000001','ffffffff-0000-0000-0000-000000000004','dddddddd-0000-0000-0000-000000000001',1,current_setting('test.research')::jsonb)$$,'40001','Notes changed; regenerate actions','a new acceptance request cannot use stale source notes');
-- Outsider access is blocked at both table and function entry points.
select set_config('request.jwt.claims','{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}',true);
select is((select count(*)::int from public.meeting_notes),0,'outsiders cannot read notes through RLS');
select is((select count(*)::int from public.meeting_action_drafts),0,'outsiders cannot read extracted drafts through RLS');
select is((select count(*)::int from public.meeting_action_acceptances),0,'outsiders cannot read acceptance provenance through RLS');
select throws_ok($$select public.meeting_list('aaaaaaaa-0000-0000-0000-000000000001')$$,'42501','Not a member','the list RPC independently checks group membership');
select throws_ok($$select public.meeting_confirm_actions('aaaaaaaa-0000-0000-0000-000000000001','ffffffff-0000-0000-0000-000000000002','dddddddd-0000-0000-0000-000000000001',1,current_setting('test.slides')::jsonb)$$,'42501','Not a member','a removed or unauthorized user cannot replay another member’s receipt');
set local role anon;
select throws_ok($$select public.meeting_list('aaaaaaaa-0000-0000-0000-000000000001')$$,'42501','permission denied for function meeting_list','anonymous users cannot invoke meeting RPCs');
reset role;
select * from finish();
rollback;
