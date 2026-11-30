-- gift-ideas: "Idee regalo" (/gift-ideas), the owner's gift ideas per person
-- and occasion, all year round. Two tables, like trips:
--   gift_people  who gifts are for (name only);
--   gift_ideas   one idea: text, notes (where to buy, link, price), person_ids
--                (gift_people ids, no FK: Postgres can't FK into an array),
--                occasions (free-form, e.g. 'Natale', 'Compleanno'), bought
--                ("comprato") and given ("regalato").
--
-- OWNER ONLY, like Soldi / Life / Siti: is_owner() on every operation, never
-- is_member(). The giftee must never see it, so there is no
-- shareable_projects row and the project is not invitable.
--
-- Columns mirror the Dexie shapes in src/lib/db.ts; timestamps are epoch
-- milliseconds (bigint). Caps MUST match src/lib/giftIdeasSync.ts:
-- MAX_TEXT_LENGTH 300, MAX_NOTES_LENGTH 2000, MAX_NAME_LENGTH 40,
-- MAX_OCCASION_LENGTH 30, MAX_OCCASIONS 5, MAX_PEOPLE_PER_IDEA 10 (each id at
-- most 64 chars, the trips helper).
--
-- Also replaces delete_my_cloud_copy (20261129150000_sync_switch.sql) to add
-- 'gift-ideas' to the owner-only projects.
--
-- Re-runnable: every statement is guarded (if not exists / drop if exists /
-- create or replace / a publication check), so applying it twice is a no-op.

create table if not exists public.gift_people (
  id uuid primary key,
  name text not null
    check (char_length(name) between 1 and 40),
  created_at bigint not null,
  updated_at bigint not null
);

-- A CHECK can't contain the `unnest` subquery a per-element check needs, so
-- it lives in an IMMUTABLE helper (same approach as trips_ids_within_length).
create or replace function public.gift_occasions_within_length(occasions text[])
returns boolean
language sql
immutable
strict
set search_path = public
as $$
  select coalesce(max(char_length(o)), 0) <= 30 from unnest(occasions) as o;
$$;

create table if not exists public.gift_ideas (
  id uuid primary key,
  text text not null
    check (char_length(text) between 1 and 300),
  notes text not null default ''
    check (char_length(notes) <= 2000),
  person_ids text[] not null default '{}',
  occasions text[] not null default '{}',
  bought boolean not null default false,
  given boolean not null default false,
  created_at bigint not null,
  updated_at bigint not null,
  constraint gift_ideas_people_max_count
    check (coalesce(array_length(person_ids, 1), 0) <= 10),
  constraint gift_ideas_people_max_length
    check (public.trips_ids_within_length(person_ids)),
  constraint gift_ideas_occasions_max_count
    check (coalesce(array_length(occasions, 1), 0) <= 5),
  constraint gift_ideas_occasions_max_length
    check (public.gift_occasions_within_length(occasions))
);

-- ---------------------------------------------------------------------------
-- RLS: owner only, every operation, WITH CHECK on the write side
-- (same shape as sites in 20261126180000_sites.sql).
-- ---------------------------------------------------------------------------
alter table public.gift_people enable row level security;
alter table public.gift_ideas enable row level security;

drop policy if exists "owner select" on public.gift_people;
create policy "owner select" on public.gift_people
  for select using (public.is_owner());
drop policy if exists "owner insert" on public.gift_people;
create policy "owner insert" on public.gift_people
  for insert with check (public.is_owner());
drop policy if exists "owner update" on public.gift_people;
create policy "owner update" on public.gift_people
  for update using (public.is_owner()) with check (public.is_owner());
drop policy if exists "owner delete" on public.gift_people;
create policy "owner delete" on public.gift_people
  for delete using (public.is_owner());

drop policy if exists "owner select" on public.gift_ideas;
create policy "owner select" on public.gift_ideas
  for select using (public.is_owner());
drop policy if exists "owner insert" on public.gift_ideas;
create policy "owner insert" on public.gift_ideas
  for insert with check (public.is_owner());
drop policy if exists "owner update" on public.gift_ideas;
create policy "owner update" on public.gift_ideas
  for update using (public.is_owner()) with check (public.is_owner());
drop policy if exists "owner delete" on public.gift_ideas;
create policy "owner delete" on public.gift_ideas
  for delete using (public.is_owner());

-- Server-side last-writer-wins (20260930160000_sync_hardening.sql): an update
-- carrying an older updated_at than the stored row is ignored.
drop trigger if exists ignore_stale_update on public.gift_people;
create trigger ignore_stale_update before update on public.gift_people
  for each row execute function public.ignore_stale_update();
drop trigger if exists ignore_stale_update on public.gift_ideas;
create trigger ignore_stale_update before update on public.gift_ideas
  for each row execute function public.ignore_stale_update();

-- Realtime, so an idea jotted on the phone shows up on the Mac live. Realtime
-- applies the select policy per subscriber, so a guest's channel gets nothing.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'gift_people'
  ) then
    alter publication supabase_realtime add table public.gift_people;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'gift_ideas'
  ) then
    alter publication supabase_realtime add table public.gift_ideas;
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- delete_my_cloud_copy: same body as 20261129150000_sync_switch.sql, plus
-- 'gift-ideas' among the owner-only projects. Mirrored client-side by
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
    when 'events' then array['event_marks', 'event_prefs', 'event_interest', 'event_interest_profile', 'custom_events']
    when 'gift-ideas' then array['gift_ideas', 'gift_people']
    when 'life' then array['life_entries', 'life_weeks', 'life_day_focus', 'life_engines']
    when 'meal-diary' then array['meal_entries']
    when 'money' then array['money_budget_choices', 'money_budgets', 'money_goals', 'money_balances', 'money_totals']
    when 'siti' then array['site_notes', 'sites']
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
