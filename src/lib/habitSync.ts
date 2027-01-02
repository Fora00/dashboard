import {
  db,
  type Habit,
  type HabitAppLimit,
  type HabitCheck,
  type HabitDayState,
  type HabitKind,
  type HabitLevelTarget,
  type HabitRules,
  type HabitVerdict,
  type HabitVersion,
  type HabitVersionKind,
  type HabitVersionSource,
} from './db'
import { createCloudSync, type TableSync } from './cloudSync'
import { uuidV5 } from './uuidV5'
import { dayKey } from './dates'
import { isEngineKey } from './lifeEngines'
import { AUTOMATIC_WRITE_ERROR, isAutomaticOn } from '../projects/habits/habitAutomatic'
import { isProvisionalDay } from '../projects/habits/habitAutoDays'
import { overAmountError } from '../projects/habits/habitLevels'
import {
  MAX_VERSION_CHANGES,
  MAX_VERSION_NOTE_LENGTH,
  VERSION_KINDS,
  VERSION_SOURCES,
  cleanRules,
  habitChangeLines,
  planVersionWrite,
  rulesOf,
  shownOn,
  withHistory,
} from '../projects/habits/habitVersions'
import { editSteps, waitingEdits, type RulesStep } from '../projects/habits/habitWaiting'
// Caps and clipEmoji live in habitCaps.ts (pure, shared with the import link
// script); re-exported so existing imports are untouched.
import {
  CHAT_REACH_PIENO,
  MAX_GRACE,
  MAX_NAME_LENGTH,
  MAX_PER_DAY,
  MAX_TARGET,
  MAX_TEXT_LENGTH,
  MAX_NOTE_LENGTH,
  cleanLevelTarget,
  cleanLevelValue,
  cleanLimits,
  cleanMealMin,
  clipEmoji,
  hasCycleEnd,
} from './habitCaps'
export {
  MAX_EMOJI_LENGTH,
  MAX_GRACE,
  MAX_NAME_LENGTH,
  MAX_NOTE_LENGTH,
  MAX_PER_DAY,
  MAX_TEXT_LENGTH,
  MAX_MEASURE_LIMITS,
  MAX_LIMIT_APP_LENGTH,
  MAX_LIMIT_MINUTES,
  MAX_LEVEL_VALUE,
  MAX_LEVEL_UNIT_LENGTH,
  cleanLevelTarget,
  cleanLevelValue,
  cleanLimits,
  clipEmoji,
} from './habitCaps'

// Local-first sync for the habits project, built on the generic engine in
// cloudSync.ts. Follows the model in docs/NEW_PROJECT.md:
//   1. define the remote row type + a TableSync per table (mappers, columns),
//   2. createCloudSync({ projectId, tables }),
//   3. export mutation helpers the UI calls instead of raw Dexie writes,
//   4. export `sync` = engine and add one line for it to lib/engines.ts.

interface HabitRow {
  id: string
  name: string
  emoji: string
  created_at: number
  archived_at: number | null
  anchor: string | null
  why: string | null
  social: string | null
  direction: string | null
  per_day: number | null
  grace: number | null
  grace_scope: string | null
  normal: string | null
  floor: string | null
  target: number | null
  kind: string | null
  cycle_start: string | null
  cycle_end: string | null
  verdict: string | null
  engine: string | null
  measure: string | null
  measure_limits: HabitAppLimit[] | null
  measure_meal_min: number | null
  measure_sport: string | null
  minimo: HabitLevelTarget | null
  pieno: HabitLevelTarget | null
}

interface HabitCheckRow {
  id: string
  habit_id: string
  day: string
  created_at: number
  status: string | null
  note: string | null
  count: number | null
  amount: number | null
}

