// OF9 "Anno in pixel": one square per day of the year, coloured by how full the day was. Pure.
// A day's fullness is the mean of what was logged that day:
//   habits: done days (Minimo, Pieno, Over) of the "do" habits running that day, against what they
//           ask per day (target / 7; a weekly habit asks less each day), capped at 1;
//   Oggi:   focus lines done of planned (slots 0-2, cancelled lines left out).
// Empty (null) = nothing logged that day. Counts only.
import type { Habit, HabitCheck, LifeDayFocus } from '../../../lib/db'
import { addDays, parseDayKey } from '../../../lib/dates'
import { habitBounds } from '../../habits/habitDayStates'
import { habitTarget } from '../../habits/habitStats'

export interface PixelDay {
  day: string
  /** 1-4, or null when nothing was logged (or the day is in the future). */
  level: 1 | 2 | 3 | 4 | null
  /** 0-1, null like level. */
  score: number | null
  future: boolean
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
  const doIds = new Set(doHabits.map((h) => h.id))
  for (const c of checks) {
    if (!c.day.startsWith(`${year}-`)) continue
    loggedDay.add(c.day)
    if (doIds.has(c.habitId) && DONE.has(c.status)) doneByDay.set(c.day, (doneByDay.get(c.day) ?? 0) + 1)
  }
  const oggi = new Map<string, { done: number; planned: number }>()
  for (const f of focus) {
    if (!f.day.startsWith(`${year}-`) || f.slot > 2 || f.cancelled) continue
    const o = oggi.get(f.day) ?? { done: 0, planned: 0 }
    o.planned++
    if (f.done) o.done++
    oggi.set(f.day, o)
  }
  const dayOf = (day: string): PixelDay => {
    const future = day > today
    if (future || (!loggedDay.has(day) && !oggi.has(day))) return { day, level: null, score: null, future }
    const parts: number[] = []
    if (loggedDay.has(day)) {
      let asked = 0
      for (const h of doHabits) {
        const b = bounds.get(h.id)!
        if (b.start <= day && (!b.end || day <= b.end)) asked += habitTarget(h) / 7
      }
      if (asked > 0) parts.push(Math.min(1, (doneByDay.get(day) ?? 0) / asked))
    }
    const o = oggi.get(day)
    if (o && o.planned) parts.push(o.done / o.planned)
    if (!parts.length) return { day, level: null, score: null, future }
    const score = parts.reduce((a, b) => a + b, 0) / parts.length
    return { day, level: levelOf(score), score, future }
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
