import { db, type LifeDayFocus } from './db'
import { planDayFocusLines } from '../projects/life/dayFocusPlan'
import { LIFE_CAPS, dayFocusId, dayKey, type DayFocusPlan } from '../projects/life/model'
import { planTicks, type Tick, type TicksStored } from '../projects/life/model/ticks'
import { sync as engine } from './lifeSync'

// Life sync: writes to life_day_focus. Re-exported by lifeSync.ts.
// The engine is created in lifeSync.ts (the project's one *Sync.ts wrapper);
// this import is circular on purpose and only used inside function bodies,
// never at module load, so either module may be loaded first.

// --- Today's focus ("Focus di oggi") ----------------------------------------

/**
 * Add lines to a day WITHOUT touching the ones already there: each goes into
 * the lowest free slot (focus 0-2, 3-8 for "!"-prefixed urgent lines, 9-14 for
 * "~"-prefixed overdue lines).
 * Blank titles and titles the day already has are skipped; titles are trimmed
 * and capped. Returns how many were added (the rest did not fit).
 */
export async function addDayFocus(day: string, titles: string[]): Promise<number> {
  const rows = await db.lifeDayFocus.where('day').equals(day).toArray()
  const now = Date.now()
  const added: LifeDayFocus[] = planDayFocusLines(rows, titles).flatMap((l) =>
    l.status === 'add'
      ? [
          {
            id: dayFocusId(day, l.slot),
            day,
            slot: l.slot,
            title: l.title,
            done: false,
            createdAt: now,
            updatedAt: now,
          },
        ]
      : [],
  )
  if (added.length > 0) await engine.upsertMany('life_day_focus', added)
  return added.length
}

/**
 * Save an "Oggi" link (/life/oggi and the import hub): its lines are APPENDED to
 * the day (addDayFocus).
 */
export async function applyDayFocusImport(plan: DayFocusPlan): Promise<void> {
  await addDayFocus(plan.day, plan.lines)
}

/**
 * Close the lines and the week's ⭐ closed in Things (import hub, kind `ticks`): only those still
 * open with the same title (planTicks). Returns how many were written.
 */
export async function applyTicksImport(ticks: readonly Tick[]): Promise<number> {
  const { upserts, stars } = planTicks(ticks, await loadTicksStored(), Date.now(), dayKey(new Date()))
  if (upserts.length > 0) await engine.upsertMany('life_day_focus', upserts)
  if (stars.length > 0)
    await engine.upsertMany(
      'life_entries',
      stars.map((s) => s.entry),
    )
  return upserts.length + stars.length
}

/** What planTicks compares with (also read by the import hub's preview). */
export async function loadTicksStored(): Promise<TicksStored> {
  const [lines, weeks, entries] = await Promise.all([
    db.lifeDayFocus.toArray(),
    db.lifeWeeks.toArray(),
    db.lifeEntries.filter((e) => e.kind === 'focus').toArray(),
  ])
  return { lines, weeks, entries }
}

/** Tick / untick a day-focus line. Returns the new state (null if it is gone). */
export async function toggleDayFocus(id: string): Promise<boolean | null> {
  const row = await db.lifeDayFocus.get(id)
  if (!row) return null
  await engine.upsert('life_day_focus', {
    ...row,
    done: !row.done,
    updatedAt: Date.now(),
  })
  return !row.done
}

/** Cancel / restore a day-focus line (Things-style). Cancelling clears done. */
export async function toggleDayFocusCancelled(id: string): Promise<void> {
  const row = await db.lifeDayFocus.get(id)
  if (!row) return
  const { cancelled: _was, ...rest } = row
  await engine.upsert('life_day_focus', {
    ...rest,
    ...(row.cancelled ? {} : { cancelled: true, done: false }),
    updatedAt: Date.now(),
  })
}

/** Rename a day-focus line. An empty title is ignored (use removeDayFocus). */
export async function editDayFocus(id: string, title: string): Promise<void> {
  const row = await db.lifeDayFocus.get(id)
  const next = title.trim().slice(0, LIFE_CAPS.dayFocusTitle)
  if (!row || !next || next === row.title) return
  await engine.upsert('life_day_focus', {
    ...row,
    title: next,
    updatedAt: Date.now(),
  })
}

/** Delete a day-focus line (its slot becomes free). */
export async function removeDayFocus(id: string): Promise<void> {
  await engine.remove('life_day_focus', id)
}
