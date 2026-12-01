-- habits: a second measured kind (M3). measure = 'money' checks a "don't"
-- habit against the Soldi monthly totals (money_totals): each listed spending
-- category's spend so far in the month against the pro-rated share of its
-- monthly limit (limit x days elapsed / days in month). The client computes
-- the verdict (src/projects/habits/habitMoney.ts); nothing here reads
-- money_totals.
--
-- measure_money = [{ "category": text, "monthly": integer cents > 0 | null }]
-- (null = use the Soldi budget of that category and month), 1-3 rows; caps in
-- src/lib/habitCaps.ts (MAX_MONEY_LIMITS), validated by the client.
-- Nullable: every existing habit is unchanged. Re-runnable.
-- RLS is unchanged: habits is already gated by is_member('habits'). The
-- category names are the owner's; a guest of the habits project would see
-- them on a shared money habit, like the app names of an app-limits one.
alter table public.habits add column if not exists measure_money jsonb;

alter table public.habits drop constraint if exists habits_measure_check;
alter table public.habits
  add constraint habits_measure_check check (measure is null or measure in ('app-limits', 'money'));

alter table public.habits drop constraint if exists habits_measure_money_check;
alter table public.habits
  add constraint habits_measure_money_check check (
    measure_money is null
    or (
      jsonb_typeof(measure_money) = 'array'
      and jsonb_array_length(measure_money) between 1 and 3
    )
  );