const habitsTable: TableSync<Habit, HabitRow> = {
  remote: 'habits',
  table: () => db.habits,
  columns:
    'id, name, emoji, created_at, archived_at, anchor, why, social, direction, per_day, grace, grace_scope, normal, floor, target, kind, cycle_start, cycle_end, verdict, engine, measure, measure_limits, measure_meal_min, measure_sport, minimo, pieno',
  realtime: true,
  toRow: (h) => ({
    id: h.id,
    name: h.name,
    emoji: h.emoji,
    created_at: h.createdAt,
    archived_at: h.archivedAt ?? null,
    anchor: h.anchor ?? null,
    why: h.why ?? null,
    social: h.social ?? null,
    direction: h.direction ?? null,
    per_day: h.perDay ?? null,
    grace: h.grace ?? null,
    grace_scope: h.graceScope ?? null,
    normal: h.normal ?? null,
    floor: h.floor ?? null,
    target: h.target ?? null,
    kind: h.kind ?? null,
    cycle_start: h.cycleStart ?? null,
    cycle_end: h.cycleEnd ?? null,
    verdict: h.verdict ?? null,
    engine: h.engine ?? null,
    measure: h.measure ?? null,
    measure_limits: h.measureLimits ?? null,
    measure_meal_min: h.measureMealMin ?? null,
    measure_sport: h.measureSport ?? null,
    minimo: h.minimo ?? null,
    pieno: h.pieno ?? null,
  }),
  fromRow: (r) => ({
    id: r.id,
    name: r.name,
    emoji: r.emoji,
    createdAt: Number(r.created_at),
    archivedAt: r.archived_at == null ? undefined : Number(r.archived_at),
    anchor: r.anchor ?? undefined,
    why: r.why ?? undefined,
    social: r.social === 'person' || r.social === 'alone' ? r.social : undefined,
    direction: r.direction === 'avoid' ? 'avoid' : r.direction === 'do' ? 'do' : undefined,
    perDay: r.per_day == null ? undefined : Number(r.per_day),
    grace: r.grace == null ? undefined : Number(r.grace),
    graceScope: r.grace_scope === 'day' || r.grace_scope === 'week' ? r.grace_scope : undefined,
    normal: r.normal ?? undefined,
    floor: r.floor ?? undefined,
    target: r.target == null ? undefined : Number(r.target),
    kind: (r.kind as HabitKind | null) ?? undefined,
    cycleStart: r.cycle_start ?? undefined,
    cycleEnd: r.cycle_end ?? undefined,
    verdict: (r.verdict as HabitVerdict | null) ?? undefined,
    engine: isEngineKey(r.engine) ? r.engine : undefined,
    ...measureOf(r.measure, r.measure_limits, r.measure_meal_min, r.measure_sport),
    minimo: cleanLevelTarget(r.minimo),
    pieno: cleanLevelTarget(r.pieno),
  }),
}

const habitChecksTable: TableSync<HabitCheck, HabitCheckRow> = {
  remote: 'habit_checks',
  table: () => db.habitChecks,
  columns: 'id, habit_id, day, created_at, status, note, count, amount',
  realtime: true,
  // unique (habit_id, day) on the server: a 23505 means another device already
  // checked this habit that day — the check is done, not rejected. Only hit
  // by checks created before ids became deterministic (checkId below).
  uniqueViolationIsDone: true,
  toRow: (c) => ({
    id: c.id,
    habit_id: c.habitId,
    day: c.day,
    created_at: c.createdAt,
    status: c.status ?? null,
    note: c.note ?? null,
    count: c.count ?? null,
    amount: c.status === 'over' ? (c.amount ?? null) : null,
  }),
  fromRow: (r) => ({
    id: r.id,
    habitId: r.habit_id,
    day: r.day,
    createdAt: Number(r.created_at),
    note: r.note ?? undefined,
    count: r.count == null ? undefined : Number(r.count),
    // Unknown statuses read as plain done (Pieno). An old client does the same with 'over'.
    status:
      r.status === 'floor' || r.status === 'over' || r.status === 'skip' || r.status === 'fail' ? r.status : undefined,
    amount: r.status === 'over' && r.amount != null ? cleanLevelValue(Number(r.amount)) : undefined,
  }),
}

interface HabitVersionRow {
  id: string
  habit_id: string
  valid_from: string
  kind: string
  rules: HabitRules
  before: HabitRules | null
  changes: string[] | null
  note: string | null
  source: string
  created_at: number
  updated_at: number
}

