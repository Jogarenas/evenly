begin;
create extension if not exists pgtap with schema extensions;
select plan(23);

insert into auth.users(id,email) values
 ('a1100000-0000-0000-0000-000000000001','allocation-a@test.dev'),
 ('a1100000-0000-0000-0000-000000000002','allocation-b@test.dev'),
 ('a1100000-0000-0000-0000-000000000003','allocation-outsider@test.dev');
insert into public.groups(id,name,created_by) values
 ('a1100000-0000-0000-0000-00000000a001','Allocation test','a1100000-0000-0000-0000-000000000001');
insert into public.group_members(group_id,user_id) values
 ('a1100000-0000-0000-0000-00000000a001','a1100000-0000-0000-0000-000000000002');
insert into public.member_skills(group_id,user_id,skills,availability_hours) values
 ('a1100000-0000-0000-0000-00000000a001','a1100000-0000-0000-0000-000000000002',array['Writing'],8);
insert into public.tasks(id,group_id,title,status,due_date,effort_hours,source) values
 ('a1100000-0000-0000-0000-00000000b001','a1100000-0000-0000-0000-00000000a001','Write summary','todo',current_date,3,'manual'),
 ('a1100000-0000-0000-0000-00000000b002','a1100000-0000-0000-0000-00000000a001','Estimate later','todo',current_date,null,'ai');
create temp table allocation_fixture(key text primary key,value jsonb);
grant all on allocation_fixture to authenticated;

select has_table('public','allocation_suggestions','Allocation drafts have their own storage');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"a1100000-0000-0000-0000-000000000001","role":"authenticated"}',true);
select lives_ok($$select public.allocation_get_state('a1100000-0000-0000-0000-00000000a001')$$,'A member can load the group allocation');
select lives_ok($$select public.allocation_save_availability('a1100000-0000-0000-0000-00000000a001','a1100000-0000-0000-0000-000000000011',array['Research'],4)$$,'A member saves only their own availability');
select is((select availability_hours from public.member_skills where user_id=auth.uid()),4,'Own weekly availability was saved');
select is((select availability_hours from public.member_skills where user_id='a1100000-0000-0000-0000-000000000002'),8,'Other member availability was not changed');
select throws_ok($$select public.allocation_save_availability('a1100000-0000-0000-0000-00000000a001','a1100000-0000-0000-0000-000000000012',array['Writing'],169)$$,'22023','Invalid availability','RPC rejects out-of-range capacity');
insert into allocation_fixture values('state',public.allocation_get_state('a1100000-0000-0000-0000-00000000a001'));
select throws_ok($$select public.allocation_save_suggestions('a1100000-0000-0000-0000-00000000a001','a1100000-0000-0000-0000-000000000013',(select value->>'snapshotHash' from allocation_fixture where key='state'),null)$$,'22023','Invalid suggestions','Direct RPC rejects missing suggestion JSON');
insert into allocation_fixture values('run',public.allocation_save_suggestions(
 'a1100000-0000-0000-0000-00000000a001','a1100000-0000-0000-0000-000000000014',
 (select value->>'snapshotHash' from allocation_fixture where key='state'),
 '[{"taskId":"a1100000-0000-0000-0000-00000000b001","memberId":"a1100000-0000-0000-0000-000000000002","reason":"skill_fit","skill":"Writing"}]'));
select is((select count(*)::integer from public.tasks where owner_id is not null),0,'Generating suggestions never assigns owners');
select is((select count(*)::integer from public.allocation_suggestions),1,'Author can read their saved draft');

