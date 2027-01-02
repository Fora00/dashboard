# Personal Dashboard

Personal hub for small subprojects (see [Projects](#projects)), built as an
offline-first PWA and published on GitHub Pages.

Every page works offline and signed out, against a local IndexedDB (Dexie).
Supabase sync is an optional layer on top: sign in with an email code and
data syncs across devices.

**Status and next steps live in [ROADMAP.md](ROADMAP.md). Read it first.**

**Privacy:** this repo and the Pages site are public. No personal content goes
into the code, tests, fixtures, docs or the roadmap: use obviously fake data
("Habit A", "Tracker A", "Friend X"). Real data lives only in each device's
Dexie db and in the owner-only Supabase rows.

## Projects

Registry: `src/lib/projects.ts` (one entry per project, a folder in
`src/projects/<id>/`, a route in `src/App.tsx`). "Owner only" projects are
hidden from guests and signed-out visitors.

| Project | Route | What it is |
|---|---|---|
| Strumenti | `/strumenti` | Small tools that work offline, no account |
| Local Transfer | `/local-transfer` | Stash files on this device; share or sync when online |
| Zine | `/zine` | A5 photocopy zine editor: lay out, print or download the PDF |
| Viaggi | `/viaggi` | Trip guides to read while walking, offline; one's own plan from a file, kept on the device |
| Giochi da tavolo | `/giochi` | Board games: history and figures from one's own BG Stats export, kept on the device |
| Spirit Island | `/giochi/spirit-island` | Score calculator for the board game, by the rulebook, and its games |
| Habits | `/habits` | Habits with cycles, rest days, engines; checked by hand or by data (app limits, Soldi spending, meal diary) |
| Links | `/links` | Read-later links, shareable |
| Events | `/events` | Public events around Trentino, Bolzano and Verona, tagged by interest |
| Meal Diary | `/meal-diary` | What was eaten, day by day (owner only) |
| Life | `/life` | The week: focus, habits, Sunday check, round trip with a private notes folder (owner only) |
| Soldi | `/soldi` | Income, spending and savings by year, imported from CSV (owner only) |
| Learning | `/learning` | Courses engine (technical courses, languages); per-course grants for guests |
| Siti | `/siti` | Published sites and notes on them (owner only) |
| Settings | `/settings` | Storage, sync status, device data |
| Sharing | `/sharing` | Invite guests by email and pick their projects (owner only) |

## Run

```sh
npm install        # also installs the git pre-commit hook (npm run prepare)
npm run dev        # local dev server (Vite), signed out with demo data; dev:auth for real sync
npm run build      # type-check + production build
npm run check      # lint + format check + typecheck + tests (pre-commit runs this)
npm run test       # unit tests (Vitest)
npm run e2e        # end-to-end tests (Playwright, desktop + iPhone, against the production build)
npm run preview    # serve the production build locally
```

Run `npm run build` before declaring a change done.

## Supabase setup

Sync needs a hosted Supabase project. The browser reads two Vite variables,
`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, from a git-ignored
`.env.local`. Without them the app runs local-only.

- Architecture, sync files and who can see which table: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- **Sign-in** is an email OTP code (not a magic link, which breaks in the iOS
  PWA), limited to a whitelist of emails: the owner plus invited guests.
- **Sharing is two separate systems:** `project_members` (per project, the
  `/sharing` page and invite links) and `learning_course_grants` (per Learning
  course). Check which one gates the
  table you touch.
- Schema lives in `supabase/migrations/` (SQL only). **Order for a new
  migration:** `npx supabase db push --dry-run` (only the intended file
  pending), `npx supabase db push`, `npm run db:types`, and only then push
  `main`. Code that reads a column the server lacks breaks that project's sync.
- Never commit secrets: no keys, tokens or `.env*` files with real values.
  Only the anon key ships to the browser; row-level security does the rest.

## Events crawler

`npm run events:crawl` fetches public event sources (Trentino, Bolzano,
Verona) and writes `public/events.json`. A daily GitHub Actions job runs it
and deploys the result. Adapters, tags and the hand-curated `spot.json` are
documented in [docs/EVENTS.md](docs/EVENTS.md).

## Deploy

Pushing to `main` builds and deploys to GitHub Pages via
`.github/workflows/deploy.yml` (Pages source must be set to "GitHub Actions").
Workflows are described in [docs/CI.md](docs/CI.md).

## Claude Code commands

Owner workflows live in `.claude/commands/` (run them in Claude Code on the Mac). The first five only point to the
owner's private notes, where their text is; their code side is [docs/LIFE_COMMANDS.md](docs/LIFE_COMMANDS.md):

| Command | What it does |
|---|---|
| `/settimana` | Weekly round trip: dashboard export into the private notes, the next week's plan back as an import link |
| `/month` | Monthly check per habit and area, go up / stay / go down proposals |
| `/oggi` | Pick today's focus and show it on the dashboard |
| `/meal-reconcile` | Estimate calories and macros for meal-diary entries; values typed by hand are never touched |
| `/pantry-reconcile` | Update the Dispensa from the meal diary and from what was bought or finished, confirm before writing |
| `/add-spot-event`, `/add-recurring-activity` | Add hand-curated events to the crawler's sources |
| `/events-source-check` | Diagnose one failing or empty events source |

## Docs

| File | About |
|---|---|
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Code map, sync engines, table visibility |
| [docs/NEW_PROJECT.md](docs/NEW_PROJECT.md) | Add a project in 7 steps (SQL template included) |
| [docs/LIFE_COMMANDS.md](docs/LIFE_COMMANDS.md) | The code side of the daily commands: sync, links, queue, queries |
| [docs/DATA_FORMATS.md](docs/DATA_FORMATS.md) | The files the dashboard reads: columns, units, invented samples |
| [docs/HANDOFF-life.md](docs/HANDOFF-life.md) | Life: plan JSON schema, exports, the round trip with the private notes |
| [docs/COURSES.md](docs/COURSES.md) | Learning: code layout and how to write a course |
| [docs/EVENTS.md](docs/EVENTS.md), [docs/EVENTS_CENSUS.md](docs/EVENTS_CENSUS.md) | Events crawler, adapters, source research |
| [docs/CI.md](docs/CI.md) | GitHub Actions workflows |
| [docs/ROADMAP_ARCHIVE.md](docs/ROADMAP_ARCHIVE.md) | Fully-done roadmap sections |
| [WORKFLOW.md](WORKFLOW.md), [CLAUDE.md](CLAUDE.md) | How work is delegated between models; hard rules for agents |

## npm scripts

| Script | What it does |
|---|---|
| `npm run dev` | Start the Vite dev server: fully local and signed out, with demo data (no sync) |
| `npm run dev:auth` | Dev server with the real Supabase layer on, to test sign-in and sync |
| `npm run build` | Type-check (`tsc -b`) and build the production bundle |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run oxlint |
| `npm run format` | Format the code with oxfmt (writes files) |
| `npm run format:check` | Check formatting with oxfmt, without writing |
| `npm run test` | Run the unit tests once (Vitest) |
| `npm run e2e` | Run the Playwright end-to-end tests (desktop and iPhone) |
| `npm run check` | Lint, format check, typecheck and tests; the pre-commit gate |
| `npm run prepare` | Point git at `.githooks/` (runs on `npm install`) |
| `npm run roadmap` | List open ROADMAP.md tasks (`-- <word>` filters by section) |
| `npm run new-project -- <id>` | Scaffold a new project (`--synced`, `--name`, `--emoji`); see [docs/NEW_PROJECT.md](docs/NEW_PROJECT.md) |
| `npm run events:crawl` | Crawl event sources and write `public/events.json` |
| `npm run sync:week:link -- <week.json>` | Validate a Life week and print its import link |
| `npm run sync:habits-plan:link` | Validate the habits plan from the private notes and print its `#/habits/import` link |
| `npm run sync:oggi:link` | Print the `/oggi` link (today's focus) |
| `npm run sync:soldi:link -- [csv] [--since YYYY-MM]` | Validate `~/life/money/data/monthly-totals.csv` and print the Soldi import link(s) |
| `npm run sync:patrimonio:link` | Validate the account balances CSV and print the Soldi balances link |
| `npm run sync:budgets` | Write the budgets copied from `/soldi` (clipboard) into the private notes' CSV; prints only a count |
| `npm run sync:week:things -- <week.json>` | Resolve Life tasks to Things list ids (read-only, macOS) |
| `npm run sync:week:status` | Report what happened in Things to the tasks a Life week sent (read-only, macOS; reads an export on stdin) |
| `npm run sync:sites:link` | Print the Siti import link |
| `npm run learning:bias` | Check quiz answer bias in the Learning courses (right answer never the longest) |
| `npm run db:types` | Regenerate `src/lib/database.types.ts` from the hosted Supabase schema (owner, after a push) |
| `npm run backup:cloud` | Read-only snapshot of every hosted `public` table to `~/Backups/dashboard-cloud/YYYY-MM-DD/` (JSON per table, keeps 12); runs weekly via launchd on the owner's Mac |