// HB-AUTO B: the history of each habit's rules (habits/habitVersions.ts). Same project and RLS as habits.
const habitVersionsTable: TableSync<HabitVersion, HabitVersionRow> = {
  remote: 'habit_versions',
  table: () => db.habitVersions,
  columns: 'id, habit_id, valid_from, kind, rules, before, changes, note, source, created_at, updated_at',
  realtime: true,
  updatedAt: (v) => v.updatedAt,
  toRow: (v) => ({
    id: v.id,
    habit_id: v.habitId,
    valid_from: v.validFrom,
    kind: v.kind,
    rules: v.rules,
    before: v.before ?? null,
    changes: v.changes,
    note: v.note ?? null,
    source: v.source,
    created_at: v.createdAt,
    updated_at: v.updatedAt,
  }),
  fromRow: (r) => {
    const before = r.before == null ? undefined : cleanRules(r.before)
    return {
      id: r.id,
      habitId: r.habit_id,
      validFrom: r.valid_from,
      kind: (VERSION_KINDS as readonly string[]).includes(r.kind) ? (r.kind as HabitVersionKind) : 'edit',
      rules: cleanRules(r.rules),
      ...(before ? { before } : {}),
      changes: (r.changes ?? []).filter((c) => typeof c === 'string').slice(0, MAX_VERSION_CHANGES),
      ...(r.note ? { note: r.note.slice(0, MAX_VERSION_NOTE_LENGTH) } : {}),
      source: (VERSION_SOURCES as readonly string[]).includes(r.source) ? (r.source as HabitVersionSource) : 'form',
      createdAt: Number(r.created_at),
      updatedAt: Number(r.updated_at),
    }
  },
}

// Namespace for check ids. NEVER change it: every device must derive the same
// id for the same habit and day.
const CHECK_NAMESPACE = '49999a17-c149-43cc-a38c-1cef5b0d684b'

/** The id of the check of `habitId` on `day`: the same on every device, so the
 *  same habit checked offline on two devices is ONE server row (an upsert of
 *  the same id), never a unique (habit_id, day) violation. */
export function checkId(habitId: string, day: string): string {
  return uuidV5(`${habitId}|${day}`, CHECK_NAMESPACE)
}

/** Collapse local duplicate checks (same habit and day, different ids — left
 *  by random ids before checkId existed) into one. Keeps the server's copy
 *  (no outbox entry) if any, else the deterministic id, else the oldest; the
 *  others and their outbox entries go, locally only (the server can't hold a
 *  second row for the same habit and day, so there is nothing to delete
 *  there). Runs after every pull. */
export async function dedupeChecks(): Promise<void> {
  await db.transaction('rw', db.habitChecks, db.outbox, async () => {
    const groups = new Map<string, HabitCheck[]>()
    for (const c of await db.habitChecks.toArray()) {
      const key = `${c.habitId}|${c.day}`
      const g = groups.get(key)
      if (g) g.push(c)
      else groups.set(key, [c])
    }
    const dupes = [...groups.values()].filter((g) => g.length > 1)
    if (dupes.length === 0) return
    const queued = new Set(
      (
        await db.outbox
          .where('rowId')
          .anyOf(dupes.flat().map((c) => c.id))
          .toArray()
      )
        .filter((e) => e.table === 'habit_checks')
        .map((e) => e.rowId),
    )
    const rank = (c: HabitCheck) => [queued.has(c.id) ? 1 : 0, c.id === checkId(c.habitId, c.day) ? 0 : 1, c.createdAt]
    const drop: string[] = []
    for (const g of dupes) {
      const sorted = [...g].sort((a, b) => {
        const ra = rank(a)
        const rb = rank(b)
        for (let i = 0; i < ra.length; i++) if (ra[i] !== rb[i]) return ra[i]! - rb[i]!
        return 0
      })
      for (const c of sorted.slice(1)) drop.push(c.id)
    }
    await db.habitChecks.bulkDelete(drop)
    const dropSet = new Set(drop)
    const entries = await db.outbox.where('rowId').anyOf(drop).toArray()
    await db.outbox.bulkDelete(
      entries.filter((e) => e.table === 'habit_checks' && dropSet.has(e.rowId)).map((e) => e.seq!),
    )
  })
}

const engine = createCloudSync({
  projectId: 'habits',
  // Parents before children: a version's habit is pushed before it.
  tables: [habitsTable, habitChecksTable, habitVersionsTable],
  afterPull: dedupeChecks,
})

// --- Local mutations (used by the UI; safe with or without sync) -----------

export type HabitDetails = Partial<
  Pick<
    Habit,
    | 'anchor'
    | 'why'
    | 'social'
    | 'direction'
    | 'perDay'
    | 'grace'
    | 'graceScope'
    | 'normal'
    | 'floor'
    | 'target'
    | 'kind'
    | 'cycleStart'
    | 'cycleEnd'
    | 'verdict'
    | 'engine'
    | 'measure'
    | 'measureLimits'
    | 'measureMealMin'
    | 'measureSport'
    | 'minimo'
    | 'pieno'
  >
>

