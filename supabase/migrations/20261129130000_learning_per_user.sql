-- L23 (2/2): Learning progress PER USER. Until now the six learning_* tables
-- were single-tenant and owner-only (is_owner()). From here every row belongs
-- to one user: the owner and each guest have their OWN progress, and nobody
-- (the owner included) reads anyone else's. Pattern: project_prefs
-- (20261009120000_project_prefs.sql).
--
--   * user_id uuid not null default auth.uid(), primary key (user_id, id).
--     The client never sends user_id, so PostgREST's upsert (ON CONFLICT on
--     the primary key) resolves against the caller's own row and the engine
--     keeps addressing rows by `id` alone (src/lib/learningSync.ts).
--   * Existing rows are the owner's: backfilled to the owner's auth.users id,
--     found through the owner role in allowed_emails (never a hard-coded uuid).
--     If rows exist but no owner account does, the migration stops instead of
--     guessing.
--   * RLS: own rows only, and the row's course granted to the caller
--     (has_course(course_id), 20261129120000_learning_grants.sql; the owner
--     has every course). Delete needs only ownership, so a guest can still
--     tidy rows of a course she lost.
--   * Realtime: inserts/updates are RLS-filtered per subscriber; DELETE
--     events reach every subscriber with the old primary key, now including
--     user_id. The client applies a DELETE only when that user_id is its own
--     (realtimeDeletes: 'own' in cloudSync.ts), so un-knowing a card or
--     resetting a quiz propagates across one user's devices and never removes
--     another user's row of the same id. Default replica identity (the
--     primary key) is what carries user_id: do not change it.
--   * The ignore_stale_update triggers and the realtime publication entries
--     stay as they are.

do $$
declare
  owner_uid uuid;
  t text;
  n bigint;
begin
  select u.id into owner_uid
  from auth.users u
  join public.allowed_emails a on a.email = lower(u.email)
  where a.role = 'owner'
  order by u.created_at
  limit 1;

  foreach t in array array[
    'learning_quiz',
    'learning_cards',
    'learning_practice',
    'learning_checks',
    'learning_position',
    'learning_reviews'
  ]
  loop
    execute format(
      'alter table public.%I add column user_id uuid references auth.users (id) on delete cascade', t);
    if owner_uid is not null then
      execute format('update public.%I set user_id = $1 where user_id is null', t) using owner_uid;
    end if;
    execute format('select count(*) from public.%I where user_id is null', t) into n;
    if n > 0 then
      raise exception '%: % row(s) but no owner account in auth.users to give them to', t, n;
    end if;
    execute format('alter table public.%I alter column user_id set default auth.uid()', t);
    execute format('alter table public.%I alter column user_id set not null', t);
    execute format('alter table public.%I drop constraint %I', t, t || '_pkey');
    execute format('alter table public.%I add primary key (user_id, id)', t);

    execute format('drop policy "owner select" on public.%I', t);
    execute format('drop policy "owner insert" on public.%I', t);
    execute format('drop policy "owner update" on public.%I', t);
    execute format('drop policy "owner delete" on public.%I', t);

    execute format(
      'create policy "own granted select" on public.%I for select '
      'using (user_id = auth.uid() and public.has_course(course_id))', t);
    execute format(
      'create policy "own granted insert" on public.%I for insert '
      'with check (user_id = auth.uid() and public.has_course(course_id))', t);
    execute format(
      'create policy "own granted update" on public.%I for update '
      'using (user_id = auth.uid() and public.has_course(course_id)) '
      'with check (user_id = auth.uid() and public.has_course(course_id))', t);
    execute format(
      'create policy "own delete" on public.%I for delete using (user_id = auth.uid())', t);
  end loop;
end;
$$;

comment on column public.learning_quiz.user_id is 'Whose progress (default auth.uid(); never sent by the client).';
comment on column public.learning_cards.user_id is 'Whose progress (default auth.uid(); never sent by the client).';
comment on column public.learning_practice.user_id is 'Whose progress (default auth.uid(); never sent by the client).';
comment on column public.learning_checks.user_id is 'Whose progress (default auth.uid(); never sent by the client).';
comment on column public.learning_position.user_id is 'Whose progress (default auth.uid(); never sent by the client).';
comment on column public.learning_reviews.user_id is 'Whose progress (default auth.uid(); never sent by the client).';
