# Dashboard side of the daily commands

What `/oggi`, `/settimana`, `/month`, `/meal-reconcile` and `/pantry-reconcile` need from the app's code; the steps themselves are in `~/life/.claude/commands/` (`.claude/commands/` here only points there). Nothing personal here: the repo is public. Everything runs from the dashboard folder: `cd ~/Dev/personal/dashboard`.

## 1. Data, queue and import page

- **Daily data:** `npm run --silent sync -- --only soldi,screen,auto --no-open`. `soldi` = GreenBooks, from a copy of its live database; queues Soldi, Patrimonio and Transazioni only when they changed. `screen` and `auto` = measured screen time, Notion sessions, people reached in chats; queues the changed days plus today and yesterday. A failed step is reported and doesn't stop the others. By hand: `npm run sync:habits`.
- **Engine history:** `npm run --silent sync -- --only engines` measures every past week again (one row per week, the only source of the engine bars) and opens the import page.
- **The queue:** a link command with `--queue` adds its part instead of printing the link. `npm run sync:open` opens ONE Chrome tab (`#/import`) with everything queued; the owner checks each section and taps Importa; sync carries it to the phone.
- **Only on the Mac, never on iOS:** links open in Safari, whose storage is not the installed app's. Not in a browser that syncs its history either; the other way is pasting the JSON in the Import screen.

## 2. Today's focus

`npm run --silent sync:oggi:link -- YYYY-MM-DD "Title 1" "Title 2"` prints the link, or one error per line: fix and rerun. Once valid, the same with `--queue`, then `npm run sync:open`.
- **Prefixes:** plain = one of the 3 focus lines · `!Title` = 🚨 Urgenze (up to 6, outside the 3) · `~Title` = 🐌 In ritardo (up to 6, outside the 3). The same title plain and with `~`: the plain one wins.
- **Saving appends:** the day's lines are never replaced, titles already there are skipped. Done lines are ticked only in the app.
- **Past days:** any past date works, one link per day, oldest first. The queue keeps one link per day: queueing a day again replaces that day's link, the others stay. Order for coming back online: `docs/OFFLINE.md`.

## 3. Week and month

- **Export sections:** `docs/HANDOFF-life.md` §2.4; the month export is built by `src/projects/life/model/month.ts`. **Plan JSON:** §2.1, with `recap`, `playbook` and the rest there.
- **Keep ids stable** for what continues from week to week: entries are linked by id. No `trackers` (retired 2026-12-01).
- **What happened to the week's tasks in Things:** `cat EXPORT | npm run --silent sync:week:status` (read-only; matches by send time, so renamed to-dos are found).
- **Task lists:** `npm run --silent sync:week:things -- FILE > FILE2` sets each task's `listId`. "no match" or "ambiguous" (exit 1): ask and fix the name, never guess. Tags must already exist in Things, or it drops them silently.
- **Import the plan:** `npm run --silent sync:week:link -- FILE` prints the link, or one error per line. Once valid, the same with `--queue`, then `npm run sync:open`. Plan files are temporary and never inside a repo.
- **Engines in the plan:** only the lens, `"engines": { "attention": {}, "lens": "<key>" | null, "lensNote": "<one line, max 300>" }`; keys `physical-health`, `emotions`, `mind`, `relationships`, `career`, `money`, `environment`. Left out without a lens. The week's measured shares come from the engine history.

## 4. Meal diary (`public.meal_entries`, owner-only)

Candidates (read-only):
```
npx supabase db query --remote --read-only -o json "select id, day, meal, text, weighed, grams, kcal, protein_g, carbs_g, fat_g, estimated, updated_at from public.meal_entries where day >= current_date - <days> and (estimated or (kcal is null and protein_g is null and carbs_g is null and fat_g is null)) order by day, created_at"
```

