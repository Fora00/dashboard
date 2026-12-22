// How urgent a habit is today, for ordering the tiles (Habits page). Pure.
//
// Groups: 'risk' (open today and something is at stake), 'open' (the other open ones),
// 'done' (already done at any level, rest day or missed today: they sink to the bottom).
// At-risk rules, only while today is still open; "don't" habits and measured habits
// (app limits, money, meal diary) are never at risk:
//   0  week target needs today (weekly habits): days still needed >= days left incl. today
//   1  a daily streak of 3+ days ends tonight
//   2  the 2-day rule: a daily habit empty or missed yesterday, so today is the "never twice" day
// A habit that matches several rules shows the lowest-numbered one. Within a group the caller's
// order is kept (stable sort); risk tiles are ordered by priority first, then by that order.

import type { Habit, HabitDayState } from '../../lib/db'
import { daysCountText, isDoneState } from './habitLevels'
import { daysBetween, weekStart, type HabitStats } from './habitStats'

export type UrgencyGroup = 'risk' | 'open' | 'done'

export interface Urgency {
  group: UrgencyGroup
  /** Short line for an at-risk tile. */
  reason?: string
  /** Lower = more urgent; 0 for week target, 1 for streak, 2 for 2-day rule, 3 for non-risk. */
  priority: number
}

export const MIN_STREAK_AT_RISK = 3

const days = (n: number) => `${n} ${n === 1 ? 'giorno' : 'giorni'}`

export function habitUrgency(
  habit: Pick<Habit, 'direction' | 'measure'>,
  stats: Pick<HabitStats, 'target' | 'week' | 'streak' | 'streakUnit' | 'gap'>,
  state: HabitDayState | 'open' | undefined,
  today: string,
): Urgency {
  if (isDoneState(state) || state === 'skip' || state === 'fail') return { group: 'done', priority: 3 }
  const none: Urgency = { group: 'open', priority: 3 }
  if (habit.direction === 'avoid' || habit.measure) return none

  if (stats.target < 7) {
    const needed = stats.week.expected - stats.week.done
    const left = 7 - daysBetween(weekStart(today), today)
    if (!stats.week.hit && needed > 0 && needed >= left)
      return {
        group: 'risk',
        priority: 0,
        reason: `serve oggi: ${daysCountText(stats.week.done)}/${stats.week.expected}, restano ${days(left)}`,
      }
    return none
  }
  if (stats.streakUnit === 'days' && stats.streak >= MIN_STREAK_AT_RISK)
    return { group: 'risk', priority: 1, reason: `serie di ${stats.streak}: finisce stasera` }
  // gap = empty or missed days in a row up to yesterday; a rest day or a done day resets it.
  if (stats.target === 7 && stats.gap >= 1)
    return {
      group: 'risk',
      priority: 2,
      reason: stats.gap === 1 ? 'ieri saltata: mai due volte' : `${days(stats.gap)} senza: riprendi oggi`,
    }
  return none
}

const GROUP_RANK: Record<UrgencyGroup, number> = { risk: 0, open: 1, done: 2 }

/** Orders entries risk (by priority) → open → done, keeping the given order inside each tier. */
export function orderToday<T extends { urgency: Urgency }>(entries: readonly T[]): T[] {
  return entries
    .map((e, i) => ({ e, i }))
    .sort(
      (a, b) =>
        GROUP_RANK[a.e.urgency.group] - GROUP_RANK[b.e.urgency.group] ||
        a.e.urgency.priority - b.e.urgency.priority ||
        a.i - b.i,
    )
    .map((x) => x.e)
}
