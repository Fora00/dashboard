# CMD1 — Commands review (analysis, 2026-12-14)

**Decided 2026-12-14: A, B (old names kept as aliases), C and D as
proposed, built the same day** (ROADMAP "⌨️ CMD1"). The analysis below is
as written before the change, so it uses the old names. Final naming, chosen
after (owner: simple names to remember): **everything that moves data starts
with `sync:`**: `sync:<step>`, `sync:<kind>:link` (where B says `link:<kind>`),
`sync:open`, `sync:close`, `sync:budgets`, `sync:week:things` /
`sync:week:status`. `npm run help` lists them.

"Runs" = Bash calls in Claude Code sessions (dashboard + Life projects,
2025-11 → 2026-12-14), counted as distinct days. The owner's own shell
history has almost none of these (`sync` 1, `life:auto-refresh` 2,
`sites:link` 1): **in practice Claude runs the commands**, so names must be
easy for Claude to pick and for the owner to read in a transcript.

## 1. Inventory

### Dev tooling (fine as is)

| Command | What | Runs |
| --- | --- | --- |
| `dev`, `dev:auth`, `preview`, `build`, `e2e` | Vite / Playwright | build 26 days |
| `lint`, `test`, `format`, `format:check`, `check` | oxlint, vitest, oxfmt; `check` = all + tsc (pre-commit hook) | check 26 days |
| `prepare` | sets `.githooks` (npm runs it) | — |
| `roadmap` | open ROADMAP tasks with line numbers | 15 days |
| `new-project` | scaffolds a subproject | 1 day |
| `db:types` | regenerates `database.types.ts` | 12 days |
| `learning:bias` | quiz answer-position bias check | 3 days |
| `events:crawl` | events crawler (also CI) | 2 days |
| `backup:cloud` | Supabase → JSON snapshot (weekly launchd agent) | launchd |

### Mac → dashboard: link makers (one per import kind)

All validate a file with the app's own parser and print an import link, or
`--queue` it for `import:open`. Several also take `--changed`, `--since`,
`--open`.

| Command | Source | Destination page | Flags | Runs |
| --- | --- | --- | --- | --- |
| `life:link` | week JSON (by /settimana) | Life import | `--queue` | 2 days, /settimana uses `npx tsx` |
| `life:oggi-link` | day + lines (by /oggi) | Life → Oggi | `--chores --queue` | 25 days |
| `life:habits-link` | habits plan | Habits import | `--queue` | 2 days |
| `life:habit-history-link` | reconstructed history | Import hub | `--queue` | 1 day |
| `life:engines-link` | engines-history.json | Import hub | `--queue` | 2 days |
| `life:money-link` | monthly-totals.csv | Soldi | `--since --changed --open/--queue` | via greenbooks-sync |
| `life:money-balances-link` | account-balances.csv | Soldi → Patrimonio | same | via greenbooks-sync |
| `life:money-tx-link` | transactions.csv | Soldi → transazioni | same | via greenbooks-sync |
| `life:screen-link` | screentime dashboard.json | Import hub | `--since --changed --open/--queue` | 2 days |
| `life:auto-link` | sessions + chats-reach files | Import hub | `--sessions --reach --since --changed --open/--queue` | 1 day |
| `sites:link` | GitHub via `gh` | Siti | `--open/--queue` | 3 days |
| *(no npm name)* `scripts/events-seed-link.ts` | interest seed | Events interests | — | 0 |

### Dashboard → Mac / Things

| Command | What | Runs |
| --- | --- | --- |
| `life:money-budgets` | clipboard budgets → `~/life/money/data/` | 2 days |
| `things:close` | Oggi lines ticked on the dashboard → complete in Things (asks first) | 1 day |
| `life:things-lists` | week JSON: resolve Things areas/projects (by /settimana, via `npx tsx`) | 1 day |
| `life:things-status` | Life export → what happened to sent tasks (by /settimana, via `npx tsx`) | 0 by npm name |

### Bundles

| Command | Steps | Runs |
| --- | --- | --- |
| `sync` | `pull` (pull.sh) → `soldi` (greenbooks-sync.sh → 3 money links) → `engines` (engines-history.py + engines-link) → `sites` → `things` (🚨/🎯/🐌 → Oggi, **inline code, no command of its own**) → `check` (things-check.py) → `import:open`. Only `--skip a,b` and `--no-open`. | 3 days |
| `life:auto-refresh` | screentime.py → notion-sessions.py export → chats-reach.py export → screen-link + auto-link `--changed --queue` → `import:open`. Only `--no-open`. | 1 day |
| `import:open` | opens one `#/import` tab with the queue, clears it | 12 days |

### Slash commands (`.claude/commands/`)

