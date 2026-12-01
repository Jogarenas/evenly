-- Guards for CLAUDE.md rule 1: every table has RLS and policies.
-- These run against whatever tables exist, so a new table without RLS fails here.
begin;
create extension if not exists pgtap with schema extensions;

select plan(4);

select is(
  array(
    select tablename::text from pg_tables
    where schemaname = 'public' and not rowsecurity
    order by 1
  ),
  '{}'::text[],
  'every table in public has RLS enabled'
);

select is(
  array(
    select t.tablename::text from pg_tables t
    where t.schemaname = 'public'
      and not exists (
        select 1 from pg_policies p
        where p.schemaname = 'public' and p.tablename = t.tablename
      )
    order by 1
  ),
  '{}'::text[],
  'every table in public has at least one policy'
);

select is(
  array(
    select cmd::text from pg_policies
    where schemaname = 'public' and tablename = 'contribution_log' and cmd <> 'SELECT'
  ),
  '{}'::text[],
  'contribution_log has no INSERT/UPDATE/DELETE policies'
);

select ok(
  not (
    has_table_privilege('authenticated', 'public.contribution_log', 'INSERT')
    or has_table_privilege('authenticated', 'public.contribution_log', 'UPDATE')
    or has_table_privilege('authenticated', 'public.contribution_log', 'DELETE')
  ),
  'authenticated role has no write privileges on contribution_log'
);

select * from finish();
rollback;