/** A habit's measure fields, cleaned: 'app-limits' only with at least one valid app limit,
 *  'meal-diary' with its daily minimum (1..10), else none. Only the fields of the
 *  chosen kind are kept. */
function measureOf(
  measure: unknown,
  limits: unknown,
  mealMin?: unknown,
  sport?: unknown,
): Pick<Habit, 'measure' | 'measureLimits' | 'measureMealMin' | 'measureSport'> {
  const none = {
    measure: undefined,
    measureLimits: undefined,
    measureMealMin: undefined,
    measureSport: undefined,
  }
  if (measure === 'meal-diary') return { ...none, measure: 'meal-diary', measureMealMin: cleanMealMin(mealMin) }
  // HB-AUTO2: Notion sessions need their sport; chats reached keep Pieno in measureMealMin (4 when unset).
  if (measure === 'sessions')
    return sport === 'climb' || sport === 'run' ? { ...none, measure: 'sessions', measureSport: sport } : none
  if (measure === 'chat-reach')
    return {
      ...none,
      measure: 'chat-reach',
      measureMealMin: cleanMealMin(mealMin == null ? CHAT_REACH_PIENO : mealMin),
    }
  if (measure === 'app-limits') {
    const clean = cleanLimits(limits)
    return clean.length > 0 ? { ...none, measure: 'app-limits', measureLimits: clean } : none
  }
  return none
}

function cleanDetails(d: HabitDetails): HabitDetails {
  const measured = measureOf(d.measure, d.measureLimits, d.measureMealMin, d.measureSport)
  const text = (v: string | undefined) => v?.trim().slice(0, MAX_TEXT_LENGTH) || undefined
  return {
    anchor: text(d.anchor),
    why: text(d.why),
    social: d.social,
    direction: d.direction,
    grace: d.grace === undefined ? undefined : Math.min(MAX_GRACE, Math.max(0, Math.round(d.grace))),
    graceScope: d.graceScope,
    perDay: d.perDay === undefined ? undefined : Math.min(MAX_PER_DAY, Math.max(1, Math.round(d.perDay))),
    normal: text(d.normal),
    floor: text(d.floor),
    target: d.target === undefined ? undefined : Math.min(MAX_TARGET, Math.max(1, Math.round(d.target))),
    kind: d.kind,
    cycleStart: d.cycleStart || undefined,
    cycleEnd: (hasCycleEnd(d) && d.cycleEnd) || undefined,
    verdict: d.verdict,
    // One of the seven Life Engines or nothing: anything else is dropped (the
    // habits_engine_check CHECK would reject it on the server).
    engine: isEngineKey(d.engine) ? d.engine : undefined,
    minimo: cleanLevelTarget(d.minimo),
    pieno: cleanLevelTarget(d.pieno),
    ...measured,
    // A habit measured by slips (app limits) is always a "don't" habit;
    // a meal-diary one is always a habit to do (any weekly target).
    ...(measured.measure === 'meal-diary' || measured.measure === 'sessions' || measured.measure === 'chat-reach'
      ? { direction: 'do' as const }
      : measured.measure
        ? { direction: 'avoid' as const, target: 7, perDay: 1 }
        : {}),
  }
}

/** Who wrote a habit change, and why (HB-AUTO B2: the "Storico" row). */
export interface HabitChangeOptions {
  /** 'form' (default), 'import' (habits plan), 'script'. */
  source?: Exclude<HabitVersionSource, 'ricostruito'>
  /** "Nota (perché)": a short reason kept with the change. */
  note?: string | undefined
  /** The day an edit counts from, when later than today (habits plan `validFrom`). */
  validFrom?: string | undefined
}

/**
 * Record a change in the habit's history (habits/habitVersions.ts planVersionWrite): a row only when the
 * rules or a logged field (name, cycle, why…) changed (create / archive / unarchive always). Today is the day
 * the change counts from, or a later `validFrom`. While a change is waiting for its day, a hand edit counts from
 * today and is carried into the waiting days too (habits/habitWaiting.ts); an import joins the waiting change.
 * Runs after the habit row's own write.
 */
