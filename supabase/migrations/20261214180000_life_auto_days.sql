-- life: per-day counts for the automatic habits (HB-AUTO2, 14/12/2026), one
-- row per day. Made on the Mac by the owner's scripts:
--   ~/life/_sync/notion-sessions/dashboard.json  sessions done in Notion, per sport
--   ~/life/_sync/chats-reach/dashboard.json      people reached in 1:1 chats
-- carried by `npm run life:auto-link` into the import hub (#/import?auto-days=…),
-- upserted by day, merged per source on the client (a link carrying only the
-- sessions keeps the day's `reach`), never deleted by the app.
--
--   id    the day 'YYYY-MM-DD'
--   data  { climb?, run?, reach? }: whole numbers, counts only (never names or
--         text); src/projects/life/model/autoDays.ts validates it on import and
--         again on every pulled row
--
-- OWNER ONLY, like the other Life tables: is_owner(), never is_member().
-- data must be a JSON object of at most 1 KiB. Timestamps are epoch
-- milliseconds (bigint) like every other synced table.
--
-- Also replaces delete_my_cloud_copy to add 'life_auto_days' to the Life tables.
--
-- Re-runnable: every statement is guarded.

create table if not exists public.life_auto_days (
  id text primary key
    check (id ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
  data jsonb not null
    check (jsonb_typeof(data) = 'object' and pg_column_size(data) <= 1024),
  updated_at bigint not null
);

alter table public.life_auto_days enable row level security;

drop policy if exists "owner select" on public.life_auto_days;
create policy "owner select" on public.life_auto_days
  for select using (public.is_owner());
drop policy if exists "owner insert" on public.life_auto_days;
create policy "owner insert" on public.life_auto_days
  for insert with check (public.is_owner());
drop policy if exists "owner update" on public.life_auto_days;
create policy "owner update" on public.life_auto_days
  for update using (public.is_owner()) with check (public.is_owner());
drop policy if exists "owner delete" on public.life_auto_days;
create policy "owner delete" on public.life_auto_days
  for delete using (public.is_owner());

-- Server-side last-writer-wins (20260930160000_sync_hardening.sql).
drop trigger if exists ignore_stale_update on public.life_auto_days;
create trigger ignore_stale_update before update on public.life_auto_days
  for each row execute function public.ignore_stale_update();

-- Realtime, so days imported on the Mac show up on the phone live.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'life_auto_days'
  ) then
    alter publication supabase_realtime add table public.life_auto_days;
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- delete_my_cloud_copy: same body as 20261214120000_money_unusual_dismissals.sql,
-- plus 'life_auto_days' among the Life tables. Mirrored client-side by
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
