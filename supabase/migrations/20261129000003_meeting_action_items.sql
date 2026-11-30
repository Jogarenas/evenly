-- Notes and AI drafts stay separate from real board tasks until explicit review.
create table public.meeting_notes (
 id uuid primary key default gen_random_uuid(),
 group_id uuid not null references public.groups(id) on delete cascade,
 title text not null check(length(trim(title)) between 1 and 200),
 meeting_date date not null,
 notes text not null default '' check(length(notes)<=30000),
 revision integer not null default 1 check(revision>0),
 created_by uuid not null references public.profiles(id),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index meeting_notes_group_idx on public.meeting_notes(group_id,meeting_date desc);
create table public.meeting_action_drafts (
 id uuid primary key,
 group_id uuid not null references public.groups(id) on delete cascade,
 meeting_id uuid not null references public.meeting_notes(id) on delete cascade,
 source_revision integer not null check(source_revision>0),
 items jsonb not null check(jsonb_typeof(items)='array' and jsonb_array_length(items)<=30),
 created_by uuid not null references public.profiles(id),
 created_at timestamptz not null default now()
);
create index meeting_action_drafts_meeting_idx on public.meeting_action_drafts(meeting_id,created_at desc);
create table public.meeting_action_acceptances (
 draft_id uuid not null references public.meeting_action_drafts(id) on delete cascade,
 item_id uuid not null,
 group_id uuid not null references public.groups(id),
 task_id uuid not null references public.tasks(id),
 reviewed_payload jsonb not null,
 accepted_by uuid not null references public.profiles(id),
 accepted_at timestamptz not null default now(),
 primary key(draft_id,item_id)
);
alter table public.meeting_notes enable row level security;
alter table public.meeting_action_drafts enable row level security;
alter table public.meeting_action_acceptances enable row level security;
create policy "meeting notes: members read" on public.meeting_notes for select to authenticated using(public.is_group_member(group_id));
create policy "meeting drafts: members read" on public.meeting_action_drafts for select to authenticated using(public.is_group_member(group_id));
create policy "meeting acceptances: members read" on public.meeting_action_acceptances for select to authenticated using(public.is_group_member(group_id));
revoke all on public.meeting_notes,public.meeting_action_drafts,public.meeting_action_acceptances from public,anon,authenticated;
grant select on public.meeting_notes,public.meeting_action_drafts,public.meeting_action_acceptances to authenticated;

create function private.meeting_normalize_title(p_title text)
returns text language sql immutable set search_path='' as $$
 select trim(regexp_replace(lower(coalesce(p_title,'')),'[^[:alnum:]]+',' ','g'));
$$;
create function private.meeting_title_match(p_left text,p_right text)
returns text language plpgsql immutable set search_path='' as $$
declare a text; b text; aw text[]; bw text[]; common_count integer; union_count integer;
begin
 a:=private.meeting_normalize_title(p_left); b:=private.meeting_normalize_title(p_right);
 if a='' or b='' then return null; end if;
 if a=b then return 'exact'; end if;
 select coalesce(array_agg(distinct word),'{}'::text[]) into aw from unnest(string_to_array(a,' ')) word where word not in ('a','an','the','to','for','and','of');
 select coalesce(array_agg(distinct word),'{}'::text[]) into bw from unnest(string_to_array(b,' ')) word where word not in ('a','an','the','to','for','and','of');
 select count(*) into common_count from unnest(aw) word where word=any(bw);
 select count(distinct word) into union_count from unnest(aw||bw) word;
 if common_count>=2 and common_count::numeric/greatest(union_count,1)>=0.65 then return 'similar'; end if;
 return null;
end $$;
create function private.meeting_duplicate_matches(p_group_id uuid,p_title text)
returns jsonb language sql stable set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('taskId',id,'title',title,'status',case status when 'todo' then 'To Do' when 'in_progress' then 'In Progress' when 'in_review' then 'In Review' else 'Done' end,'matchType',match_type)),'[]'::jsonb)
 from (select id,title,status,private.meeting_title_match(p_title,title) match_type from public.tasks where group_id=p_group_id order by created_at,id) matched where match_type is not null;
$$;
create function private.meeting_draft_json(p_draft_id uuid)
returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('id',d.id,'meetingId',d.meeting_id,'sourceRevision',d.source_revision,'items',d.items,'acceptedItemIds',coalesce((select jsonb_agg(a.item_id order by a.item_id) from public.meeting_action_acceptances a where a.draft_id=d.id),'[]'::jsonb))
 from public.meeting_action_drafts d where d.id=p_draft_id;
