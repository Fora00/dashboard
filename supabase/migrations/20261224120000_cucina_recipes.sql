-- cucina: the owner's recipes and "Il Menu" (CU14, 24/12/2026), /cucina/ricettario.
-- One row per recipe, each with one of eight courses. A recipe is in the Menu
-- while menu_from is set and menu_to is null. "One dish per course" is kept by
-- the app (cucinaRecipesSync.ts), not by a unique index: two devices changing the
-- same place offline would otherwise dead-letter a push; on read the latest wins.
--
-- OWNER ONLY: is_owner() on every operation (the Cucina page itself is public).
-- Caps MUST match src/lib/cucinaRecipesSync.ts.
--
-- Also replaces delete_my_cloud_copy to add the table to 'cucina'.
-- Re-runnable: every statement is guarded.

create table if not exists public.cucina_recipes (
  id text primary key check (char_length(id) between 1 and 64),
  name text not null check (char_length(name) between 1 and 120),
  course text not null check (course in
    ('antipasto', 'zuppa', 'pesce', 'carne', 'piatto-principale', 'insalata', 'dolce', 'bevanda')),
  ingredients text not null default '' check (char_length(ingredients) <= 4000),
  steps text not null default '' check (char_length(steps) <= 8000),
  note text not null default '' check (char_length(note) <= 2000),
  source text not null default '' check (char_length(source) <= 200),
  cooked boolean not null default false,
  maybe boolean not null default false,
  difficulty smallint check (difficulty between 1 and 5),
  servings smallint not null default 2 check (servings between 1 and 50),
  -- Per portion, typed by the owner; null = the app works it out from the ingredients.
  kcal integer check (kcal between 0 and 20000),
  protein_g integer check (protein_g between 0 and 5000),
  carbs_g integer check (carbs_g between 0 and 5000),
  fat_g integer check (fat_g between 0 and 5000),
  -- [{ id, day 'YYYY-MM-DD', vote 1..5 }], one per time the dish was made.
  cooks jsonb not null default '[]'::jsonb
    check (jsonb_typeof(cooks) = 'array' and pg_column_size(cooks) <= 65536),
  menu_from bigint,
  menu_to bigint,
  created_at bigint not null,
  updated_at bigint not null
);

alter table public.cucina_recipes enable row level security;

drop policy if exists "owner select" on public.cucina_recipes;
create policy "owner select" on public.cucina_recipes
  for select using (public.is_owner());
drop policy if exists "owner insert" on public.cucina_recipes;
create policy "owner insert" on public.cucina_recipes
  for insert with check (public.is_owner());
drop policy if exists "owner update" on public.cucina_recipes;
create policy "owner update" on public.cucina_recipes
  for update using (public.is_owner()) with check (public.is_owner());
drop policy if exists "owner delete" on public.cucina_recipes;
create policy "owner delete" on public.cucina_recipes
  for delete using (public.is_owner());

drop trigger if exists ignore_stale_update on public.cucina_recipes;
create trigger ignore_stale_update before update on public.cucina_recipes
  for each row execute function public.ignore_stale_update();

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'cucina_recipes'
  ) then
    alter publication supabase_realtime add table public.cucina_recipes;
  end if;
end
$$;

-- delete_my_cloud_copy: same body as 20261216120000_remove_unused_projects.sql,
-- plus cucina_recipes. Checked by src/lib/engines.test.ts.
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
    when 'cucina' then array['cucina_food_notes', 'cucina_recipes']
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
