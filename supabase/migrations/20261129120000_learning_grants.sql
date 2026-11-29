-- L23 (1/2): Learning shareable PER COURSE. A third access system next to
-- project_members and shop_area_members (docs/ARCHITECTURE.md "Who can see a
-- table"):
--
--   * learning_course_grants (email, course_id): which courses a guest may
--     use. course_id is a course id from src/projects/learning/courses/registry.ts
--     or 'vocabolario' (Vocabolario, grantable as its own item). A course
--     group (Lingue, Sviluppo…) is never stored: on /sharing it only ticks
--     its courses. The owner reaches every course and never has rows here.
--   * has_course(course_id): the RLS helper the learning_* tables use from
--     the next migration (20261129130000_learning_per_user.sql): the owner, or
--     a member of 'learning' (project_members) holding that grant.
--   * learning_invites: SEVERAL invite links for 'learning', each bound to
--     its own course list (project_invites has one token per project and
--     stays as it is for every other project). The same #/join/p/<token>
--     page and RPCs serve both: get_project_invite answers 'learning' for a
--     learning_invites token, and redeem/join then also insert that link's
--     grants. Re-joining with another link ADDS its courses.
--   * Revoking a Learning guest (revoke_project_guest('learning', …)) removes
--     her grants too and rotates EVERY Learning link (we cannot tell which one
--     she used), like a revoke rotates a project's single link.
--
-- The guest's progress itself is hers alone (per user, next migration); the
-- owner never sees it.

-- ---------------------------------------------------------------------------
-- Validator for course id lists (CHECK constraints and RPC input).
-- ---------------------------------------------------------------------------
create function public.learning_course_ids_valid(ids text[])
returns boolean
language sql
immutable
set search_path = public
as $$
  select ids is not null
    and cardinality(ids) between 1 and 100
    and not exists (
      select 1 from unnest(ids) as c
      where c is null or c !~ '^[a-z0-9][a-z0-9-]{0,59}$'
    )
$$;

comment on function public.learning_course_ids_valid(text[]) is
  'True for 1-100 course ids, each kebab-case and at most 60 chars (Learning course ids and ''vocabolario'').';

-- Harmless pure validator used inside a CHECK (same reasoning as
-- links_tags_within_length in 20260930160000_sync_hardening.sql).
grant execute on function public.learning_course_ids_valid(text[]) to anon;

-- ---------------------------------------------------------------------------
-- Grants.
-- ---------------------------------------------------------------------------
create table public.learning_course_grants (
  email text not null check (email = lower(email) and char_length(email) between 3 and 254),
  course_id text not null check (course_id ~ '^[a-z0-9][a-z0-9-]{0,59}$'),
  created_at timestamptz not null default now(),
  primary key (email, course_id)
);

comment on table public.learning_course_grants is
  'Learning courses a guest may use (L23). course_id = a course id or ''vocabolario''. Owner-only writes; a guest reads her own rows.';

alter table public.learning_course_grants enable row level security;

create policy "read own grants" on public.learning_course_grants
  for select using (email = public.jwt_email() or public.is_owner());
create policy "owner manages grants" on public.learning_course_grants
  for all using (public.is_owner()) with check (public.is_owner());
revoke all on public.learning_course_grants from anon;

-- The RLS helper of every learning_* table. Answers only about the caller
-- (anon: false), so it stays callable by anon like is_member / is_owner.
create function public.has_course(cid text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_owner() or (
    public.is_member('learning')
    and exists (
      select 1 from public.learning_course_grants g
      where g.email = public.jwt_email() and g.course_id = cid
    )
  )
$$;

comment on function public.has_course(text) is
  'True when the caller may use this Learning course: the owner, or a learning member holding a learning_course_grants row for it.';

grant execute on function public.has_course(text) to anon;

-- ---------------------------------------------------------------------------
-- Learning becomes grantable through project_members (keep in sync with
-- isInvitable() in src/lib/projects.ts).
-- ---------------------------------------------------------------------------
insert into public.shareable_projects (id) values ('learning')
  on conflict do nothing;

-- ---------------------------------------------------------------------------
-- Per-course invite links.
-- ---------------------------------------------------------------------------
create table public.learning_invites (
  id uuid primary key default gen_random_uuid(),
  share_token uuid not null unique default gen_random_uuid(),
  course_ids text[] not null check (public.learning_course_ids_valid(course_ids)),
  created_at timestamptz not null default now()
);

comment on table public.learning_invites is
  'Learning invite links (L23): each token grants its course_ids on redeem/join. Owner-only; written through the RPCs below.';

alter table public.learning_invites enable row level security;

-- The token is a capability: only the owner may read it, and nobody writes
-- the table except through the RPCs below. Not in the realtime publication.
create policy "owner reads learning invites" on public.learning_invites
  for select using (public.is_owner());
revoke all on public.learning_invites from anon;
revoke insert, update, delete on public.learning_invites from authenticated;

-- Normalised course list: distinct and sorted.
create function public.learning_course_ids_norm(ids text[])
returns text[]
language sql
immutable
set search_path = public
as $$
  select coalesce(array_agg(distinct c order by c), '{}')
  from unnest(coalesce(ids, '{}')) as c
$$;

-- Owner: a new link bound to these courses. Returns its token.
create function public.create_learning_invite(course_ids text[])
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  ids text[];
  t uuid;
begin
  if not public.is_owner() then
    raise exception 'Only the owner can share invite links.';
  end if;
  ids := public.learning_course_ids_norm(course_ids);
  if not public.learning_course_ids_valid(ids) then
    raise exception 'Pick at least one course.';
  end if;
  insert into public.learning_invites (course_ids) values (ids)
    returning share_token into t;
  return t;
end;
$$;

-- Owner: a fresh token for one link (the old one stops working).
create function public.rotate_learning_invite(invite_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  t uuid;
begin
  if not public.is_owner() then
    raise exception 'Only the owner can reset invite links.';
  end if;
  update public.learning_invites
    set share_token = gen_random_uuid()
    where id = invite_id
    returning share_token into t;
  if t is null then
    raise exception 'This invite link no longer exists.';
  end if;
  return t;
end;
$$;

-- Owner: delete one link. Guests who already joined keep their courses.
create function public.delete_learning_invite(invite_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_owner() then
    raise exception 'Only the owner can remove invite links.';
  end if;
  delete from public.learning_invites where id = invite_id;
end;
$$;

-- Owner: set exactly which courses a guest has (the /sharing checkboxes). A
-- non-empty list also makes sure she is a 'learning' member; an empty list
-- removes every course and keeps the membership (the Learning chip).
create function public.set_learning_courses(guest_email text, course_ids text[])
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  e text;
  ids text[];
begin
  if not public.is_owner() then
    raise exception 'Only the owner can change course access.';
  end if;
  e := lower(trim(guest_email));
  if not exists (select 1 from public.allowed_emails where email = e and role = 'guest') then
    raise exception 'This email is not a guest.';
  end if;
  ids := public.learning_course_ids_norm(course_ids);
  if cardinality(ids) > 0 and not public.learning_course_ids_valid(ids) then
    raise exception 'Invalid course list.';
  end if;
  delete from public.learning_course_grants g
    where g.email = e and not (g.course_id = any (ids));
  insert into public.learning_course_grants (email, course_id)
    select e, c from unnest(ids) as c
    on conflict do nothing;
  if cardinality(ids) > 0 then
    insert into public.project_members (project_id, email) values ('learning', e)
      on conflict do nothing;
  end if;
end;
$$;

-- Anon (the join page, signed out): which courses a link grants, or null.
create function public.get_learning_invite_courses(token uuid)
returns text[]
language sql
stable
security definer
set search_path = public
as $$
  select course_ids from public.learning_invites where share_token = token
$$;

grant execute on function public.get_learning_invite_courses(uuid) to anon;

-- Internal: insert the grants of a learning link for `e` (called by
-- redeem_project_invite / join_project only, never by clients).
create function public.grant_learning_invite(token uuid, e text)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.learning_course_grants (email, course_id)
    select e, c
    from public.learning_invites i, unnest(i.course_ids) as c
    where i.share_token = token
    on conflict do nothing
$$;

revoke execute on function public.grant_learning_invite(uuid, text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- The shared join flow, extended (same names and signatures, so the grants
-- from 20260930160000_sync_hardening.sql still apply).
-- ---------------------------------------------------------------------------

-- A project_invites token (any project but learning) or a learning_invites
-- token ('learning').
create or replace function public.get_project_invite(token uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (
      select i.project_id
      from public.project_invites i
      join public.shareable_projects s on s.id = i.project_id
      where i.share_token = token and i.project_id <> 'learning'
    ),
    (
      select 'learning'
      from public.learning_invites l
      join public.shareable_projects s on s.id = 'learning'
      where l.share_token = token
    )
  )
$$;

-- 20260930150000_project_invites.sql, plus the learning grants.
create or replace function public.redeem_project_invite(token uuid, guest_email text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  pid text;
  e text;
begin
  e := lower(trim(guest_email));
  if length(e) < 3 or length(e) > 254
     or e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Enter a valid email address.';
  end if;
  pid := public.get_project_invite(token);
  if pid is null then
    -- Token was rotated/revoked: the link is dead.
    raise exception 'This invite link is not valid.';
  end if;
  insert into public.allowed_emails (email, role, auto_whitelisted)
    values (e, 'guest', true)
    on conflict (email) do nothing;
  -- The owner already reaches every project; never write an owner row.
  if not exists (
    select 1 from public.allowed_emails where email = e and role = 'owner'
  ) then
    insert into public.project_members (project_id, email) values (pid, e)
      on conflict do nothing;
    if pid = 'learning' then
      perform public.grant_learning_invite(token, e);
    end if;
  end if;
  return pid;
end;
$$;

-- 20261008110000_join_whitelist_and_checks.sql, plus the learning grants.
create or replace function public.join_project(token uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  pid text;
begin
  if public.jwt_email() = '' then
    raise exception 'Sign in first.';
  end if;
  if not exists (
    select 1 from public.allowed_emails where email = public.jwt_email()
  ) then
    raise exception 'This account is not invited any more.';
  end if;
  pid := public.get_project_invite(token);
  if pid is null then
    raise exception 'This invite link is not valid.';
  end if;
  if not public.is_owner() then
    insert into public.project_members (project_id, email)
      values (pid, public.jwt_email())
      on conflict do nothing;
    if pid = 'learning' then
      perform public.grant_learning_invite(token, public.jwt_email());
    end if;
  end if;
  return pid;
end;
$$;

-- The single per-project token makes no sense for learning (a link must
-- carry courses): refuse it, everything else unchanged.
create or replace function public.project_invite_token(pid text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  t uuid;
begin
  if not public.is_owner() then
    raise exception 'Only the owner can share invite links.';
  end if;
  if pid = 'learning' then
    raise exception 'Learning links are per course: create one on the Sharing page.';
  end if;
  if not exists (select 1 from public.shareable_projects where id = pid) then
    raise exception 'This project can''t be shared by link.';
  end if;
  insert into public.project_invites (project_id) values (pid)
    on conflict (project_id) do nothing;
  select share_token into t from public.project_invites where project_id = pid;
  return t;
end;
$$;

create or replace function public.rotate_project_invite(pid text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  t uuid;
begin
  if not public.is_owner() then
    raise exception 'Only the owner can reset invite links.';
  end if;
  if pid = 'learning' then
    raise exception 'Learning links are per course: reset them on the Sharing page.';
  end if;
  if not exists (select 1 from public.shareable_projects where id = pid) then
    raise exception 'This project can''t be shared by link.';
  end if;
  insert into public.project_invites (project_id) values (pid)
    on conflict (project_id)
    do update set share_token = gen_random_uuid()
    returning share_token into t;
  return t;
end;
$$;

-- 20260930150000_project_invites.sql, plus: removing a Learning guest drops
-- her course grants and rotates every Learning link.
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
    and not exists (select 1 from public.project_members m where m.email = e)
    and not exists (select 1 from public.shop_area_members sm where sm.email = e);

  update public.project_invites
    set share_token = gen_random_uuid()
    where project_id = pid
    returning share_token into t;
  return t;
end;
$$;
