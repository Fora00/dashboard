-- money: the unusual-spending flags the owner dismissed (MO28, the month view's
-- "Spese insolite" card). The flags themselves are never stored: the page finds
-- them in money_transactions every time (src/projects/money/unusual.ts). A row
-- here means "Ok, lo so": that flag stays hidden on every device. Restoring it
-- deletes the row.
--
-- OWNER ONLY, like the other money tables: is_owner(), never is_member().
--
-- The id is the flag's stable id (unusual.ts): 'tx:<date>:<cents>:<payee>' or
-- 'cat:<month>:<category>', at most 300 characters (MAX_UNUSUAL_ID_LENGTH).
-- Timestamps are epoch milliseconds (bigint) like every other synced table.
--
-- Re-runnable: every statement is guarded (if not exists / drop if exists /
-- a publication check / create or replace), so applying it twice is a no-op.

create table if not exists public.money_unusual_dismissals (
  id text primary key
    check (char_length(id) between 1 and 300 and id = btrim(id) and (id like 'tx:%' or id like 'cat:%')),
  updated_at bigint not null
);

-- ---------------------------------------------------------------------------
-- RLS: owner only, every operation, WITH CHECK on the write side
-- (same shape as money_recurring_choices in 20261213140000_money_recurring_choices.sql).
-- ---------------------------------------------------------------------------
alter table public.money_unusual_dismissals enable row level security;

drop policy if exists "owner select" on public.money_unusual_dismissals;
create policy "owner select" on public.money_unusual_dismissals
  for select using (public.is_owner());
drop policy if exists "owner insert" on public.money_unusual_dismissals;
create policy "owner insert" on public.money_unusual_dismissals
  for insert with check (public.is_owner());
drop policy if exists "owner update" on public.money_unusual_dismissals;
create policy "owner update" on public.money_unusual_dismissals
  for update using (public.is_owner()) with check (public.is_owner());
drop policy if exists "owner delete" on public.money_unusual_dismissals;
create policy "owner delete" on public.money_unusual_dismissals
  for delete using (public.is_owner());

-- Server-side last-writer-wins (20260930160000_sync_hardening.sql).
drop trigger if exists ignore_stale_update on public.money_unusual_dismissals;
create trigger ignore_stale_update before update on public.money_unusual_dismissals
  for each row execute function public.ignore_stale_update();

-- Realtime, so a flag dismissed on the phone disappears on the Mac live.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'money_unusual_dismissals'
  ) then
    alter publication supabase_realtime add table public.money_unusual_dismissals;
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- delete_my_cloud_copy: same body as 20261213140000_money_recurring_choices.sql,
-- plus 'money_unusual_dismissals' among the money tables. Mirrored client-side
-- by OWNER_ONLY_SYNCED / cloudDeleteAllowed in src/lib/syncSwitch.ts and
-- checked by src/lib/engines.test.ts (it reads the newest migration defining it).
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
    when 'life' then array['life_entries', 'life_weeks', 'life_day_focus', 'life_engines', 'life_engine_weeks', 'life_screen_days']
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
