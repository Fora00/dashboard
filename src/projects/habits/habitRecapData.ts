// Pure recap of all habits over a week or a month: counts per state, what the
// period expected, whether the target was reached, and the reasons given for
// rest days and misses. Feeds the Week and Month views and, later, /settimana.

import type { Habit, HabitAppLimit, HabitDayState, HabitMeasure, HabitMoneyLimit } from '../../lib/db'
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
import { isDoneState, minimoDays, minimoPct } from './habitLevels'
import { daysBetween, gracedSlips, habitTarget, shiftDayKey, weekStart } from './habitStats'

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
  /** One entry per day of the period (see displayCell); 'future' / 'before' / 'after' = not countable. */
  cells: { day: string; state: DisplayCell; note?: string | undefined }[]
  done: number // Minimo + Pieno + Over days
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
  kind: Exclude<HabitMeasure, 'meal-diary'>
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

    let done = 0
    let floor = 0
    let over = 0
    const levels: RecapRow['levels'] = []
    let skip = 0
    let fail = 0
    let empty = 0
    const reasons: Record<string, number> = {}
    const cells: RecapRow['cells'] = period.days.map((day) => {
      const state = st?.get(day)
      const note = nt?.get(day)
      if (isDoneState(state)) {
        done++
        if (state === 'floor') floor++
        if (state === 'over') over++
        const amount = state === 'over' ? amounts?.get(habit.id)?.get(day) : undefined
        levels.push(amount !== undefined ? { day, state, amount } : { day, state })
      } else if (state === 'skip') {
        // A planned future rest day (vacation) must not lower what the period expects yet.
        if (day <= today) skip++
      } else if (state === 'fail') fail++
      if ((state === 'skip' || state === 'fail') && note) reasons[note] = (reasons[note] ?? 0) + 1
      const cell = displayCell(habit, day, state, today, bounds)
      if (cell === 'empty' || cell === 'missed') empty++
      return state ? { day, state: cell, note } : { day, state: cell }
    })

    // Days after the habit ended (archived) expect nothing, like days before it started.
    const elapsed = period.days.filter(
      (d) => d >= started && d <= today && (bounds.end === undefined || d <= bounds.end),
    ).length
    const target = habitTarget(habit)
    const available = Math.max(0, elapsed - skip)
    const expected = target === 7 ? available : Math.min(available, Math.round((elapsed / 7) * target))
    // A "don't" habit with grace: slips inside the weekly grace do not fail the period.
    const avoid = habit.direction === 'avoid'
    const graced =
      avoid && habit.graceScope !== 'day' && st
        ? [...gracedSlips(st, habit.grace ?? 0)].filter((d) => period.days.includes(d)).length
        : 0
    // A weekly habit's Minimo in days (HB1c): a period below `expected` but at its Minimo is held, not missed.
    const minDays = avoid ? null : minimoDays(habit)
    const minimo = minDays === null ? undefined : Math.min(expected, Math.round((elapsed / 7) * minDays))
    const atMinimo = avoid
      ? // A "don't" habit counted per week: kept, but some slips were inside the grace (HB1c).
        expected > 0 && fail - graced <= 0 && graced > 0
      : minimo !== undefined && expected > 0 && done < expected && done >= minimo && minimo > 0
    const hit = avoid ? (expected > 0 ? fail - graced <= 0 : null) : expected > 0 ? done >= expected || atMinimo : null
    const extra = period.days.reduce(
      (n, day) => n + overshootOf(habit, counts?.get(habit.id)?.get(day) ?? 0, slips?.get(habit.id)?.get(day) ?? 0),
      0,
    )
    const row: RecapRow = {
      habit,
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
    if (!isMeasured(habit)) return row
    const measured = measuredRecap(
      row,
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

function measuredRecap(
  row: RecapRow,
  period: RecapPeriod,
  today: string,
  bounds: { start: string; end: string | undefined },
  states: ReadonlyMap<string, HabitDayState> | undefined,
  daySlips: ReadonlyMap<string, number> | undefined,
  weekRow: (monday: string) => RecapRow,
  apps: AppsByWeek | undefined,
): { hit: boolean | null; recap: MeasuredRecap; atMinimo: boolean } {
  const habit = row.habit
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
      .map((monday) => weekRow(monday).measured!.weeks[0]!)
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

export function periodDays(period: RecapPeriod, today: string): number {
  return Math.max(0, Math.min(daysBetween(period.from, today), daysBetween(period.from, period.to)) + 1)
}

export function tallyReasons(rows: readonly RecapRow[]): [string, number][] {
  const all: Record<string, number> = {}
  for (const r of rows) for (const [k, n] of Object.entries(r.reasons)) all[k] = (all[k] ?? 0) + n
  return Object.entries(all).sort((a, b) => b[1] - a[1])
}
