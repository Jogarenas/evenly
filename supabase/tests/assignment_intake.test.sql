begin;
create extension if not exists pgtap with schema extensions;
select plan(20);
insert into auth.users(id,email) values
 ('aaaa0000-0000-0000-0000-000000000001','assignment-a@test.dev'),
 ('aaaa0000-0000-0000-0000-000000000002','assignment-b@test.dev'),
 ('aaaa0000-0000-0000-0000-000000000003','assignment-c@test.dev');
insert into public.groups(id,name,due_date,created_by) values('aaaa0000-0000-0000-0000-00000000a001','Assignment tests','2027-01-31','aaaa0000-0000-0000-0000-000000000001');
insert into public.group_members(group_id,user_id) values('aaaa0000-0000-0000-0000-00000000a001','aaaa0000-0000-0000-0000-000000000002');
create temporary table assignment_values(key text primary key,value jsonb);
grant all on assignment_values to authenticated;
insert into assignment_values values
 ('source','{"title":"Campus research","text":"Interview students, synthesize the research, and present a tested prototype.","deadline":"2027-01-30","kind":"text","fileName":null}'),
 ('plan','{"tasks":[{"draftId":"t1","title":"Interview students","description":"Speak to five students","ownerId":"aaaa0000-0000-0000-0000-000000000002","dueDate":"2027-01-20","priority":"High","effort":4,"milestoneId":"m1"}],"milestones":[{"draftId":"m1","title":"Research review","description":"Share findings","date":"2027-01-25"}],"notes":"Review the plan."}');
create function private.assignment_test_reject_task() returns trigger language plpgsql set search_path='' as $$begin if new.title='Reject for rollback' then raise exception 'forced task failure' using errcode='23514'; end if; return new; end$$;
create trigger assignment_test_reject_task before insert on public.tasks for each row execute function private.assignment_test_reject_task();
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"aaaa0000-0000-0000-0000-000000000001","role":"authenticated"}',true);
select throws_ok($$select public.assignment_store_draft('aaaa0000-0000-0000-0000-00000000a001',(select value from assignment_values where key='source'),'{}','v1','v1')$$,'22023','Invalid plan shape','missing arrays cannot create a draft');
insert into assignment_values values('draft',public.assignment_store_draft('aaaa0000-0000-0000-0000-00000000a001',(select value from assignment_values where key='source'),(select value from assignment_values where key='plan'),'v1','v1'));
select is((select count(*)::int from public.tasks),0,'generation creates no board tasks');
select is((select count(*)::int from public.assignments),0,'draft has not been confirmed');
select is(length((select value->>'sourceRevision' from assignment_values where key='draft')),64,'source revision is saved');
select throws_ok($$select public.assignment_confirm('aaaa0000-0000-0000-0000-00000000a001','aaaa0000-0000-0000-0000-00000000b001',(select (value->>'id')::uuid from assignment_values where key='draft'),(select value->>'sourceRevision' from assignment_values where key='draft'),'{}')$$,'22023','Invalid plan shape','missing review arrays cannot import an empty assignment');
select throws_ok($$select public.assignment_confirm('aaaa0000-0000-0000-0000-00000000a001','aaaa0000-0000-0000-0000-00000000b002',(select (value->>'id')::uuid from assignment_values where key='draft'),'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff',(select value from assignment_values where key='plan'))$$,'40001','Draft changed or already confirmed','stale source revision is rejected');
select throws_ok($$select public.assignment_confirm('aaaa0000-0000-0000-0000-00000000a001','aaaa0000-0000-0000-0000-00000000b003',(select (value->>'id')::uuid from assignment_values where key='draft'),(select value->>'sourceRevision' from assignment_values where key='draft'),jsonb_set((select value from assignment_values where key='plan'),'{tasks,0,title}','"Reject for rollback"'))$$,'23514','forced task failure','failure during task insertion aborts confirmation');
select is((select count(*)::int from public.assignments),0,'failed task creation rolls back its assignment');
select is((select count(*)::int from public.assignment_milestones),0,'failed task creation rolls back its milestone');
update assignment_values set value=jsonb_set(value,'{tasks,0,title}','"Reviewed interview plan"') where key='plan';
insert into assignment_values values('result',public.assignment_confirm('aaaa0000-0000-0000-0000-00000000a001','aaaa0000-0000-0000-0000-00000000b004',(select (value->>'id')::uuid from assignment_values where key='draft'),(select value->>'sourceRevision' from assignment_values where key='draft'),(select value from assignment_values where key='plan')));
select is((select title from public.tasks),'Reviewed interview plan','reviewed title is persisted');
select is((select source::text||':'||status::text from public.tasks),'ai:todo','imported tasks start as AI To Do work');
select is((select count(*)::int from public.assignment_task_links where milestone_id is not null),1,'task is linked to saved milestone');
select is(jsonb_array_length(public.assignment_list_milestones('aaaa0000-0000-0000-0000-00000000a001')),1,'milestones can be read through authorized RPC');
update public.groups set due_date='2027-01-01' where id='aaaa0000-0000-0000-0000-00000000a001';
reset role;
delete from public.group_members where group_id='aaaa0000-0000-0000-0000-00000000a001' and user_id='aaaa0000-0000-0000-0000-000000000002';
set local role authenticated;
select is(public.assignment_confirm('aaaa0000-0000-0000-0000-00000000a001','aaaa0000-0000-0000-0000-00000000b004',(select (value->>'id')::uuid from assignment_values where key='draft'),(select value->>'sourceRevision' from assignment_values where key='draft'),(select value from assignment_values where key='plan')),(select value from assignment_values where key='result'),'same confirmation replays after roster and deadline changes');
select is((select count(*)::int from public.tasks),1,'replay creates no duplicate tasks');
select throws_ok($$select public.assignment_confirm('aaaa0000-0000-0000-0000-00000000a001','aaaa0000-0000-0000-0000-00000000b004',(select (value->>'id')::uuid from assignment_values where key='draft'),(select value->>'sourceRevision' from assignment_values where key='draft'),jsonb_set((select value from assignment_values where key='plan'),'{notes}','"Changed"'))$$,'40001','Request key reused with different input','changed payload cannot reuse confirmation key');
select set_config('request.jwt.claims','{"sub":"aaaa0000-0000-0000-0000-000000000003","role":"authenticated"}',true);
select is((select count(*)::int from public.assignment_drafts),0,'outsider cannot read group source drafts');
select is((select count(*)::int from public.assignment_milestones),0,'outsider cannot read group milestones');
select throws_ok($$select public.assignment_list_milestones('aaaa0000-0000-0000-0000-00000000a001')$$,'42501','Not a member','outsider cannot use read RPC');
select throws_ok($$select public.assignment_store_draft('aaaa0000-0000-0000-0000-00000000a001',(select value from assignment_values where key='source'),(select value from assignment_values where key='plan'),'v1','v1')$$,'42501','Not a member','outsider cannot store group drafts');
select * from finish();
rollback;
