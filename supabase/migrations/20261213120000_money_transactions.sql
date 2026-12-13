-- money: single transactions (MO20, /soldi month view: tap a category row to
-- see that month's transactions for it). A mirror of
-- ~/life/money/data/transactions.csv (the source of truth, written by
-- ~/life/_sync/money-transactions.py from the GreenBooks export), written only
-- by the import link (npm run life:money-tx-link → /soldi/transazioni/import):
-- one row per transaction, replaced wholesale per imported month, never edited
-- by hand. Transfers between own accounts never come. The owner decided
-- (2026-12-13) that single transactions, notes included, may sync.
--
-- OWNER ONLY, like money_totals and money_balances: is_owner(), never is_member().
--
-- The id is `${month}:${n}`, n = the 1-based position of the transaction in
-- its month by date, account, title, amount (src/projects/money/txCsv.ts); the
-- checks tie id, month and date together. amount_cents is signed integer cents.
-- Caps mirror src/projects/money/txCsv.ts (MAX_TX_TITLE_LENGTH 200,
-- MAX_TX_NOTE_LENGTH 500, MAX_TX_PER_MONTH 2000), MAX_CATEGORY_LENGTH /
-- MAX_ABS_CENTS in moneyCsv.ts and MAX_ACCOUNT_LENGTH in balancesCsv.ts.
-- Timestamps are epoch milliseconds (bigint) like every other synced table.
--
-- Re-runnable: every statement is guarded (if not exists / drop if exists /
-- a publication check / create or replace), so applying it twice is a no-op.

create table if not exists public.money_transactions (
  id text primary key,
  month text not null
    check (month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  date text not null
    check (date ~ '^[0-9]{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$'),
  account text not null
    check (char_length(account) between 1 and 100 and account = btrim(account)),
  category text not null
    check (char_length(category) between 1 and 100 and category = btrim(category)),
  title text not null
    check (char_length(title) <= 200),
  note text not null default ''
    check (char_length(note) <= 500),
  amount_cents bigint not null
    check (abs(amount_cents) <= 100000000000),
  updated_at bigint not null,
  constraint money_transactions_month_of_date check (left(date, 7) = month),
  constraint money_transactions_id_is_month_n check (id ~ ('^' || month || ':([1-9][0-9]{0,3})$'))
);

create index if not exists money_transactions_month_idx on public.money_transactions (month);

-- ---------------------------------------------------------------------------
-- RLS: owner only, every operation, WITH CHECK on the write side
-- (same shape as money_balances in 20261126160000_money_balances.sql).
-- ---------------------------------------------------------------------------
alter table public.money_transactions enable row level security;

drop policy if exists "owner select" on public.money_transactions;
create policy "owner select" on public.money_transactions
  for select using (public.is_owner());
drop policy if exists "owner insert" on public.money_transactions;
create policy "owner insert" on public.money_transactions
  for insert with check (public.is_owner());
drop policy if exists "owner update" on public.money_transactions;
create policy "owner update" on public.money_transactions
  for update using (public.is_owner()) with check (public.is_owner());
drop policy if exists "owner delete" on public.money_transactions;
create policy "owner delete" on public.money_transactions
  for delete using (public.is_owner());

-- Server-side last-writer-wins (20260930160000_sync_hardening.sql): an update
-- carrying an older updated_at than the stored row is ignored.
drop trigger if exists ignore_stale_update on public.money_transactions;
create trigger ignore_stale_update before update on public.money_transactions
  for each row execute function public.ignore_stale_update();

-- Realtime, so an import on the Mac shows up on the phone live. Realtime
-- applies the select policy per subscriber, so a guest's channel gets nothing.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'money_transactions'
  ) then
    alter publication supabase_realtime add table public.money_transactions;
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- delete_my_cloud_copy: same body as 20261212140000_life_screen_days.sql, plus
-- 'money_transactions' among the money tables. Mirrored client-side by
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
    when 'life' then array['life_entries', 'life_weeks', 'life_day_focus', 'life_engines', 'life_engine_weeks', 'life_screen_days']
    when 'meal-diary' then array['meal_entries']
    when 'money' then array['money_budget_choices', 'money_budgets', 'money_goals', 'money_balances', 'money_totals', 'money_transactions']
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
