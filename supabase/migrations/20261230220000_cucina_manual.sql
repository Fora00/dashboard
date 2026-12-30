-- cucina: the owner's how-to cards (CU21, 30/12/2026), /cucina/manuale, and when a
-- pantry item last changed state (RV14).
--
--   1. cucina_manual: title, category, plain text, optional glossary food id
--      (src/projects/cucina/foods.ts). OWNER ONLY: is_owner() on every operation.
--      Caps MUST match src/lib/cucinaManualSync.ts.
--   2. cucina_pantry.state_at: a trigger keeps it, whoever writes the row (the app,
--      sync:spesa, /pantry-reconcile). Only sync:spesa reads it: a new expiry date
--      must not hide a to-do ticked in Things before it.
--   3. delete_my_cloud_copy: cucina_manual joins 'cucina'.
--
-- Push this BEFORE deploying the app: its one Cucina engine reads the new table, and
-- a pull with a missing table stops for all of Cucina. Re-runnable.

create table if not exists public.cucina_manual (
  id text primary key check (char_length(id) between 1 and 64),
  title text not null check (char_length(title) between 1 and 120),
  category text not null check (category in ('pulizia', 'conservazione', 'organizzazione', 'altro')),
  body text not null default '' check (char_length(body) <= 8000),
  food_id text check (char_length(food_id) <= 64 and food_id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  created_at bigint not null,
  updated_at bigint not null
);

alter table public.cucina_manual enable row level security;

drop policy if exists "owner select" on public.cucina_manual;
create policy "owner select" on public.cucina_manual
  for select using (public.is_owner());
drop policy if exists "owner insert" on public.cucina_manual;
create policy "owner insert" on public.cucina_manual
  for insert with check (public.is_owner());
drop policy if exists "owner update" on public.cucina_manual;
create policy "owner update" on public.cucina_manual
  for update using (public.is_owner()) with check (public.is_owner());
drop policy if exists "owner delete" on public.cucina_manual;
create policy "owner delete" on public.cucina_manual
  for delete using (public.is_owner());

drop trigger if exists ignore_stale_update on public.cucina_manual;
create trigger ignore_stale_update before update on public.cucina_manual
  for each row execute function public.ignore_stale_update();

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'cucina_manual'
  ) then
    alter publication supabase_realtime add table public.cucina_manual;
  end if;
end
$$;

-- When the state last changed. Existing rows: the last write is the best that is known.
alter table public.cucina_pantry add column if not exists state_at bigint;
update public.cucina_pantry set state_at = updated_at where state_at is null;

create or replace function public.cucina_pantry_state_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    new.state_at := new.updated_at;
  else
    new.state_at := old.state_at;
  end if;
  return new;
end;
$$;

-- Named to run after ignore_stale_update (triggers fire in name order).
drop trigger if exists keep_state_at on public.cucina_pantry;
create trigger keep_state_at before insert or update on public.cucina_pantry
  for each row execute function public.cucina_pantry_state_at();

alter table public.cucina_pantry alter column state_at set not null;

-- delete_my_cloud_copy: same body as 20261230200000_habits_owner_only.sql, plus
-- cucina_manual. Checked by src/lib/engines.test.ts.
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
