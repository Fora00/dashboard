-- habits: two more automatic measures (HB-AUTO2, 14/12/2026), both habits to
-- do marked only by the per-day counts in life_auto_days
-- (20261214180000_life_auto_days.sql):
--   'sessions'    a day with >= 1 session done in Notion of measure_sport
--                 ('climb' | 'run') is done, 2+ is Over;
--   'chat-reach'  people reached in 1:1 chats that day: Pieno = measure_meal_min
--                 people (the generic "count a day for Pieno" of a count-based
--                 measure, 1-10), Minimo = minimo { scope 'taps' }, more = Over.
-- The client (src/lib/habitSync.ts measureOf) keeps measure_sport only with
-- 'sessions'. habit_versions snapshots carry measureSport in their jsonb (no
-- change there: the server only checks the object's size).
--
-- Re-runnable: every statement is guarded.

alter table public.habits add column if not exists measure_sport text;

alter table public.habits drop constraint if exists habits_measure_check;
alter table public.habits
  add constraint habits_measure_check
  check (measure is null or measure in ('app-limits', 'money', 'meal-diary', 'sessions', 'chat-reach'));

alter table public.habits drop constraint if exists habits_measure_sport_check;
alter table public.habits
  add constraint habits_measure_sport_check
  check (measure_sport is null or measure_sport in ('climb', 'run'));
