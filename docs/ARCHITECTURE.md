# Architecture map (for humans and agents)

Where things live. Rules and non-negotiables: `CLAUDE.md`. Status and task
queue: `ROADMAP.md` (`npm run roadmap` lists the open tasks).

## Layout

| Path | What |
|---|---|
| `src/lib/projects.ts` | Registry (home grid); `isInvitable()` decides what `/sharing` can grant |
| `src/App.tsx` | One route per project (HashRouter, `base: '/dashboard/'`) |
| `src/projects/<id>/` | One folder per project (UI, model, tests) |
| `src/projects/learning/` | Folder map and how to write a course: `docs/COURSES.md` (home/, course/, module/, review/, vocab/, engine/, ui/, figures/, courses/). Course engine: static content in `courses/` (one folder `courses/<id>/` + one line per course; shared helpers in `courses/kit.ts`), learner state in Dexie (`learning*` tables, synced per user by `learningSync.ts`, a guest sees only her granted courses (`engine/access.ts`, `ui/CourseGate.tsx`); plus `learning_checks` ticks, `learning_position` "Riprendi da…" and `learning_reviews`, the Ripasso schedule (`review.ts`, `ReviewPage.tsx`); except `learningSketches`, the photo diary, which is local-only via `learningLocal.ts`, not synced, not in the JSON backup) |
| `src/lib/db.ts` | The ONE shared Dexie database (local-first, every page works offline/signed out). Each `db.version(N)` lists only the tables it adds or changes (a table's schema is its last mention; removal only with `null`); `db.upgrade.test.ts` `CURRENT_STORES` holds the full schema and must be updated with every new version |
| `src/lib/authStore.ts` | Auth state: one `onAuthStateChange` listener, one `is_owner` per user change (falls back to `ownerCache`); `useAuth`/`useOwner` are thin `useSyncExternalStore` wrappers. `syncSwitch.ts` keeps its own owner check (throws instead of guessing) on the same cache |
| `src/components/OtpLoginForm.tsx` | The one email → code sign-in form (SyncCard, JoinProject; the invite page redeems in `beforeSend`). Emails normalised by `lib/email.ts` (also inside `requestLoginCode`/`verifyLoginCode`), errors through `lib/friendlyError.ts` |
| `src/lib/sync.ts` | The Supabase client (null when env vars are missing or in plain `npm run dev`) and OTP auth helpers |
| `src/lib/cloudSync.ts` | Generic sync engine: Dexie outbox, flush on reconnect/foreground (consecutive same-table same-op entries batched, up to 500 rows a request; a refused batch replays per entry), pull remote as truth, realtime |
| `src/lib/*Sync.ts` | Per-project glue on top of the engine (below) |
| `src/lib/engines.ts` | THE list of sync engines (label, path, engine, `privateScope`, optional `start`): `App.tsx` starts them (`startAllSync`, plus Local Transfer's uploader), and syncHealth, Settings (data view, sync switches), `enginesFor`/`switchableProjectIds`, `backup.ts`, `privateData.ts` and the invite-join kick all derive from it. A new `*Sync.ts` adds one line here; `engines.test.ts` checks it against the registry, the wrappers and `delete_my_cloud_copy` |
| `src/lib/syncHealth.ts` | Watches every engine in `engines.ts`; drives the global `SyncHealth` strip in Layout |
| `e2e/` + `playwright.config.ts` | Playwright checks of the local-first promise on the production build (signed out, offline reload, every route, backup export). Run `npm run e2e` (not part of `npm run check`) |
| `src/components/` | Shared UI (Button, Card, EmptyState, Layout + Sidebar, ErrorBoundary, PageHeader with the ☁️ sync sheet: SyncCloud + SyncCard, ...) |
| `src/design/` | The look shared with the other projects: `ds.css` (buttons, cards, fields, toasts) is a copy, never edited here: change it in the `design-system` folder beside this repo and copy it again with its `ds.mjs`. `theme.css` points its roles at the slate greys and the project accent |
| `src/components/ListEmptyState.tsx` | With `useGuestViewer()` (`src/lib/`), the one guest-aware empty state |
| `src/projects/siti/SitePreview.tsx` | `/siti/:id/anteprima`: the owner's site in a same-origin iframe; reads the current path (load + 1 s poll, try/catch, nothing injected) to prefill a note's page; offline/unreadable notices, notes keep working |
| `src/projects/viaggi/` | `/viaggi` and `/viaggi/:id`, public and a solo app: the trips' guides are static (`trips.ts`, public text only, never personal details), with a map drawn offline (`TripRoute.tsx`, `ferraraMap.ts`). The visitor's own plan comes from a `.json` they import (format and checks in `tripPlan.ts`), or from a link that carries it after the #, into `tripPlans`: this device only, not synced |
| `src/projects/giochi/` | `/giochi`, public and a solo app since 2027-01-02 (each visitor imports their own file): the history of every board game, imported from a BG Stats export into `boardPlays` as logged, and its titles with their status (owned, preordered, had once, neither; no wishlist: it lives in Notion) into `boardGames` (this device only, not synced: the plays hold players' names). `owned.ts` has the titles by status and, for the owned ones, the money by year, read from Soldi's Gdt transactions (only for the signed-in owner: `Spending.tsx` shows everyone else the arrivals, with no word about money); `details.ts` the figures of one title or person. `stats.ts` has the figures and correlations of the whole history. A game with a section of its own is listed in `games.ts` (only Spirit Island) |
| `src/projects/spirit-island/` | `/giochi/spirit-island`, a section of `giochi/`: score calculator (also a solo app) and statistics; `reader.ts` is its reader of `boardPlays` (adversary, level, spirits), run at every read and never stored |
| `src/lib/database.types.ts` | Generated by `npm run db:types` after a push; never hand-edit |
| `supabase/migrations/` | SQL only. Workers only write files; the orchestrating session runs `db push --dry-run`, then push, then `db:types` (see `CLAUDE.md`) |
| `.claude/` | Agents (`opus-builder`, `sonnet-builder`, `nutritionist`) and commands (`add-recurring-activity`, `add-spot-event`, `events-source-check`, `meal-reconcile`, `month`, `oggi`, `pantry-reconcile`, `settimana`). In git, except the local settings. `meal-reconcile`, `month`, `oggi`, `pantry-reconcile` and `settimana` only point to the text in `~/life`; their code side is `docs/LIFE_COMMANDS.md` |
| `.githooks/` | Pre-commit runs lint + format + typecheck + `vitest related` on staged files (`npm run check` = full suite, manual) (installed by `npm run prepare`) |
| `scripts/events/` | Events crawler (adapters, pipeline, `spot.json`); output `public/events.json`, see `docs/EVENTS.md`. Vocabulary and towns are shared with the app from `src/projects/events/shared/` (`vocabulary.ts`, `places.ts`); deploy guards in `filecheck.ts`. The app model is `src/projects/events/model/` (index barrel) |
| `scripts/supabaseQuery.ts` | The one Supabase query helper of the scripts (`sync:close`, `sync:spesa`, `backup:cloud`): `supabase db query --remote`, read-only unless asked, both output shapes |
| `scripts/new-project.mjs` | Scaffolder behind `docs/NEW_PROJECT.md` |
| `scripts/cloud-backup.ts` | `npm run backup:cloud`: read-only JSON snapshot of every hosted `public` table to `$DASHBOARD_BACKUP_DIR` (default `~/Backups/dashboard-cloud/YYYY-MM-DD/`, 0700, keeps 12; schema = `supabase/migrations/`). Weekly on the owner's Mac via the launchd agent `~/Library/LaunchAgents/local.dashboard.cloud-backup.plist` (Sunday 11:00, or at next wake; log `backup.log` in the backup folder). Remove: `launchctl bootout gui/$(id -u)/local.dashboard.cloud-backup` and delete the plist |
| `scripts/life-habits-link.ts` | `npm run sync:habits-plan:link -- [plan.json]` (default `~/life/_sync/habits-plan.json`): validates a habits plan (new habits + edits, matched by name; `renamedFrom: "<old name>"` renames a live habit keeping its id, checks and history) and prints `#/habits/import?d=<base64url JSON>`. The route `/habits/import` (`src/projects/habits/HabitsImport.tsx`; pure model `habitsPlan.ts`, apply `habitsPlanApply.ts`) previews `+ new` / before → after / no change and writes only on tap via `addHabit`/`updateHabit`; never archives, deletes or touches checks. Same pattern as the old (retired) streaks link. Caps shared via `src/lib/habitCaps.ts` |
| `scripts/life-engines-link.ts` | `npm run sync:engines:link -- [file] [--queue]` (default `~/life/_sync/dashboard/engines-history.json`, made by `~/life/_sync/engines-history.py`, never copied into the repo): validates the weekly engine history (counts only; the file's `note` is dropped) and prints a hub link `#/import?engines=<base64url JSON>` (no page of its own). Pure model `src/projects/life/model/engineHistory.ts` (validator, ISO week → Monday, upsert-by-week plan, `historyShares` / `healthWeeks` / `talkWeeks` selectors), store `lifeEngineWeeks` / `life_engine_weeks` (`applyEngineHistoryImport` in `lifeSync.ts`). Attention of a week (`weekAttention` in `model/attentionView.ts`), the same for every page and the week export: shares only from that week's own history row (`work`), none when it has no row; the lens from the week plan |
| `src/projects/import/` + `scripts/importQueue.ts`, `scripts/import-open.ts` | Import hub (IM1-IM5): `#/import?oggi=<d>&week=<d>&engines=<d>&habits=<d>&sites=<d>&money=<d>&money=<d>&balances=<d>&transactions=<d>` (each value exactly the `d` of the kind's own import page; `money`/`balances` may repeat, `oggi` repeats once per day, oldest first (the queue keeps the latest link of each day), `week`/`engines`/`habits`/`sites` once, latest wins) previews every part with the same components as the single pages (`DayFocusImportPreview` + pure `src/projects/life/dayFocusPlan.ts` (Oggi appends, titles already on the day skipped), `WeekImportPreview`, `HabitsImportPreview` (no per-row ticks in the hub), `SitesImportPreview`, `MoneyImportPreview`, `BalancesImportPreview`; plain-JSON decoders in `linkPayloads.ts`), one checkbox per section, one Importa that applies the checked sections in order, each in its own try/catch. Pure params/link in `hubLink.ts` (`HUB_KINDS`), per-kind decode/plan/preview/apply in `importKinds.ts`: a new kind is an id there plus one entry here. Mac side: `sync:oggi:link`, `sync:week:link`, `sync:engines:link`, `sync:habits-plan:link`, `sync:sites:link`, `sync:soldi:link`, `sync:patrimonio:link` with `--queue` write `{kind, d}` files to `~/Library/Caches/dashboard-import-queue/` (0700/0600, ordered names); `npm run sync:open [-- --print] [-- --again]` opens one hub link in Chrome (latest part only for the single kinds) and keeps what it sent as the last batch (`sent/`), which `--again` reopens: the page can't tell the Mac what was really imported. In the hub a failed or unchecked section can be imported again from the same page |
| `scripts/sync.ts` + `scripts/syncThings.ts` | `npm run sync [-- --no-open] [-- --skip a,b] [-- --only a,b]`, and one npm name per step: `sync:pull`, `sync:soldi`, `sync:engines`, `sync:sites`, `sync:things`, `sync:ticks` (Oggi lines and the week's ⭐ whose to-do was closed in Things: `~/life/_sync/things-ticks.py` pairs them, `sync:ticks:link --queue` → hub kind `ticks`, model `src/projects/life/model/ticks.ts`; only lines still open, never adds or reopens), `sync:spesa`, `sync:screen`, `sync:auto`, `sync:check`, `sync:habits` (= screen + auto); each opens the import page at the end like `sync`. The mechanical part of /oggi, /settimana and /month without Claude. Runs `~/life/_sync/pull.sh` (IMPORT_HOLD=1), `greenbooks-sync.sh --live` on its own (pull.sh cuts it short with `| head -1`; Soldi/Patrimonio/Transazioni queued only when changed, sums hidden), `engines-history.py` + `sync:engines:link --queue`, `sync:sites:link --queue`, mirrors open Things to-dos tagged 🚨/🎯/🐌 into today's Oggi part (`!`/plain/`~`, capped 6/3/6, deduped in that order, read-only on Things), `screentime.py` + `sync:screen:link --changed --queue`, `notion-sessions.py export` + `chats-reach.py export` + `sync:auto:link --changed --queue` (collectors show their last line only), `things-check.py`; then `sync:open`. A failed step never blocks the others; prints counts only |
| `scripts/todosFile.ts` | the one reader of the owner's to-dos for every script here: `loadTodos()` runs `~/life/_sync/things-export.py`, then reads `~/life/_sync/todos/todos.json` (version 1, described in `FORMAT.md` beside it); no fresh file = an error, never old data. Nothing here reads Things itself; the writes (`pantry-spesa.ts`, `things-close.ts`) still go straight to it. Invented to-dos for the tests: `todosFile.fixture.ts` |
| `scripts/pantry-spesa.ts` + `scripts/spesaMatch.ts` | `npm run sync:spesa` (a step of `sync`; `--dry-run [--json]` for /pantry-reconcile): `cucina_pantry` ↔ the Things shopping project (id from `~/life/_sync/things-lists.tsv`, alias `spesa`). Low / out → a to-do with the note "Dalla Dispensa"; ticked in Things → `ok`; `ok` again in the app → its own to-do is completed. Equal names only (emoji, accents, brackets ignored); a to-do written by hand is never closed, one scheduled for a later day is a planned purchase and raises no question, conflicts are counted and asked by /pantry-reconcile. The to-dos come from `todosFile.ts`; writes directly, nothing to import |
| `scripts/commands.ts` + `scripts/help.ts` | `npm run help`: the owner's commands (Da ricordare: `sync`, `sync:habits`, `sync:soldi`, `sync:open`, `sync:close`; Ogni tanto: the other steps); `-- --tutti` adds Claude's (`sync:*:link`, `sync:week:*`) and the dev ones. Every npm script is listed with one line (CMD1). Naming: everything that moves data starts with `sync:` (`sync:<step>` gather + queue, `sync:<kind>:link` one file → its import link; `sync:close`, `sync:budgets`, `sync:week:*` go from the dashboard to ~/life / Things). The old names (`life:*-link`, `sites:link`, `life:auto-refresh`, …) were removed in KS4 (2026-12-16); `commands.test.ts` keeps the list and `package.json` in step |
| `scripts/things-close.ts` + `scripts/thingsCloseMatch.ts` | `npm run sync:close [-- --dry-run \| --yes \| --days N]`: Oggi lines ticked done / cancelled (`life_day_focus`, last 14 days, read-only) complete / cancel the single OPEN Things to-do with the same title (emoji prefix and case ignored). No match or several matches: listed, left alone (of several, a single one planned for today or before is the one; the models of repeating to-dos are not in the to-dos file); a title whose latest line is still open is skipped. Asks before writing; only the to-do's status changes |
| `.github/workflows/` | `deploy.yml` (push, reuses published events.json), `crawl.yml` (daily crawl), `_site.yml` (shared build/deploy); see `docs/CI.md` |

## Sync files and their tables

| File | Remote table(s) |
|---|---|
| `habitSync.ts` | `habits`, `habit_checks`, `habit_versions` (owner-only since RV6, `is_owner()`; `habit_versions` = HB-AUTO B/B2: one row per change of a habit's rules, `rules` after / `before` snapshots, Italian `changes` lines, optional note; written by the habit writers (form, habits import, archive; every save is its own row, also on the same day) and the `habit-history` hub kind (source `ricostruito`, `npm run sync:habit-history:link -- <file> [--queue]`); read by `src/projects/habits/habitVersions.ts`: a day is judged by the version valid that day, a week by its Monday's; the readers attach versions to the habit objects under a symbol (`readHabits()` in `readHabitChecks.ts`), never stored; shown as "Storico modifiche" on the habit page and as "Modifiche:" in the week/month exports) |
| `linksSync.ts` | `links` |
| `customEventsSync.ts` / `eventMarksSync.ts` | `custom_events` / `event_marks` (+ `event_prefs`) (owner-only) |
| `eventInterestSync.ts` | `event_interest` (owner-only: what ★ (+1) and 👎 (-1) taught on /events, with a feature snapshot; the taps also write `event_marks`; never pruned with the events) |
| `eventInterestProfileSync.ts` | `event_interest_profile` (owner-only: per feature key of the interest model, the seed, a starting guess that fades, and the up/down/mute pins; edited on `/events/interests`, scored by `src/projects/events/interestScore.ts`) |
| `learningSync.ts` | `learning_quiz`, `learning_cards`, `learning_practice`, `learning_checks`, `learning_position`, `learning_reviews` (Ripasso schedule) (per user since L23: each learner's own progress, the owner never sees a guest's; content is static bundle data). `learningAccess.ts`: whose rows the device holds (an account switch clears them before any push) and the guest's cached `learning_course_grants` |
| `lifeSync.ts` | `life_entries`, `life_weeks`, `life_day_focus`, `life_engines`, `life_engine_weeks`, `life_screen_days`, `life_auto_days` (owner-only; `life_auto_days` = HB-AUTO2 per-day counts (Notion sessions per sport, people reached in chats) for the automatic habits, `npm run sync:auto:link -- [--sessions F] [--reach F] [--since D] [--changed] [--open\|--queue]` → hub kind `auto-days`, merged per key by day, model `src/projects/life/model/autoDays.ts`, marks in `habits/habitAutoDays.ts`; `life_engines` is the monthly Life Engines audit in the month review (Life → Timeline → Rivedi il mese); `life_engine_weeks` is the per-week engine history, EA1b). Engine wiring and the only import point; a quick week never replaces an imported plan (RV10): `lifeSync.weekMerge.ts` (pure merge) + `lifeSync.weekDelivery.ts` (`beforeSync`: reads the server's week, merges, writes only if it has not changed). The code is split into `lifeSync.tables.ts` (row mappers), `.weeks`, `.entries`, `.lists` (ideas, upgrades), `.dayFocus`, `.engines` (writers, re-exported) |
| `mealDiarySync.ts` | `meal_entries` (owner-only) |
| `moneySync.ts` | `money_totals` (owner-only: Soldi, monthly totals per GreenBooks category mirrored from `~/life/money/data/monthly-totals.csv` by the import link; written only by `applyMoneyImport`), `money_budgets` (owner-only: budget rules set on /soldi, category + cents per month + from/to month, never overlapping per category; never touched by the import; exported to `~/life/money/data/budgets-dashboard.csv` only via the clipboard and `npm run sync:budgets`), `money_budget_choices` (owner-only: per `month:category`, GreenBooks or dashboard when the two budgets differ, with both values at pick time so a later change reopens the conflict; logic in `src/projects/money/moneyBudgets.ts`), `money_goals` (owner-only, MO13: the yearly savings goal as a rate of income kept, id = the year `YYYY`, `rate_bp` in basis points; a year without its own row inherits the latest earlier one, decided in `src/projects/money/moneyGoals.ts` `goalFor`; written by `setMoneyGoal` / `clearMoneyGoal`), `money_balances` (owner-only, MO17: Patrimonio on /soldi/patrimonio, month-end balance per GreenBooks account and its group liquidita/risparmi/investimenti, id = `month:account`, mirrored from `~/life/money/data/account-balances.csv` by its own import link (`npm run sync:patrimonio:link` → the import page (/import), format `v: 'balances-1'`, never mixed with the totals link); written only by `applyBalancesImport`; pure logic in `src/projects/money/balances*.ts`), `money_transactions` (owner-only, MO20: single GreenBooks transactions, no transfers, id = `month:n` with n the position in the month by date/account/title/amount, signed cents, title and note; mirrored from `~/life/money/data/transactions.csv` by `npm run sync:transazioni:link` → the import page (/import), format `v: 'tx-1'`, chunked by whole months, hub kind `transactions`; written only by `applyTxImport`; pure logic in `src/projects/money/tx*.ts`; shown inline under a category row of the month view by `MoneyTxList.tsx`), `money_recurring_choices` (owner-only, MO22: the owner's choice on a recurring payment found on /soldi/ricorrenti, id = its normalized title, `confirmed` or `hidden`, Dexie v41; nothing else of the recurring payments is stored, `src/projects/money/recurring.ts` finds them from `money_transactions` each time; written by `setRecurringChoice` / `clearRecurringChoice`), `money_unusual_dismissals` (owner-only, MO28: an unusual-spending flag of the month view the owner dismissed with "Ok, lo so", id = the flag's stable id `tx:<date>:<cents>:<payee>` or `cat:<month>:<category>` from `src/projects/money/unusual.ts`, Dexie v42; the flags are found from `money_transactions` each time; written by `dismissUnusual` / `restoreUnusual`) |
| `sitiSync.ts` | `sites` (owner-only, SI1: Siti on /siti, every website the owner publishes; repo rows come from GitHub via the import link `npm run sync:sites:link` → /siti/import, format `v: 'sites-1'`, made on the Mac with the gh CLI, no token in the link; the import refreshes only the GitHub fields and flags a repo no longer listed `gone_from_github`, never deletes; owner fields name/notes/pinned/status and manual sites (no repo) are edited only on the page; repo rows have a uuid v5 id from the lowercased repo; pure logic in `src/projects/siti/sites*.ts`), `site_notes` (owner-only, SI3: changes and ideas per site, kind change/idea, optional page path, done; child of `sites` with `on delete cascade`, removed locally by `deleteSite` via `removeCascade`; logged from the floating + sheet or the site's list on /siti, never from the websites themselves) |
| `cucinaSync.ts` | Cucina's one engine (RV14) for the four tables below; the four files hold the writes |
| `cucinaNotesSync.ts` | `cucina_food_notes` (owner-only, CU7: the star and one free note per glossary food on /cucina/glossario, id = the food id of `src/projects/cucina/foods.ts`; rows never deleted; the page is public, so the controls are hidden from a signed-in guest via `useGuestViewer`, shown signed out for local use) |
| `cucinaRecipesSync.ts` | `cucina_recipes` (owner-only, CU14: the recipes and "Il Menu" on /cucina/ricettario; eight courses, one dish each, only dishes the owner made (`cooked`), `menu_from`/`menu_to` keep the dates; `versions` = the text before each edit, last 20; ingredients are plain text, linked to the glossary and turned into macros when shown by `src/projects/cucina/recipeFoods.ts`; `cooks` = one day + vote per time it was made; the meal diary links a dish named in an entry; recipe content is never in this repo; `~/life/_sync/menu.py` reads it for the Life Server and holds the people a recipe comes from) |
| `cucinaPantrySync.ts` | `cucina_pantry` (owner-only, CU16: what is in the house on /cucina/dispensa; id = the glossary food id or `altro-<name>`, status `ok` / `low` / `out`, optional `expires` day; `low` and `out` are the shopping list; `state_at` = when the status last changed, kept by a trigger and read only by `sync:spesa`; /cucina/ingredienti counts what is there) |
| `cucinaManualSync.ts` | `cucina_manual` (owner-only, CU21: the owner's how-to cards on /cucina/manuale: title, category, plain text, optional glossary food; linked both ways with the food's page) |
| `eserciziSync.ts` | `esercizi_plan` (one row, the plan in use) + `esercizi_sessions` (workouts done), owner-only (ES16, /esercizi/allenamento). Signed out, for a guest and in the solo app (`soloPage.ts`: no Supabase client at all) they stay on the device; the workout being done now (`eserciziRun`) is local-only. Rules in `src/projects/esercizi/workout/` |
| `tarocchiSync.ts` | `tarot_readings` (owner-only: Tarocchi on /tarocchi, the diary of readings of the 22 Major Arcana; spread one/three/yesno/celtic, question, `cards` ids 0..21 in position order + `reversed` per card, notes; meanings are static in `src/projects/tarocchi/cards.ts`, no AI; card images `public/tarocchi/NN.webp`, 1909 RWS public domain, precached) |
| `projectPrefsSync.ts` | `project_prefs` (per user: the home grid's `starred`/`hidden`, Life's `layout`, and the per-project cloud-sync choice `sync` read by `syncSwitch.ts`; always syncs; open counts stay in local-only Dexie `projectStats`) |
| `projectInvites.ts` | `project_invites`, `shareable_projects` + invite RPCs (not an engine table; per-project invite links); Learning's per-course links are `learning_invites` on the same `#/join/p/<token>` page |
| `transferSync.ts` | transfer files (Storage bucket `transfer`, signed links). Not a cloudSync engine: its own local-only removal outbox `db.transferDeletes` (offline deletes reach Storage on reconnect), status in the engines' `SyncStatus` shape watched via `engines.ts` `healthSources` (never in `engines`, no sync switch, no dead letters) |

## Who can see a table (two systems, know which)

- **`project_members`**: per project, managed on `/sharing`, plus per-project
  invite links (`#/join/p/<token>`). Applies to almost every synced project.
  A new synced project needs a row in `public.shareable_projects`.
- **`learning_course_grants`** (L23): per Learning course, on top of a
  `project_members` row for `learning`. RLS on every `learning_*` table is
  `user_id = auth.uid() and has_course(course_id)` (owner: every course), so
  each learner reads and writes only HER OWN progress (the owner never sees a
  guest's) and only in granted courses. `course_id` is a course id or
  `vocabolario` (Vocabolario, its own grant); a course group is only a UI
  shortcut on `/sharing`. Invite links are `learning_invites`, several per
  project, each bound to its course list; redeem/join grant them (another
  link adds courses); removing a Learning guest drops her grants and rotates
  every Learning link. Client: `src/lib/learningAccess.ts` (grants cached in
  Dexie `learningAccess` for offline; whose rows the device holds, so a
  different account clears them instead of pushing them as its own) and
  `src/projects/learning/engine/access.ts` (the pure filter). Signed out and
  the owner see every course. Realtime DELETEs carry the old primary key
  `(user_id, id)`: the engine applies one only when the `user_id` is ours
  (`realtimeDeletes: 'own'`). Migrations `20261129120000_learning_grants.sql`,
  `20261129130000_learning_per_user.sql`.
- **Owner-only**: Habits (RV6, 2026-12-30), Life, meal-diary, Soldi (`money`), Siti (`siti`), Idee regalo, Vie da fare and Tarocchi (`ownerOnly` in the registry), plus `/sharing`; settings is device-only. Learning is `grantGated` instead: on the home grid for the owner and for a guest holding a grant.
  Also gated by `is_owner()` while their page is public: the events tables
  `custom_events`, `event_marks`, `event_prefs`, `event_interest` and
  `event_interest_profile`, Cucina's `cucina_recipes` (CU14), `cucina_pantry` (CU16), `cucina_manual` (CU21) and `cucina_food_notes` (CU7: the star and
  note per glossary food, hidden on the page from a signed-in guest), Esercizi's `esercizi_plan` and
  `esercizi_sessions` (ES16). On any
  other device their pushes are rejected (42501) and dead-lettered, so the
  rows stay local there. All of these (and Learning's per-user tables) are
  the engines with a `privateScope` in `src/lib/engines.ts`, which
  `src/lib/privateData.ts` derives from (removable from a device after sign-out).
- **Per user (`user_id = auth.uid()`)**: `project_prefs`, the home grid's
  starred/hidden choices. Neither system above: every signed-in user (owner
  or guest) reads and writes only their own rows. Primary key
  `(user_id, id)` with `id` = project id and `user_id` defaulting to
  `auth.uid()`, so the engine still addresses rows by `id` alone. Because the
  same `id` exists for many users and Realtime broadcasts DELETEs to every
  subscriber, this table sets `realtimeDeletes: false` and the client never
  deletes (unstar = `starred false`, back to defaults = `hidden null`).

## Sync switch (SY1)

Cloud sync is a per-user, per-project choice: `project_prefs.sync` (true on,
false device-only, null = role default: owner on, guest off), the same on every
device of that account. `src/lib/syncSwitch.ts` is the `SyncGate` registered in
`main.tsx` before any engine starts; every engine except `projectPrefsSync`
(`alwaysOn`, it carries the switch) asks it before each flush, pull and
realtime event. Off = no push, no pull, no realtime channel; local rows and the
outbox stay untouched (signed out = local only, as always). The gate answers
only after this session's `project_prefs` pull for the user (again after the
app was hidden or offline), falls back to the stored choice when that pull
fails or offline, and fails closed on errors. One switch per project id, so
the four `events` engines share one; the project -> engines map is
`enginesFor()` in `src/lib/engines.ts`. After "off", the first pull of Learning and the owner-only
projects is a union (local rows the server lacks or holds older are pushed,
nothing deleted); shared projects resume with a normal pull. UI:
`SyncSwitchRow` in each project's `SyncCard` and the list on `/settings`;
turning off offers "Mantieni copia nel cloud / Elimina dal cloud", delete only
where `cloudDeleteAllowed` (RPC `delete_my_cloud_copy`: Learning = own rows,
owner-only projects = every row for the owner; shared `project_members`
tables are never deleted). Joining by invite turns the
project on unless the user chose already. Migration
`20261129150000_sync_switch.sql`.

## Auth

Supabase email OTP code (not magic link: iOS PWA), email whitelist enforced by
a trigger. Owner plus per-project/per-area guests.

## Known behaviours

- **Guest first sign-in pushes signed-out rows.** Rows a guest created while
  signed out sit in the outbox. On her first sign-in, `cloudSync` flush pushes
  them into the shared tables of every project she is a member of. RLS decides
  what is accepted; a row for a project she cannot write is dead-lettered, not
  dropped.
- **Pull pages every table.** `pull` reads each table with keyset paging
  (`id > last`, 1000 rows per page, the PostgREST cap) and aborts the whole
  pull on any error or if the session changes mid-pull, so local data is never
  replaced by a partial remote view. Realtime events run under the same lock.

## App shell and content width (UI1)

- **Breakpoints (width only, never device).** Tailwind defaults; the shell
  switches at `lg` = 1024px. Below `lg` (phones, iPad portrait, narrow Stage
  Manager / Mac windows): the sticky header and one `max-w-3xl` column, as
  before. From `lg` (iPad landscape, Mac): `Sidebar` (`src/components/Sidebar.tsx`)
  on the left, sticky and full height with its own scroll, and the content
  area beside it; the header is hidden there (`lg:hidden`) and only its 2px
  accent line stays on top of the content. CSS only (`hidden lg:flex`), no
  matchMedia or UA checks, so resizing a window just works.
- **Landing.** `/` sends the owner to `/life` (2026-12-23); guests and signed-out visitors get their projects as
  icons (`src/projects/home/Home.tsx`). Below `lg` the header's ☰ opens `MobileMenu`, the same `ProjectNav` list as
  the sidebar. Stars, hidden projects and area order are edited in Settings.
- **Sidebar.** The list (`ProjectNav`) is `useVisibleProjects()` (`src/lib/`; ownerOnly
  for the owner, per-user hidden removed) split by `groupByArea` (Preferiti
  first, then areas), but in REGISTRY order inside a section so entries don't
  move as open counts change. Active entry = `aria-current="page"`, accent
  tint (`--accent-soft`) and an accent bar. Online badge at the bottom.
  Collapse to a 4rem icon rail, per device (`dashboard:sidebar-collapsed`).
  A skip link ("Skip to content") focuses `<main id="main-content">` (it
  doesn't use the hash: HashRouter owns it). Pure model + tests:
  `src/lib/navModel.ts`.
- **Palette, help, collapse (UI5).** `mod+k` opens `CommandPalette` (every
  permitted project, hidden ones included, plus Home / Toggle sidebar / Show
  shortcuts; matcher in `src/lib/fuzzy.ts`); `?` opens `ShortcutsSheet` (renders
  `shortcuts.ts`: keyboard, touch gestures, layout tips; a `HelpButton` "?" with
  tooltip sits in the header below lg and in the sidebar footer); `[` toggles the sidebar via the shared store
  `src/lib/useSidebarCollapsed.ts`. All mounted once in `Layout`; below lg a
  search button in the header opens the palette. A permitted-but-hidden project
  you are on is shown as an extra entry in its area (`navSections` third arg).
- **Content width.** `ProjectMeta.layout`: `'narrow'` (default; capture pages:
  habits, local-transfer, settings; also join and unknown routes) stays
  `max-w-3xl`, centred; `'wide'` (Home, events, meal-diary, sharing, links)
  grows to
  `max-w-6xl` from `lg`. `<main>` carries `data-layout`, a `layout-narrow` /
  `layout-wide` class and `--content-max`. It is deliberately NOT a
  `@container`: container-type on `<main>` would make it the containing block
  of the pages' fixed snackbars/FABs. Pages that want container queries put
  `@container` on their own block (one without fixed children).
- **How to verify layout.** Build, `npx vite preview`, then screenshot (or
  resize the window to) 375, 820, 1180 and 1440 px wide on Home, a narrow
  page (e.g. `#/habits`) and a wide one (e.g. `#/events`). 375/820 = header,
  no sidebar; 1180/1440 = sidebar, no header, accent line on top; also check
  the collapsed rail and keyboard order (Tab: skip link, sidebar, content).

## Design system

One look for every project, tools included. There is no separate theme file:
the system is Tailwind's **slate** scale (surfaces, text, borders; light by
default, `dark:` via `prefers-color-scheme`) plus the **accent variables**
below, applied through the shared components in `src/components/`:

- `Button` (primary = accent, ghost = slate, danger = rose), `ICON_BUTTON`
  (40px icon-only), `field.ts` (`INPUT`/`SELECT`/`TEXTAREA`), `focus.ts`
  (focus rings), `SegmentedTabs` (single choice), `Chip`, `Card`, `Sheet`
  (bottom sheet / dialog), `SectionTitle`, `PageHeader`.
- Rules: 40px touch targets (`min-h-10`), `rounded-lg` controls,
  `rounded-xl` cards, `rounded-2xl` sheets/dialogs, `text-sm` UI text
  (`text-base` on phones in fields so iOS does not zoom), selected state =
  `--accent-selected` fill, never a hand-picked colour.
- **Markup built outside React** (e.g. the Zine editor, `src/projects/zine/`)
  uses the same class strings: `buttonClass()`, `ICON_BUTTON`,
  `segmentClass()`, `SECTION_TITLE`, `field.ts`, collected in a small
  per-tool map (`zine/ui.ts`). The tool's own CSS does layout only; plain
  CSS beats Tailwind utilities (they sit in a cascade layer), so it must not
  set colours, borders or radii on elements carrying those classes. Surface
  colours it needs go through `@reference '../../index.css'` + `@apply` with
  slate tokens, never hex values.
- Content a tool renders as its *output* (zine pages, course figures) may
  keep its own fonts and colours; the chrome around it may not.

## Project accent and Home Screen icon

- **Accent (IC3).** `Layout` matches the route to the registry
  (`useProjectAccent()`, `src/lib/accent.ts`) and puts CSS variables on its
  root: `--accent` (the AREA colour), `--accent-2` (the project's own colour),
  `--accent-fg` (white or slate-900, picked by a tested WCAG contrast helper),
  hover/pressed shades, and light/dark pairs for selected chips, borders,
  focus rings (3:1 against the page) and a soft tint. `src/index.css` holds the
  indigo defaults, so Home and join pages look exactly as before. Used by the
  header accent line, the `PageHeader` title marker, primary `Button`,
  `Chip`/`rowTone` selected state and the shared focus rings (`focus.ts`).
- **Per-project Home Screen icon (IC4) is an EXPERIMENT.** `useHomeScreenMeta`
  (`src/lib/homeScreenMeta.ts`) rewrites the single
  `<link rel="apple-touch-icon">` to `icons/projects/<id>.png` and
  `<meta name="apple-mobile-web-app-title">` to the project name on project
  routes, and restores `icons/apple-touch-icon.png` / "Dashboard" elsewhere.
  It also points `<link rel="manifest">` at `manifests/<id>.webmanifest`
  (and back at the app's `manifest.webmanifest` on Home / join pages): the
  `project-manifests` plugin in `vite.config.ts` emits one per registry
  project from `src/lib/projectManifest.ts` (start_url `/dashboard/#/<id>`,
  scope the whole app, the project tile and name, its own `id` so Chrome
  installs it as a separate app). They are precached (~0.4 KB each). The main
  manifest is unchanged, so the existing Dashboard install is unaffected. In
  `vite` dev there is no manifest link, so nothing is swapped.
  iOS reads all of these only when "Add to Home Screen" is tapped; whether it
  takes icon/name/start page from the tags or from the manifest, both say the
  same project. Known limits: (1) a Home Screen web app on iOS gets its own
  storage, separate from Safari and probably from the Dashboard icon, so a
  project icon may start with empty local data (synced projects fill after
  signing in there; local-only data stays per icon); (2) the project icon
  always opens its start page (the last-route resume only applies to a launch
  without a route); (3) Android/Chrome want a 192/512 icon for a nice install,
  the tiles are 180 px. Test on iPhone and iPad Safari: open a project page,
  Share, Add to Home Screen, check the icon and the proposed name, add it, then
  launch it and check it opens that project, not the Home. If Safari ignores
  it, delete `src/lib/homeScreenMeta.ts`, `src/lib/projectManifest.ts` (+ their
  tests), the `useHomeScreenMeta` call in
  `Layout.tsx` and the `projectManifests()` plugin; `public/icons/projects/`
  can stay (the Home grid and manifest shortcuts may use it).

## Solo apps (SH2)

One project alone at `/dashboard/app/only/<id>/`, to send to other people. A second html entry
(`app/only/<id>/index.html` → `src/solo/main.tsx`) with only that project's routes: no menu, search, sign-in or
sync, any other route goes back to its first page. `SOLO_IDS` in `src/lib/soloProject.ts` lists them; the `soloApps()`
plugin in `vite.config.ts` emits `app.webmanifest` (scope = the solo folder) and links it. The service worker is the
dashboard's own, so updates and offline work the same (`UpdateToast`, which also asks for a new version when the app
comes back on screen, at most hourly). Inside a project, `SOLO_PAGE` (`src/lib/soloPage.ts`) leaves out what would lead
out or is the owner's: the ☁️, the back link of a tool, in Events the Things button, the seed and the hand-picked events
under Salvati, in Giochi the money from Soldi, in Cucina everything but foods and techniques (`SOLO_PART` says so to who gets the link). It limits what is shown, it is not access control: RLS is.

A link to another project asks `reachable(id)` (`soloPage.ts`) first: in Giochi, Spirit Island has its section only where its project
is in the link too, else it is a title like the others; and Spirit Island without Giochi is the calculator alone.

Several projects in one link: `app/only/?p=esercizi,zine` (`soloIdsFrom()`, unknown ids dropped) opens on a list of just
those (`src/solo/SoloList.tsx`); picked on the Sharing page. That page has no manifest and no install tip, because a
manifest has one fixed start address and would lose the list; that "Add to Home Screen" on an iPhone then keeps the whole
address is **not proven**. Workbox ignores `p` (`ignoreURLParametersMatching`), so it opens offline. The list is in the
address and anyone can change it: public projects only.

Which links a project can be shared with is decided in one place, `projectLinks()` in `src/lib/projectLinks.ts`: solo
(in `SOLO_IDS`), in the dashboard (public projects and tools without a solo app yet), invite (`isInvitable`). The Sharing page lists them per
project with what the person will see; a Strumenti row hands out the first one without an invite. A new solo project
gets its link in both for free.

## Which doc for which job

| If you are... | Read |
|---|---|
| Starting any session | `CLAUDE.md`, then `npm run roadmap` |
| Adding a project | `docs/NEW_PROJECT.md` (or `npm run new-project`) |
| Touching events (adapters, tags, spot) | `docs/EVENTS.md`; coverage notes in `docs/EVENTS_CENSUS.md` |
| Touching CI / deploy | `docs/CI.md` |
| Touching Life | `docs/HANDOFF-life.md` |
| Writing or changing a file the dashboard imports (money, screen time, sessions) | `docs/DATA_FORMATS.md` |
| Changing a sync command, link or table used by /oggi, /settimana, /month, /meal-reconcile, /pantry-reconcile | `docs/LIFE_COMMANDS.md` |
| Going offline / back online | `docs/OFFLINE.md` |
| Delegating work | `WORKFLOW.md` |
| Looking for how something old was decided | `docs/ROADMAP_ARCHIVE.md` |