async function recordVersion(
  habitId: string,
  kind: HabitVersionKind,
  before: HabitRules | null,
  after: HabitRules,
  opts: HabitChangeOptions = {},
): Promise<void> {
  const existing = await db.habitVersions.where('habitId').equals(habitId).toArray()
  const today = dayKey(new Date())
  const source = opts.source ?? 'form'
  // Always after the habit's other rows: the day's last one judges it, also with another device's clock ahead.
  const now = Math.max(Date.now(), ...existing.map((v) => v.updatedAt + 1))
  const common = { habitId, note: opts.note, source, now, newId: () => crypto.randomUUID() }

  if (before && kind === 'edit' && source === 'form' && !opts.validFrom) {
    const steps = editSteps(withHistory(before, existing), before, after, today)
    if (steps) {
      const first = planVersionWrite({ ...common, ...steps.now, kind })
      const told = new Set(first?.changes)
      const later = steps.later.map((s) => carryRow(s, habitId, now, told))
      const rows = [...(first ? [first] : []), ...later]
      if (rows.length > 0) await engine.upsertMany('habit_versions', rows)
      return
    }
  }
  const waits = existing.some((v) => v.validFrom > today)
  const day =
    kind === 'edit' ? [today, opts.validFrom ?? today, ...existing.map((v) => v.validFrom)].sort().at(-1)! : today
  // Archived or restored while a change waits: today's rules stay today's.
  const shown = before && kind !== 'edit' && waits ? rulesOf(shownOn(withHistory(before, existing), today)) : null
  const row = planVersionWrite({ ...common, day, kind, before: shown ?? before, after: shown ?? after })
  if (row) await engine.upsert('habit_versions', row)
}

/** The row that keeps a hand edit in a change still waiting; its lines leave out what today's row already says. */
function carryRow(s: RulesStep, habitId: string, now: number, told: ReadonlySet<string>): HabitVersion {
  return {
    id: crypto.randomUUID(),
    habitId,
    validFrom: s.day,
    kind: 'edit',
    rules: rulesOf(s.after),
    before: rulesOf(s.before),
    changes: habitChangeLines(s.before, s.after).filter((l) => !told.has(l)),
    source: 'form',
    createdAt: now,
    updatedAt: now,
  }
}

/** "Fai valere da oggi": the hand edits still waiting for a later day count from today (habits/habitWaiting.ts).
 *  Adds history rows only; the habit's row already holds them. Nothing waiting = nothing written. */
export async function applyWaitingEdits(habitId: string): Promise<void> {
  const habit = await db.habits.get(habitId)
  if (!habit) return
  const existing = await db.habitVersions.where('habitId').equals(habitId).toArray()
  const [first, ...later] = waitingEdits(withHistory(habit, existing), dayKey(new Date()))?.steps ?? []
  if (!first) return
  const now = Math.max(Date.now(), ...existing.map((v) => v.updatedAt + 1))
  const row = carryRow(first, habitId, now, new Set())
  await engine.upsertMany('habit_versions', [row, ...later.map((s) => carryRow(s, habitId, now, new Set(row.changes)))])
}

/** Only the stored fields of a habit (no in-memory extras such as its attached versions). */
function stored(h: Habit): Habit {
  const out = {} as Record<string, unknown>
  for (const [k, v] of Object.entries(h)) if (v !== undefined) out[k] = v
  return out as unknown as Habit
}

export async function addHabit(
  name: string,
  emoji: string,
  details: HabitDetails = {},
  opts: HabitChangeOptions = {},
): Promise<Habit> {
  const habit: Habit = {
    id: crypto.randomUUID(),
    name: name.trim().slice(0, MAX_NAME_LENGTH),
    emoji: clipEmoji(emoji) || '✅',
    createdAt: Date.now(),
    ...cleanDetails(details),
  }
  await engine.upsert('habits', habit)
  await recordVersion(habit.id, 'create', null, rulesOf(habit), opts)
  return habit
}

/** Edit a habit's name, emoji and cycle fields (pass every field: unset ones are cleared). A change of its
 *  rules counts from today: the history row keeps what it was before (habits/habitVersions.ts). */
export async function updateHabit(
  habit: Habit,
  name: string,
  emoji: string,
  details: HabitDetails,
  opts: HabitChangeOptions = {},
): Promise<void> {
  const current = (await db.habits.get(habit.id)) ?? habit
  const updated: Habit = {
    id: habit.id,
    createdAt: habit.createdAt,
    archivedAt: habit.archivedAt,
    name: name.trim().slice(0, MAX_NAME_LENGTH) || habit.name,
    emoji: clipEmoji(emoji) || habit.emoji,
    ...cleanDetails(details),
  }
  await engine.upsert('habits', updated)
  await recordVersion(habit.id, 'edit', rulesOf(current), rulesOf(updated), opts)
}

