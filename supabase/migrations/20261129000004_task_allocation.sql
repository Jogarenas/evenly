-- Allocation drafts are private to their author. Ownership only changes in an
-- explicit, authorized, version-checked confirmation transaction.
create table public.allocation_suggestions (
 id uuid primary key default gen_random_uuid(),
 group_id uuid not null references public.groups(id) on delete cascade,
 created_by uuid not null references public.profiles(id) on delete cascade,
 snapshot_hash text not null check (length(snapshot_hash)=64),
 snapshot jsonb not null,
 suggestions jsonb not null check (jsonb_typeof(suggestions)='array' and jsonb_array_length(suggestions)<=40),
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default (now()+interval '1 hour')
);
create index allocation_suggestions_author_idx on public.allocation_suggestions(group_id,created_by,created_at desc);
alter table public.allocation_suggestions enable row level security;
revoke all on public.allocation_suggestions from public,anon,authenticated;
grant select on public.allocation_suggestions to authenticated;
create policy "allocation drafts: author reads while a member"
 on public.allocation_suggestions for select to authenticated
 using(created_by=auth.uid() and public.is_group_member(group_id));

create function private.allocation_snapshot(p_group_id uuid)
returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object(
  'weekStart',w.start_date,'weekEnd',w.start_date+6,'timeZone','America/New_York',
  'members',coalesce((
   select jsonb_agg(jsonb_build_object('id',gm.user_id,'skills',coalesce(ms.skills,'{}'::text[]),
    'availabilityHours',ms.availability_hours,'skillsUpdatedAt',ms.updated_at) order by gm.user_id)
   from public.group_members gm left join public.member_skills ms on ms.group_id=gm.group_id and ms.user_id=gm.user_id
   where gm.group_id=p_group_id
  ),'[]'::jsonb),
  'tasks',coalesce((
   select jsonb_agg(jsonb_build_object('id',t.id,'title',t.title,'description',coalesce(t.description,''),
    'status',case t.status when 'todo' then 'To Do' when 'in_progress' then 'In Progress' when 'in_review' then 'In Review' else 'Done' end,
    'ownerId',t.owner_id,'dueDate',t.due_date,'effort',t.effort_hours,'updatedAt',t.updated_at) order by t.id)
   from public.tasks t where t.group_id=p_group_id
  ),'[]'::jsonb)
 )
 from (select (now() at time zone 'America/New_York')::date-(extract(isodow from now() at time zone 'America/New_York')::integer-1) as start_date) w;
$$;
create function private.allocation_snapshot_hash(p_snapshot jsonb)
returns text language sql immutable set search_path='' as $$
 select encode(sha256(convert_to(p_snapshot::text,'UTF8')),'hex');
$$;
create function private.lock_allocation_context(p_group_id uuid)
returns void language plpgsql set search_path='' as $$
begin
 perform 1 from public.group_members where group_id=p_group_id order by user_id for share;
 perform 1 from public.member_skills where group_id=p_group_id order by user_id for share;
 perform 1 from public.tasks where group_id=p_group_id order by id for update;
end $$;

