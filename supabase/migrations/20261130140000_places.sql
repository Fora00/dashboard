-- places: "Posti da provare" (/places), restaurants, trips and spots to try,
-- with a visited flag. One table. Shared like To-do: RLS through project
-- membership (is_member('places')), so the owner can invite a partner from
-- /sharing or with the project's invite link.
--   text     the place; notes: address, link, why;
--   tags     its kind (free-form: ristorante, gita, bar...);
--   visited  "visitato" (the ListPage done state).
--
-- Columns mirror the Dexie shape in src/lib/db.ts; timestamps are epoch
-- milliseconds (bigint). Caps MUST match src/lib/placesSync.ts:
-- MAX_TEXT_LENGTH 300, MAX_NOTES_LENGTH 2000, MAX_TAGS 5, MAX_TAG_LENGTH 30.
--
-- Re-runnable: every statement is guarded.

-- A CHECK can't contain the `unnest` subquery a per-element check needs, so it
-- lives in an IMMUTABLE helper (same approach as links_tags_within_length).
create or replace function public.places_tags_within_length(tags text[])
returns boolean
language sql
immutable
strict
set search_path = public
as $$
  select coalesce(max(char_length(t)), 0) <= 30 from unnest(tags) as t;
$$;

create table if not exists public.places (
  id uuid primary key,
  text text not null
    check (char_length(text) between 1 and 300),
  notes text not null default ''
    check (char_length(notes) <= 2000),
  tags text[] not null default '{}',
  visited boolean not null default false,
  created_at bigint not null,
  updated_at bigint not null,
  constraint places_tags_max_count
    check (coalesce(array_length(tags, 1), 0) <= 5),
  constraint places_tags_max_length
    check (public.places_tags_within_length(tags))
);

alter table public.places enable row level security;

-- One policy for all operations (select, insert, update, delete). WITH CHECK
-- on the write side so a guest can't write rows of a project she is not in.
drop policy if exists "members full access" on public.places;
create policy "members full access" on public.places
  for all
  using (public.is_member('places'))
  with check (public.is_member('places'));

-- Server-side last-writer-wins (20260930160000_sync_hardening.sql).
drop trigger if exists ignore_stale_update on public.places;
create trigger ignore_stale_update before update on public.places
  for each row execute function public.ignore_stale_update();

-- Realtime, so edits reach the other devices (and the partner) live.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'places'
  ) then
    alter publication supabase_realtime add table public.places;
  end if;
end
$$;

-- Let /sharing hand out a per-project invite link (#/join/p/<token>).
insert into public.shareable_projects (id) values ('places') on conflict do nothing;
