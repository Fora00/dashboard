---
description: Round-trip the Life week between ~/life and the dashboard (export in, new week out)
---

Weekly sync between the owner's private `~/life` notes and the dashboard's
Life project. Canonical copy of this command: it lives in the dashboard repo
so the formats below change together with `src/projects/life/model.ts`.
`~/life/.claude/commands/settimana.md` only points here.

**Close first, then ask (28/12/2026, his ask).** This command closes the past week (step 1), then **stops**. Nothing about the new week (step 2) is proposed, drafted or written before that. When the closing is saved, say so in one line and ask only: "Apriamo la settimana nuova?" Wait for the answer: a yes to the review is not a yes to the plan. If he says no or later, end there, with nothing opened. Run again when the closing is already saved, it skips straight to this question.

**Opening the plan later: `/settimana new` (28/12/2026, his ask).**
- **At the end of the closing, just before the question,** add one to-do to Things: `~/life/_sync/things-add.sh "▶️ /settimana new: settimana W01 (04/01)" anytime "Chiusura fatta. In Claude Code (cartella life): /settimana new 2027-W01" "" "" revisioni` (the real period in place of the example; skip it if an open one with the same title exists). It stays there if he says no, later, or doesn't answer.
- **`/settimana new [period]`** skips the closing and goes straight to step 2: the command itself is the yes, so don't ask the question again. The period is the one to **open** (`2027-W01`); without it, the one after the last closed. First check that the closing before it is saved: if not, say so and offer to close first. If that plan already exists, show it and ask before changing it. Read the saved Review and data, never redo them.
- **When the new plan is saved** (right after the question or with `new`), tick the to-do: `~/life/_sync/things-edit.sh "<exact title>" done`.

**Privacy:** this file is in a public repo. Never write personal content
here, in the repo, or in any file outside `~/life`. `~/life` never leaves
the Mac: no git remotes, no uploads, no cloud sessions. Read `~/life` only
as far as this command needs.

Paths: dashboard = `~/Dev/personal/dashboard`, notes = `~/life`.

## 1. Bring the past week in (dashboard → ~/life)

