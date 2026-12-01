create table public.assignment_drafts (
 id uuid primary key default gen_random_uuid(),
 group_id uuid not null references public.groups(id) on delete cascade,
 created_by uuid not null references public.profiles(id),
 source jsonb not null,
 source_revision text not null,
 generated_plan jsonb not null,
 prompt_version text not null,
 schema_version text not null,
 confirmed_assignment_id uuid,
 created_at timestamptz not null default now()
);
create index assignment_drafts_group_idx on public.assignment_drafts(group_id,created_at desc);
create table public.assignments (
 id uuid primary key default gen_random_uuid(),
 group_id uuid not null references public.groups(id) on delete cascade,
 draft_id uuid not null unique references public.assignment_drafts(id),
 title text not null,
 due_date date not null,
 source_revision text not null,
 reviewed_plan jsonb not null,
 created_by uuid not null references public.profiles(id),
 created_at timestamptz not null default now()
);
alter table public.assignment_drafts add constraint assignment_drafts_confirmed_fk foreign key(confirmed_assignment_id) references public.assignments(id) on delete set null;
create table public.assignment_milestones (
 id uuid primary key default gen_random_uuid(),
 assignment_id uuid not null references public.assignments(id) on delete cascade,
 group_id uuid not null references public.groups(id) on delete cascade,
 title text not null check(length(trim(title)) between 1 and 200),
 description text not null default '',
 due_date date not null,
 complete boolean not null default false,
 created_at timestamptz not null default now()
);
create index assignment_milestones_group_idx on public.assignment_milestones(group_id,due_date);
create table public.assignment_task_links (
 assignment_id uuid not null references public.assignments(id) on delete cascade,
 task_id uuid primary key references public.tasks(id) on delete cascade,
 milestone_id uuid references public.assignment_milestones(id) on delete set null
);
alter table public.assignment_drafts enable row level security;
alter table public.assignments enable row level security;
alter table public.assignment_milestones enable row level security;
alter table public.assignment_task_links enable row level security;
revoke all on public.assignment_drafts,public.assignments,public.assignment_milestones,public.assignment_task_links from public,anon,authenticated;
grant select on public.assignment_drafts,public.assignments,public.assignment_milestones,public.assignment_task_links to authenticated;
create policy "assignment drafts: members read" on public.assignment_drafts for select to authenticated using(public.is_group_member(group_id));
create policy "assignments: members read" on public.assignments for select to authenticated using(public.is_group_member(group_id));
create policy "assignment milestones: members read" on public.assignment_milestones for select to authenticated using(public.is_group_member(group_id));
create policy "assignment links: members read" on public.assignment_task_links for select to authenticated using(exists(select 1 from public.assignments a where a.id=assignment_id and public.is_group_member(a.group_id)));

create function private.assignment_draft_json(p_draft_id uuid) returns jsonb language sql set search_path='' as $$
 select jsonb_build_object('id',id,'sourceRevision',source_revision,'source',source,'plan',generated_plan,'createdAt',created_at,'confirmedAssignmentId',confirmed_assignment_id)
 from public.assignment_drafts where id=p_draft_id;
