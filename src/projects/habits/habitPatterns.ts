// HB5c (owner 2026-12-02): the "Pattern" card of a habit page, from the habit's own history and the
// other active habits'. Pure: no React, no Dexie, no AI. Four parts, each null/empty when the data is
// too thin (the card hides whole when all four are).
//
// A scored day (one definition, `scoreOf`): done (Minimo, Pieno, Over) = yes; fail = no; a rest day
// (skip) = left out; an empty past day = no for a habit to do, left out for a "don't" habit (an empty
// day there means the app was not used, not a clean day). Today is left out (still open).
// "Don't" habits: done = a clean or within-limit day, so every part reads the same; measured habits
// (app limits, meal diary) have their states derived from the data and read the same way.
// Weekly habits: an empty day counts as "no", so a weekday's rate is the share of that weekday done,
// proportional to the share of the done days.
//
// Thresholds (all exported):
//  - Together: last 60 days, >= 20 days scored for both habits, >= 5 days in each group (this one done / not),
//    gap >= 20 points, the other habit doing better when this one is done; top 2 by gap.
//  - Weekdays: last 84 days, >= 28 days of history, >= 4 scored days per weekday (>= 4 weekdays with data),
//    best minus worst >= 15 points.
//  - Trend: last 8 complete weeks (>= 6 scored), first half vs second half mean of the week rate (done / expected,
//    capped at 1; weeks fully at rest skipped); +-10 points = up / down, else steady. The 🌱 share (floor days
//    of the done days) first vs second half, >= 5 done days in each half, some 🌱 at all, +-10 points.
//  - Reasons: reasons on failed days in the last 60 days, >= 3 in all, most first, up to 5.

import type { Habit, HabitDayState } from '../../lib/db'
import { addDays, daysBetween, parseDayKey } from '../../lib/dates'
import { habitStartDay } from './habitStore'
import { isDoneState } from './habitLevels'
import { reasonLabel } from './habitStates'
import { isJudged } from './habitJudge'
import type { HabitStats } from './habitStats'

export const TOGETHER_DAYS = 60
export const TOGETHER_MIN_OVERLAP = 20
export const TOGETHER_MIN_GROUP = 5
export const TOGETHER_MIN_GAP = 0.2
export const TOGETHER_MAX = 2
export const WEEKDAY_DAYS = 84
export const WEEKDAY_MIN_HISTORY = 28
export const WEEKDAY_MIN_DAYS = 4
export const WEEKDAY_MIN_GAP = 0.15
export const TREND_MIN_WEEKS = 6
export const TREND_STEP = 0.1
export const FLOOR_MIN_DONE = 5
export const REASONS_DAYS = 60
export const REASONS_MIN = 3
export const REASONS_MAX = 5

/** Italian weekday initials and names, Monday first. */
export const WEEKDAY_INITIALS = ['L', 'M', 'M', 'G', 'V', 'S', 'D'] as const
export const WEEKDAY_NAMES = ['lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato', 'domenica'] as const

type States = ReadonlyMap<string, HabitDayState>
type HabitLike = Pick<Habit, 'createdAt' | 'cycleStart' | 'direction'>

export interface OtherHabit {
  habit: Pick<Habit, 'id' | 'name' | 'emoji' | 'createdAt' | 'cycleStart' | 'direction'>
  states: States
}

export interface TogetherRow {
  id: string
  name: string
  emoji: string
  /** The other habit's done rate on the days this one is done / on the days it is not (0..1). */
  withRate: number
  withoutRate: number
  text: string
  label: string
}

export interface WeekdayPart {
  /** Done rate per weekday, Mon..Sun; null where there are too few scored days. */
  rates: (number | null)[]
  best: number
  worst: number
  text: string
  label: string
}

export type TrendDirection = 'up' | 'steady' | 'down'
export const TREND_ARROW: Record<TrendDirection, string> = { up: '↗', steady: '→', down: '↘' }
const TREND_WORD: Record<TrendDirection, string> = { up: 'in salita', steady: 'stabile', down: 'in calo' }

export interface TrendPart {
  /** The week rates, oldest first (null = a week fully at rest). */
  weeks: (number | null)[]
  direction: TrendDirection
  text: string
  /** 🌱 share of the done days, first vs second half (null when too thin). */
  floor: { before: number; after: number; direction: TrendDirection; text: string } | null
  label: string
}

