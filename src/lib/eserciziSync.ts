import { createCloudSync, type TableSync } from './cloudSync'
import { isDateKey } from './dates'
import {
  db,
  type WorkoutAdjust,
  type WorkoutEffort,
  type WorkoutEntry,
  type WorkoutGoal,
  type WorkoutKey,
  type WorkoutPlan,
  type WorkoutPlanItem,
  type WorkoutRun,
  type WorkoutSession,
  type WorkoutSet,
  type WorkoutUnit,
} from './db'
import { isLoad } from '../projects/esercizi/workout/load'

// Esercizi's own workouts (ES16): the plan (one row, 'plan') and the workouts done. OWNER ONLY in the cloud
// (is_owner(), 20261231150000_esercizi_workouts.sql); the page is public, so signed out, for a guest and in the solo
// app (lib/soloPage.ts) everything stays on the device. The workout being done now (eserciziRun) never syncs: its
// session is written once, at the end.

// Caps: MUST match supabase/migrations/20261231150000_esercizi_workouts.sql.
const MAX_TITLE = 120
const MAX_ENTRIES = 60
const MAX_SESSION_MINUTES = 1440
const PLAN_DAYS = [1, 6] as const
const PLAN_MINUTES = [5, 60] as const
const MAX_ID = 64
const MAX_SETS_STORED = 20

// --- Reading what comes from outside (the server's JSON, a backup file) -------

type Raw = Record<string, unknown>
const isObject = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v)
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const isId = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= MAX_ID
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '')
const oneOf = <T extends string>(list: readonly T[], v: unknown): T | null => list.find((x) => x === v) ?? null
const whole = (v: unknown, min: number, max: number): number | null =>
  typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? v : null
const ms = (v: unknown) => whole(typeof v === 'string' ? Number(v) : v, 1, Number.MAX_SAFE_INTEGER)

const GOALS: readonly WorkoutGoal[] = ['forza', 'arrampicata', 'mobilita']
const KEYS: readonly WorkoutKey[] = ['A', 'B']
const UNITS: readonly WorkoutUnit[] = ['reps', 'seconds', 'breaths']
const EFFORTS: readonly WorkoutEffort[] = ['easy', 'ok', 'hard']

const list = <T>(v: unknown, read: (raw: Raw) => T | null): T[] =>
  Array.isArray(v) ? v.flatMap((x) => (isObject(x) ? (read(x) ?? []) : [])) : []

const readPlanItem = (r: Raw): WorkoutPlanItem | null => {
  const sets = whole(r.sets, 1, MAX_SETS_STORED)
  return isId(r.id) && sets
    ? { id: r.id, name: text(r.name, MAX_TITLE) || r.id, sets, warmup: r.warmup === true }
    : null
}
const readAdjust = (r: unknown): WorkoutAdjust | null => {
  if (!isObject(r) || !isLoad(r.load)) return null
  const [amount, at] = [whole(r.amount, 1, 999), ms(r.at)]
  return amount && at ? { amount, load: r.load, at } : null
}
const readSet = (r: Raw): WorkoutSet | null => {
  const amount = whole(r.amount, 1, 999)
  return amount && isLoad(r.load) ? { amount, load: r.load } : null
}
const readEntry = (r: Raw): WorkoutEntry | null => {
  const unit = oneOf(UNITS, r.unit)
  const sets = list(r.sets, readSet).slice(0, MAX_SETS_STORED)
  if (!isId(r.id) || !unit || sets.length === 0) return null
  return {
    id: r.id,
    name: text(r.name, MAX_TITLE) || r.id,
    unit,
    per: text(r.per, 40),
    warmup: r.warmup === true,
    sets,
    effort: oneOf(EFFORTS, r.effort),
  }
}

