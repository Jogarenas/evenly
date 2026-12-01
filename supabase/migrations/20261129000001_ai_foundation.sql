create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table private.ai_quota (
 scope text not null, kind text not null, window_start timestamptz not null,
 count integer not null default 0, primary key(scope,kind,window_start)
);
create table private.ai_cache (
 cache_key text primary key, group_id uuid not null references public.groups(id) on delete cascade,
 value jsonb not null, expires_at timestamptz not null
);
create table private.ai_mutation_receipts (
 group_id uuid not null references public.groups(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 request_id uuid not null, kind text not null, payload_hash text not null, result jsonb not null,
 created_at timestamptz not null default now(), primary key(group_id,user_id,request_id)
);
alter table private.ai_quota enable row level security;
alter table private.ai_cache enable row level security;
alter table private.ai_mutation_receipts enable row level security;
revoke all on all tables in schema private from public,anon,authenticated;

-- Quotas are incremented together under a lock, across all application instances.
create function public.ai_consume_quota(p_user_id uuid,p_group_id uuid,p_kind text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare win timestamptz; lim_user integer; lim_group integer; interval_seconds integer; counter integer; scope_key text; retry integer;
begin
 if p_kind not in ('request','generation') or not exists(select 1 from public.group_members where group_id=p_group_id and user_id=p_user_id) then raise exception 'Not permitted' using errcode='42501'; end if;
 perform pg_advisory_xact_lock(hashtextextended('ai-quotas',0));
 interval_seconds := case when p_kind='request' then 60 else 3600 end;
 lim_user := case when p_kind='request' then 30 else 15 end;
 lim_group := case when p_kind='request' then 90 else 50 end;
 win := to_timestamp(floor(extract(epoch from now())/interval_seconds)*interval_seconds);
 retry := greatest(1,ceil(extract(epoch from (win+make_interval(secs=>interval_seconds)-now())))::integer);
 if coalesce((select count from private.ai_quota where scope='u:'||p_user_id::text and kind=p_kind and window_start=win),0)>=lim_user or coalesce((select count from private.ai_quota where scope='g:'||p_group_id::text and kind=p_kind and window_start=win),0)>=lim_group then return jsonb_build_object('allowed',false,'retryAfter',retry); end if;
 foreach scope_key in array array['u:'||p_user_id::text,'g:'||p_group_id::text] loop
  insert into private.ai_quota(scope,kind,window_start,count) values(scope_key,p_kind,win,1)
  on conflict(scope,kind,window_start) do update set count=private.ai_quota.count+1;
 end loop;
 delete from private.ai_quota where window_start<now()-interval '2 hours';
 return jsonb_build_object('allowed',true,'retryAfter',0);
end $$;
create function public.ai_read_cache(p_key text,p_group_id uuid)
returns jsonb language sql security definer set search_path='' as $$
 select value from private.ai_cache where cache_key=p_key and group_id=p_group_id and expires_at>now();
$$;
create function public.ai_write_cache(p_key text,p_group_id uuid,p_value jsonb,p_ttl integer)
returns void language plpgsql security definer set search_path='' as $$
begin
 if length(p_key)<>64 or p_ttl<1 or p_ttl>86400 or octet_length(p_value::text)>100000 then raise exception 'Invalid cache entry' using errcode='22023'; end if;
 delete from private.ai_cache where expires_at<=now();
 insert into private.ai_cache(cache_key,group_id,value,expires_at) values(p_key,p_group_id,p_value,now()+make_interval(secs=>p_ttl))
 on conflict(cache_key) do update set value=excluded.value,expires_at=excluded.expires_at where private.ai_cache.group_id=excluded.group_id;
end $$;
revoke all on function public.ai_consume_quota(uuid,uuid,text) from public,anon,authenticated;
revoke all on function public.ai_read_cache(text,uuid) from public,anon,authenticated;
revoke all on function public.ai_write_cache(text,uuid,jsonb,integer) from public,anon,authenticated;
grant execute on function public.ai_consume_quota(uuid,uuid,text), public.ai_read_cache(text,uuid), public.ai_write_cache(text,uuid,jsonb,integer) to service_role;

-- Feature confirmation RPCs call these private helpers in the SAME transaction.
-- The group lock also serializes assignment imports, meeting acceptance and allocation.
create function private.begin_ai_mutation(p_group_id uuid,p_request_id uuid,p_kind text,p_payload jsonb)
returns jsonb language plpgsql set search_path='' as $$
declare receipt private.ai_mutation_receipts; digest text;
begin
 if auth.uid() is null or not public.is_group_member(p_group_id) then raise exception 'Not a member' using errcode='42501'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_group_id::text||':ai-write',0));
 perform 1 from public.group_members where group_id=p_group_id and user_id=auth.uid() for key share;
 if not found then raise exception 'Not a member' using errcode='42501'; end if;
 digest:=encode(sha256(convert_to(p_payload::text,'UTF8')),'hex');
 select * into receipt from private.ai_mutation_receipts where group_id=p_group_id and user_id=auth.uid() and request_id=p_request_id;
 if found then
  if receipt.kind<>p_kind or receipt.payload_hash<>digest then raise exception 'Request key reused with different input' using errcode='40001'; end if;
  return receipt.result;
 end if;
 return null;
end $$;
create function private.finish_ai_mutation(p_group_id uuid,p_request_id uuid,p_kind text,p_payload jsonb,p_result jsonb)
returns void language sql set search_path='' as $$
 insert into private.ai_mutation_receipts(group_id,user_id,request_id,kind,payload_hash,result)
 values(p_group_id,auth.uid(),p_request_id,p_kind,encode(sha256(convert_to(p_payload::text,'UTF8')),'hex'),p_result);
$$;
create function private.insert_ai_task(p_group_id uuid,p_task jsonb)
returns uuid language plpgsql set search_path='' as $$
declare task_id uuid; deadline date; owner uuid; task_date date; effort numeric;
begin
 if auth.uid() is null or not public.is_group_member(p_group_id) then raise exception 'Not a member' using errcode='42501'; end if;
 if length(trim(coalesce(p_task->>'title','')))=0 or length(p_task->>'title')>200 or length(coalesce(p_task->>'description',''))>5000 then raise exception 'Invalid task' using errcode='22023'; end if;
 if nullif(p_task->>'dueDate','') is not null and (p_task->>'dueDate') !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Invalid date' using errcode='22023'; end if;
 owner:=nullif(p_task->>'ownerId','')::uuid; task_date:=nullif(p_task->>'dueDate','')::date; effort:=nullif(p_task->>'effort','')::numeric;
 select due_date into deadline from public.groups where id=p_group_id;
 if (task_date is not null and deadline is not null and task_date>deadline) or (effort is not null and (effort<0 or effort>168)) then raise exception 'Invalid date or effort' using errcode='22023'; end if;
 insert into public.tasks(group_id,title,description,owner_id,due_date,effort_hours,status,priority,source,created_by)
 values(p_group_id,trim(p_task->>'title'),coalesce(p_task->>'description',''),owner,task_date,effort,'todo',coalesce(nullif(lower(p_task->>'priority'),''),'medium')::public.task_priority,'ai',auth.uid()) returning id into task_id;
 return task_id;
end $$;
revoke all on all functions in schema private from public,anon,authenticated;