export interface ReasonRow {
  key: string
  label: string
  count: number
}

export interface Patterns {
  together: TogetherRow[]
  weekdays: WeekdayPart | null
  trend: TrendPart | null
  reasons: ReasonRow[]
}

interface Input {
  habit: HabitLike
  states: States
  notes: ReadonlyMap<string, string>
  stats: Pick<HabitStats, 'lastWeeks'>
  today: string
  others?: readonly OtherHabit[]
}

/** true done, false missed, null left out of the rate (rest day, or a "don't" day nobody logged). */
export function scoreOf(habit: Pick<Habit, 'direction'>, states: States, day: string): boolean | null {
  const st = states.get(day)
  if (isDoneState(st)) return true
  if (st === 'skip' || st === 'unverified') return null
  if (st === 'fail') return false
  return habit.direction === 'avoid' ? null : false
}

const pct = (r: number) => `${Math.round(r * 100)}%`

function windowStart(habit: HabitLike, states: States, today: string, days: number): string {
  const start = habitStartDay(habit, states.keys())
  const from = addDays(today, -days)
  return start > from ? start : from
}

/** Habits that go together: the other habits that do clearly better on the days this one is done. */
export function togetherRows(
  habit: HabitLike,
  states: States,
  others: readonly OtherHabit[],
  today: string,
): TogetherRow[] {
  const from = windowStart(habit, states, today, TOGETHER_DAYS)
  const to = addDays(today, -1)
  const rows: (TogetherRow & { gap: number })[] = []
  for (const o of others) {
    let doneWith = 0
    let nWith = 0
    let doneWithout = 0
    let nWithout = 0
    for (let day = from; day <= to; day = addDays(day, 1)) {
      const mine = scoreOf(habit, states, day)
      const theirs = scoreOf(o.habit, o.states, day)
      if (mine === null || theirs === null) continue
      if (mine) {
        nWith++
        if (theirs) doneWith++
      } else {
        nWithout++
        if (theirs) doneWithout++
      }
    }
    if (nWith + nWithout < TOGETHER_MIN_OVERLAP || nWith < TOGETHER_MIN_GROUP || nWithout < TOGETHER_MIN_GROUP) continue
    const withRate = doneWith / nWith
    const withoutRate = doneWithout / nWithout
    const gap = withRate - withoutRate
    if (gap < TOGETHER_MIN_GAP) continue
    rows.push({
      id: o.habit.id,
      name: o.habit.name,
      emoji: o.habit.emoji,
      withRate,
      withoutRate,
      gap,
      text: `${o.habit.name} ✅ ${pct(withRate)} (altrimenti ${pct(withoutRate)})`,
      label: `${o.habit.name}: fatta il ${pct(withRate)} dei giorni in cui fai questa abitudine, altrimenti il ${pct(withoutRate)}`,
    })
  }
  return rows
    .sort((a, b) => b.gap - a.gap || a.name.localeCompare(b.name))
    .slice(0, TOGETHER_MAX)
    .map(({ gap: _gap, ...row }) => row)
}

