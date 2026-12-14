import { db } from '../../lib/db'
import { dayKey } from '../../lib/dates'
import { importHabitVersions } from '../../lib/habitSync'
import { historyWrites, planHistoryImport, type HistoryItem } from './habitHistoryImport'

// Apply a habit-history import (HB-AUTO B2) on an explicit tap: re-plans against the habits and versions in
// Dexie right now (never from a stale preview), then writes the new and changed rows through the sync
// engine. Only habit_versions rows: the habits and their checks are never touched. Local-first.

export async function applyHabitHistoryImport(rows: readonly HistoryItem[]): Promise<{ written: number }> {
  const [habits, versions] = await Promise.all([db.habits.toArray(), db.habitVersions.toArray()])
  const writes = historyWrites(planHistoryImport(rows, habits, versions, Date.now()))
  await importHabitVersions(writes)
  return { written: writes.length }
}

/** Today, for the parser's "not in the future" check. */
export const historyToday = () => dayKey(new Date())
