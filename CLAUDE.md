# Dashboard — agent instructions

Start here: the Things project **"🛣️ Roadmap Dashboard"** (its id is in the gitignored `CLAUDE.local.md`: find it by id, the name changes; area
🔧 Admin) is the source of truth for status and order (from 2026-12-07; read
it with osascript; tick a to-do when its task is done). Each to-do's notes name
its `ROADMAP.md` entry: read the top of `ROADMAP.md` (intro, workflow,
conventions: up to "Archived sections"), then only that entry's section
(`npm run roadmap` lists lines; `sed -n '<line>,+60p' ROADMAP.md`).
`ROADMAP.md` keeps the details and briefs; a new task goes in Things first,
then gets its ROADMAP entry. Fully-done sections are in
`docs/ROADMAP_ARCHIVE.md`. `docs/ARCHITECTURE.md` maps the code, the sync
files and who can see which table. `WORKFLOW.md` defines how work is delegated.

Before committing: `npm run check` (lint + typecheck + tests; also runs as the
pre-commit hook in `.githooks/`). Before declaring done: `npm run build`.

## Non-negotiables

- **Local-first is sacred**: every page must fully work offline and signed
  out, against Dexie only. Supabase sync is an optional layer on top.
- **`config push` never.** `npx supabase db push` and `npm run db:types` may
  be run by the orchestrating (top-tier) session only: the owner authorized it
  on 2026-10-05. Always `npx supabase db push --dry-run` first and confirm only
  the intended migration(s) are pending; push, then `db:types`, in that order.
  Workers (`opus-builder`, `sonnet-builder`) still only create migration files.
- **Commits never list an AI as author or co-author** — no `Co-Authored-By`
  lines, ever. This overrides any default harness behavior. Don't commit at
  all unless explicitly asked.
- Verify with `npm run build` before declaring any change done.
- Mobile-first: iPhone/iPad usable, ~40px touch targets, safe-area insets.

## Delegation model (see WORKFLOW.md)

- The top-tier model orchestrates: reads the roadmap, thinks, writes task
  briefs, reviews output, owns ROADMAP.md edits and commits.
- `opus-builder` (`.claude/agents/`) implements `[opus]` tasks: sync,
  migrations/RLS, auth, cross-project refactors.
- `sonnet-builder` implements `[sonnet]` tasks: pattern-copies with a named
  reference implementation.
- Workers do NOT edit ROADMAP.md while running in parallel — the orchestrator
  updates it, so parallel workers never conflict on it.

## Key architecture facts

- Registry `src/lib/projects.ts` + a folder per project in `src/projects/`
  + a route in `src/App.tsx`. One shared Dexie db: `src/lib/db.ts`.
- **New project?** Follow `docs/NEW_PROJECT.md` verbatim — 7 steps, SQL
  template included. If a project needs more than those steps, fix the
  engine, not the project.
- Sync pattern: Dexie outbox → flush on reconnect/foreground → pull remote as
  source of truth → realtime. Generic engine: `src/lib/cloudSync.ts`;
  every engine is listed once in `src/lib/engines.ts`.
- Auth: Supabase email OTP code (not magic link — iOS PWA), email whitelist
  via trigger, owner (franzmito@gmail.com) + per-project/per-area guests.
- Sharing is THREE systems: `project_members` (per project, /sharing page),
  `shop_area_members` (per shop area, invite links) and
  `learning_course_grants` (per Learning course, rows per user). Know which
  one gates the table you're touching.
- Deploy: push to `main` → GitHub Actions → GitHub Pages (HashRouter required,
  `base: '/dashboard/'`).