| Command | Calls |
| --- | --- |
| `/oggi` | greenbooks-sync.sh (`IMPORT_HOLD=1`), `life:oggi-link`, `import:open` |
| `/settimana` | `npx tsx scripts/life-things-status.ts`, `…/life-things-lists.ts`, `…/life-link.ts`, `import:open` |
| `/month` | pull.sh, chores-sync.py, greenbooks-sync.sh |
| `/meal-reconcile` | none (Supabase / clipboard) |
| `/add-spot-event`, `/add-recurring-activity`, `/events-source-check` | `events:crawl`, `check` |

Outside the repo: `~/life/_sync/greenbooks-sync.sh` calls the three
`life:money-*-link` by name; the `~/life` launcher has buttons for pull.sh,
greenbooks, screentime.py and things-check.py (the same scripts `sync` runs).

## 2. What is wrong

1. **Steps can't run alone.** "Just Soldi" is
   `npm run sync -- --skip pull,engines,sites,things,check`. `things` (Things
   → Oggi) has no command at all: its code lives inside `sync.ts`.
2. **Two bundles that don't know each other.** `sync` says "Mac → dashboard
   in one command" but leaves out screen time, Notion sessions and chats
   (those are in `life:auto-refresh`). Running both opens two import tabs
   unless one gets `--no-open`.
3. **`/oggi` misses the automatic habits.** `life:auto-refresh` says "the
   daily /oggi opens one page at the end", but `/oggi` never calls it; it
   only refreshes Soldi.
4. **Same step, several entry points.** GreenBooks runs from `sync`, `/oggi`,
   `/month`, the launcher and `pull.sh` (its line cut by `| head -1`). They all
   go through greenbooks-sync.sh, so they behave the same, but `pull` and
   `soldi` overlap inside `sync`.
5. **Names don't say what they do.** `life:` covers Life, Soldi, Habits,
   engines and Things alike; `-link` sometimes means "prints a link",
   sometimes "queues"; `life:money-budgets` goes the other way (dashboard →
   Mac) with the same prefix; `things:close` vs `life:things-status`.
6. **Two ways to run a script.** The slash commands use `npx -y tsx
   scripts/…`, `package.json` uses `node --disable-warning…`: the npm name
   isn't the thing that actually runs, so usage counts and renames miss it.
7. **No listing.** 35 scripts and nothing that says which ones a person
   runs; `events-seed-link.ts` isn't in `package.json` at all.

## 3. Proposal (to decide)

**A. One command per step, bundles as thin wrappers.** `sync.ts` becomes a
step registry with `--only a,b` next to `--skip`, and gains the automatic
steps: `pull, soldi, engines, sites, things, check, screen, auto`. Per-step
npm names call it with `--only`:

| New | Same as |
| --- | --- |
| `sync` | all steps (now also screen + auto) → import page |
| `sync:pull` `sync:soldi` `sync:engines` `sync:sites` `sync:things` `sync:check` | `sync --only <step>` |
| `sync:screen` `sync:auto` | screentime / sessions + chats, then their links |
| `sync:habits` | screen + auto (today's `life:auto-refresh`) |

Each opens the import page at the end like `sync` (`--no-open` to only
queue), so "run one step" and "run everything" look the same.

**B. Consistent names by direction.** Link makers become `link:<kind>`
(what they import), the other direction `out:<what>`, Things helpers
`things:<verb>`:

| Today | New |
| --- | --- |
| `life:link` | `link:week` |
| `life:oggi-link` | `link:oggi` |
| `life:habits-link` / `life:habit-history-link` | `link:habits` / `link:habit-history` |
| `life:engines-link` | `link:engines` |
| `life:money-link` / `-balances-link` / `-tx-link` | `link:soldi` / `link:patrimonio` / `link:transazioni` |
| `life:screen-link` / `life:auto-link` | `link:screen` / `link:auto` |
| `sites:link` | `link:sites` |
| *(none)* | `link:events-seed` |
| `import:open` | `import:open` (unchanged) |
| `life:money-budgets` | `out:budgets` |
| `life:things-lists` / `life:things-status` / `things:close` | `things:lists` / `things:status` / `things:close` |

**C. `npm run help`.** One table in `scripts/commands.ts` (name, group, one
line) printed grouped: Ogni giorno · Passi singoli · Link · Verso Mac/Things ·
Sviluppo. A test checks every `package.json` script is in it, so the list
can't drift.

**D. Slash commands call npm names**, not `npx tsx scripts/…` (the
`--silent` npm form), and `/oggi` runs `sync:habits --no-open` next to Soldi,
so its one import page carries everything.

**Migration.** Old names stay as aliases for a while (they're in
`~/life/_sync/greenbooks-sync.sh`, memories and past transcripts), then go.
Docs to update: `docs/ARCHITECTURE.md`, README, the script headers,
`.claude/commands/*`, greenbooks-sync.sh in `~/life`.

**Order of value per effort:** A (the actual "granular" ask; one file) →
D (fixes the /oggi gap) → C → B (pure renames, most churn).
