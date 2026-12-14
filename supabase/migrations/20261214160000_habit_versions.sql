-- habits: habit_versions, the history of each habit's rules (HB-AUTO B/B2, 2026-12-14).
-- A change of a habit's rules counts from the day it is made; past days and
-- weeks stay judged by the rules valid then. One row per change: `rules` is the
-- snapshot AFTER the change of every field that judges the habit (plus name and
-- emoji), `before` the snapshot just before it (null on 'create'), `changes`
-- the plain Italian lines the habit page shows under "Storico modifiche".
-- Days are judged by the latest row with valid_from <= the day; a week by the
-- row valid on its Monday (src/projects/habits/habitVersions.ts).
--
-- Written only by the client's habit writers (form, habits import, archive)
-- and the habit-history import (source 'ricostruito'); never edited by hand.
-- Same-day edits of a habit merge into that day's row, so rows are updated:
-- updated_at + the ignore_stale_update trigger (last writer wins).
--
-- Who can see it: exactly like public.habits (20260704160000_sync_parity.sql),
-- the habits project's members via is_member('habits') (the owner bypasses it).
-- Child of habits with on delete cascade: deleting a habit drops its history.
--
-- Caps MUST match src/projects/habits/habitVersions.ts (MAX_VERSION_NOTE_LENGTH,
-- MAX_VERSION_CHANGES, MAX_CHANGE_LENGTH). Timestamps are epoch milliseconds.
--
-- Re-runnable: every statement is guarded.

create table if not exists public.habit_versions (
  id uuid primary key,
  habit_id uuid not null references public.habits(id) on delete cascade,
  valid_from text not null check (valid_from ~ '^\d{4}-\d{2}-\d{2}$'),
  kind text not null check (kind in ('create', 'edit', 'archive', 'unarchive', 'note')),
  rules jsonb not null check (jsonb_typeof(rules) = 'object' and pg_column_size(rules) <= 16000),
  before jsonb check (before is null or (jsonb_typeof(before) = 'object' and pg_column_size(before) <= 16000)),
  changes text[] not null default '{}'
    check (cardinality(changes) <= 40 and char_length(array_to_string(changes, '')) <= 40 * 300),
  note text check (note is null or char_length(note) <= 300),
  source text not null check (source in ('form', 'import', 'script', 'ricostruito')),
  created_at bigint not null,
  updated_at bigint not null
);

create index if not exists habit_versions_habit_id_idx on public.habit_versions (habit_id, valid_from);

alter table public.habit_versions enable row level security;

drop policy if exists "members full access" on public.habit_versions;
create policy "members full access" on public.habit_versions
  for all
  using (public.is_member('habits'))
  with check (public.is_member('habits'));

-- Server-side last-writer-wins (20260930160000_sync_hardening.sql).
drop trigger if exists ignore_stale_update on public.habit_versions;
create trigger ignore_stale_update before update on public.habit_versions
  for each row execute function public.ignore_stale_update();

-- Realtime, so a change saved on the phone shows in the history on the Mac live.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'habit_versions'
  ) then
    alter publication supabase_realtime add table public.habit_versions;
  end if;
end
$$;