$$;
create function private.validate_assignment_plan(p_group_id uuid,p_deadline date,p_plan jsonb)
returns void language plpgsql set search_path='' as $$
declare item jsonb; all_ids text[]:='{}'; milestone_ids text[]:='{}'; item_id text; parsed_date date;
begin
 if jsonb_typeof(p_plan) is distinct from 'object' or jsonb_typeof(p_plan->'tasks') is distinct from 'array' or jsonb_typeof(p_plan->'milestones') is distinct from 'array' or jsonb_typeof(p_plan->'notes') is distinct from 'string' or length(p_plan->>'notes')>2000 or p_plan-array['tasks','milestones','notes']<>'{}'::jsonb then raise exception 'Invalid plan shape' using errcode='22023'; end if;
 if jsonb_array_length(p_plan->'tasks')>30 or jsonb_array_length(p_plan->'milestones')>12 or jsonb_array_length(p_plan->'tasks')+jsonb_array_length(p_plan->'milestones')=0 then raise exception 'Invalid plan size' using errcode='22023'; end if;
 for item in select value from jsonb_array_elements(p_plan->'milestones') loop
  item_id:=item->>'draftId';
  if jsonb_typeof(item) is distinct from 'object' or jsonb_typeof(item->'draftId') is distinct from 'string' or length(item_id) not between 1 and 80 or item_id !~ '^[A-Za-z0-9_-]+$' or item_id=any(all_ids) or jsonb_typeof(item->'title') is distinct from 'string' or length(trim(item->>'title')) not between 1 and 200 or jsonb_typeof(item->'description') is distinct from 'string' or length(item->>'description')>5000 or jsonb_typeof(item->'date') is distinct from 'string' or item->>'date' !~ '^\d{4}-\d{2}-\d{2}$' or item-array['draftId','title','description','date']<>'{}'::jsonb then raise exception 'Invalid milestone shape' using errcode='22023'; end if;
  parsed_date:=(item->>'date')::date;
  if parsed_date>p_deadline then raise exception 'Milestone exceeds deadline' using errcode='22023'; end if;
  all_ids:=array_append(all_ids,item_id); milestone_ids:=array_append(milestone_ids,item_id);
 end loop;
 for item in select value from jsonb_array_elements(p_plan->'tasks') loop
  item_id:=item->>'draftId';
  if jsonb_typeof(item) is distinct from 'object' or jsonb_typeof(item->'draftId') is distinct from 'string' or length(item_id) not between 1 and 80 or item_id !~ '^[A-Za-z0-9_-]+$' or item_id=any(all_ids) or jsonb_typeof(item->'title') is distinct from 'string' or length(trim(item->>'title')) not between 1 and 200 or jsonb_typeof(item->'description') is distinct from 'string' or length(item->>'description')>5000 or coalesce(jsonb_typeof(item->'ownerId'),'') not in ('null','string') or coalesce(jsonb_typeof(item->'dueDate'),'') not in ('null','string') or coalesce(item->>'priority','') not in ('High','Medium','Low') or coalesce(jsonb_typeof(item->'effort'),'') not in ('null','number') or coalesce(jsonb_typeof(item->'milestoneId'),'') not in ('null','string') or item-array['draftId','title','description','ownerId','dueDate','priority','effort','milestoneId']<>'{}'::jsonb then raise exception 'Invalid task shape' using errcode='22023'; end if;
  if item->>'ownerId' is not null and not exists(select 1 from public.group_members where group_id=p_group_id and user_id=(item->>'ownerId')::uuid) then raise exception 'Owner is not a member' using errcode='22023'; end if;
  if item->>'dueDate' is not null then
   if item->>'dueDate' !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Invalid task date' using errcode='22023'; end if;
   parsed_date:=(item->>'dueDate')::date;
   if parsed_date>p_deadline then raise exception 'Task exceeds deadline' using errcode='22023'; end if;
  end if;
  if item->>'effort' is not null and ((item->>'effort')::numeric<0 or (item->>'effort')::numeric>168) then raise exception 'Invalid task effort' using errcode='22023'; end if;
  if item->>'milestoneId' is not null and not (item->>'milestoneId')=any(milestone_ids) then raise exception 'Unknown milestone' using errcode='22023'; end if;
  all_ids:=array_append(all_ids,item_id);
 end loop;
end $$;

