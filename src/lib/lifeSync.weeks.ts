import { db, type LifePlan, type LifeWeek } from './db'
import { LIFE_CAPS, addDays, validatePlan } from '../projects/life/model'
import { sync as engine } from './lifeSync'

// Life sync: writes to life_weeks (the week plan). Re-exported by lifeSync.ts.
// The engine is created in lifeSync.ts (the project's one *Sync.ts wrapper);
// this import is circular on purpose and only used inside function bodies,
// never at module load, so either module may be loaded first.

/**
 * Save an imported week: replaces the week's plan entirely and never touches
 * the week's life_entries (entries whose ref left the plan are kept).
 * Re-validates, so nothing invalid is ever written; throws with the errors
 * otherwise.
 */
export async function importWeek(plan: LifePlan): Promise<LifeWeek> {
  const result = validatePlan(plan)
  if (!result.ok) throw new Error(result.errors.join('\n'))
  const now = Date.now()
  const week: LifeWeek = {
    id: result.plan.week,
    week: result.plan.week,
    plan: result.plan,
    importedAt: now,
    updatedAt: now,
  }
  await engine.upsert('life_weeks', week)
  return week
}

/**
 * "Start the week" from the phone: a minimal plan for `week` (no Mac, no
 * /settimana). Keeps the previous week's rules and Sunday questions (their
 * tracker links dropped); no focus, tasks, trackers or check-ins. Does nothing
 * when the week already has a plan.
 */
export async function startQuickWeek(week: string): Promise<boolean> {
  if (await db.lifeWeeks.get(week)) return false
  const prev = await db.lifeWeeks.get(addDays(week, -7))
  const plan = prev?.plan
  await importWeek({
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
  } as LifePlan)
  return true
}

/**
 * Cancel a focus item: drops it from the week's plan. Its done-entry (if any)
 * is kept, like entries whose ref left the plan on import.
 */
export async function removeFocus(week: string, focusId: string): Promise<void> {
  const row = await db.lifeWeeks.get(week)
  if (!row) return
  await engine.upsert('life_weeks', {
    ...row,
    plan: {
      ...row.plan,
      focus: row.plan.focus.filter((f) => f.id !== focusId),
    },
    updatedAt: Date.now(),
  })
}

/** Add a weekly-focus line from the app (max LIFE_CAPS.focus). Returns false if full/blank/duplicate. */
export async function addFocus(week: string, titleIn: string): Promise<boolean> {
  const row = await db.lifeWeeks.get(week)
  const title = titleIn.trim().slice(0, LIFE_CAPS.focusTitle)
  if (!row || title.length === 0) return false
  if (row.plan.focus.length >= LIFE_CAPS.focus || row.plan.focus.some((f) => f.title === title)) return false
  await engine.upsert('life_weeks', {
    ...row,
    plan: {
      ...row.plan,
      focus: [...row.plan.focus, { id: crypto.randomUUID().slice(0, 8), title }],
    },
    updatedAt: Date.now(),
  })
  return true
}
