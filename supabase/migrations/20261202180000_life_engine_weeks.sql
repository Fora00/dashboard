-- life: engine history (EA1b), one row per past week of where the Life work
-- went per Life Engine. Counts only, no text: made on the Mac by
-- ~/life/_sync/engines-history.py, carried by `npm run life:engines-link` into
-- the import hub (#/import?engines=…), upserted by week. Independent of
-- life_weeks (past weeks have no plan).
--
--   id          the week's Monday 'YYYY-MM-DD' (the key of every Life week)
--   work        { lines, share: { <engine | 'me' | 'system'>: % } }
--   talk        { messages, share }
--   habits_done { <engine>: n }
--   health      { climbs, climbsUnticked, climbMin, climbVote, runs, runKm, mealDays }
--
-- OWNER ONLY, like the other Life tables: is_owner(), never is_member().
--
-- The jsonb shapes and their caps are checked by the client
-- (src/projects/life/model/engineHistory.ts, LIFE_CAPS.engineHistory*), on
-- import and again on every pulled row; here each column must be a JSON object
-- of at most 4 KiB, so a bad client can't store anything large. Timestamps are
-- epoch milliseconds (bigint) like every other synced table. Rows are written
-- by the import only and never deleted by the app.
--
-- Also replaces delete_my_cloud_copy (20261201160000_tarocchi.sql) to add
-- 'life_engine_weeks' to the Life tables.
--
-- Re-runnable: every statement is guarded.

create table if not exists public.life_engine_weeks (
  id text primary key
    check (id ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
  work jsonb not null
    check (jsonb_typeof(work) = 'object' and pg_column_size(work) <= 4096),
  talk jsonb not null
    check (jsonb_typeof(talk) = 'object' and pg_column_size(talk) <= 4096),
  habits_done jsonb not null default '{}'
    check (jsonb_typeof(habits_done) = 'object' and pg_column_size(habits_done) <= 4096),
  health jsonb not null
    check (jsonb_typeof(health) = 'object' and pg_column_size(health) <= 4096),
  updated_at bigint not null
);

-- ---------------------------------------------------------------------------
-- RLS: owner only, every operation, WITH CHECK on the write side
-- (same shape as life_engines in 20261101120000_life_engines.sql).
-- ---------------------------------------------------------------------------
alter table public.life_engine_weeks enable row level security;

drop policy if exists "owner select" on public.life_engine_weeks;
create policy "owner select" on public.life_engine_weeks
  for select using (public.is_owner());
drop policy if exists "owner insert" on public.life_engine_weeks;
create policy "owner insert" on public.life_engine_weeks
  for insert with check (public.is_owner());
drop policy if exists "owner update" on public.life_engine_weeks;
create policy "owner update" on public.life_engine_weeks
  for update using (public.is_owner()) with check (public.is_owner());
drop policy if exists "owner delete" on public.life_engine_weeks;
create policy "owner delete" on public.life_engine_weeks
  for delete using (public.is_owner());

-- Server-side last-writer-wins (20260930160000_sync_hardening.sql).
drop trigger if exists ignore_stale_update on public.life_engine_weeks;
create trigger ignore_stale_update before update on public.life_engine_weeks
  for each row execute function public.ignore_stale_update();

-- Realtime, so a history imported on the Mac shows up on the phone live.
-- Realtime applies the select policy per subscriber, so a guest gets nothing.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'life_engine_weeks'
  ) then
    alter publication supabase_realtime add table public.life_engine_weeks;
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- delete_my_cloud_copy: same body as 20261201160000_tarocchi.sql, plus
-- 'life_engine_weeks' among the Life tables. Mirrored client-side by
-- OWNER_ONLY_SYNCED / cloudDeleteAllowed in src/lib/syncSwitch.ts and checked
-- by src/lib/engines.test.ts (it reads the newest migration defining it).
-- ---------------------------------------------------------------------------
create or replace function public.delete_my_cloud_copy(project text)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  total integer := 0;
  n integer;
  t text;
  tables text[];
begin
  if uid is null then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;

  if project = 'learning' then
    foreach t in array array[
      'learning_quiz',
      'learning_cards',
      'learning_practice',
      'learning_checks',
      'learning_position',
      'learning_reviews'
    ]
    loop
      execute format('delete from public.%I where user_id = $1', t) using uid;
      get diagnostics n = row_count;
      total := total + n;
    end loop;
    return total;
  end if;

  tables := case project
    when 'climb-wishlist' then array['climb_wishlist']
    when 'events' then array['event_marks', 'event_prefs', 'event_interest', 'event_interest_profile', 'custom_events']
    when 'gift-ideas' then array['gift_ideas', 'gift_people']
    when 'life' then array['life_entries', 'life_weeks', 'life_day_focus', 'life_engines', 'life_engine_weeks']
    when 'meal-diary' then array['meal_entries']
    when 'money' then array['money_budget_choices', 'money_budgets', 'money_goals', 'money_balances', 'money_totals']
    when 'siti' then array['site_notes', 'sites']
    when 'tarocchi' then array['tarot_readings']
    else null
  end;

  if tables is null then
    raise exception 'This project is shared: turning sync off never deletes its cloud data.' using errcode = '42501';
  end if;
  if not public.is_owner() then
    raise exception 'Only the owner can delete this project''s cloud data.' using errcode = '42501';
  end if;

  foreach t in array tables
  loop
    -- 'where true': pg-safeupdate refuses a DELETE without a WHERE clause.
    execute format('delete from public.%I where true', t);
    get diagnostics n = row_count;
    total := total + n;
  end loop;
  return total;
end;
$$;

comment on function public.delete_my_cloud_copy(text) is
  'SY1: delete the caller''s own cloud copy of one project (learning: own rows; owner-only projects: every row, owner only). Shared projects are refused.';

revoke execute on function public.delete_my_cloud_copy(text) from public, anon;
grant execute on function public.delete_my_cloud_copy(text) to authenticated;