Write, in ONE statement. A row changes only if it is exactly as read and still an estimate or empty, so what the owner typed meanwhile is never overwritten. Ids and `upd` come from the query above, numbers are plain integers:
```
npx supabase db query --remote --yes -o json "update public.meal_entries m set kcal = v.kcal, protein_g = v.p, carbs_g = v.c, fat_g = v.f, estimated = true, updated_at = greatest((extract(epoch from now()) * 1000)::bigint, m.updated_at + 1) from (values ('<uuid>'::uuid, <updated_at>::bigint, <kcal>, <p>, <c>, <f>), ...) as v(id, upd, kcal, p, c, f) where m.id = v.id and m.updated_at = v.upd and (m.estimated or (m.kcal is null and m.protein_g is null and m.carbs_g is null and m.fat_g is null)) returning m.id"
```

New row from a photo, after his OK (text ≤ 300 characters):
```
insert into public.meal_entries (id, day, meal, text, kcal, protein_g, carbs_g, fat_g, estimated, created_at, updated_at) values (gen_random_uuid(), ..., true, <now ms>, <now ms>)
```

`--yes` only answers the CLI's own prompt. Here and in §5: `updated_at` must move, or the devices (last writer wins) ignore the change; `returning` lists the rows written, so an id that doesn't come back changed meanwhile.

## 5. Pantry (`public.cucina_pantry`, owner-only, page `/cucina/dispensa`)

Read: the pantry with the Things shopping project (`items`; `todos` open or ticked in the last 14 days; `plan` = what `npm run sync:spesa` would do), then the diary:
```
node --disable-warning=ExperimentalWarning scripts/pantry-spesa.ts --dry-run --json
npx supabase db query --remote --read-only -o json "select day, meal, text, created_at from public.meal_entries where day >= current_date - <days> order by day, created_at"
```
Write, only after his OK. `expires` is the final value: the stored one when nothing was said, `null` for `out` and for something just bought:
```
npx supabase db query --remote --yes -o json "update public.cucina_pantry p set status = v.status, expires = v.expires, updated_at = greatest((extract(epoch from now()) * 1000)::bigint, p.updated_at + 1) from (values ('<id>', <updated_at>::bigint, '<ok|low|out>', <null or 'YYYY-MM-DD'>::text), ...) as v(id, upd, status, expires) where p.id = v.id and p.updated_at = v.upd returning p.id"
```
`state_at` (since when it is finished) is kept by a trigger: never write it.

**Altro → Alimenti.** First the new pages: a full entry (type `Food` in
`src/projects/cucina/foods.ts`) at the end of the file of its category, modelled
on its neighbours: Italian, general knowledge only (the repo is public: nothing
about him, his diary or his pantry), kcal that agree with the macros, `source`
saying when it is from memory. Names recipes use for it go in `ALIASES` in
`recipeFoods.ts`. `npm run check` must pass before the row is linked. Search existing pages in `src/projects/cucina/foods/*.ts`. Then the link: the row keeps its state and date and takes the food's id and exact name. Run it after the statement above, with the `updated_at` that one left (add `p.updated_at` to its `returning`); a target id already in the pantry makes the whole statement fail, so leave those out:
```
npx supabase db query --remote --yes -o json "update public.cucina_pantry p set id = v.food, name = v.name, updated_at = greatest((extract(epoch from now()) * 1000)::bigint, p.updated_at + 1) from (values ('<altro-id>', <updated_at>::bigint, '<food id>', '<food name>'), ...) as v(id, upd, food, name) where p.id = v.id and p.updated_at = v.upd returning p.id"
```

**New items:** a food without a page gets one first. id = the food's id (`grep -n -B1 "name: '<Name>" src/projects/cucina/foods/*.ts`, with its exact name); not a food = `altro-<slug>` as `otherId()` in `src/lib/cucinaPantrySync.ts` makes it (lowercase, no accents, anything else → `-`, max 64). Name: max 80 characters, only letters, digits, spaces and `-`:
```
npx supabase db query --remote --yes -o json "insert into public.cucina_pantry (id, name, status, expires, updated_at) values ('<id>', '<name>', 'ok', null, (extract(epoch from now()) * 1000)::bigint), ... on conflict (id) do nothing returning id"
```

**Then Things:** complete what he confirmed (`osascript -e 'tell application "Things3" to set status of to do id "<id>" to completed'`) and, last, `node --disable-warning=ExperimentalWarning scripts/pantry-spesa.ts`, which puts what is running out or finished in Spesa. Only these three statements may write, and no row is ever deleted.
