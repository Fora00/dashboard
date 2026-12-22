// Pure recap of all habits over a week or a month: counts per state, what the
// period expected, whether the target was reached, and the reasons given for
// rest days and misses. Feeds the Week and Month views and, later, /settimana.

import type { Habit, HabitAppLimit, HabitDayState, HabitMoneyLimit } from '../../lib/db'
import {
  evidenceFor,
  isMeasured,
  measuredAtMinimo,
  measuredHit,
  weeklyAllowance,
  weekSlips,
  type AppsByWeek,
  type Evidence,
} from './habitMeasure'
import { dayKey } from './habitStore'
import { overshootOf } from './habitStates'
import { displayCell, habitBounds, type DisplayCell } from './habitDayStates'
import { habitLevelKind, isDoneState, isWeekDaysKind, minimoDays, minimoPct, weekDayWeight } from './habitLevels'
import { daysBetween, gracedSlips, habitTarget, shiftDayKey, weekStart } from './habitStats'
import { habitOn } from './habitVersions'

export type RecapKind = 'week' | 'month'

export interface RecapPeriod {
  kind: RecapKind
  from: string
  to: string
  days: string[]
}

export function recapPeriod(kind: RecapKind, anchor: string): RecapPeriod {
  if (kind === 'week') {
    const from = weekStart(anchor)
    return { kind, from, to: shiftDayKey(from, 6), days: Array.from({ length: 7 }, (_, i) => shiftDayKey(from, i)) }
  }
  const month = anchor.slice(0, 7)
  const days: string[] = []
  const [y, m] = month.split('-').map(Number) as [number, number]
  for (let d = new Date(y, m - 1, 1); dayKey(d).startsWith(month); d.setDate(d.getDate() + 1)) days.push(dayKey(d))
  return { kind, from: days[0]!, to: days.at(-1)!, days }
}

/** The period before or after (n = -1 / +1). */
export function shiftPeriod(p: RecapPeriod, n: number): RecapPeriod {
  if (p.kind === 'week') return recapPeriod('week', shiftDayKey(p.from, 7 * n))
  const [y, m] = p.from.split('-').map(Number) as [number, number]
  return recapPeriod('month', dayKey(new Date(y, m - 1 + n, 1)))
}

export interface RecapRow {
  habit: Habit
  /** HB-AUTO B: the rules the period was judged by when they differ from `habit` (the current row): a week's
   *  Monday version; for a month, the latest week's. Read through judgedRules(). */
  judged?: Habit
  /** One entry per day of the period (see displayCell); 'future' / 'before' / 'after' = not countable. */
  cells: { day: string; state: DisplayCell; note?: string | undefined }[]
  done: number // Minimo + Pieno + Over days (a weekly habit's 🌱 days count half, UP1)
  floor: number // Minimo days
  /** Over days (past Pieno): a bonus, counted in `done` too. */
  over: number
  /** The period's done days with their level and Over amount (Pieno unit), oldest first: for the exports. */
  levels: { day: string; state: 'done' | 'floor' | 'over'; amount?: number }[]
  skip: number
  fail: number
  empty: number // past (and today's) unmarked days, 'missed' cells included
  expected: number
  /** null when nothing was expected yet (period not started, or habit too new). True when the period was
   *  held at its Minimo too (atMinimo). */
  hit: boolean | null
  /** A weekly habit with a Minimo in days (HB1c): the days its Minimo asks over the period (the week's
   *  Minimo; for a month, pro-rated like `expected`), never above `expected`. Absent for other habits. */
  minimo?: number
  /** Below `expected` but at least `minimo`: "tenuta al minimo". Counts as hit. */
  atMinimo: boolean
  /** Slips tolerated by the habit's grace in this period (avoid habits). */
  graceUsed: number
  /** reason -> times, over rest days and misses. */
  reasons: Record<string, number>
  /** Overshoot: taps above the goal (or slips above the limit), summed over the period's days. */
  extra: number
  /** Measured habits only (habitMeasure.ts): the weeks judged on data. `hit` above is then the measured verdict. */
  measured?: MeasuredRecap
}

