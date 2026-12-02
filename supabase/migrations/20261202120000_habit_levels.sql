-- habits: precise levels (HB1, owner 2026-12-02). A habit gets a Minimo and a
-- Pieno measure, and a day can be Minimo ('floor', ◐), Pieno (no status, ●)
-- or Over ('over', ★: past Pieno, counts as done, a bonus) with an optional
-- amount in the Pieno unit. Rest ('skip') and missed ('fail') are unchanged.
--
-- habits.minimo / habits.pieno = { "value": number > 0 (max 100000),
--   "unit": text (max 20 characters, may be empty) }. The words of each
--   level stay in the existing floor / normal columns (one source; old
--   clients keep editing them). Caps in src/lib/habitCaps.ts
--   (MAX_LEVEL_VALUE, MAX_LEVEL_UNIT_LENGTH), validated by the client too.
-- habit_checks.status gains 'over'; habit_checks.amount = how much on an
--   Over day (> 0, max 100000). Clients write it only with status 'over'
--   and ignore it on any other status; the server does not tie the two, so
--   an old client's upsert (which never sends amount) can never be rejected
--   for an amount left on a row it turned into another state.
--
-- Old clients: they do not select the new columns and their upserts do not
-- send them, so minimo / pieno / amount survive an edit from an old client.
-- An old client reads an 'over' check as plain done (its fromRow maps any
-- unknown status to done); re-saving that day from an old client turns it
-- into Pieno (a stale amount is ignored by every client).
--
-- Nullable: every existing habit and check is unchanged. Re-runnable.
-- RLS is unchanged: habits and habit_checks are already gated by
-- is_member('habits').
alter table public.habits add column if not exists minimo jsonb;
alter table public.habits add column if not exists pieno jsonb;

alter table public.habits drop constraint if exists habits_minimo_check;
alter table public.habits
  add constraint habits_minimo_check check (
    minimo is null
    or (
      jsonb_typeof(minimo) = 'object'
      and jsonb_typeof(minimo -> 'value') = 'number'
      and (minimo ->> 'value')::numeric > 0
      and (minimo ->> 'value')::numeric <= 100000
      and jsonb_typeof(minimo -> 'unit') = 'string'
      and char_length(minimo ->> 'unit') <= 20
    )
  );

alter table public.habits drop constraint if exists habits_pieno_check;
alter table public.habits
  add constraint habits_pieno_check check (
    pieno is null
    or (
      jsonb_typeof(pieno) = 'object'
      and jsonb_typeof(pieno -> 'value') = 'number'
      and (pieno ->> 'value')::numeric > 0
      and (pieno ->> 'value')::numeric <= 100000
      and jsonb_typeof(pieno -> 'unit') = 'string'
      and char_length(pieno ->> 'unit') <= 20
    )
  );

alter table public.habit_checks drop constraint if exists habit_checks_status_check;
alter table public.habit_checks
  add constraint habit_checks_status_check
  check (status is null or status in ('done', 'floor', 'over', 'skip', 'fail'));

alter table public.habit_checks add column if not exists amount numeric;

alter table public.habit_checks drop constraint if exists habit_checks_amount_check;
alter table public.habit_checks
  add constraint habit_checks_amount_check check (
    amount is null or (amount > 0 and amount <= 100000)
  );
