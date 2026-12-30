-- cucina: earlier versions of each recipe (30/12/2026), on the recipe's own row.
-- [{ id, savedAt ms, why, ingredients, steps, note }], oldest first, at most 20
-- (MAX_VERSIONS in src/lib/cucinaRecipesSync.ts). RLS, realtime and
-- delete_my_cloud_copy already cover the table. Re-runnable.
--
-- Push this BEFORE deploying the app: the new code asks for the column.

alter table public.cucina_recipes
  add column if not exists versions jsonb not null default '[]'::jsonb;

alter table public.cucina_recipes drop constraint if exists cucina_recipes_versions_check;
alter table public.cucina_recipes add constraint cucina_recipes_versions_check
  check (jsonb_typeof(versions) = 'array' and jsonb_array_length(versions) <= 20 and pg_column_size(versions) <= 1048576);
