-- climb-wishlist: "Vie da fare" (/climb-wishlist), the owner's routes and
-- boulders to climb. One table, `climb_wishlist`:
--   text    the route or boulder; notes: beta, link, why;
--   tags    place, crag or gym, and the grade as a tag (e.g. '6b');
--   closed  "chiusa" (the ListPage done state).
--
-- OWNER ONLY, like gift-ideas / Soldi / Siti: is_owner() on every operation,
-- never is_member(). No shareable_projects row: the project is not invitable.
--
-- Columns mirror the Dexie shape in src/lib/db.ts; timestamps are epoch
-- milliseconds (bigint). Caps MUST match src/lib/climbWishlistSync.ts:
-- MAX_TEXT_LENGTH 300, MAX_NOTES_LENGTH 2000, MAX_TAGS 6, MAX_TAG_LENGTH 30.
--
-- Also replaces delete_my_cloud_copy (latest: 20261130120000_gift_ideas.sql)
-- to add 'climb-wishlist' to the owner-only projects.
--
-- Re-runnable: every statement is guarded.

create or replace function public.climb_wishlist_tags_within_length(tags text[])
returns boolean
language sql
immutable
strict
set search_path = public
as $$
  select coalesce(max(char_length(t)), 0) <= 30 from unnest(tags) as t;
$$;

create table if not exists public.climb_wishlist (
  id uuid primary key,
  text text not null
    check (char_length(text) between 1 and 300),
  notes text not null default ''
    check (char_length(notes) <= 2000),
  tags text[] not null default '{}',
  closed boolean not null default false,
  created_at bigint not null,
  updated_at bigint not null,
  constraint climb_wishlist_tags_max_count
    check (coalesce(array_length(tags, 1), 0) <= 6),
  constraint climb_wishlist_tags_max_length
    check (public.climb_wishlist_tags_within_length(tags))
);

-- RLS: owner only, every operation, WITH CHECK on the write side.
alter table public.climb_wishlist enable row level security;

drop policy if exists "owner select" on public.climb_wishlist;
create policy "owner select" on public.climb_wishlist
  for select using (public.is_owner());
drop policy if exists "owner insert" on public.climb_wishlist;
create policy "owner insert" on public.climb_wishlist
  for insert with check (public.is_owner());
drop policy if exists "owner update" on public.climb_wishlist;
create policy "owner update" on public.climb_wishlist
  for update using (public.is_owner()) with check (public.is_owner());
drop policy if exists "owner delete" on public.climb_wishlist;
create policy "owner delete" on public.climb_wishlist
  for delete using (public.is_owner());

-- Server-side last-writer-wins (20260930160000_sync_hardening.sql).
drop trigger if exists ignore_stale_update on public.climb_wishlist;
create trigger ignore_stale_update before update on public.climb_wishlist
  for each row execute function public.ignore_stale_update();

-- Realtime; the select policy applies per subscriber, so a guest gets nothing.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'climb_wishlist'
  ) then
    alter publication supabase_realtime add table public.climb_wishlist;
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- delete_my_cloud_copy: same body as 20261130120000_gift_ideas.sql, plus
-- 'climb-wishlist' among the owner-only projects. Mirrored client-side by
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
