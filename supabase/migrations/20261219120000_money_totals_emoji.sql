-- money_totals: the category's emoji as set in GreenBooks (19/12/2026).
-- ~/life/_sync/greenbooks-sync.sh exports it (category-emoji.tsv) and
-- scripts/life-money-link.ts sends it with each row. Null = no emoji there, or
-- a row imported before this migration. Re-runnable.

alter table public.money_totals add column if not exists emoji text;

alter table public.money_totals drop constraint if exists money_totals_emoji_check;
alter table public.money_totals add constraint money_totals_emoji_check
  check (emoji is null or (char_length(emoji) between 1 and 32 and emoji = btrim(emoji)));
