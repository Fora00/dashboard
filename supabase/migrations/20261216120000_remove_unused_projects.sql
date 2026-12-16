-- KS5 (2026-12-16): remove the projects the owner does not use: Todo, Shop
-- List (with the per-area sharing: shop_area_members, area invite links and
-- /join/<token>), Idee regalo, Climbing, Trips, Book ideas, Boardgame ideas,
-- Posti da provare, Vie da fare. A full cloud backup was taken first
-- (backup:cloud, 2026-12-16): todos 1 row, shop 3 areas + 5 items + 2 area
-- guests, trip_ideas 1, every other table empty.
--
-- Plain drops, no cascade: if anything else still depended on these tables or
-- functions the migration fails instead of silently dropping it. Dropping a
-- table also removes its policies, triggers and realtime publication entry.

-- Children before parents (foreign keys).
drop table if exists public.shop_items;
drop table if exists public.shop_area_members;
drop table if exists public.shop_area_tokens;
drop table if exists public.shop_areas;
drop table if exists public.climbs;
drop table if exists public.climb_sessions;
drop table if exists public.trip_ideas;
drop table if exists public.trip_companions;
drop table if exists public.gift_ideas;
drop table if exists public.gift_people;
drop table if exists public.todos;
drop table if exists public.book_ideas;
drop table if exists public.boardgame_ideas;
drop table if exists public.places;
drop table if exists public.climb_wishlist;

-- revoke_project_guest checked shop_area_members before removing an
-- invite-created whitelist row: same function without that line.
create or replace function public.revoke_project_guest(pid text, guest_email text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  e text;
  t uuid;
begin
  if not public.is_owner() then
    raise exception 'Only the owner can remove guests.';
  end if;
  e := lower(trim(guest_email));

  delete from public.project_members where project_id = pid and email = e;

  if pid = 'learning' then
    delete from public.learning_course_grants where email = e;
    update public.learning_invites set share_token = gen_random_uuid() where true;
  end if;

  delete from public.allowed_emails a
  where a.email = e
    and a.role = 'guest'
    and a.auto_whitelisted
    and not exists (select 1 from public.project_members m where m.email = e);

  update public.project_invites
    set share_token = gen_random_uuid()
    where project_id = pid
    returning share_token into t;
  return t;
end;
$$;

-- The area sharing functions and the removed tables' check helpers.
drop function if exists public.area_share_token(uuid);
drop function if exists public.can_access_area(uuid);
drop function if exists public.get_invite(uuid);
drop function if exists public.join_area(uuid);
drop function if exists public.redeem_invite(uuid, text);
drop function if exists public.revoke_area_guest(uuid, text);
drop function if exists public.rotate_area_token(uuid);
drop function if exists public.climb_wishlist_tags_within_length(text[]);
drop function if exists public.gift_occasions_within_length(text[]);
drop function if exists public.places_tags_within_length(text[]);
drop function if exists public.trips_ids_within_length(text[]);

-- Their invite links (project_invites cascades), memberships and home prefs.
delete from public.project_members
  where project_id in ('todo', 'shop-list', 'climbing', 'trips', 'gift-ideas', 'book-ideas', 'boardgame-ideas', 'places', 'climb-wishlist');
delete from public.shareable_projects
  where id in ('todo', 'shop-list', 'climbing', 'trips', 'gift-ideas', 'book-ideas', 'boardgame-ideas', 'places', 'climb-wishlist');
delete from public.project_prefs
  where id in ('todo', 'shop-list', 'climbing', 'trips', 'gift-ideas', 'book-ideas', 'boardgame-ideas', 'places', 'climb-wishlist');

-- delete_my_cloud_copy without climb-wishlist and gift-ideas.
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
    when 'cucina' then array['cucina_food_notes']
    when 'events' then array['event_marks', 'event_prefs', 'event_interest', 'event_interest_profile', 'custom_events']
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
