import { db } from '../../lib/db'
import { addHabit, deleteHabit, setArchived, updateHabit } from '../../lib/habitSync'
import { planHabitsImport, type HabitsPlan } from './habitsPlan'

// Apply a habits import (EN4) on an explicit tap. Re-plans against the habits
// in Dexie right now (so a merge never starts from a stale preview), then runs
// the normal mutations, one habit at a time, so the outbox/sync carries them.
// Archives or deletes only a habit the plan names with an `action`, and deletes
// only one without check-offs (with any, it is archived). Never touches checks. Local-first: works signed out.
// Each change lands in the habit's history with source 'import' (habitVersions.ts).

export interface HabitsImportResult {
  created: number
  updated: number
  /** Archived or deleted. */
  removed: number
}

/** Apply the rows whose name key is in `selected` (all applicable rows when omitted). */
export async function applyHabitsImport(plan: HabitsPlan, selected?: ReadonlySet<string>): Promise<HabitsImportResult> {
  const rows = planHabitsImport(plan, await db.habits.toArray())
  const result: HabitsImportResult = { created: 0, updated: 0, removed: 0 }
  for (const row of rows) {
    if (selected && !selected.has(row.key)) continue
    if (row.kind === 'create') {
      await addHabit(row.name, row.emoji, row.details, { source: 'import' })
      result.created++
    } else if (row.kind === 'update') {
      await updateHabit(row.habit, row.name, row.emoji, row.details, {
        source: 'import',
        validFrom: plan.validFrom,
      })
      result.updated++
    } else if (row.kind === 'remove') {
      const checks = await db.habitChecks.where('habitId').equals(row.habit.id).count()
      if (row.action === 'delete' && checks === 0) await deleteHabit(row.habit)
      else await setArchived(row.habit, true, { source: 'import' })
      result.removed++
    }
  }
  return result
}
