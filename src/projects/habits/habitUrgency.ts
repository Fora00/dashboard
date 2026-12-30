// Why a habit is at risk today: the short amber line on its tile. Pure.
//
// Only while today is still open; "don't" habits and measured habits (app limits, meal diary, sessions,
// chats) are never at risk. The first rule that matches wins:
//   1  week target needs today (weekly habits): days still needed >= days left incl. today
//   2  a daily streak of 3+ days ends tonight
//   3  the 2-day rule: a daily habit empty or missed yesterday, so today is the "never twice" day

import type { Habit, HabitDayState } from '../../lib/db'
import { daysCountText, isDoneState } from './habitLevels'
import { daysBetween, weekStart, type HabitStats } from './habitStats'

export const MIN_STREAK_AT_RISK = 3

const days = (n: number) => `${n} ${n === 1 ? 'giorno' : 'giorni'}`

export function habitUrgency(
  habit: Pick<Habit, 'direction' | 'measure'>,
  stats: Pick<HabitStats, 'target' | 'week' | 'streak' | 'streakUnit' | 'gap'>,
  state: HabitDayState | 'open' | undefined,
  today: string,
): string | undefined {
  if (isDoneState(state) || state === 'skip' || state === 'fail') return undefined
  if (habit.direction === 'avoid' || habit.measure) return undefined

  if (stats.target < 7) {
    const needed = stats.week.expected - stats.week.done
    const left = 7 - daysBetween(weekStart(today), today)
    if (!stats.week.hit && needed > 0 && needed >= left)
      return `serve oggi: ${daysCountText(stats.week.done)}/${stats.week.expected}, restano ${days(left)}`
    return undefined
  }
  if (stats.streakUnit === 'days' && stats.streak >= MIN_STREAK_AT_RISK)
    return `serie di ${stats.streak}: finisce stasera`
  // gap = empty or missed days in a row up to yesterday; a rest day or a done day resets it.
  if (stats.target === 7 && stats.gap >= 1)
    return stats.gap === 1 ? 'ieri saltata: tieni premuto per 🌱' : `${days(stats.gap)} senza: tieni premuto per 🌱`
  return undefined
}
