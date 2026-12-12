-- money_totals: two optional columns for the Soldi month view (MO, 12/12/2026).
-- The category → macro → uber map lives only in ~/life (money/data/
-- category-macros.tsv and category-groups.tsv); scripts/life-money-link.ts
-- reads it and sends each row's macro and uber with the link. GreenBooks and
-- the repo never hold the map. Both null = "da assegnare" (or a row imported
-- before this migration, until the next link).
--
--   macro  the macro category ("Casa Isera", "Svago", "Prestiti"…), or null
--   uber   need | want | debiti | gestioni, or null (income, investments,
--          unassigned). Mirrors MONEY_UBERS in src/projects/money/moneyGroups.ts.
--
-- Re-runnable: columns and constraints are guarded.

alter table public.money_totals add column if not exists macro text;
alter table public.money_totals add column if not exists uber text;

alter table public.money_totals drop constraint if exists money_totals_macro_check;
alter table public.money_totals add constraint money_totals_macro_check
  check (macro is null or (char_length(macro) between 1 and 100 and macro = btrim(macro)));

alter table public.money_totals drop constraint if exists money_totals_uber_check;
alter table public.money_totals add constraint money_totals_uber_check
  check (uber is null or uber in ('need', 'want', 'debiti', 'gestioni'));
