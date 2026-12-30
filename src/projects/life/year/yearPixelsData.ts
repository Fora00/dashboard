// OF9 "Anno in pixel": one square per day of the year, coloured by how full the day was. Pure.
// A day's fullness is the mean of what was logged that day:
//   habits: done days (Minimo, Pieno, Over) of the "do" habits running that day, against what they
//           ask per day (target / 7; a weekly habit asks less each day), capped at 1;
//   Oggi:   focus lines done of planned (slots 0-2, cancelled lines left out).
// A habit on a rest day asks nothing that day, and the marks of the "don't" habits say nothing about how
// full it was. Empty (null) = nothing logged that day, or only rest (`rest`). Counts only.
import type { Habit, HabitCheck, LifeDayFocus } from '../../../lib/db'
import { addDays, parseDayKey } from '../../../lib/dates'
import { isFocusLine } from '../model/dayFocus.ts'
import { habitBounds, habitDaysMaps } from '../../habits/habitDayStates'
import { inArchiveGap, NEW_RULES_FROM } from '../../habits/habitJudge'
import { isDoneState } from '../../habits/habitLevels'
import { habitOn } from '../../habits/habitVersions'
import { habitTarget } from '../../habits/habitStats'

export interface PixelDay {
  day: string
  /** 1-4, or null when nothing was logged (or the day is in the future). */
  level: 1 | 2 | 3 | 4 | null
  /** 0-1, null like level. */
  score: number | null
  future: boolean
  /** Nothing to measure, but a rest day was marked on purpose. */
  rest: boolean
}

export interface PixelWeek {
  /** Monday of the row. */
  week: string
  /** Seven slots, Monday first; null outside the year. */
  days: (PixelDay | null)[]
}

const DONE = new Set([undefined, 'done', 'floor', 'over'])

export function levelOf(score: number): 1 | 2 | 3 | 4 {
  return score < 0.25 ? 1 : score < 0.5 ? 2 : score < 0.75 ? 3 : 4
}

export function yearPixels(
  year: number,
  today: string,
  habits: readonly Habit[],
  checks: readonly HabitCheck[],
  focus: readonly LifeDayFocus[],
): PixelWeek[] {
  const doHabits = habits.filter((h) => h.direction !== 'avoid')
  const bounds = new Map(doHabits.map((h) => [h.id, habitBounds(h)]))
  const doneByDay = new Map<string, number>()
  const loggedDay = new Set<string>()
  const resting = new Map<string, Set<string>>()
  const doIds = new Set(doHabits.map((h) => h.id))
  // From 4/1/2027 a day is read as the Habits page reads it (taps still short of the goal are not done, a day
  // without data asks nothing); the days before keep their colour.
  const { states } = habitDaysMaps(doHabits, checks, today)
  for (const h of doHabits)
    for (const [day, st] of states.get(h.id) ?? []) {
      if (day < NEW_RULES_FROM || !day.startsWith(`${year}-`)) continue
      if (st === 'skip' || st === 'unverified') resting.set(day, (resting.get(day) ?? new Set()).add(h.id))
      else loggedDay.add(day)
      if (isDoneState(st)) doneByDay.set(day, (doneByDay.get(day) ?? 0) + 1)
    }
  for (const c of checks) {
    if (!c.day.startsWith(`${year}-`) || c.day >= NEW_RULES_FROM) continue
    if (!doIds.has(c.habitId)) continue
    if (c.status === 'skip') {
      resting.set(c.day, (resting.get(c.day) ?? new Set()).add(c.habitId))
      continue
    }
    loggedDay.add(c.day)
    if (DONE.has(c.status)) doneByDay.set(c.day, (doneByDay.get(c.day) ?? 0) + 1)
  }
  const oggi = new Map<string, { done: number; planned: number }>()
  for (const f of focus) {
    if (!f.day.startsWith(`${year}-`) || !isFocusLine(f)) continue
    const o = oggi.get(f.day) ?? { done: 0, planned: 0 }
    o.planned++
    if (f.done) o.done++
    oggi.set(f.day, o)
  }
  const dayOf = (day: string): PixelDay => {
    const future = day > today
    const rest = !future && resting.has(day)
    if (future || (!loggedDay.has(day) && !oggi.has(day))) return { day, level: null, score: null, future, rest }
    const parts: number[] = []
    if (loggedDay.has(day)) {
      let asked = 0
      for (const h of doHabits) {
        if (resting.get(day)?.has(h.id)) continue
        const b = bounds.get(h.id)!
        if (b.start <= day && (!b.end || day <= b.end) && !inArchiveGap(h, day))
          asked += habitTarget(day < NEW_RULES_FROM ? h : habitOn(h, day)) / 7
      }
      if (asked > 0) parts.push(Math.min(1, (doneByDay.get(day) ?? 0) / asked))
    }
    const o = oggi.get(day)
    if (o && o.planned) parts.push(o.done / o.planned)
    if (!parts.length) return { day, level: null, score: null, future, rest }
    const score = parts.reduce((a, b) => a + b, 0) / parts.length
    return { day, level: levelOf(score), score, future, rest: false }
  }
  const first = `${year}-01-01`
  const last = `${year}-12-31`
  const dow = (parseDayKey(first).getDay() + 6) % 7
  const weeks: PixelWeek[] = []
  for (let monday = addDays(first, -dow); monday <= last; monday = addDays(monday, 7)) {
    weeks.push({
      week: monday,
      days: Array.from({ length: 7 }, (_, i) => {
        const d = addDays(monday, i)
        return d < first || d > last ? null : dayOf(d)
      }),
    })
  }
  return weeks
}