1. The owner has tapped "Export week" in the dashboard, so the export is on
   the clipboard. Read it with `pbpaste`. If it isn't a Life export (it
   carries a `<details>` block with `{ "plan", "entries" }` JSON), ask the
   owner to export first. If they say there's nothing to bring in, skip to 2.
   **Notes (OF7):** the export's `## Notes for /settimana` lists what he jotted during the week
   for Sunday: go through them in this run (each one either answered, planned or moved on); tick
   nothing yourself, he ticks them in the app.
   **Offline catch-up (OF4):** when the clipboard holds no Life export, look in
   `~/life/_sync/inbox/offline/` (week exports AirDropped while offline, filed
   there from `~/Downloads` by `~/life/_sync/dashboard-data.py`). Read the
   **oldest** `*_export.md` first, say which file, use it as the export, and
   when the run is done move it where `~/life` keeps saved exports
   (`~/life/_sync/dashboard/YYYY/`, same name). Several missed weeks: one
   `/settimana` pass per week, oldest first; only the newest gets a new plan.
   The export also carries the week's **food** when the Meal Diary has entries
   for it: a `## Food` section (average over the full days: finished, calories on every entry, per-day totals, what was
   eaten) and a `meals` array in the JSON. Values marked `≈` are estimates. If
   many entries have no values, suggest running `/meal-reconcile` first and
   exporting again. Bring food into `~/life` the way `~/life`'s own
   instructions say (usually a summary: averages and notable days, not every
   entry); it is the owner's data and stays on the Mac.
   It may also carry a `## Saved events next week` section (and a
   `savedEvents` array in the JSON): the events the owner saved or
   marked "Ci vado" (`[going]`: already decided, not a proposal) in the
   dashboard's Events page for the coming week, plus their favourite
   categories. `[CANCELLED]` / `[no longer listed, check]`: tell the owner. Use it in step 2.1 below.
   It may also carry a `## Engines` section (the week's own measured shares, "not
   measured" when its history row is missing, and the plan's lens); compare it with
   what actually happened.
   It may also carry a `## Playbook` section (and `kind: "playbook"` entries in
   the JSON): the practice chosen for the week (section, practice, plan), how
   many times it was used, on which days, and the short notes the owner left.
   Bring it into `~/life` the way `~/life`'s own instructions say (e.g. record
   the result under that practice's section) and use it when choosing the next
   practice in step 2.1: keep, change or retire it.
  It may carry a `## Learning` section: per course the overall progress and
  what was studied this week (quiz, cards, practice, active days) and the next
  module. Use it in the Sunday analysis like the other areas.
  It may carry a `## Upgrade list` section (and an `upgrades` array in the
  JSON): the owner's list of small annoyances to fix, open items by size
  (quick, bigger) with the week each was added, plus what was done and
  dropped this week. Bring it into `~/life` the way `~/life`'s own
  instructions say (e.g. record the fixes in the playbook section's "Tried"
  line), and in step 2.1 suggest the next 1-2 quick items for the weekly slot.
  It is a list that lives across weeks, not tasks: never send it to Things.
  There is no `## Trackers` section any more (trackers retired 2026-12-01,
  the Habits page replaced them): habits come only from
  `## Habits (live, from the Habits page)`. Exports saved before then may
  still have one; read it as history only.
2. Check what happened in Things to the week's tasks (read-only, Mac only):
   `pbpaste | npm run --silent --prefix ~/Dev/personal/dashboard sync:week:status`.
   It matches by each send's timestamp, so renamed to-dos are still found.
   It prints completed / open / canceled / deleted per task, duplicates from
   a resend, and anything it couldn't match. Only its printed report
   matters; don't query Things more broadly. Carry open tasks into the new
   week's proposal if the owner wants them.
3. Update the files in `~/life` following **`~/life`'s own instructions**
   (its CLAUDE.md or equivalent). This command doesn't define which files
   change or how. Show the owner a short summary of what you changed.

4. **Refresh the engine history, every week** (it is the only source of the engine bars, one row
   per week): `cd ~/Dev/personal/dashboard && npm run --silent sync -- --only engines` measures
   every past week again, the one just closed included, and opens the import page; the owner taps
   Importa. Do it here, not in step 2, so it happens even when no new week is opened.
5. **Stop and ask** whether to open the new week (see the top).

## 2. Prepare the new week (~/life → dashboard), only after his yes

1. With the owner, decide the coming week from `~/life`. Write the plan as
   JSON per the schema in the dashboard's `docs/HANDOFF-life.md` (section
   2.1): `week` is the coming Monday. **Keep ids stable** across weeks for
   anything that continues (recurring questions): logged entries link by
   id, so a renamed label with the same id keeps its history.
   **No `trackers`** (retired 2026-12-01): habits live on the dashboard's
   Habits page, never in the plan. The dashboard still accepts an old plan
   that carries them, but ignores them (and any question's `"tracker"`
   link) and says so in the import preview.
   Read the export's `## Saved events next week` section too and propose
   where those events fit in the coming plan (day, time, what they displace),
   and which favourite categories are worth a slot. They are the owner's
   choices, so propose and let them confirm; never add them silently.
   **Playbook of the week:** also propose ONE practice from the owner's
   playbook for the coming week (from `~/life`, following its own
   instructions): which section, which line, and a one-sentence plan of when
   or how it will be used. The owner confirms or swaps it. Put it in the
   plan as `"playbook": { "section", "practice", "plan" }` (`plan` optional;
   see `docs/HANDOFF-life.md` section 2.1). Omit the field if they want no
   practice this week.

   **Engine lens (optional):** `~/life/_sync/engine-attention.py --json` says where the
   past weeks' Life work went, per Life Engine: read it to choose the coming week's lens, but
   put **only the lens** in the plan, never those shares (they measure the weeks before; the
   coming week gets its own from the history, step 1.4): `"engines": { "attention": {},
   "lens": "<engine key>" | null, "lensNote": "<one line>" }`. `lens` is one of the 7 engine
   keys (`physical-health`, `emotions`, `mind`, `relationships`, `career`, `money`,
   `environment`) or null; `lensNote` is at most 300 characters, one line. Never copy text from
   `~/life` besides the short lens note. Omit the field without a lens. The dashboard shows
   the lens on the week page and the Timeline, and echoes it in the export as `## Engines`
   (the week's measured shares, then `Lens: <key> — <note>`).
   **Shopping (optional):** offer `/pantry-reconcile 7`; its shopping list (finished,
   running out) helps plan the week. Only if the owner wants it, never in the plan JSON.
2. Tags on tasks must already exist in Things, or Things drops them
   silently. If unsure, list them (read-only):
   `osascript -e 'tell application "Things3" to get name of tags'`.
3. Write the JSON to a temp file (never inside either repo). If tasks have
   an area/project, link them to Things (read-only lookup):
   `npm run --silent sync:week:things -- <file> > <file2>` (in the dashboard folder).
   It sets each task's `listId` and the exact Things name, matching loosely
   ("casa" → "🏡Casa"). On "no match"/"ambiguous" (exit 1), ask the owner
   and fix the name; never guess. The id keeps working if the area is
   renamed in Things later.
   Then validate it with the app's own validator:
   `cd ~/Dev/personal/dashboard && npm run --silent sync:week:link -- <file2>` (or `<file>` if nothing to link).
   It prints the import link, or one error per line: fix and rerun. Once
   valid, queue it: the same command with `--queue` (prints one line, no
   content).
4. Delete the temp files, then `npm run sync:open`: ONE Chrome tab with the
   import page (`#/import`) holding the week and anything else queued (e.g.
   Soldi from GreenBooks). The owner reviews each section and taps Importa.
   Sync carries it to the phone. Never open the link on iOS (Safari's storage is separate from the
   installed PWA).
   Open it in a browser that does not sync history/tabs (not Chrome/Safari
   signed in to a sync account), or skip the link: copy the plan JSON and paste
   it in the Import screen. Why: Life data never leaves the Mac except via
   owner-only Supabase, and a synced history entry would leak it.
5. Remind the owner, if the plan has tasks: "Send to Things" from the Life
   page.
