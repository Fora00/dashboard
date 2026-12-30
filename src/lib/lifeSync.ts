import { createCloudSync } from './cloudSync'
import {
  autoDaysTable,
  dayFocusTable,
  engineWeeksTable,
  enginesTable,
  entriesTable,
  screenDaysTable,
  weeksTable,
} from './lifeSync.tables'
import { deliverWeeks } from './lifeSync.weekDelivery'

// Local-first sync for the Life project (owner-only), built on the generic
// engine in cloudSync.ts. Copied from src/lib/linksSync.ts — see
// docs/NEW_PROJECT.md. Spec: docs/HANDOFF-life.md.
//
// Two tables so concurrent logging never collides:
//   life_weeks    one row per week, replaced wholesale on import (plan only). Sent by
//                 deliverWeeks, not by the engine's blind push: a quick week never
//                 replaces an imported plan (RV10).
//   life_day_focus  "Focus di oggi": up to 3 free-text lines per day, id
//                 `${day}:${slot}` (slot 0-2, so a day never exceeds 3), edited
//                 in place, deleted for real. Not part of the week plan/export.
//   life_engines  Life Engines (Life → Month): one row per month and engine, id
//                 `${YYYY-MM}:${engine}`, edited in place, never deleted.
//   life_engine_weeks  engine history (EA1b): one row per week, id = the week's
//                 Monday, counts only, upserted by the import hub, never deleted.
//   life_screen_days  measured screen time: one row per day, id = the day,
//                 upserted by the import hub (sync:screen:link), never deleted.
//   life_auto_days  per-day counts for the automatic habits (HB-AUTO2: Notion
//                 sessions, chats reached): one row per day, merged per key,
//                 upserted by the import hub (sync:auto:link), never deleted.
//   life_entries  one row per logged thing. Tracker and playbook +1s are append-only rows
//                 with random ids; focus-done / Sunday answer / task-sent /
//                 check-in done+note use
//                 a deterministic id `${week}:${kind}:${ref}` and are flipped
//                 in place (never deleted), so two devices toggling the same
//                 thing converge by last-writer-wins on updatedAt.
//
// Remote access is is_owner() only (see the migration). On a guest's device
// every push is rejected with 42501 and dead-lettered by the engine, which
// keeps the local row; pull() and realtime simply see no rows.
//
// This file is the engine wiring and the one public entry point (import from
// here, not from the parts). The code lives in:
//   lifeSync.tables.ts    row types and the five TableSync configs
//   lifeSync.weeks.ts     life_weeks writers (import, quick week, weekly focus)
//   lifeSync.weekMerge.ts    quick week + imported plan = one plan (pure)
//   lifeSync.weekDelivery.ts life_weeks to the server: read, merge, write if unchanged
//   lifeSync.entries.ts   life_entries writers (chores, trackers, playbook,
//                         focus done, Sunday, whys, check-ins, tasks sent)
//   lifeSync.lists.ts     life_entries free lists (habit ideas, upgrades)
//   lifeSync.dayFocus.ts  life_day_focus writers ("Focus di oggi")
//   lifeSync.engines.ts   life_engines + life_engine_weeks writers
//   lifeSync.screen.ts    life_screen_days writer (the import)
//   lifeSync.auto.ts      life_auto_days writer (the import)
// The parts import `sync` back from here (a deliberate cycle, used only inside
// function bodies). The engine stays in this file: engines.test.ts finds every
// engine through its *Sync.ts wrapper.

const engine = createCloudSync({
  projectId: 'life',
  tables: [weeksTable, entriesTable, dayFocusTable, enginesTable, engineWeeksTable, screenDaysTable, autoDaysTable],
  beforeSync: () => deliverWeeks(),
})

// --- Local mutations (used by the UI; safe with or without sync) -----------

export * from './lifeSync.weeks'
export * from './lifeSync.entries'
export * from './lifeSync.lists'
export * from './lifeSync.dayFocus'
export * from './lifeSync.engines'
export * from './lifeSync.screen'
export * from './lifeSync.auto'

/** Exported for its tests (row mapping). */
export { autoDaysTable, engineWeeksTable, screenDaysTable }

// --- Sync engine ------------------------------------------------------------

/** The sync engine instance — pass to <SyncCard sync={sync} /> for status UI. */
export const sync = engine