create function public.assignment_store_draft(p_group_id uuid,p_source jsonb,p_plan jsonb,p_prompt_version text,p_schema_version text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare draft_id uuid; deadline date; project_deadline date;
begin
 if auth.uid() is null or not public.is_group_member(p_group_id) then raise exception 'Not a member' using errcode='42501'; end if;
 if jsonb_typeof(p_source) is distinct from 'object' or jsonb_typeof(p_source->'title') is distinct from 'string' or jsonb_typeof(p_source->'text') is distinct from 'string' or jsonb_typeof(p_source->'deadline') is distinct from 'string' or coalesce(jsonb_typeof(p_source->'fileName'),'') not in ('null','string') or p_source-array['title','text','deadline','kind','fileName']<>'{}'::jsonb or length(trim(coalesce(p_source->>'title',''))) not between 1 and 200 or length(trim(coalesce(p_source->>'text',''))) not between 30 and 60000 or coalesce(p_source->>'kind','') not in ('text','pdf') or coalesce(p_source->>'deadline','') !~ '^\d{4}-\d{2}-\d{2}$' or length(coalesce(p_source->>'fileName',''))>250 or jsonb_typeof(p_plan)<>'object' or octet_length(p_plan::text)>240000 or length(coalesce(p_prompt_version,'')) not between 1 and 100 or length(coalesce(p_schema_version,'')) not between 1 and 100 then raise exception 'Invalid assignment source' using errcode='22023'; end if;
 deadline:=(p_source->>'deadline')::date;
 select due_date into project_deadline from public.groups where id=p_group_id;
 if project_deadline is not null and deadline>project_deadline then raise exception 'Assignment exceeds project deadline' using errcode='22023'; end if;
 perform private.validate_assignment_plan(p_group_id,deadline,p_plan);
 insert into public.assignment_drafts(group_id,created_by,source,source_revision,generated_plan,prompt_version,schema_version)
 values(p_group_id,auth.uid(),p_source,encode(sha256(convert_to(p_source::text,'UTF8')),'hex'),p_plan,p_prompt_version,p_schema_version) returning id into draft_id;
 return private.assignment_draft_json(draft_id);
end $$;
create function public.assignment_read_draft(p_group_id uuid,p_draft_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not public.is_group_member(p_group_id) then raise exception 'Not a member' using errcode='42501'; end if;
 if not exists(select 1 from public.assignment_drafts where id=p_draft_id and group_id=p_group_id) then return null; end if;
 return private.assignment_draft_json(p_draft_id);
end $$;
create function public.assignment_latest_draft(p_group_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare draft_id uuid;
begin
 if auth.uid() is null or not public.is_group_member(p_group_id) then raise exception 'Not a member' using errcode='42501'; end if;
 select id into draft_id from public.assignment_drafts where group_id=p_group_id order by created_at desc,id desc limit 1;
 return private.assignment_draft_json(draft_id);
end $$;
create function public.assignment_list_milestones(p_group_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not public.is_group_member(p_group_id) then raise exception 'Not a member' using errcode='42501'; end if;
 return coalesce((select jsonb_agg(jsonb_build_object('id',m.id,'groupId',m.group_id,'title',m.title,'description',m.description,'date',m.due_date,'complete',m.complete) order by m.due_date,m.created_at) from public.assignment_milestones m where m.group_id=p_group_id),'[]'::jsonb);
end $$;

create function public.assignment_confirm(p_group_id uuid,p_request_id uuid,p_draft_id uuid,p_source_revision text,p_plan jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare previous jsonb; payload jsonb; draft public.assignment_drafts; v_assignment_id uuid; item jsonb; v_task_id uuid; v_milestone_id uuid; milestone_map jsonb:='{}'; task_ids jsonb:='[]'; milestone_ids jsonb:='[]'; local_id text; assignment_deadline date; result jsonb;
begin
 if auth.uid() is null or not public.is_group_member(p_group_id) then raise exception 'Not a member' using errcode='42501'; end if;
 if p_request_id is null or p_draft_id is null or coalesce(p_source_revision,'') !~ '^[a-f0-9]{64}$' then raise exception 'Invalid confirmation' using errcode='22023'; end if;
 payload:=jsonb_build_object('draftId',p_draft_id,'sourceRevision',p_source_revision,'plan',p_plan);
 previous:=private.begin_ai_mutation(p_group_id,p_request_id,'assignment-confirm',payload);
 if previous is not null then return previous; end if;
 select * into draft from public.assignment_drafts where id=p_draft_id and group_id=p_group_id for update;
 if not found then raise exception 'Draft not found' using errcode='22023'; end if;
 if draft.source_revision<>p_source_revision or draft.confirmed_assignment_id is not null then raise exception 'Draft changed or already confirmed' using errcode='40001'; end if;
 assignment_deadline:=(draft.source->>'deadline')::date;
 perform private.validate_assignment_plan(p_group_id,assignment_deadline,p_plan);
 if exists(select 1 from public.groups where id=p_group_id and due_date is not null and due_date<assignment_deadline) then raise exception 'Project deadline changed' using errcode='40001'; end if;
 insert into public.assignments(group_id,draft_id,title,due_date,source_revision,reviewed_plan,created_by) values(p_group_id,p_draft_id,draft.source->>'title',assignment_deadline,draft.source_revision,p_plan,auth.uid()) returning id into v_assignment_id;
 for item in select value from jsonb_array_elements(p_plan->'milestones') loop
  local_id:=item->>'draftId';
  insert into public.assignment_milestones(assignment_id,group_id,title,description,due_date) values(v_assignment_id,p_group_id,trim(item->>'title'),coalesce(item->>'description',''),(item->>'date')::date) returning id into v_milestone_id;
  milestone_map:=milestone_map||jsonb_build_object(local_id,v_milestone_id); milestone_ids:=milestone_ids||to_jsonb(v_milestone_id);
 end loop;
 for item in select value from jsonb_array_elements(p_plan->'tasks') loop
  v_milestone_id:=null;
  if nullif(item->>'milestoneId','') is not null then
   if not milestone_map ? (item->>'milestoneId') then raise exception 'Unknown milestone' using errcode='22023'; end if;
   v_milestone_id:=(milestone_map->>(item->>'milestoneId'))::uuid;
  end if;
  v_task_id:=private.insert_ai_task(p_group_id,item);
  insert into public.assignment_task_links(assignment_id,task_id,milestone_id) values(v_assignment_id,v_task_id,v_milestone_id);
  task_ids:=task_ids||to_jsonb(v_task_id);
 end loop;
 update public.assignment_drafts set confirmed_assignment_id=v_assignment_id where id=p_draft_id;
 result:=jsonb_build_object('assignmentId',v_assignment_id,'taskIds',task_ids,'milestoneIds',milestone_ids);
 perform private.finish_ai_mutation(p_group_id,p_request_id,'assignment-confirm',payload,result);
 return result;
end $$;
revoke all on function private.assignment_draft_json(uuid) from public,anon,authenticated;
revoke all on function public.assignment_store_draft(uuid,jsonb,jsonb,text,text),public.assignment_read_draft(uuid,uuid),public.assignment_latest_draft(uuid),public.assignment_list_milestones(uuid),public.assignment_confirm(uuid,uuid,uuid,text,jsonb) from public,anon;
grant execute on function public.assignment_store_draft(uuid,jsonb,jsonb,text,text),public.assignment_read_draft(uuid,uuid),public.assignment_latest_draft(uuid),public.assignment_list_milestones(uuid),public.assignment_confirm(uuid,uuid,uuid,text,jsonb) to authenticated;

revoke all on function private.validate_assignment_plan(uuid,date,jsonb) from public,anon,authenticated;
