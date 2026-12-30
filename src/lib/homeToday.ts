import type { Habit, HabitCheck } from './db'
import { deriveHabitDays } from '../projects/habits/habitDaysData'

// Pure helper behind the nav's Habits badge (useNavBadges). No React, no Dexie.

export interface HabitProgress {
  done: number
  /** "Do" habits that count today: active, started, not ended, not on a rest day. */
  total: number
  /** total - done: what is still to do today (never "don't" habits, never rest days). */
  remaining: number
}

/**
 * Today's habit progress, the Habits page's own count (deriveHabitDays): done =
 * state 'done', 'floor' or 'over' (partial multi-tap and misses are not done); a rest day
 * ('skip') leaves the habit out; "don't" habits are kept unless a slip, so they
 * are never remaining; archived, not-yet-started and ended habits do not count.
 */
export function habitProgress(habits: readonly Habit[], checks: readonly HabitCheck[], day: string): HabitProgress {
  const { doneToday: done, totalToday: total } = deriveHabitDays(habits, checks, day)
  return { done, total, remaining: total - done }
}
