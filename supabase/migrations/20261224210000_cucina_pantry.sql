-- cucina: the owner's pantry (CU16, 24/12/2026), /cucina/dispensa.
-- One row per thing: id = the glossary food id (src/projects/cucina/foods.ts) or
-- "altro-<name>" for the rest, so two devices adding it offline make one row.
-- status: ok = there, low = running out, out = finished (low and out are the
-- shopping list). expires is an optional day.
--
-- OWNER ONLY: is_owner() on every operation (the Cucina page itself is public).
-- Caps MUST match src/lib/cucinaPantrySync.ts.
--
-- Also replaces delete_my_cloud_copy to add the table to 'cucina'.
-- Re-runnable: every statement is guarded.

create table if not exists public.cucina_pantry (
  id text primary key
    check (char_length(id) <= 64 and id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 1 and 80),
  status text not null default 'ok' check (status in ('ok', 'low', 'out')),
  expires text check (expires ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
  updated_at bigint not null
);

alter table public.cucina_pantry enable row level security;

drop policy if exists "owner select" on public.cucina_pantry;
create policy "owner select" on public.cucina_pantry
  for select using (public.is_owner());
drop policy if exists "owner insert" on public.cucina_pantry;
create policy "owner insert" on public.cucina_pantry
  for insert with check (public.is_owner());
drop policy if exists "owner update" on public.cucina_pantry;
create policy "owner update" on public.cucina_pantry
  for update using (public.is_owner()) with check (public.is_owner());
drop policy if exists "owner delete" on public.cucina_pantry;
create policy "owner delete" on public.cucina_pantry
  for delete using (public.is_owner());

drop trigger if exists ignore_stale_update on public.cucina_pantry;
create trigger ignore_stale_update before update on public.cucina_pantry
  for each row execute function public.ignore_stale_update();

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'cucina_pantry'
  ) then
    alter publication supabase_realtime add table public.cucina_pantry;
  end if;
end
$$;

-- delete_my_cloud_copy: same body as 20261224120000_cucina_recipes.sql,
-- plus cucina_pantry. Checked by src/lib/engines.test.ts.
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
    when 'cucina' then array['cucina_food_notes', 'cucina_recipes', 'cucina_pantry']
    when 'events' then array['event_marks', 'event_prefs', 'event_interest', 'event_interest_profile', 'custom_events']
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
