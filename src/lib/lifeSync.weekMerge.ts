import type { LifePlan, LifeWeek } from './db'

// Quick weeks and imported plans (RV10). Pure, no Dexie.
//
// "Inizia la settimana" makes a week on a device that may not know that a plan
// for the same week was already imported elsewhere. The two must never compete
// on updated_at: the imported plan always stays whole, and what was typed in
// the quick week (focus, tasks, check-ins) is appended to it.
//
// The mark is `importedAt`: a quick week was never imported, so it stores MINUS
// the time it was started. It reaches the server as is (imported_at is a plain
// bigint), so every device can tell a quick week, and one from another.

/** Was this week started in the app ("Inizia la settimana", or by hand in the editor) and never replaced by an imported plan? */
export function isQuickWeek(week: Pick<LifeWeek, 'importedAt'>): boolean {
  return week.importedAt < 0
}

/** Two copies of one plan (plain last-writer-wins), or two plans made apart (merge)? */
export function sameOrigin(a: LifeWeek, b: LifeWeek): boolean {
  return isQuickWeek(a) || isQuickWeek(b) ? a.importedAt === b.importedAt : true
}

export interface MergedPlan {
  plan: LifePlan
  /** Focus lines of the quick week that the plan already had under another id: their tick moves there. */
  movedFocus: { from: string; to: string }[]
}

const norm = (s: string) => s.trim().toLowerCase()

/**
 * `base` whole, plus the focus lines, tasks and check-ins only the `quick` week
 * has. Same id or same text = already there, so merging twice changes nothing.
 * Appended lines keep their id (ticks point to it) and may exceed the caps of
 * a plan: a line typed by hand is never dropped to fit.
 */
export function appendQuick(base: LifePlan, quick: LifePlan): MergedPlan {
  const movedFocus: MergedPlan['movedFocus'] = []
  const focus = [...base.focus]
  for (const line of quick.focus) {
    if (focus.some((f) => f.id === line.id)) continue
    const same = focus.find((f) => norm(f.title) === norm(line.title))
    if (same) movedFocus.push({ from: line.id, to: same.id })
    else focus.push(line)
  }
  const tasks = [...base.tasks]
  for (const t of quick.tasks) {
    if (!tasks.some((x) => x.id === t.id || norm(x.title) === norm(t.title))) tasks.push(t)
  }
  const checkins = [...base.checkins]
  for (const c of quick.checkins) {
    const there = checkins.some((x) => x.id === c.id || (x.date === c.date && norm(x.label) === norm(c.label)))
    if (!there) checkins.push(c)
  }
  return { plan: { ...base, focus, tasks, checkins }, movedFocus }
}

/** Two weeks made apart, as one: the imported plan is the base (`theirs` when both are quick). */
export function mergeWeeks(mine: LifeWeek, theirs: LifeWeek): { week: LifeWeek } & Pick<MergedPlan, 'movedFocus'> {
  const [base, quick] = isQuickWeek(theirs) && !isQuickWeek(mine) ? [mine, theirs] : [theirs, mine]
  const { plan, movedFocus } = appendQuick(base.plan, quick.plan)
  return { week: { ...base, plan }, movedFocus }
}