/** A plan from unknown data; null when it is not one. */
export function readPlan(r: unknown): WorkoutPlan | null {
  if (!isObject(r)) return null
  const goal = oneOf(GOALS, r.goal)
  const days = whole(r.days, ...PLAN_DAYS)
  const minutes = whole(r.minutes, ...PLAN_MINUTES)
  const workouts = list(r.workouts, (w) => {
    const key = oneOf(KEYS, w.key)
    return key && { key, items: list(w.items, readPlanItem).slice(0, MAX_ENTRIES) }
  })
  const [createdAt, updatedAt] = [ms(r.createdAt), ms(r.updatedAt)]
  if (!goal || !days || !minutes || workouts.length === 0 || workouts.length > 2 || !createdAt || !updatedAt)
    return null
  const adjust = Object.fromEntries(
    Object.entries(isObject(r.adjust) ? r.adjust : {}).flatMap(([id, a]) => {
      const read = readAdjust(a)
      return isId(id) && read ? [[id, read] as const] : []
    }),
  )
  return { id: 'plan', goal, days, minutes, workouts, adjust, createdAt, updatedAt }
}

/** A workout done, from unknown data; null when it is not one. */
export function readSession(r: unknown): WorkoutSession | null {
  if (!isObject(r) || typeof r.id !== 'string' || !UUID.test(r.id) || !isDateKey(r.day)) return null
  const entries = list(r.entries, readEntry).slice(0, MAX_ENTRIES)
  const minutes = whole(r.minutes, 1, MAX_SESSION_MINUTES)
  const [startedAt, endedAt, updatedAt] = [ms(r.startedAt), ms(r.endedAt), ms(r.updatedAt)]
  if (entries.length === 0 || !minutes || !startedAt || !endedAt || !updatedAt || endedAt < startedAt) return null
  return {
    id: r.id,
    day: r.day,
    title: text(r.title, MAX_TITLE) || 'Allenamento',
    workout: oneOf(KEYS, r.workout),
    setId: isId(r.setId) ? r.setId : null,
    minutes,
    startedAt,
    endedAt,
    entries,
    updatedAt,
  }
}

/** A row the reader refuses is skipped and counted by the engine, never half-shown. */
function must<T>(row: T | null): T {
  if (!row) throw new Error('esercizi: malformed row')
  return row
}

// --- Tables -------------------------------------------------------------------

interface PlanRow {
  id: string
  goal: string
  days: number
  minutes: number
  workouts: WorkoutPlan['workouts']
  adjust: WorkoutPlan['adjust']
  created_at: number
  updated_at: number
}

const planTable: TableSync<WorkoutPlan, PlanRow> = {
  remote: 'esercizi_plan',
  // Keyed by the literal 'plan'; the engine wants a string key, so take the same table untyped.
  table: () => db.table<WorkoutPlan, string>('eserciziPlan'),
  columns: 'id, goal, days, minutes, workouts, adjust, created_at, updated_at',
  realtime: true,
  updatedAt: (p) => p.updatedAt,
  toRow: (p) => ({
    id: p.id,
    goal: p.goal,
    days: p.days,
    minutes: p.minutes,
    workouts: p.workouts,
    adjust: p.adjust,
    created_at: p.createdAt,
    updated_at: p.updatedAt,
  }),
  fromRow: (r) => must(readPlan({ ...r, createdAt: r.created_at, updatedAt: r.updated_at })),
}

interface SessionRow {
  id: string
  day: string
  title: string
  workout: string | null
  set_id: string | null
  minutes: number
  started_at: number
  ended_at: number
  entries: WorkoutEntry[]
  updated_at: number
}

const sessionsTable: TableSync<WorkoutSession, SessionRow> = {
  remote: 'esercizi_sessions',
  table: () => db.eserciziSessions,
  columns: 'id, day, title, workout, set_id, minutes, started_at, ended_at, entries, updated_at',
  realtime: true,
  updatedAt: (s) => s.updatedAt,
  toRow: (s) => ({
    id: s.id,
    day: s.day,
    title: s.title,
    workout: s.workout,
    set_id: s.setId,
    minutes: s.minutes,
    started_at: s.startedAt,
    ended_at: s.endedAt,
    entries: s.entries,
    updated_at: s.updatedAt,
  }),
  fromRow: (r) =>
    must(readSession({ ...r, setId: r.set_id, startedAt: r.started_at, endedAt: r.ended_at, updatedAt: r.updated_at })),
}

const engine = createCloudSync({ projectId: 'esercizi', tables: [planTable, sessionsTable] })

/** Esercizi's sync engine (listed in engines.ts). */
export const sync = engine

// --- The plan -------------------------------------------------------------------

