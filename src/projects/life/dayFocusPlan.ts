import type { LifeChoreEntry, LifeChoreValue, LifeDayFocus } from '../../lib/db'
import {
  LIFE_CAPS,
  freeLateSlots,
  freeSlots,
  freeUrgentSlots,
  planChoreImport,
  splitLate,
  splitUrgent,
  type DayFocusPlan,
} from './model'

// What saving an "Oggi" link does, before it does it: shared by addDayFocus
// (lifeSync.ts, the write), the /life/oggi screen and the import hub (the
// preview). Saving APPENDS: a title already on that day is skipped, "!" goes
// to Urgenze (slots 3-8), "~" to In ritardo (slots 9-14), the rest to the 3
// focus slots; a line with no free slot left in its group is skipped. Pure.

export type FocusSection = 'focus' | 'urgent' | 'late'

export type FocusLinePlan =
  | { title: string; section: FocusSection; status: 'add'; slot: number }
  /** Already on the day (or twice in the link): skipped. */
  | { title: string; section: FocusSection; status: 'present' }
  /** No free slot left in its group: skipped. */
  | { title: string; section: FocusSection; status: 'full' }

/** Each link line against the day's rows, in link order; empty titles are left out. */
export function planDayFocusLines(
  rows: readonly Pick<LifeDayFocus, 'slot' | 'title'>[],
  titles: readonly string[],
): FocusLinePlan[] {
  const seen = new Set(rows.map((r) => r.title))
  const taken = rows.map((r) => r.slot)
  const pools: Record<FocusSection, number[]> = {
    focus: freeSlots(taken),
    urgent: freeUrgentSlots(taken),
    late: freeLateSlots(taken),
  }
  const out: FocusLinePlan[] = []
  for (const raw of titles) {
    const { late, title: afterLate } = splitLate(raw)
    const { urgent, title: t } = splitUrgent(afterLate)
    const title = t.slice(0, LIFE_CAPS.dayFocusTitle)
    if (title.length === 0) continue
    const section: FocusSection = late ? 'late' : urgent ? 'urgent' : 'focus'
    if (seen.has(title)) {
      out.push({ title, section, status: 'present' })
      continue
    }
    const slot = pools[section].shift()
    if (slot === undefined) {
      out.push({ title, section, status: 'full' })
      continue
    }
    seen.add(title)
    out.push({ title, section, status: 'add', slot })
  }
  return out
}

/** The preview of an "Oggi" link: its lines against the day, plus the chores snapshot when present. */
export interface DayFocusImportPlan {
  day: string
  lines: FocusLinePlan[]
  /** Lines already on that day (kept: saving appends). */
  existing: number
  chores?: LifeChoreValue[]
  /** Chore rows saving would write (0 = the snapshot is already on the device). */
  choreWrites: number
}

export function planDayFocusImport(
  plan: DayFocusPlan,
  dayRows: readonly Pick<LifeDayFocus, 'slot' | 'title'>[],
  choreEntries: readonly LifeChoreEntry[],
  week: string,
  today: string,
): DayFocusImportPlan {
  const chores = plan.chores
  const c = chores ? planChoreImport(choreEntries, chores, week, today, 0) : null
  return {
    day: plan.day,
    lines: planDayFocusLines(dayRows, plan.lines),
    existing: dayRows.length,
    ...(chores ? { chores } : {}),
    choreWrites: c ? c.upserts.length + c.deletes.length : 0,
  }
}

/** Rows saving would write; 0 = nothing new. */
export function dayFocusImportWrites(p: DayFocusImportPlan): number {
  return p.lines.filter((l) => l.status === 'add').length + p.choreWrites
}
