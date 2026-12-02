import type { Habit, HabitCheck, LifeEntry, LifePlan } from './db'
import { deriveHabitDays } from '../projects/habits/habitDaysData'
import { habitEndDay } from '../projects/habits/habitStore'
import { isLongRunning, isOver, localDay, romeDate } from '../projects/events/model'
import type { EventItem } from '../projects/events/types'
import { summarizeWeek } from '../projects/life/model/summary'
import { isDoneState } from '../projects/habits/habitLevels'

// Pure helpers behind Home's "Today" panel (UI4). No React, no Dexie: the
// panel reads local tables and hands the rows here.

export interface HabitProgress {
  done: number
  /** "Do" habits that count today: active, started, not ended, not on a rest day. */
  total: number
  /** total - done: what is still to do today (never "don't" habits, never rest days). */
  remaining: number
}

/**
 * Today's habit progress, derived like the Habits page (deriveHabitDays): done =
 * state 'done', 'floor' or 'over' (partial multi-tap and misses are not done); a rest day
 * ('skip') leaves the habit out; "don't" habits are kept unless a slip, so they
 * are never remaining; archived, not-yet-started and ended habits do not count.
 * Home's badge and Today panel both read this.
 */
export function habitProgress(habits: readonly Habit[], checks: readonly HabitCheck[], day: string): HabitProgress {
  const data = deriveHabitDays(habits, checks, day)
  let done = 0
  let total = 0
  for (const h of data.active) {
    if (h.direction === 'avoid') continue
    const end = habitEndDay(h)
    if (end !== undefined && end < day) continue
    const st = data.states.get(h.id)?.get(day)
    if (st === 'skip') continue
    total++
    if (isDoneState(st)) done++
  }
  return { done, total, remaining: total - done }
}

/**
 * The next `limit` events still to come: not over, not already running since
 * an earlier day (those are exhibitions, not "next"), soonest first.
 */
export function nextEvents(events: readonly EventItem[], now: number, limit = 3): EventItem[] {
  return events
    .filter((e) => !isOver(e, now) && !isLongRunning(e, now))
    .slice()
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start) || a.title.localeCompare(b.title))
    .slice(0, limit)
}

/** Short "when" for a card row: "Today 19:30", "Tomorrow", "Sat 12 Oct". */
export function eventWhen(e: EventItem, now: number): string {
  const day = localDay(e.start)
  const today = romeDate(now)
  const tomorrow = romeDate(now + 24 * 3600 * 1000)
  const time = e.allDay ? '' : ` ${e.start.slice(11, 16)}`
  if (day <= today) return `Today${time}`
  if (day === tomorrow) return `Tomorrow${time}`
  const d = new Date(`${day}T12:00:00Z`)
  const label = new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  })
  return `${label.format(d).replace(',', '')}${time}`
}

export interface LifeToday {
  focusTotal: number
  focusDone: number
  /** First focus items not yet done, for the card's lines. */
  focusOpen: string[]
}

/** Life focus progress of the plan's week (entries are that week's). */
export function lifeToday(plan: LifePlan, entries: readonly LifeEntry[], today: string): LifeToday {
  const s = summarizeWeek(plan, entries, today)
  const open = plan.focus.filter((f) => !s.focusDone.has(f.id) && !s.focusCancelled.has(f.id))
  return {
    focusTotal: s.focusTotal,
    focusDone: s.focusDone.size,
    focusOpen: open.slice(0, 2).map((f) => f.title),
  }
}