/** A new plan in place of the old one; the workouts done stay. */
export async function savePlan(plan: Pick<WorkoutPlan, 'goal' | 'days' | 'minutes' | 'workouts'>): Promise<void> {
  const now = Date.now()
  await db.transaction('rw', db.eserciziPlan, db.outbox, async () => {
    const adjust = (await db.eserciziPlan.get('plan'))?.adjust ?? {}
    await engine.upsert('esercizi_plan', { ...plan, id: 'plan', adjust, createdAt: now, updatedAt: now })
  })
}

/** Edit the plan as stored right now, not the caller's copy. */
async function patchPlan(change: (p: WorkoutPlan) => Partial<WorkoutPlan>): Promise<void> {
  await db.transaction('rw', db.eserciziPlan, db.outbox, async () => {
    const current = await db.eserciziPlan.get('plan')
    if (current) await engine.upsert('esercizi_plan', { ...current, ...change(current), updatedAt: Date.now() })
  })
}

export async function editWorkout(
  key: WorkoutKey,
  change: (items: WorkoutPlanItem[]) => WorkoutPlanItem[],
): Promise<void> {
  await patchPlan((p) => ({
    workouts: p.workouts.map((w) => (w.key === key ? { ...w, items: change(w.items).slice(0, MAX_ENTRIES) } : w)),
  }))
}

/** A suggestion accepted: from the next time on. */
export async function acceptDose(id: string, dose: Pick<WorkoutAdjust, 'amount' | 'load'>): Promise<void> {
  await patchPlan((p) => ({ adjust: { ...p.adjust, [id]: { ...dose, at: Date.now() } } }))
}

/** Another exercise in the place of one, wherever the plan has it; not twice in the same workout. */
export async function replaceExercise(id: string, next: Pick<WorkoutPlanItem, 'id' | 'name'>): Promise<void> {
  await patchPlan((p) => ({
    workouts: p.workouts.map((w) =>
      w.items.some((i) => i.id === next.id)
        ? w
        : { ...w, items: w.items.map((i) => (i.id === id ? { ...i, id: next.id, name: next.name } : i)) },
    ),
  }))
}

// --- The workout being done now (this device only) -------------------------------

/** One move of the running workout, on the state as stored right now. */
export async function moveRun(move: (run: WorkoutRun) => WorkoutRun): Promise<void> {
  await db.transaction('rw', db.eserciziRun, async () => {
    const run = await db.eserciziRun.get('current')
    if (run) await db.eserciziRun.put(move(run))
  })
}

export async function beginRun(run: WorkoutRun): Promise<void> {
  await db.eserciziRun.put(run)
}

/** Ends the running workout: `session` goes into the history (null = nothing was done, or thrown away). */
export async function closeRun(session: WorkoutSession | null): Promise<void> {
  await db.transaction('rw', db.eserciziRun, db.eserciziSessions, db.outbox, async () => {
    if (session) await engine.upsert('esercizi_sessions', session)
    await db.eserciziRun.clear()
  })
}

// --- History ---------------------------------------------------------------------

export async function deleteSession(id: string): Promise<void> {
  await engine.remove('esercizi_sessions', id)
}

/** Undo of a delete: the row as it was, with a fresh updatedAt so it wins. */
export async function restoreSession(session: WorkoutSession): Promise<void> {
  await engine.upsert('esercizi_sessions', { ...session, updatedAt: Date.now() })
}

/** Everything replaced with what a backup file holds (asked first, see workout/backup.ts). All or nothing. */
export async function replaceAll(plan: WorkoutPlan | null, sessions: readonly WorkoutSession[]): Promise<void> {
  const now = Date.now()
  await db.transaction('rw', db.eserciziPlan, db.eserciziSessions, db.outbox, async () => {
    const keep = new Set(sessions.map((s) => s.id))
    const gone = (await db.eserciziSessions.toCollection().primaryKeys()).filter((id) => !keep.has(id))
    await engine.removeMany('esercizi_sessions', gone)
    // A fresh updatedAt: these rows win over what the server has.
    await engine.upsertMany(
      'esercizi_sessions',
      sessions.map((s) => ({ ...s, updatedAt: now })),
    )
    if (plan) await engine.upsert('esercizi_plan', { ...plan, updatedAt: now })
    else if (await db.eserciziPlan.get('plan')) await engine.remove('esercizi_plan', 'plan')
  })
}
