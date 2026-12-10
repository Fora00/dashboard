-- life: Notes for later (OF7). Adds one entry kind to life_entries:
--   note  random uuid id, ref 'note'; value {text, target, done}: something jotted during
--         the week (often offline) for Sunday's /settimana (target 'settimana') or for the
--         monthly review (target 'mese'). The commands read the open ones from the exports;
--         only the owner ticks them, in the app.
-- Only the kind check widens and one value check is added; no column.
-- Re-runnable. RLS unchanged (is_owner() policies cover every kind).
-- The cap mirrors LIFE_CAPS.noteText in src/projects/life/model.

alter table public.life_entries
  drop constraint if exists life_entries_kind_check;
alter table public.life_entries
  add constraint life_entries_kind_check
  check (kind in ('focus', 'tracker', 'sunday', 'sent', 'checkin', 'playbook', 'why', 'idea', 'upgrade', 'streak', 'chore', 'note'));

alter table public.life_entries
  drop constraint if exists life_entries_note_value;
alter table public.life_entries
  add constraint life_entries_note_value
  check (
    kind <> 'note' or (
      jsonb_typeof(value -> 'text') = 'string'
      and char_length(value ->> 'text') <= 300
      and value ->> 'target' in ('settimana', 'mese')
      and jsonb_typeof(value -> 'done') = 'boolean'
    )
  );