/** Save (or clear) a habit's verdict, everything else as stored; `note` goes in its history. */
export async function setVerdict(habitId: string, verdict: HabitVerdict | undefined, note: string): Promise<void> {
  const current = await db.habits.get(habitId)
  if (!current) throw new Error('Habit not found')
  const updated = stored(current)
  if (verdict) updated.verdict = verdict
  else delete updated.verdict
  await engine.upsert('habits', updated)
  await recordVersion(habitId, 'edit', rulesOf(current), rulesOf(updated), { note })
}

export async function setArchived(habit: Habit, archived: boolean, opts: HabitChangeOptions = {}): Promise<void> {
  const current = (await db.habits.get(habit.id)) ?? stored(habit)
  const updated: Habit = { ...stored(current), archivedAt: archived ? Date.now() : undefined }
  await engine.upsert('habits', updated)
  await recordVersion(habit.id, archived ? 'archive' : 'unarchive', rulesOf(current), rulesOf(updated), opts)
}

/** Write rebuilt history rows (the habit-history import, habits/habitHistoryApply.ts): already planned,
 *  source 'ricostruito', never merged with the form's rows. */
export async function importHabitVersions(rows: readonly HabitVersion[]): Promise<void> {
  if (rows.length > 0) await engine.upsertMany('habit_versions', [...rows])
}

// Deleting a habit also drops its check history. Server cascades checks on
// habit delete, so one tombstone is enough — but the local check rows must
// go too, in the same transaction.
export async function deleteHabit(habit: Habit): Promise<void> {
  await engine.removeCascade('habits', habit.id, [
    { remote: 'habit_checks', key: 'habitId' },
    { remote: 'habit_versions', key: 'habitId' },
  ])
}

/** Refuses (throws) a hand mark on a day an automatic habit is marked by data only (habitAutomatic.ts).
 *  The views hide those controls; this keeps every other path (sheets, old tabs, other devices) honest. */
async function assertHandWrite(habitId: string, day: string, tick = false): Promise<void> {
  const days = [day]
  const row = await db.habits.get(habitId)
  if (!row) return
  // The measure valid on each day (habitVersions.ts): a habit made automatic today keeps its hand past.
  const habit = withHistory(row, await db.habitVersions.where('habitId').equals(habitId).toArray())
  const automatic = days.filter((d) => isAutomaticOn(habit, d))
  if (automatic.length === 0) return
  // A session can be ticked by hand until Notion's data covers its day (habits/habitAutoDays.ts).
  const autoDays = new Map((await db.lifeAutoDays.toArray()).map((r) => [r.id, r.data]))
  const today = dayKey(new Date())
  if (tick && automatic.every((d) => isProvisionalDay(habit, d, autoDays, today))) return
  throw new Error(AUTOMATIC_WRITE_ERROR)
}

// Flip a habit's done state for one day (used for today's check-off).
// Unchecking removes EVERY check of that habit and day, so a leftover local
// duplicate can't keep the day checked.
export async function toggleCheck(habitId: string, day: string): Promise<void> {
  await assertHandWrite(habitId, day)
  const existing = await db.habitChecks.where('[habitId+day]').equals([habitId, day]).primaryKeys()
  if (existing.length > 0) {
    await engine.removeMany('habit_checks', existing)
  } else {
    const check: HabitCheck = {
      id: checkId(habitId, day),
      habitId,
      day,
      createdAt: Date.now(),
    }
    await engine.upsert('habit_checks', check)
  }
}

/** Set a day's state (null clears it). A day has one state: setting one
 *  replaces whatever was there. 'done' is stored as no status. `note`
 *  undefined keeps the reason when the same state is picked again. 'over'
 *  takes an optional `amount` (Pieno unit) and keeps the day's taps; prefer
 *  setDayLevel, which also checks the habit allows Over. */