create function public.allocation_get_state(p_group_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare snap jsonb; digest text; saved jsonb;
begin
 if auth.uid() is null or not public.is_group_member(p_group_id) then raise exception 'Not a member' using errcode='42501'; end if;
 snap:=private.allocation_snapshot(p_group_id); digest:=private.allocation_snapshot_hash(snap);
 select jsonb_build_object('id',id,'snapshotHash',snapshot_hash,'suggestions',suggestions,'expiresAt',expires_at)
 into saved from public.allocation_suggestions
 where group_id=p_group_id and created_by=auth.uid() and snapshot_hash=digest and expires_at>now()
 order by created_at desc,id desc limit 1;
 return jsonb_build_object('snapshotHash',digest,'snapshot',snap,'run',saved);
end $$;

create function public.allocation_save_suggestions(p_group_id uuid,p_request_id uuid,p_snapshot_hash text,p_suggestions jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare payload jsonb; previous jsonb; snap jsonb; item jsonb; task public.tasks; member public.member_skills; saved public.allocation_suggestions; result jsonb;
begin
 payload:=jsonb_build_object('snapshotHash',p_snapshot_hash,'suggestions',p_suggestions);
 previous:=private.begin_ai_mutation(p_group_id,p_request_id,'allocation-suggestions',payload);
 if previous is not null then return previous; end if;
 perform private.lock_allocation_context(p_group_id);
 snap:=private.allocation_snapshot(p_group_id);
 if p_snapshot_hash is null or private.allocation_snapshot_hash(snap)<>p_snapshot_hash then raise exception 'The allocation context changed' using errcode='40001'; end if;
 if jsonb_typeof(p_suggestions) is distinct from 'array' then raise exception 'Invalid suggestions' using errcode='22023'; end if;
 if jsonb_array_length(p_suggestions)>40 then raise exception 'Invalid suggestions' using errcode='22023'; end if;
 if (select count(*) from jsonb_array_elements(p_suggestions))<>(select count(distinct x->>'taskId') from jsonb_array_elements(p_suggestions) x) then raise exception 'Duplicate task recommendations' using errcode='22023'; end if;
 for item in select * from jsonb_array_elements(p_suggestions) loop
  select * into task from public.tasks where id=(item->>'taskId')::uuid and group_id=p_group_id;
  if not found or task.owner_id is not null or task.status='done' then raise exception 'Task is not eligible' using errcode='22023'; end if;
  if not exists(select 1 from public.group_members where group_id=p_group_id and user_id=(item->>'memberId')::uuid) then raise exception 'Suggested owner is not a member' using errcode='22023'; end if;
  if coalesce(item->>'reason','') not in ('skill_fit','capacity','shared_load') then raise exception 'Invalid suggestion reason' using errcode='22023'; end if;
  select * into member from public.member_skills where group_id=p_group_id and user_id=(item->>'memberId')::uuid;
  if item->>'reason'='capacity' and (task.effort_hours is null or coalesce(member.availability_hours,0)<=0) then raise exception 'Unsupported capacity reason' using errcode='22023'; end if;
  if item->>'reason'='skill_fit' then
   if item->>'skill' is null or not coalesce(item->>'skill'=any(member.skills),false) then raise exception 'Unsupported skill' using errcode='22023'; end if;
  elsif item->>'skill' is not null then raise exception 'Unexpected skill' using errcode='22023'; end if;
 end loop;
 delete from public.allocation_suggestions where group_id=p_group_id and created_by=auth.uid() and expires_at<=now();
 insert into public.allocation_suggestions(group_id,created_by,snapshot_hash,snapshot,suggestions)
 values(p_group_id,auth.uid(),p_snapshot_hash,snap,p_suggestions) returning * into saved;
 result:=jsonb_build_object('id',saved.id,'snapshotHash',saved.snapshot_hash,'suggestions',saved.suggestions,'expiresAt',saved.expires_at);
 perform private.finish_ai_mutation(p_group_id,p_request_id,'allocation-suggestions',payload,result);
 return result;
end $$;

create function public.allocation_save_availability(p_group_id uuid,p_request_id uuid,p_skills text[],p_availability_hours integer)
returns jsonb language plpgsql security definer set search_path='' as $$
declare payload jsonb; previous jsonb; result jsonb;
begin
 payload:=jsonb_build_object('skills',p_skills,'availabilityHours',p_availability_hours);
 previous:=private.begin_ai_mutation(p_group_id,p_request_id,'allocation-availability',payload);
 if previous is not null then return previous; end if;
 if p_skills is null or cardinality(p_skills)>12 or exists(select 1 from unnest(p_skills) s where s is null or length(trim(s))=0 or length(s)>60) or (p_availability_hours is not null and (p_availability_hours<0 or p_availability_hours>168)) then raise exception 'Invalid availability' using errcode='22023'; end if;
 -- Authenticated actor is the only possible target; no user-id parameter exists.
 insert into public.member_skills(group_id,user_id,skills,availability_hours)
 values(p_group_id,auth.uid(),p_skills,p_availability_hours)
 on conflict(group_id,user_id) do update set skills=excluded.skills,availability_hours=excluded.availability_hours;
 result:=jsonb_build_object('userId',auth.uid(),'skills',p_skills,'availabilityHours',p_availability_hours);
 perform private.finish_ai_mutation(p_group_id,p_request_id,'allocation-availability',payload,result);
 return result;
end $$;

create function public.allocation_apply(p_group_id uuid,p_request_id uuid,p_action text,p_task_id uuid,p_owner_id uuid,p_run_id uuid,p_snapshot_hash text,p_acknowledge_warnings boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare payload jsonb; previous jsonb; snap jsonb; task public.tasks; saved public.allocation_suggestions; target uuid; capacity integer; known_hours numeric; unknown_count integer; week_end date; result jsonb;
begin
 payload:=jsonb_build_object('action',p_action,'taskId',p_task_id,'ownerId',p_owner_id,'runId',p_run_id,'snapshotHash',p_snapshot_hash,'acknowledgeWarnings',p_acknowledge_warnings);
 previous:=private.begin_ai_mutation(p_group_id,p_request_id,'allocation-apply',payload);
 if previous is not null then return previous; end if;
 perform private.lock_allocation_context(p_group_id);
 snap:=private.allocation_snapshot(p_group_id);
 if p_snapshot_hash is null or private.allocation_snapshot_hash(snap)<>p_snapshot_hash then raise exception 'The allocation context changed' using errcode='40001'; end if;
 select * into task from public.tasks where id=p_task_id and group_id=p_group_id;
 if not found or task.status='done' then raise exception 'Task is not open' using errcode='22023'; end if;
 if p_action='accept' then
  if p_owner_id is not null then raise exception 'The suggestion chooses the owner' using errcode='22023'; end if;
  select * into saved from public.allocation_suggestions where id=p_run_id and group_id=p_group_id and created_by=auth.uid();
  if not found or saved.expires_at<=now() or saved.snapshot_hash<>p_snapshot_hash then raise exception 'The suggestion expired or changed' using errcode='40001'; end if;
  select (x->>'memberId')::uuid into target from jsonb_array_elements(saved.suggestions) x where (x->>'taskId')::uuid=p_task_id;
  if target is null or task.owner_id is not null then raise exception 'Task is not in this suggestion' using errcode='22023'; end if;
 elsif p_action='claim' then
  if p_owner_id is not null or p_run_id is not null or task.owner_id is not null then raise exception 'Only unassigned tasks can be claimed' using errcode='22023'; end if;
  target:=auth.uid();
 elsif p_action='change-owner' then
  if p_run_id is not null then raise exception 'Unexpected suggestion run' using errcode='22023'; end if;
  target:=p_owner_id;
 else raise exception 'Invalid allocation action' using errcode='22023'; end if;
 if target is not null then
  if not exists(select 1 from public.group_members where group_id=p_group_id and user_id=target) then raise exception 'Owner is no longer a member' using errcode='40001'; end if;
  select availability_hours into capacity from public.member_skills where group_id=p_group_id and user_id=target;
  week_end:=(snap->>'weekEnd')::date;
  select coalesce(sum(effort_hours),0),count(*) filter(where effort_hours is null)
  into known_hours,unknown_count from public.tasks
  where group_id=p_group_id and owner_id=target and id<>p_task_id and status<>'done' and due_date<=week_end;
  if task.due_date<=week_end then known_hours:=known_hours+coalesce(task.effort_hours,0); end if;
  if not coalesce(p_acknowledge_warnings,false) and (capacity is null or capacity=0 or known_hours>capacity or task.effort_hours is null or unknown_count>0) then raise exception 'Review capacity warnings before applying' using errcode='22023'; end if;
 end if;
 -- The snapshot includes updated_at and current ownership. Row locks prevent a
 -- concurrent task edit between that comparison and this ownership-only write.
 if task.owner_id is distinct from target then
  update public.tasks set owner_id=target where id=p_task_id and group_id=p_group_id returning * into task;
 end if;
 result:=jsonb_build_object('taskId',task.id,'ownerId',task.owner_id,'updatedAt',task.updated_at);
 perform private.finish_ai_mutation(p_group_id,p_request_id,'allocation-apply',payload,result);
 return result;
end $$;
revoke all on function public.allocation_get_state(uuid) from public,anon;
revoke all on function public.allocation_save_suggestions(uuid,uuid,text,jsonb) from public,anon;
revoke all on function public.allocation_save_availability(uuid,uuid,text[],integer) from public,anon;
revoke all on function public.allocation_apply(uuid,uuid,text,uuid,uuid,uuid,text,boolean) from public,anon;
grant execute on function public.allocation_get_state(uuid),public.allocation_save_suggestions(uuid,uuid,text,jsonb),public.allocation_save_availability(uuid,uuid,text[],integer),public.allocation_apply(uuid,uuid,text,uuid,uuid,uuid,text,boolean) to authenticated;
revoke all on function private.allocation_snapshot(uuid),private.allocation_snapshot_hash(jsonb),private.lock_allocation_context(uuid) from public,anon,authenticated;