/** One week of a measured habit. */
export interface MeasuredWeek {
  week: string
  /** Slips ticked by hand that week. */
  manual: number
  /** null = no data that week (no apps answer / no fresh Soldi import): unverified. */
  evidence: Evidence | null
  /** max(manual, verified); null when unverified. */
  slips: number | null
  /** The ticks alone, judged by the normal rule (null = nothing expected yet). */
  manualHit: boolean | null
  hit: boolean | null
  /** Hit, but only at the Minimo (HB1c): some extensions within the allowance, or spend within +X%. */
  atMinimo: boolean
}

export interface MeasuredRecap {
  kind: 'app-limits' | 'money'
  /** app-limits: daily minutes per app; money: monthly limit per category (null = Soldi budget). */
  limits: HabitAppLimit[] | HabitMoneyLimit[]
  /** Week: the one week. Month: the weeks starting in the month, up to today, while the habit ran. */
  weeks: MeasuredWeek[]
  /** Slips ticked over those weeks, and the minimum proven over the verified ones. */
  manual: number
  verified: number
  verifiedWeeks: number
  hitWeeks: number
  /** Weeks that expected something but have no data (apps answer / fresh Soldi import). */
  unverifiedWeeks: number
}

export function buildRecap(
  habits: readonly Habit[],
  states: ReadonlyMap<string, ReadonlyMap<string, HabitDayState>>,
  notes: ReadonlyMap<string, ReadonlyMap<string, string>>,
  period: RecapPeriod,
  today: string,
  counts?: ReadonlyMap<string, ReadonlyMap<string, number>>,
  slips?: ReadonlyMap<string, ReadonlyMap<string, number>>,
  /** Sunday apps answers by week, for app-limits habits, and `.money` for money habits; missing = every week unverified. */
  apps?: AppsByWeek,
  /** Over amounts per habit and day (habitDayStates `amounts`), for `levels`. */
  amounts?: ReadonlyMap<string, ReadonlyMap<string, number>>,
): RecapRow[] {
  return habits.map((habit): RecapRow => {
    const st = states.get(habit.id)
    const nt = notes.get(habit.id)
    const bounds = habitBounds(habit, st)
    const started = bounds.start
    // HB-AUTO B: a week is judged by the rules valid on its Monday, a day by its own (habitVersions.ts).
    // habitOn returns one object per version, so the period's days group by the rules that judge them.
    const weekRules = (day: string) => habitOn(habit, weekStart(day))

    let done = 0
    let floor = 0
    let over = 0
    const levels: RecapRow['levels'] = []
    let fail = 0
    let empty = 0
    const reasons: Record<string, number> = {}
    const groups = new Map<Habit, string[]>()
    const cells: RecapRow['cells'] = period.days.map((day) => {
      const state = st?.get(day)
      const note = nt?.get(day)
      const rules = weekRules(day)
      const g = groups.get(rules)
      if (g) g.push(day)
      else groups.set(rules, [day])
      if (isDoneState(state)) {
        // A weekly habit's 🌱 day counts half (UP1), by the rules of its week.
        done += isWeekDaysKind(habitLevelKind(rules)) ? weekDayWeight(state) : 1
        if (state === 'floor') floor++
        if (state === 'over') over++
        const amount = state === 'over' ? amounts?.get(habit.id)?.get(day) : undefined
        levels.push(amount !== undefined ? { day, state, amount } : { day, state })
      } else if (state === 'fail') fail++
      if ((state === 'skip' || state === 'fail') && note) reasons[note] = (reasons[note] ?? 0) + 1
      const cell = displayCell(habit, day, state, today, bounds)
      if (cell === 'empty' || cell === 'missed') empty++
      return state ? { day, state: cell, note } : { day, state: cell }
    })
    // A planned future rest day (vacation) must not lower what the period expects yet.
    const skip = period.days.filter((d) => d <= today && st?.get(d) === 'skip').length

    // Slips inside the weekly grace valid on each week's Monday do not fail the period.
    const graceOf = (h: Habit) => (h.direction === 'avoid' && h.graceScope !== 'day' ? (h.grace ?? 0) : 0)
    const gracedAll = st ? gracedSlips(st, (monday) => graceOf(habitOn(habit, monday))) : new Set<string>()
    const judgedGroups = [...groups].map(([rules, days]) =>
      judgeDays(rules, days, st, started, bounds.end, today, gracedAll),
    )
    const judged = [...groups.keys()].at(-1) ?? habit
    const one = judgedGroups.length === 1 ? judgedGroups[0]! : null
    const expected = judgedGroups.reduce((n, g) => n + g.expected, 0)
    const graced = judgedGroups.reduce((n, g) => n + g.graced, 0)
    const anyMinimo = judgedGroups.some((g) => g.minimo !== undefined)
    const minimo = one
      ? one.minimo
      : anyMinimo
        ? judgedGroups.reduce((n, g) => n + (g.minimo ?? g.expected), 0)
        : undefined
    const verdicts = judgedGroups.filter((g) => g.hit !== null)
    const hit = one ? one.hit : verdicts.length === 0 ? null : verdicts.every((g) => g.hit)
    const atMinimo = one ? one.atMinimo : hit === true && verdicts.some((g) => g.atMinimo)
    const extra = period.days.reduce(
      (n, day) =>
        n + overshootOf(habitOn(habit, day), counts?.get(habit.id)?.get(day) ?? 0, slips?.get(habit.id)?.get(day) ?? 0),
      0,
    )
    const row: RecapRow = {
      habit,
      ...(judged !== habit ? { judged } : {}),
      cells,
      done,
      floor,
      over,
      levels,
      skip,
      fail,
      empty,
      expected,
      hit,
      ...(minimo !== undefined ? { minimo } : {}),
      atMinimo,
      graceUsed: graced,
      reasons,
      extra,
    }
    const measuredRules = [...groups.keys()].filter((r) => isMeasured(r)).at(-1)
    if (!measuredRules) return row
    const measured = measuredRecap(
      row,
      measuredRules,
      period,
      today,
      bounds,
      st,
      slips?.get(habit.id),
      (week) => buildRecap([habit], states, notes, recapPeriod('week', week), today, counts, slips, apps, amounts)[0]!,
      apps,
    )
    return { ...row, hit: measured.hit, atMinimo: measured.atMinimo, measured: measured.recap }
  })
}

