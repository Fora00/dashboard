-- habits: a third measure kind (2026-12-01). measure = 'meal-diary' ticks a
-- habit to DO by itself on every day the meal diary (meal_entries) has at
-- least measure_meal_min entries (1-10, default 1 when null). The client
-- derives those ticks in memory (src/projects/habits/habitMealDiary.ts): it
-- reads only how many entries a day has, never stores the ticks and never
-- copies meal text anywhere. Nothing here reads meal_entries.
-- Nullable: every existing habit is unchanged. Re-runnable.
-- RLS is unchanged: habits is already gated by is_member('habits').
-- meal_entries keeps its own (owner-only) policies: a guest of the habits
-- project sees the habit, but has no meal rows, so no automatic ticks.
alter table public.habits add column if not exists measure_meal_min integer;

alter table public.habits drop constraint if exists habits_measure_check;
alter table public.habits
  add constraint habits_measure_check
  check (measure is null or measure in ('app-limits', 'money', 'meal-diary'));

alter table public.habits drop constraint if exists habits_measure_meal_min_check;
alter table public.habits
  add constraint habits_measure_meal_min_check
  check (measure_meal_min is null or measure_meal_min between 1 and 10);
