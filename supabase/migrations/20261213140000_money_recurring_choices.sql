-- money: the owner's choices on recurring payments (MO22, /soldi/ricorrenti).
-- The recurring payments themselves are never stored: the page finds them in
-- money_transactions every time (src/projects/money/recurring.ts). This table
-- keeps only what the owner said about one of them: 'confirmed' (keep it even
-- when the detector's thresholds would drop it) or 'hidden' ("Non è
-- ricorrente", moved to Nascosti). No row = no choice; restoring deletes it.
--
-- OWNER ONLY, like the other money tables: is_owner(), never is_member().
--
-- The id is the detector's grouping key, the normalized title (lowercase, no
-- accents or punctuation, single spaces, trailing numbers and months dropped):
-- at most 200 characters like the title (MAX_TX_TITLE_LENGTH in txCsv.ts,
-- MAX_RECURRING_KEY_LENGTH in recurring.ts).
-- Timestamps are epoch milliseconds (bigint) like every other synced table.
--
-- Re-runnable: every statement is guarded (if not exists / drop if exists /
-- a publication check / create or replace), so applying it twice is a no-op.

create table if not exists public.money_recurring_choices (
  id text primary key
    check (char_length(id) between 1 and 200 and id = btrim(id)),
  choice text not null
    check (choice in ('confirmed', 'hidden')),
  updated_at bigint not null
);

-- ---------------------------------------------------------------------------
-- RLS: owner only, every operation, WITH CHECK on the write side
-- (same shape as money_transactions in 20261213120000_money_transactions.sql).
-- ---------------------------------------------------------------------------
alter table public.money_recurring_choices enable row level security;

drop policy if exists "owner select" on public.money_recurring_choices;
create policy "owner select" on public.money_recurring_choices
  for select using (public.is_owner());
drop policy if exists "owner insert" on public.money_recurring_choices;
create policy "owner insert" on public.money_recurring_choices
  for insert with check (public.is_owner());
drop policy if exists "owner update" on public.money_recurring_choices;
create policy "owner update" on public.money_recurring_choices
  for update using (public.is_owner()) with check (public.is_owner());
drop policy if exists "owner delete" on public.money_recurring_choices;
create policy "owner delete" on public.money_recurring_choices
  for delete using (public.is_owner());

-- Server-side last-writer-wins (20260930160000_sync_hardening.sql): an update
-- carrying an older updated_at than the stored row is ignored.
drop trigger if exists ignore_stale_update on public.money_recurring_choices;
create trigger ignore_stale_update before update on public.money_recurring_choices
  for each row execute function public.ignore_stale_update();

-- Realtime, so a choice made on the phone shows up on the Mac live. Realtime
-- applies the select policy per subscriber, so a guest's channel gets nothing.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'money_recurring_choices'
  ) then
    alter publication supabase_realtime add table public.money_recurring_choices;
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- delete_my_cloud_copy: same body as 20261213120000_money_transactions.sql,
-- plus 'money_recurring_choices' among the money tables. Mirrored client-side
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
    when 'money' then array['money_budget_choices', 'money_budgets', 'money_goals', 'money_balances', 'money_totals', 'money_transactions', 'money_recurring_choices']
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