/** One stretch of a period judged by the same rules (HB-AUTO B: the weeks whose Monday has these rules). */
function judgeDays(
  h: Habit,
  days: readonly string[],
  st: ReadonlyMap<string, HabitDayState> | undefined,
  started: string,
  end: string | undefined,
  today: string,
  gracedAll: ReadonlySet<string>,
): { expected: number; minimo: number | undefined; graced: number; hit: boolean | null; atMinimo: boolean } {
  let done = 0
  let skip = 0
  let fail = 0
  // A weekly habit's 🌱 day counts half (UP1, owner 2026-12-22).
  const weekly = isWeekDaysKind(habitLevelKind(h))
  for (const day of days) {
    const state = st?.get(day)
    if (isDoneState(state)) done += weekly ? weekDayWeight(state) : 1
    else if (state === 'skip' && day <= today) skip++
    else if (state === 'fail') fail++
  }
  // Days after the habit ended (archived) expect nothing, like days before it started.
  const elapsed = days.filter((d) => d >= started && d <= today && (end === undefined || d <= end)).length
  const target = habitTarget(h)
  const available = Math.max(0, elapsed - skip)
  const expected = target === 7 ? available : Math.min(available, Math.round((elapsed / 7) * target))
  // A "don't" habit with grace: slips inside the weekly grace do not fail the period.
  const avoid = h.direction === 'avoid'
  const graced = avoid && h.graceScope !== 'day' ? days.filter((d) => gracedAll.has(d)).length : 0
  // A weekly habit's Minimo in days (HB1c): a period below `expected` but at its Minimo is held, not missed.
  const minDays = avoid ? null : minimoDays(h)
  const minimo = minDays === null ? undefined : Math.min(expected, Math.round((elapsed / 7) * minDays))
  const atMinimo = avoid
    ? // A "don't" habit counted per week: kept, but some slips were inside the grace (HB1c).
      expected > 0 && fail - graced <= 0 && graced > 0
    : minimo !== undefined && expected > 0 && done < expected && done >= minimo && minimo > 0
  const hit = avoid ? (expected > 0 ? fail - graced <= 0 : null) : expected > 0 ? done >= expected || atMinimo : null
  return { expected, minimo, graced, hit, atMinimo }
}