$$;
create function private.meeting_json(p_meeting_id uuid)
returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('id',m.id,'groupId',m.group_id,'title',m.title,'date',m.meeting_date,'notes',m.notes,'revision',m.revision,'draft',(select private.meeting_draft_json(d.id) from public.meeting_action_drafts d where d.meeting_id=m.id and d.source_revision=m.revision order by d.created_at desc,d.id limit 1))
 from public.meeting_notes m where m.id=p_meeting_id;
$$;
create function public.meeting_list(p_group_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 if auth.uid() is null or not public.is_group_member(p_group_id) then raise exception 'Not a member' using errcode='42501'; end if;
 select coalesce(jsonb_agg(private.meeting_json(id) order by meeting_date desc,created_at desc),'[]'::jsonb) into result from (select id,meeting_date,created_at from public.meeting_notes where group_id=p_group_id order by meeting_date desc,created_at desc limit 25) meetings;
 return jsonb_build_object('meetings',result);
end $$;
create function public.meeting_get(p_group_id uuid,p_meeting_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not public.is_group_member(p_group_id) or not exists(select 1 from public.meeting_notes where id=p_meeting_id and group_id=p_group_id) then raise exception 'Not a member or meeting not found' using errcode='42501'; end if;
 return private.meeting_json(p_meeting_id);
end $$;
create function public.meeting_save(p_group_id uuid,p_request_id uuid,p_meeting_id uuid,p_expected_revision integer,p_title text,p_date date,p_notes text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare payload jsonb; prior jsonb; result jsonb; mid uuid; current_meeting public.meeting_notes;
begin
 payload:=jsonb_build_object('meetingId',p_meeting_id,'revision',p_expected_revision,'title',p_title,'date',p_date,'notes',p_notes);
 prior:=private.begin_ai_mutation(p_group_id,p_request_id,'meeting-save',payload);
 if p_request_id is null then raise exception 'Missing request ID' using errcode='22023'; end if;
 if prior is not null then return prior; end if;
 if length(trim(coalesce(p_title,''))) not between 1 and 200 or p_date is null or p_notes is null or length(p_notes)>30000 or (p_meeting_id is null)<>(p_expected_revision is null) then raise exception 'Invalid meeting' using errcode='22023'; end if;
 if p_meeting_id is null then
  insert into public.meeting_notes(group_id,title,meeting_date,notes,created_by) values(p_group_id,trim(p_title),p_date,p_notes,auth.uid()) returning id into mid;
 else
  select * into current_meeting from public.meeting_notes where id=p_meeting_id and group_id=p_group_id for update;
  if not found then raise exception 'Meeting not found' using errcode='42501'; end if;
  if current_meeting.revision<>p_expected_revision then raise exception 'Notes changed; reload and review' using errcode='40001'; end if;
  mid:=p_meeting_id;
  if (current_meeting.title,current_meeting.meeting_date,current_meeting.notes) is distinct from (trim(p_title),p_date,p_notes) then
   update public.meeting_notes set title=trim(p_title),meeting_date=p_date,notes=p_notes,revision=revision+1,updated_at=now() where id=mid;
  end if;
 end if;
 result:=private.meeting_json(mid);
 perform private.finish_ai_mutation(p_group_id,p_request_id,'meeting-save',payload,result);
 return result;
end $$;
create function public.meeting_store_draft(p_group_id uuid,p_meeting_id uuid,p_revision integer,p_generation_id uuid,p_items jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare meeting public.meeting_notes; item jsonb; cleaned jsonb:='[]'::jsonb; owner uuid; deadline date; owner_evidence text;
begin
 if auth.uid() is null or not public.is_group_member(p_group_id) then raise exception 'Not a member' using errcode='42501'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_group_id::text||':ai-write',0));
 select * into meeting from public.meeting_notes where id=p_meeting_id and group_id=p_group_id;
 if not found then raise exception 'Meeting not found' using errcode='42501'; end if;
 if p_revision is null or p_revision<1 or meeting.revision<>p_revision then raise exception 'Notes changed; reload and review' using errcode='40001'; end if;
 if p_generation_id is null or jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items)>30 or octet_length(p_items::text)>250000 then raise exception 'Invalid draft' using errcode='22023'; end if;
 if (select count(*) from jsonb_array_elements(p_items))<>(select count(distinct (value->>'id')::uuid) from jsonb_array_elements(p_items)) then raise exception 'Duplicate draft IDs' using errcode='22023'; end if;
 select due_date into deadline from public.groups where id=p_group_id;
 for item in select value from jsonb_array_elements(p_items) loop
  perform (item->>'id')::uuid;
  owner:=nullif(item->>'ownerId','')::uuid;
  owner_evidence:=nullif(trim(item->>'ownerEvidence'),'');
  if jsonb_typeof(item->'id') is distinct from 'string' or jsonb_typeof(item->'title') is distinct from 'string' or length(trim(item->>'title')) not between 1 and 200
   or jsonb_typeof(item->'description') is distinct from 'string' or length(item->>'description')>5000
   or not (item ?& array['ownerId','dueDate','effort','ownerEvidence'])
   or jsonb_typeof(item->'ownerId') not in ('string','null')
   or jsonb_typeof(item->'dueDate') not in ('string','null')
   or jsonb_typeof(item->'effort') not in ('number','null')
   or jsonb_typeof(item->'ownerEvidence') not in ('string','null')
   or jsonb_typeof(item->'sourceEvidence') is distinct from 'string'
   or coalesce(item->>'priority','') not in ('High','Medium','Low')
   or coalesce(item->>'ownerResolution','') not in ('resolved','unclear')
   or (owner is null)<>(item->>'ownerResolution'='unclear')
   or length(coalesce(item->>'sourceEvidence','')) not between 1 and 1000
   or position((item->>'sourceEvidence') in meeting.notes)=0
   or (owner is not null and (not exists(select 1 from public.group_members where group_id=p_group_id and user_id=owner) or owner_evidence is null or length(owner_evidence)>500 or position(owner_evidence in meeting.notes)=0))
   or (nullif(item->>'dueDate','') is not null and deadline is not null and (item->>'dueDate')::date>deadline)
   or (nullif(item->>'effort','') is not null and ((item->>'effort')::numeric<0 or (item->>'effort')::numeric>168)) then raise exception 'Invalid draft action' using errcode='22023'; end if;
  cleaned:=cleaned||jsonb_build_array(jsonb_build_object('id',(item->>'id')::uuid,'title',trim(item->>'title'),'description',item->>'description','ownerId',owner,'dueDate',nullif(item->>'dueDate','')::date,'priority',item->>'priority','effort',nullif(item->>'effort','')::numeric,'sourceEvidence',item->>'sourceEvidence','ownerEvidence',case when owner is null then null else owner_evidence end,'ownerResolution',item->>'ownerResolution','duplicateMatches',private.meeting_duplicate_matches(p_group_id,item->>'title')));
 end loop;
 insert into public.meeting_action_drafts(id,group_id,meeting_id,source_revision,items,created_by) values(p_generation_id,p_group_id,p_meeting_id,p_revision,cleaned,auth.uid());
 return private.meeting_draft_json(p_generation_id);
end $$;
create function public.meeting_confirm_actions(p_group_id uuid,p_request_id uuid,p_draft_id uuid,p_source_revision integer,p_items jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare payload jsonb; prior jsonb; draft public.meeting_action_drafts; current_revision integer; item jsonb; source_item jsonb; matches jsonb; match jsonb; accepted public.meeting_action_acceptances; task_id uuid; task_ids jsonb:='[]'::jsonb; item_ids jsonb:='[]'::jsonb; result jsonb; reviewed_payload jsonb;
begin
 payload:=jsonb_build_object('draftId',p_draft_id,'sourceRevision',p_source_revision,'items',p_items);
 prior:=private.begin_ai_mutation(p_group_id,p_request_id,'meeting-confirm',payload);
 if p_request_id is null then raise exception 'Missing request ID' using errcode='22023'; end if;
 if prior is not null then return prior; end if;
 select * into draft from public.meeting_action_drafts where id=p_draft_id and group_id=p_group_id;
 if not found then raise exception 'Draft not found' using errcode='42501'; end if;
 select revision into current_revision from public.meeting_notes where id=draft.meeting_id and group_id=p_group_id;
 if p_source_revision is null or p_source_revision<1 or draft.source_revision<>p_source_revision or current_revision<>p_source_revision then raise exception 'Notes changed; regenerate actions' using errcode='40001'; end if;
 if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 30 or octet_length(p_items::text)>250000 then raise exception 'Invalid selection' using errcode='22023'; end if;
 if (select count(*) from jsonb_array_elements(p_items))<>(select count(distinct (value->>'id')::uuid) from jsonb_array_elements(p_items)) then raise exception 'Duplicate selected IDs' using errcode='22023'; end if;
 if (select count(*) from jsonb_array_elements(p_items))<>(select count(distinct private.meeting_normalize_title(value->>'title')) from jsonb_array_elements(p_items)) then raise exception 'Duplicate selected task titles' using errcode='22023'; end if;
 for item in select value from jsonb_array_elements(p_items) loop
  if jsonb_typeof(item->'title') is distinct from 'string' or jsonb_typeof(item->'description') is distinct from 'string'
   or not (item ?& array['ownerId','dueDate','effort'])
   or jsonb_typeof(item->'ownerId') not in ('string','null') or jsonb_typeof(item->'dueDate') not in ('string','null') or jsonb_typeof(item->'effort') not in ('number','null')
   or coalesce(item->>'priority','') not in ('High','Medium','Low')
   or jsonb_typeof(item->'keepUnassigned') is distinct from 'boolean' or jsonb_typeof(item->'duplicateAcknowledged') is distinct from 'boolean'
   or jsonb_typeof(item->'acknowledgedDuplicateIds') is distinct from 'array' then raise exception 'Invalid reviewed action' using errcode='22023'; end if;
  if jsonb_array_length(item->'acknowledgedDuplicateIds')>200 then raise exception 'Too many duplicate acknowledgements' using errcode='22023'; end if;
  select value into source_item from jsonb_array_elements(draft.items) where value->>'id'=item->>'id';
  if source_item is null then raise exception 'Action does not belong to this draft' using errcode='22023'; end if;
  if nullif(item->>'ownerId','') is null and not coalesce((item->>'keepUnassigned')::boolean,false) then raise exception 'Resolve or explicitly leave owner unassigned' using errcode='22023'; end if;
  reviewed_payload:=item-'duplicateAcknowledged'-'acknowledgedDuplicateIds';
  select * into accepted from public.meeting_action_acceptances where draft_id=p_draft_id and item_id=(item->>'id')::uuid;
  if found then
   if accepted.reviewed_payload<>reviewed_payload then raise exception 'This action was already accepted with different edits' using errcode='40001'; end if;
   task_id:=accepted.task_id;
  else
   matches:=private.meeting_duplicate_matches(p_group_id,item->>'title');
   for match in select value from jsonb_array_elements(matches) loop
    if not coalesce((item->>'duplicateAcknowledged')::boolean,false) or not coalesce(item->'acknowledgedDuplicateIds','[]'::jsonb) @> jsonb_build_array(match->>'taskId') then raise exception 'Duplicate tasks need renewed review' using errcode='40001'; end if;
   end loop;
   task_id:=private.insert_ai_task(p_group_id,item);
   insert into public.meeting_action_acceptances(draft_id,item_id,group_id,task_id,reviewed_payload,accepted_by) values(p_draft_id,(item->>'id')::uuid,p_group_id,task_id,reviewed_payload,auth.uid());
  end if;
  task_ids:=task_ids||jsonb_build_array(task_id); item_ids:=item_ids||jsonb_build_array(item->>'id');
 end loop;
 result:=jsonb_build_object('taskIds',task_ids,'acceptedItemIds',item_ids);
 perform private.finish_ai_mutation(p_group_id,p_request_id,'meeting-confirm',payload,result);
 return result;
end $$;
revoke all on function public.meeting_list(uuid),public.meeting_get(uuid,uuid),public.meeting_save(uuid,uuid,uuid,integer,text,date,text),public.meeting_store_draft(uuid,uuid,integer,uuid,jsonb),public.meeting_confirm_actions(uuid,uuid,uuid,integer,jsonb) from public,anon;
grant execute on function public.meeting_list(uuid),public.meeting_get(uuid,uuid),public.meeting_save(uuid,uuid,uuid,integer,text,date,text),public.meeting_store_draft(uuid,uuid,integer,uuid,jsonb),public.meeting_confirm_actions(uuid,uuid,uuid,integer,jsonb) to authenticated;
revoke all on function private.meeting_normalize_title(text),private.meeting_title_match(text,text),private.meeting_duplicate_matches(uuid,text),private.meeting_draft_json(uuid),private.meeting_json(uuid) from public,anon,authenticated;
