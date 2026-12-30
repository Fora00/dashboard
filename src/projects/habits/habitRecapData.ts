// Pure recap of all habits over a week or a month: counts per state, what the
// period expected, whether the target was reached, and the reasons given for
// rest days and misses. Feeds the Week and Month views and, later, /settimana.

import type { Habit, HabitAppLimit, HabitDayState } from '../../lib/db'
import { isAppLimits, type AppsByWeek } from './habitMeasure'
import {
  gracedSlips,
  isNewRules,
  judgeDays,
  judgeWeek,
  weekGrace,
  type MeasuredWeek,
  type WeekVerdict,
} from './habitJudge'
import { dayKey } from './habitStore'
import { overshootOf } from './habitStates'
import { displayCell, habitBounds, type DisplayCell } from './habitDayStates'
import { habitLevelKind, isDoneState, isWeekDaysKind, weekDayWeight } from './habitLevels'
import { daysBetween, shiftDayKey, weekStart } from './habitStats'
import { habitOn } from './habitVersions'

export type { MeasuredWeek }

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
  // From 2027 a month is the sum of its weeks: the ones whose Monday falls in it (owner, 2026-12-30).
  // December 2026 stays 1-31, so 1-3 January 2027 (the week of 28/12) are in no month.
  if (month >= '2027-01') {
    const mondays = days.filter((d) => weekStart(d) === d)
    const whole = mondays.flatMap((m) => Array.from({ length: 7 }, (_, i) => shiftDayKey(m, i)))
    return { kind, from: whole[0]!, to: whole.at(-1)!, days: whole }
  }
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
  /** One week from 4/1/2027 on: its verdict (habitJudge.ts). Absent for older weeks and for months. */
  status?: WeekVerdict
  /** The part of `expected` due by today (a running week; else the same as `expected`). */
  due: number
  /** A period of whole weeks from 4/1/2027 on: how its weeks went. */
  weeks?: { hit: number; judged: number; unverified: number }
  /** Slips tolerated by the habit's grace in this period (avoid habits). */
  graceUsed: number
  /** reason -> times, over rest days and misses. */
  reasons: Record<string, number>
  /** Overshoot: taps above the goal (or slips above the limit), summed over the period's days. */
  extra: number
  /** Measured habits only (habitMeasure.ts): the weeks judged on data. `hit` above is then the measured verdict. */
  measured?: MeasuredRecap
}

export interface MeasuredRecap {
  kind: 'app-limits'
  /** Daily minutes per app. */
  limits: HabitAppLimit[]
  /** Week: the one week. Month: the weeks starting in the month, up to today, while the habit ran. */
  weeks: MeasuredWeek[]
  /** Slips ticked over those weeks, and the minimum proven over the verified ones. */
  manual: number
  verified: number
  verifiedWeeks: number
  hitWeeks: number
  /** Weeks that expected something but have no data (apps answer, measured days). */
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
  /** Sunday apps answers by week, for app-limits habits; missing = every week unverified. */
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
    // Days before 4/1/2027 group by their rules (judgeDays); from it on every week is judged whole (judgeWeek).
    const groups = new Map<Habit, string[]>()
    const newWeeks = new Set<string>()
    let judged: Habit = habit
    let measuredRules: Habit | undefined
    const cells: RecapRow['cells'] = period.days.map((day) => {
      const state = st?.get(day)
      const note = nt?.get(day)
      const rules = weekRules(day)
      if (isNewRules(day)) {
        // A month asks nothing yet for its weeks still to come.
        if (period.kind === 'week' || weekStart(day) <= today) newWeeks.add(weekStart(day))
      } else {
        const g = groups.get(rules)
        if (g) g.push(day)
        else groups.set(rules, [day])
      }
      judged = rules
      if (isAppLimits(rules)) measuredRules = rules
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
    const gracedAll = st ? gracedSlips(st, (monday) => weekGrace(habitOn(habit, monday))) : new Set<string>()
    const judgeInput = { habit, states: st, slips: slips?.get(habit.id), apps, today }
    const weeks = [...newWeeks].map((monday) => judgeWeek(judgeInput, monday))
    const judgedGroups = [
      ...[...groups].map(([rules, days]) => {
        const j = judgeDays(rules, days, st, started, bounds.end, today, gracedAll)
        return { ...j, due: j.expected }
      }),
      ...weeks,
    ]
    const one = judgedGroups.length === 1 ? judgedGroups[0]! : null
    const expected = judgedGroups.reduce((n, g) => n + g.expected, 0)
    const due = judgedGroups.reduce((n, g) => n + g.due, 0)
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
      due,
      ...(period.kind === 'week' && weeks[0] ? { status: weeks[0].status } : {}),
      ...(period.kind === 'month' && groups.size === 0
        ? {
            weeks: {
              hit: weeks.filter((w) => w.hit).length,
              judged: weeks.filter((w) => w.hit !== null).length,
              unverified: weeks.filter((w) => w.status === 'unverified').length,
            },
          }
        : {}),
      graceUsed: graced,
      reasons,
      extra,
    }
    if (!measuredRules) return row
    const measured = measuredRecap(
      row,
      measuredRules,
      period,
      today,
      bounds,
      (monday) => judgeWeek(judgeInput, monday).measured,
    )
    return { ...row, hit: measured.hit, atMinimo: measured.atMinimo, measured: measured.recap }
  })
}

function measuredRecap(
  row: RecapRow,
  /** The rules the period's measured weeks are judged by (a week: its Monday's). */
  habit: Habit,
  period: RecapPeriod,
  today: string,
  bounds: { start: string; end: string | undefined },
  judge: (monday: string) => MeasuredWeek | undefined,
): { hit: boolean | null; recap: MeasuredRecap; atMinimo: boolean } {
  const mondays =
    period.kind === 'week'
      ? [period.from]
      : period.days.filter(
          (d) =>
            weekStart(d) === d &&
            d <= today &&
            shiftDayKey(d, 6) >= bounds.start &&
            (bounds.end === undefined || d <= bounds.end),
        )
  // A week whose Monday's rules were not measured has no measured verdict (HB-AUTO B).
  const weeks = mondays.flatMap((monday) => judge(monday) ?? [])
  const verifiedWeeks = weeks.filter((w) => (w.status ? w.hit !== null : w.evidence !== null && w.manualHit !== null))
  const recap: MeasuredRecap = {
    kind: 'app-limits',
    limits: habit.measureLimits ?? [],
    weeks,
    manual: weeks.reduce((n, w) => n + w.manual, 0),
    verified: verifiedWeeks.reduce((n, w) => n + (w.evidence?.verified ?? 0), 0),
    verifiedWeeks: verifiedWeeks.length,
    hitWeeks: verifiedWeeks.filter((w) => w.hit).length,
    unverifiedWeeks: weeks.filter((w) =>
      w.status ? w.status === 'unverified' : w.evidence === null && w.manualHit !== null,
    ).length,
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
