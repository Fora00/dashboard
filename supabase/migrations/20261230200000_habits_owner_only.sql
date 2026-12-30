-- RV6 (2026-12-30): Habits is owner-only. It was shared per project
-- (is_member('habits')); the owner decided nobody else sees it. No guest had
-- it when this was written (checked on the hosted project the same day).
--
--   1. habits, habit_checks, habit_versions: is_owner() on every operation
--      (same shape as tarot_readings in 20261201160000_tarocchi.sql);
--   2. no shareable_projects row: no invite link, no membership;
--   3. delete_my_cloud_copy: 'habits' joins the owner-only projects.
--
-- Rows, triggers and realtime are untouched. Re-runnable.

-- Stop, instead of silently cutting someone off, if a guest joined meanwhile.
do $$
begin
  if exists (select 1 from public.project_members where project_id = 'habits') then
    raise exception 'Habits has a guest: remove them on /sharing first.';
  end if;
end
$$;

drop policy if exists "members full access" on public.habits;
drop policy if exists "owner select" on public.habits;
create policy "owner select" on public.habits
  for select using (public.is_owner());
drop policy if exists "owner insert" on public.habits;
create policy "owner insert" on public.habits
  for insert with check (public.is_owner());
drop policy if exists "owner update" on public.habits;
create policy "owner update" on public.habits
  for update using (public.is_owner()) with check (public.is_owner());
drop policy if exists "owner delete" on public.habits;
create policy "owner delete" on public.habits
  for delete using (public.is_owner());

drop policy if exists "members full access" on public.habit_checks;
drop policy if exists "owner select" on public.habit_checks;
create policy "owner select" on public.habit_checks
  for select using (public.is_owner());
drop policy if exists "owner insert" on public.habit_checks;
create policy "owner insert" on public.habit_checks
  for insert with check (public.is_owner());
drop policy if exists "owner update" on public.habit_checks;
create policy "owner update" on public.habit_checks
  for update using (public.is_owner()) with check (public.is_owner());
drop policy if exists "owner delete" on public.habit_checks;
create policy "owner delete" on public.habit_checks
  for delete using (public.is_owner());

drop policy if exists "members full access" on public.habit_versions;
drop policy if exists "owner select" on public.habit_versions;
create policy "owner select" on public.habit_versions
  for select using (public.is_owner());
drop policy if exists "owner insert" on public.habit_versions;
create policy "owner insert" on public.habit_versions
  for insert with check (public.is_owner());
drop policy if exists "owner update" on public.habit_versions;
create policy "owner update" on public.habit_versions
  for update using (public.is_owner()) with check (public.is_owner());
drop policy if exists "owner delete" on public.habit_versions;
create policy "owner delete" on public.habit_versions
  for delete using (public.is_owner());

-- The invite link goes with it (project_invites cascades).
delete from public.shareable_projects where id = 'habits';

-- delete_my_cloud_copy: same body as 20261224210000_cucina_pantry.sql, plus
-- 'habits' (children first). Checked by src/lib/engines.test.ts.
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
