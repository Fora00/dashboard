-- cucina: the owner's favourites and notes on the glossary foods (CU7,
-- 15/12/2026), /cucina/glossario. One row per food:
--   id         the food id of src/projects/cucina/foods.ts (kebab-case, at most
--              64 chars); the glossary itself is static data in the bundle
--   favourite  the star
--   note       one free personal note (at most 2000 chars, may be empty)
-- Rows are never deleted by the app: un-starring and clearing the note keep an
-- empty row (last-writer-wins, no tombstones).
--
-- OWNER ONLY, like Soldi / Life / Siti / the Events marks: is_owner() on every
-- operation, never is_member(). The page is public (friends open it by link)
-- but they never see these rows; there is no shareable_projects row.
-- Timestamps are epoch milliseconds (bigint) like every other synced table.
-- Caps MUST match src/lib/cucinaNotesSync.ts (MAX_NOTE_LENGTH 2000,
-- MAX_FOOD_ID_LENGTH 64).
--
-- Also replaces delete_my_cloud_copy to add 'cucina' to the owner-only projects.
--
-- Re-runnable: every statement is guarded.

create table if not exists public.cucina_food_notes (
  id text primary key
    check (char_length(id) <= 64 and id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  favourite boolean not null default false,
  note text not null default ''
    check (char_length(note) <= 2000),
  updated_at bigint not null
);

alter table public.cucina_food_notes enable row level security;

drop policy if exists "owner select" on public.cucina_food_notes;
create policy "owner select" on public.cucina_food_notes
  for select using (public.is_owner());
drop policy if exists "owner insert" on public.cucina_food_notes;
create policy "owner insert" on public.cucina_food_notes
  for insert with check (public.is_owner());
drop policy if exists "owner update" on public.cucina_food_notes;
create policy "owner update" on public.cucina_food_notes
  for update using (public.is_owner()) with check (public.is_owner());
drop policy if exists "owner delete" on public.cucina_food_notes;
create policy "owner delete" on public.cucina_food_notes
  for delete using (public.is_owner());

-- Server-side last-writer-wins (20260930160000_sync_hardening.sql).
drop trigger if exists ignore_stale_update on public.cucina_food_notes;
create trigger ignore_stale_update before update on public.cucina_food_notes
  for each row execute function public.ignore_stale_update();

-- Realtime, so a star on the phone shows up on the iPad live.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'cucina_food_notes'
  ) then
    alter publication supabase_realtime add table public.cucina_food_notes;
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- delete_my_cloud_copy: same body as 20261214180000_life_auto_days.sql, plus
-- 'cucina' among the owner-only projects. Mirrored client-side by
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
    when 'cucina' then array['cucina_food_notes']
    when 'events' then array['event_marks', 'event_prefs', 'event_interest', 'event_interest_profile', 'custom_events']
    when 'gift-ideas' then array['gift_ideas', 'gift_people']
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