export async function setDayState(
  habitId: string,
  day: string,
  state: HabitDayState | null,
  note?: string,
  amount?: number,
  keepTaps = true,
): Promise<void> {
  await assertHandWrite(habitId, day, state === 'done' || state === null)
  const existing = await db.habitChecks.where('[habitId+day]').equals([habitId, day]).toArray()
  // Picking the same state again keeps the day's reason (a 🏖 Vacation day stays one);
  // a new reason replaces it, '' clears it, and a different state starts without one.
  const kept =
    note !== undefined ? note || undefined : existing.find((c) => (c.status ?? 'done') === state && c.note)?.note
  if (existing.length > 0)
    await engine.removeMany(
      'habit_checks',
      existing.map((c) => c.id),
    )
  if (state === null) return
  const check: HabitCheck = {
    id: checkId(habitId, day),
    habitId,
    day,
    createdAt: Date.now(),
    status: state === 'done' ? undefined : state,
    note: kept?.slice(0, MAX_NOTE_LENGTH),
  }
  if (state === 'over') {
    const amt = cleanLevelValue(amount)
    if (amt !== undefined) check.amount = amt
    // A multi-tap day keeps its taps (Over comes only once the day is done). A typed amount on a
    // once-a-day habit is the day's total (HB6): earlier ⚡ +1 presses are folded into it, not added on top.
    const taps = keepTaps ? Math.max(0, ...existing.map((c) => c.count ?? 0)) : 0
    if (taps > 0) check.count = Math.min(99, taps)
  }
  await engine.upsert('habit_checks', check)
}

/** A day's stored rows, to put back with restoreDay ("Annulla" after a tap that cleared the day). */
export async function dayRows(habitId: string, day: string): Promise<HabitCheck[]> {
  return db.habitChecks.where('[habitId+day]').equals([habitId, day]).toArray()
}

/** Put a day back as it was (dayRows): its taps, amount and reason included. */
export async function restoreDay(habitId: string, day: string, rows: readonly HabitCheck[]): Promise<void> {
  const now = (await dayRows(habitId, day)).map((c) => c.id)
  if (now.length > 0) await engine.removeMany('habit_checks', now)
  if (rows.length > 0) await engine.upsertMany('habit_checks', [...rows])
}

/** What a day can be set to: a level (Minimo / Pieno / Over), a rest day, a missed day, or null to clear it. */
export type DayLevel = 'minimo' | 'pieno' | 'over' | 'skip' | 'fail' | null

/**
 * Why setDayLevel would refuse a level for this habit and day, or null when it
 * is fine. Over: never on a "don't" habit; on a multi-tap habit (perDay > 1)
 * only once the day is done (its taps reached perDay, or it is already Pieno
 * or Over). Pure.
 */
export function dayLevelError(
  habit: Pick<Habit, 'direction' | 'perDay'> & Partial<Pick<Habit, 'target' | 'pieno'>>,
  level: DayLevel,
  dayChecks: readonly Pick<HabitCheck, 'status' | 'count'>[],
  /** The amount typed for an Over: it must be past Pieno. */
  amount?: number,
): string | null {
  if (level !== 'over') return null
  if (habit.direction === 'avoid') return 'Over does not apply to a "don\'t" habit'
  const low = overAmountError(habit, amount)
  if (low) return low
  const perDay = habit.perDay ?? 1
  if (perDay <= 1) return null
  const done = dayChecks.some(
    (c) => c.status === 'over' || (c.status === undefined && (c.count === undefined || c.count >= perDay)),
  )
  return done ? null : `Over comes once the day is done (${perDay} taps)`
}

/**
 * The one entry point for a day's level (HB1; HB2's check-in picker calls it):
 * 'minimo' -> 'floor', 'pieno' -> done (no status), 'over' -> 'over' with an
 * optional `amount` in the habit's Pieno unit (> 0, max MAX_LEVEL_VALUE, 2
 * decimals), 'skip' / 'fail' as setDayState, null clears the day. Throws (and
 * writes nothing) when the habit does not allow the level: see dayLevelError.
 */
export async function setDayLevel(
  habitId: string,
  day: string,
  level: DayLevel,
  amount?: number,
  note?: string,
): Promise<void> {
  if (level === 'over') {
    const habit = await db.habits.get(habitId)
    if (!habit) throw new Error('Habit not found')
    const dayChecks = await db.habitChecks.where('[habitId+day]').equals([habitId, day]).toArray()
    const err = dayLevelError(habit, level, dayChecks, amount)
    if (err) throw new Error(err)
  }
  const state: HabitDayState | null =
    level === 'minimo' ? 'floor' : level === 'pieno' ? 'done' : level === 'over' ? 'over' : level
  // HB6: a typed amount on a once-a-day habit replaces the ⚡ +1 presses (it is the day's total).
  const habit = level === 'over' && amount !== undefined ? await db.habits.get(habitId) : undefined
  const keepTaps = !(habit && (habit.perDay ?? 1) === 1)
  await setDayState(habitId, day, state, note, level === 'over' ? amount : undefined, keepTaps)
}