/** Done rate per weekday over the last 12 weeks; null when there are < 4 weeks of history or no clear best/worst. */
export function weekdayPart(habit: HabitLike, states: States, today: string): WeekdayPart | null {
  const start = habitStartDay(habit, states.keys())
  const to = addDays(today, -1)
  if (daysBetween(start, to) + 1 < WEEKDAY_MIN_HISTORY) return null
  const from = windowStart(habit, states, today, WEEKDAY_DAYS)
  const done = Array<number>(7).fill(0)
  const seen = Array<number>(7).fill(0)
  for (let day = from; day <= to; day = addDays(day, 1)) {
    const s = scoreOf(habit, states, day)
    if (s === null) continue
    const wd = (parseDayKey(day).getDay() + 6) % 7
    seen[wd]!++
    if (s) done[wd]!++
  }
  const rates = seen.map((n, i) => (n >= WEEKDAY_MIN_DAYS ? done[i]! / n : null))
  const valid = rates.flatMap((r, i) => (r === null ? [] : [{ r, i }]))
  if (valid.length < 4) return null
  const best = valid.reduce((a, b) => (b.r > a.r ? b : a))
  const worst = valid.reduce((a, b) => (b.r < a.r ? b : a))
  if (best.r <= 0 || best.r - worst.r < WEEKDAY_MIN_GAP) return null
  const text = `Meglio ${WEEKDAY_NAMES[best.i]} (${pct(best.r)}), peggio ${WEEKDAY_NAMES[worst.i]} (${pct(worst.r)})`
  const per = rates.map((r, i) => `${WEEKDAY_NAMES[i]} ${r === null ? 'pochi dati' : pct(r)}`).join(', ')
  return { rates, best: best.i, worst: worst.i, text, label: `${text}. Per giorno: ${per}` }
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length
const direction = (diff: number): TrendDirection =>
  diff >= TREND_STEP ? 'up' : diff <= -TREND_STEP ? 'down' : 'steady'

/** The last complete weeks' done rate with a direction (first half vs second half), plus the 🌱 share moving. */
export function trendPart(states: States, stats: Pick<HabitStats, 'lastWeeks'>): TrendPart | null {
  const weeks = stats.lastWeeks.slice(-8)
  const rates = weeks.map((w) => (isJudged(w.status) && w.expected > 0 ? Math.min(1, w.done / w.expected) : null))
  if (rates.filter((r) => r !== null).length < TREND_MIN_WEEKS) return null
  const half = Math.floor(weeks.length / 2)
  const firstR = rates.slice(0, half).filter((r): r is number => r !== null)
  const lastR = rates.slice(weeks.length - half).filter((r): r is number => r !== null)
  if (firstR.length === 0 || lastR.length === 0) return null
  const dir = direction(mean(lastR) - mean(firstR))
  const text = `${TREND_ARROW[dir]} ${pct(mean(firstR))} → ${pct(mean(lastR))}`

  const share = (ws: typeof weeks) => {
    let done = 0
    let floor = 0
    for (const w of ws)
      for (let i = 0; i < 7; i++) {
        const st = states.get(addDays(w.start, i))
        if (isDoneState(st)) done++
        if (st === 'floor') floor++
      }
    return { done, floor }
  }
  const a = share(weeks.slice(0, half))
  const b = share(weeks.slice(weeks.length - half))
  let floor: TrendPart['floor'] = null
  if (a.done >= FLOOR_MIN_DONE && b.done >= FLOOR_MIN_DONE && a.floor + b.floor > 0) {
    const before = a.floor / a.done
    const after = b.floor / b.done
    const fd = direction(after - before)
    floor = { before, after, direction: fd, text: `🌱 ${TREND_ARROW[fd]} ${pct(before)} → ${pct(after)}` }
  }
  const label =
    `Ultime ${weeks.length} settimane: ${TREND_WORD[dir]}, dal ${pct(mean(firstR))} al ${pct(mean(lastR))}` +
    (floor ? `. Giorni al minimo: ${TREND_WORD[floor.direction]}, dal ${pct(floor.before)} al ${pct(floor.after)}` : '')
  return { weeks: rates, direction: dir, text, floor, label }
}

/** Reasons given on failed days (Saltato or a slip) in the last 60 days, most first. */
export function reasonRows(states: States, notes: ReadonlyMap<string, string>, today: string): ReasonRow[] {
  const since = addDays(today, -(REASONS_DAYS - 1))
  const counts = new Map<string, number>()
  for (const [day, note] of notes) {
    if (day < since || day > today || !note || states.get(day) !== 'fail') continue
    counts.set(note, (counts.get(note) ?? 0) + 1)
  }
  const total = [...counts.values()].reduce((a, b) => a + b, 0)
  if (total < REASONS_MIN) return []
  return [...counts]
    .map(([key, count]) => ({ key, label: reasonLabel(key), count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, REASONS_MAX)
}

export function habitPatterns({ habit, states, notes, stats, today, others = [] }: Input): Patterns {
  return {
    together: togetherRows(habit, states, others, today),
    weekdays: weekdayPart(habit, states, today),
    trend: trendPart(states, stats),
    reasons: reasonRows(states, notes, today),
  }
}

export const hasPatterns = (p: Patterns): boolean =>
  p.together.length > 0 || p.weekdays !== null || p.trend !== null || p.reasons.length > 0
