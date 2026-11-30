-- SY1 Sync switch: cloud sync becomes a per-user, per-project choice.
--
-- project_prefs.sync (per user, row id = project id, same RLS as the rest of
-- the table: user_id = auth.uid()): true = this project syncs across the
-- user's devices, false = it stays on each device only, null = the default by
-- role (owner on, guest off), decided by the client (src/lib/syncSwitch.ts).
-- Stored on the account so every device of that user follows the same choice;
-- the project_prefs engine itself always syncs (it carries the switch).
--
-- delete_my_cloud_copy(project): the "Elimina dal cloud" choice when a user
-- turns a project off. Removes ONLY rows that belong to the caller alone:
--   * learning: the caller's own learning_* rows (per user since L23,
--     user_id = auth.uid()), for any signed-in user;
--   * owner-only projects (events, life, meal-diary, money, siti): every row,
--     and only when the caller is the owner (nobody else can read them);
--   * anything else (tables shared through project_members or
--     shop_area_members) is refused: turning those off only stops this
--     user's sync, it never deletes data other people see.
-- The client keeps every local row and outbox entry; turning the project on
-- again pushes them back (src/lib/cloudSync.ts, union pull).

alter table public.project_prefs add column sync boolean;

comment on column public.project_prefs.sync is
  'Cloud sync for this project on this account: true on, false device-only, null = role default (owner on, guest off).';

-- The updated_at = 0 merge (choices that predate sync) keeps a stored choice.
create or replace function public.project_prefs_merge()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.updated_at = 0 then
    new.starred := old.starred or new.starred;
    new.hidden := coalesce(old.hidden, new.hidden);
    new.layout := coalesce(old.layout, new.layout);
    new.sync := coalesce(old.sync, new.sync);
    new.updated_at := old.updated_at;
    return new;
  end if;
  if new.updated_at < old.updated_at then
    return old;
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- delete_my_cloud_copy
-- ---------------------------------------------------------------------------
-- security definer so the scope is spelled out here, not left to each table's
-- delete policy: per-user tables are filtered by user_id = auth.uid(),
-- owner-only tables require is_owner(). Children before parents.
create function public.delete_my_cloud_copy(project text)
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
