import { db, type LifePlan, type LifeWeek } from './db'
import { LIFE_CAPS, validatePlan } from '../projects/life/model'
import { sync as engine } from './lifeSync'
import { moveTicks } from './lifeSync.weekDelivery'
import { appendQuick, isQuickWeek, type MergedPlan } from './lifeSync.weekMerge'

// Life sync: writes to life_weeks (the week plan). Re-exported by lifeSync.ts.
// The engine is created in lifeSync.ts (the project's one *Sync.ts wrapper);
// this import is circular on purpose and only used inside function bodies,
// never at module load, so either module may be loaded first.

/** Every write of a week: marked pending, so it is sent only after a look at the server's copy (deliverWeeks). */
async function saveWeek(week: LifeWeek): Promise<void> {
  await engine.upsert('life_weeks', { ...week, pending: true })
}

/** The engine skips a pending week written while a flush runs: a whole cycle picks it up. */
function deliverSoon(): void {
  void engine.syncNow().catch((err: unknown) => console.warn('life: week not sent yet', err))
}

/** The plan an import really saves over `stored`: a quick week's own lines are appended, any other plan is replaced. */
export function planOverStored(plan: LifePlan, stored: LifeWeek | null | undefined): MergedPlan {
  return stored && isQuickWeek(stored) ? appendQuick(plan, stored.plan) : { plan, movedFocus: [] }
}

/** Later than the row it replaces, even when that one was stamped by a clock running ahead. */
const stampAfter = (row: LifeWeek) => Math.max(Date.now(), row.updatedAt + 1)

/**
 * Save an imported week: replaces the week's plan entirely (over a quick week,
 * keeping the lines typed there) and never touches
 * the week's life_entries (entries whose ref left the plan are kept).
 * Re-validates, so nothing invalid is ever written; throws with the errors
 * otherwise.
 */
export async function importWeek(plan: LifePlan): Promise<LifeWeek> {
  const result = validatePlan(plan)
  if (!result.ok) throw new Error(result.errors.join('\n'))
  const id = result.plan.week
  const week = await db.transaction('rw', db.lifeWeeks, db.lifeEntries, db.outbox, async () => {
    const stored = await db.lifeWeeks.get(id)
    const { plan: merged, movedFocus } = planOverStored(result.plan, stored)
    const now = stored ? stampAfter(stored) : Date.now()
    const row: LifeWeek = { id, week: id, plan: merged, importedAt: now, updatedAt: now }
    await saveWeek(row)
    await moveTicks(id, movedFocus, await db.lifeEntries.where('week').equals(id).toArray())
    return row
  })
  deliverSoon()
  return week
}

/**
 * Save a week made or edited by hand (LifeEditor). One made from scratch is
 * marked like a quick week, and a quick week stays one: an imported plan this
 * device does not know of still wins over it.
 */
export async function editWeek(plan: LifePlan): Promise<void> {
  const stored = await db.lifeWeeks.get(plan.week)
  if (stored && !isQuickWeek(stored)) {
    await importWeek(plan)
    return
  }
  const result = validatePlan(plan)
  if (!result.ok) throw new Error(result.errors.join('\n'))
  const now = Date.now()
  const row = stored ?? { id: result.plan.week, week: result.plan.week, importedAt: -now }
  await saveWeek({ ...row, plan: result.plan, updatedAt: stored ? stampAfter(stored) : now })
  deliverSoon()
}

/** The latest week before `week` that has a plan, however long ago. */
export async function lastWeekBefore(week: string): Promise<LifeWeek | undefined> {
  return db.lifeWeeks.where('id').below(week).last()
}

/**
 * The plan a new week starts from: the latest earlier one with rules or Sunday
 * questions. One with neither is a week started after a gap, before RV11.
 */
export async function templateBefore(week: string): Promise<LifePlan | undefined> {
  const row = await db.lifeWeeks
    .where('id')
    .below(week)
    .reverse()
    .filter((w) => w.plan.rules.length > 0 || w.plan.sundayCheck.length > 0)
    .first()
  return row?.plan
}

/**
 * "Start the week" from the phone: a minimal plan for `week` (no Mac, no
 * /settimana). Keeps the rules, the Sunday questions (their tracker links
 * dropped) and the mini habit of the latest plan (templateBefore); no focus
 * (CarryFocus offers the unfinished ones), tasks, trackers or check-ins. Does nothing
 * when the week already has a plan. This device may not know of a plan imported
 * elsewhere: the week is marked as quick, so that plan wins when they meet, with
 * the lines typed here appended (lifeSync.weekMerge.ts).
 */
export async function startQuickWeek(week: string): Promise<boolean> {
  if (await db.lifeWeeks.get(week)) return false
  const plan = await templateBefore(week)
  const quick: LifePlan = {
    version: 1,
    week,
    focus: [],
    rules: plan?.rules ?? [],
    tasks: [],
    trackers: [],
    sundayCheck: (plan?.sundayCheck ?? []).map(({ id, label, type }) => ({
      id,
      label,
      type,
    })),
    checkins: [],
    ...(plan?.playbook ? { playbook: plan.playbook } : {}),
  }
  const now = Date.now()
  await saveWeek({ id: week, week, plan: quick, importedAt: -now, updatedAt: now })
  deliverSoon()
  return true
}

/**
 * Cancel a focus item: drops it from the week's plan. Its done-entry (if any)
 * is kept, like entries whose ref left the plan on import.
 */
export async function removeFocus(week: string, focusId: string): Promise<void> {
  const row = await db.lifeWeeks.get(week)
  if (!row) return
  await saveWeek({
    ...row,
    plan: {
      ...row.plan,
      focus: row.plan.focus.filter((f) => f.id !== focusId),
    },
    updatedAt: stampAfter(row),
  })
  deliverSoon()
}

/** Add a weekly-focus line from the app (max LIFE_CAPS.focus). Returns false if full/blank/duplicate. */
export async function addFocus(week: string, titleIn: string): Promise<boolean> {
  const row = await db.lifeWeeks.get(week)
  const title = titleIn.trim().slice(0, LIFE_CAPS.focusTitle)
  if (!row || title.length === 0) return false
  if (row.plan.focus.length >= LIFE_CAPS.focus || row.plan.focus.some((f) => f.title === title)) return false
  await saveWeek({
    ...row,
    plan: {
      ...row.plan,
      focus: [...row.plan.focus, { id: crypto.randomUUID().slice(0, 8), title }],
    },
    updatedAt: stampAfter(row),
  })
  deliverSoon()
  return true
}