function measuredRecap(
  row: RecapRow,
  /** The rules the period's measured weeks are judged by (a week: its Monday's). */
  habit: Habit,
  period: RecapPeriod,
  today: string,
  bounds: { start: string; end: string | undefined },
  states: ReadonlyMap<string, HabitDayState> | undefined,
  daySlips: ReadonlyMap<string, number> | undefined,
  weekRow: (monday: string) => RecapRow,
  apps: AppsByWeek | undefined,
): { hit: boolean | null; recap: MeasuredRecap; atMinimo: boolean } {
  const limits = habit.measure === 'money' ? (habit.measureMoney ?? []) : (habit.measureLimits ?? [])
  let weeks: MeasuredWeek[]
  if (period.kind === 'week') {
    let manual = 0
    for (const day of period.days) {
      if (day > today || day < bounds.start || (bounds.end !== undefined && day > bounds.end)) continue
      manual += daySlips?.get(day) ?? (states?.get(day) === 'fail' ? 1 : 0)
    }
    const evidence = evidenceFor(habit, apps, period.from, today)
    const slips = evidence ? weekSlips(manual, evidence.verified) : null
    const hit = measuredHit(row.hit, manual, evidence, weeklyAllowance(habit), minimoPct(habit))
    weeks = [
      {
        week: period.from,
        manual,
        evidence,
        slips,
        manualHit: row.hit,
        hit,
        atMinimo: measuredAtMinimo(hit, slips, evidence),
      },
    ]
  } else {
    weeks = period.days
      .filter((d) => weekStart(d) === d && d <= today && shiftDayKey(d, 6) >= bounds.start)
      .filter((d) => bounds.end === undefined || d <= bounds.end)
      // A week whose Monday's rules were not measured has no measured verdict (HB-AUTO B).
      .flatMap((monday) => weekRow(monday).measured?.weeks[0] ?? [])
  }
  const verifiedWeeks = weeks.filter((w) => w.evidence !== null && w.manualHit !== null)
  const recap: MeasuredRecap = {
    kind: habit.measure === 'money' ? 'money' : 'app-limits',
    limits,
    weeks,
    manual: weeks.reduce((n, w) => n + w.manual, 0),
    verified: verifiedWeeks.reduce((n, w) => n + (w.evidence?.verified ?? 0), 0),
    verifiedWeeks: verifiedWeeks.length,
    hitWeeks: verifiedWeeks.filter((w) => w.hit).length,
    unverifiedWeeks: weeks.filter((w) => w.evidence === null && w.manualHit !== null).length,
  }
  let hit: boolean | null
  if (period.kind === 'week') hit = weeks[0]!.hit
  else if (recap.verifiedWeeks === 0) hit = null
  else hit = row.hit !== false && verifiedWeeks.every((w) => w.hit !== false)
  return { hit, recap, atMinimo: hit === true && weeks.some((w) => w.atMinimo) }
}

/** The rules a recap row was judged by: its Monday's version, else the habit itself. */
export function judgedRules(r: Pick<RecapRow, 'habit' | 'judged'>): Habit {
  return r.judged ?? r.habit
}

export function periodDays(period: RecapPeriod, today: string): number {
  return Math.max(0, Math.min(daysBetween(period.from, today), daysBetween(period.from, period.to)) + 1)
}

export function tallyReasons(rows: readonly RecapRow[]): [string, number][] {
  const all: Record<string, number> = {}
  for (const r of rows) for (const [k, n] of Object.entries(r.reasons)) all[k] = (all[k] ?? 0) + n
  return Object.entries(all).sort((a, b) => b[1] - a[1])
}