/** Longest range setRestRange accepts, in days (a typo in the year must not write 400 rows). */
export const MAX_REST_RANGE = 92

/** Every day from `from` to `to` ('YYYY-MM-DD', both included; swapped if reversed). */
export function daysInRange(from: string, to: string): string[] {
  const [a, b] = from <= to ? [from, to] : [to, from]
  const out: string[] = []
  const [y, m, d] = a.split('-').map(Number) as [number, number, number]
  for (let i = 0; i <= MAX_REST_RANGE; i++) {
    const day = dayKey(new Date(y, m - 1, d + i))
    if (day > b) break
    out.push(day)
  }
  return out
}

/** Vacation / pause: every day from `from` to `to` becomes a rest day ('skip') with
 *  `note`, whatever it held before; `note` null clears those days instead.
 *  Future days are allowed (a trip planned ahead). */
export async function setRestRange(habitId: string, from: string, to: string, note: string | null): Promise<void> {
  const days = daysInRange(from, to)
  if (days.length === 0 || days.length > MAX_REST_RANGE) throw new Error(`At most ${MAX_REST_RANGE} days`)
  // No assertHandWrite: a pause is allowed on automatic habits too (withAutomaticChecks keeps rest days
  // and drops their other hand checks, so clearing the range there only removes rows already ignored).
  const existing = await db.habitChecks
    .where('[habitId+day]')
    .between([habitId, days[0]!], [habitId, days[days.length - 1]!], true, true)
    .primaryKeys()
  if (existing.length > 0) await engine.removeMany('habit_checks', existing)
  if (note === null) return
  const now = Date.now()
  await engine.upsertMany(
    'habit_checks',
    days.map((day) => ({
      id: checkId(habitId, day),
      habitId,
      day,
      createdAt: now,
      status: 'skip' as const,
      note: note.slice(0, MAX_NOTE_LENGTH),
    })),
  )
}

/** Set how many slips a "don't" habit has on a day (0 clears it). Stored as a
 *  'fail' check with a count; whether it is within the daily grace is derived. */
export async function setSlipCount(habitId: string, day: string, slips: number, note?: string): Promise<void> {
  await assertHandWrite(habitId, day)
  const existing = await db.habitChecks.where('[habitId+day]').equals([habitId, day]).toArray()
  const kept = note ?? existing.find((c) => c.note)?.note
  if (existing.length > 0)
    await engine.removeMany(
      'habit_checks',
      existing.map((c) => c.id),
    )
  if (slips <= 0) return
  await engine.upsert('habit_checks', {
    id: checkId(habitId, day),
    habitId,
    day,
    createdAt: Date.now(),
    status: 'fail',
    count: Math.min(99, Math.round(slips)),
    note: kept?.slice(0, MAX_NOTE_LENGTH),
  })
}

/** Set how many taps a multi-tap habit has today (0 clears the day). The day
 *  is done when the count reaches the habit's perDay: see habitDayStates. */
export async function setDayCount(habitId: string, day: string, count: number): Promise<void> {
  await assertHandWrite(habitId, day)
  const existing = await db.habitChecks.where('[habitId+day]').equals([habitId, day]).primaryKeys()
  if (existing.length > 0) await engine.removeMany('habit_checks', existing)
  if (count <= 0) return
  await engine.upsert('habit_checks', {
    id: checkId(habitId, day),
    habitId,
    day,
    createdAt: Date.now(),
    count: Math.min(99, Math.round(count)),
  })
}

/**
 * The hold sheet's ⚡ +1 (HB6): the day's taps become `count`. On an Over day the row keeps its status,
 * typed amount and reason (each press adds one Pieno on top, see habitDayStates); otherwise it is a
 * plain tap count like setDayCount.
 */
export async function addExtraTap(habitId: string, day: string, count: number): Promise<void> {
  await assertHandWrite(habitId, day)
  const existing = await db.habitChecks.where('[habitId+day]').equals([habitId, day]).toArray()
  const over = existing.find((c) => c.status === 'over')
  if (!over) return setDayCount(habitId, day, count)
  await engine.upsert('habit_checks', { ...over, createdAt: Date.now(), count: Math.min(99, Math.round(count)) })
}

// --- Sync engine ------------------------------------------------------------

/** The sync engine instance — pass to <SyncCard sync={sync} /> for status UI. */
export const sync = engine