-- Another member cannot read or apply the author's private draft.
select set_config('request.jwt.claims','{"sub":"a1100000-0000-0000-0000-000000000002","role":"authenticated"}',true);
select is((select count(*)::integer from public.allocation_suggestions),0,'Other members cannot read private suggestions');
select throws_ok($$select public.allocation_apply('a1100000-0000-0000-0000-00000000a001','a1100000-0000-0000-0000-000000000015','accept','a1100000-0000-0000-0000-00000000b001',null,(select (value->>'id')::uuid from allocation_fixture where key='run'),(select value->>'snapshotHash' from allocation_fixture where key='state'),false)$$,'40001','The suggestion expired or changed','A member cannot apply someone else''s private draft');
select set_config('request.jwt.claims','{"sub":"a1100000-0000-0000-0000-000000000001","role":"authenticated"}',true);
insert into allocation_fixture values('applied',public.allocation_apply(
 'a1100000-0000-0000-0000-00000000a001','a1100000-0000-0000-0000-000000000016','accept',
 'a1100000-0000-0000-0000-00000000b001',null,(select (value->>'id')::uuid from allocation_fixture where key='run'),
 (select value->>'snapshotHash' from allocation_fixture where key='state'),false));
select is((select owner_id::text from public.tasks where id='a1100000-0000-0000-0000-00000000b001'),'a1100000-0000-0000-0000-000000000002','Accept uses the owner in the persisted suggestion');
select is((select status::text||'/'||source::text from public.tasks where id='a1100000-0000-0000-0000-00000000b001'),'todo/manual','Ownership changes preserve task status and original source');
select is(public.allocation_apply(
 'a1100000-0000-0000-0000-00000000a001','a1100000-0000-0000-0000-000000000016','accept',
 'a1100000-0000-0000-0000-00000000b001',null,(select (value->>'id')::uuid from allocation_fixture where key='run'),
 (select value->>'snapshotHash' from allocation_fixture where key='state'),false),
 (select value from allocation_fixture where key='applied'),'Matching replay returns its receipt before stale checks');
select throws_ok($$select public.allocation_apply('a1100000-0000-0000-0000-00000000a001','a1100000-0000-0000-0000-000000000016','claim','a1100000-0000-0000-0000-00000000b002',null,null,(select value->>'snapshotHash' from allocation_fixture where key='state'),true)$$,'40001','Request key reused with different input','A replay key cannot be reused for different changes');
select throws_ok($$select public.allocation_apply('a1100000-0000-0000-0000-00000000a001','a1100000-0000-0000-0000-000000000017','claim','a1100000-0000-0000-0000-00000000b002',null,null,(select value->>'snapshotHash' from allocation_fixture where key='state'),true)$$,'40001','The allocation context changed','A previous snapshot cannot overwrite newer ownership');
update allocation_fixture set value=public.allocation_get_state('a1100000-0000-0000-0000-00000000a001') where key='state';
select throws_ok($$select public.allocation_apply('a1100000-0000-0000-0000-00000000a001','a1100000-0000-0000-0000-000000000018','claim','a1100000-0000-0000-0000-00000000b002',null,null,(select value->>'snapshotHash' from allocation_fixture where key='state'),false)$$,'22023','Review capacity warnings before applying','An unknown estimate requires explicit acknowledgment');
select lives_ok($$select public.allocation_apply('a1100000-0000-0000-0000-00000000a001','a1100000-0000-0000-0000-000000000018','claim','a1100000-0000-0000-0000-00000000b002',null,null,(select value->>'snapshotHash' from allocation_fixture where key='state'),true)$$,'An acknowledged claim succeeds after a rejected attempt');
select is((select owner_id::text from public.tasks where id='a1100000-0000-0000-0000-00000000b002'),auth.uid()::text,'Claim derives ownership from the authenticated actor');
select is((select count(*)::integer from public.contribution_log),0,'Assignment does not manufacture completion history');

select set_config('request.jwt.claims','{"sub":"a1100000-0000-0000-0000-000000000003","role":"authenticated"}',true);
select throws_ok($$select public.allocation_get_state('a1100000-0000-0000-0000-00000000a001')$$,'42501','Not a member','Outsiders cannot read allocation context');
select throws_ok($$select public.allocation_save_availability('a1100000-0000-0000-0000-00000000a001','a1100000-0000-0000-0000-000000000019',array['Research'],4)$$,'42501','Not a member','Outsiders cannot update group allocation inputs');
select is((select count(*)::integer from public.allocation_suggestions),0,'RLS hides drafts from outsiders');
select * from finish();
rollback;
