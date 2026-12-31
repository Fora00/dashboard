-- esercizi: the owner's workouts (ES16, 31/12/2026), /esercizi/allenamento. The page is public; these rows are
-- OWNER ONLY (is_owner() on every operation): everybody else keeps theirs on the device.
--
--   1. esercizi_plan: one row, the plan in use (goal, days, minutes, the exercises of workouts A and B, accepted changes);
--   2. esercizi_sessions: one row per workout done, with every set (exercise id AND name, so it outlives the library);
--   3. delete_my_cloud_copy: 'esercizi' joins the owner-only projects.
-- The workout being done now never leaves the device.
--
-- Caps MUST match src/lib/eserciziSync.ts. Push this BEFORE deploying the app. Re-runnable.

create table if not exists public.esercizi_plan (
  id text primary key check (id = 'plan'),
  goal text not null check (goal in ('forza', 'arrampicata', 'mobilita')),
  days smallint not null check (days between 1 and 6),
  minutes smallint not null check (minutes between 5 and 60),
  -- [{ key: 'A' | 'B', items: [{ id, name, sets, warmup }] }]
  workouts jsonb not null
    check (jsonb_typeof(workouts) = 'array' and jsonb_array_length(workouts) between 1 and 2 and pg_column_size(workouts) <= 65536),
  -- { exercise id: { amount, load, at ms } }
  adjust jsonb not null default '{}'::jsonb
    check (jsonb_typeof(adjust) = 'object' and pg_column_size(adjust) <= 65536),
  created_at bigint not null check (created_at > 0),
  updated_at bigint not null check (updated_at > 0)
);

alter table public.esercizi_plan enable row level security;

drop policy if exists "owner select" on public.esercizi_plan;
create policy "owner select" on public.esercizi_plan
  for select using (public.is_owner());
drop policy if exists "owner insert" on public.esercizi_plan;
create policy "owner insert" on public.esercizi_plan
  for insert with check (public.is_owner());
drop policy if exists "owner update" on public.esercizi_plan;
create policy "owner update" on public.esercizi_plan
  for update using (public.is_owner()) with check (public.is_owner());
drop policy if exists "owner delete" on public.esercizi_plan;
create policy "owner delete" on public.esercizi_plan
  for delete using (public.is_owner());

drop trigger if exists ignore_stale_update on public.esercizi_plan;
create trigger ignore_stale_update before update on public.esercizi_plan
  for each row execute function public.ignore_stale_update();

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'esercizi_plan'
  ) then
    alter publication supabase_realtime add table public.esercizi_plan;
  end if;
end
$$;

create table if not exists public.esercizi_sessions (
  id uuid primary key,
  day text not null check (day ~ '^\d{4}-\d{2}-\d{2}$'),
  title text not null check (char_length(title) between 1 and 120),
  workout text check (workout in ('A', 'B')),
  set_id text check (char_length(set_id) between 1 and 64),
  minutes smallint not null check (minutes between 1 and 1440),
  started_at bigint not null check (started_at > 0),
  ended_at bigint not null,
  -- [{ id, name, unit, per, warmup, sets: [{ amount, load }], effort }]
  entries jsonb not null
    check (jsonb_typeof(entries) = 'array' and jsonb_array_length(entries) between 1 and 60 and pg_column_size(entries) <= 131072),
  updated_at bigint not null check (updated_at > 0),
  check (ended_at >= started_at)
);

alter table public.esercizi_sessions enable row level security;

drop policy if exists "owner select" on public.esercizi_sessions;
create policy "owner select" on public.esercizi_sessions
  for select using (public.is_owner());
drop policy if exists "owner insert" on public.esercizi_sessions;
create policy "owner insert" on public.esercizi_sessions
  for insert with check (public.is_owner());
drop policy if exists "owner update" on public.esercizi_sessions;
create policy "owner update" on public.esercizi_sessions
  for update using (public.is_owner()) with check (public.is_owner());
drop policy if exists "owner delete" on public.esercizi_sessions;
create policy "owner delete" on public.esercizi_sessions
  for delete using (public.is_owner());

drop trigger if exists ignore_stale_update on public.esercizi_sessions;
create trigger ignore_stale_update before update on public.esercizi_sessions
  for each row execute function public.ignore_stale_update();

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'esercizi_sessions'
  ) then
    alter publication supabase_realtime add table public.esercizi_sessions;
  end if;
end
$$;

-- delete_my_cloud_copy: same body as 20261230220000_cucina_manual.sql, plus 'esercizi'.
-- Checked by src/lib/engines.test.ts.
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
    when 'cucina' then array['cucina_food_notes', 'cucina_recipes', 'cucina_pantry', 'cucina_manual']
    when 'esercizi' then array['esercizi_plan', 'esercizi_sessions']
    when 'events' then array['event_marks', 'event_prefs', 'event_interest', 'event_interest_profile', 'custom_events']
    when 'habits' then array['habit_checks', 'habit_versions', 'habits']
    when 'life' then array['life_entries', 'life_weeks', 'life_day_focus', 'life_engines', 'life_engine_weeks', 'life_screen_days', 'life_auto_days']
    when 'meal-diary' then array['meal_entries']
    when 'money' then array['money_budget_choices', 'money_budgets', 'money_goals', 'money_balances', 'money_totals', 'money_transactions', 'money_recurring_choices', 'money_unusual_dismissals']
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
