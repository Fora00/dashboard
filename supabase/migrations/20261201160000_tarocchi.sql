-- tarocchi: "Tarocchi" (/tarocchi), the owner's diary of tarot readings
-- (Major Arcana only). One table:
--   tarot_readings  one reading: the spread, the question, the cards drawn in
--                   position order (ids 0..21) and whether each came out
--                   reversed (same length), the owner's notes.
--
-- OWNER ONLY, like Meal diary / Life: is_owner() on every operation, never
-- is_member(); no shareable_projects row, never invitable.
--
-- Columns mirror the Dexie shape in src/lib/db.ts; timestamps are epoch
-- milliseconds (bigint). Caps MUST match src/lib/tarocchiSync.ts:
-- MAX_QUESTION_LENGTH 300, MAX_NOTES_LENGTH 2000, MAX_READING_CARDS 10, the
-- spread ids in TAROT_SPREADS.
--
-- Also replaces delete_my_cloud_copy (20261130150000_climb_wishlist.sql) to
-- add 'tarocchi' to the owner-only projects.
--
-- Re-runnable: every statement is guarded.

create table if not exists public.tarot_readings (
  id uuid primary key,
  spread text not null
    check (spread in ('one', 'three', 'yesno', 'celtic')),
  question text not null default ''
    check (char_length(question) <= 300),
  cards smallint[] not null,
  reversed boolean[] not null,
  notes text not null default ''
    check (char_length(notes) <= 2000),
  created_at bigint not null,
  updated_at bigint not null,
  constraint tarot_readings_cards_count
    check (coalesce(array_length(cards, 1), 0) between 1 and 10),
  constraint tarot_readings_reversed_count
    check (array_length(reversed, 1) = array_length(cards, 1)),
  -- Every id is a Major Arcana card (0..21); containment needs no helper.
  constraint tarot_readings_cards_range
    check (cards <@ '{0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21}'::smallint[])
);

-- ---------------------------------------------------------------------------
-- RLS: owner only, every operation, WITH CHECK on the write side
-- (same shape as gift_ideas in 20261130120000_gift_ideas.sql).
-- ---------------------------------------------------------------------------
alter table public.tarot_readings enable row level security;

drop policy if exists "owner select" on public.tarot_readings;
create policy "owner select" on public.tarot_readings
  for select using (public.is_owner());
drop policy if exists "owner insert" on public.tarot_readings;
create policy "owner insert" on public.tarot_readings
  for insert with check (public.is_owner());
drop policy if exists "owner update" on public.tarot_readings;
create policy "owner update" on public.tarot_readings
  for update using (public.is_owner()) with check (public.is_owner());
drop policy if exists "owner delete" on public.tarot_readings;
create policy "owner delete" on public.tarot_readings
  for delete using (public.is_owner());

-- Server-side last-writer-wins (20260930160000_sync_hardening.sql).
drop trigger if exists ignore_stale_update on public.tarot_readings;
create trigger ignore_stale_update before update on public.tarot_readings
  for each row execute function public.ignore_stale_update();

-- Realtime, so a reading drawn on the phone shows up on the Mac live.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'tarot_readings'
  ) then
    alter publication supabase_realtime add table public.tarot_readings;
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- delete_my_cloud_copy: same body as 20261130150000_climb_wishlist.sql, plus
-- 'tarocchi' among the owner-only projects. Mirrored client-side by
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
    when 'life' then array['life_entries', 'life_weeks', 'life_day_focus', 'life_engines']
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
