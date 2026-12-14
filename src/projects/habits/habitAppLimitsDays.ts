// The automatic day marks of app-limits habits (📵, owner 14/12/2026; see
// habitAutomatic.ts): from AUTOMATIC_FROM, every complete measured day of
// iPhone screen time (life_screen_days, partial: false) gets one synthetic
// HabitCheck (`auto: 'app-limits'`), in memory only, never stored or synced:
// - 0 extensions -> kept (a plain done check);
// - n >= 1 -> slipped: a 'fail' check with count n (the day's slips, so the
//   daily grace and the calendar read it like a slip count typed by hand).
// A day's extensions = sum over the limits of ceil((minutes - limit) / 15)
// (habitMeasure.ts dayExtensions), the same per-day rule as the week evidence,
// so the sum of the marks of a week is that week's `verified`.
// Today (partial) and days with no measured data get no mark. Only days inside
// the habit's life (start to end, never after today). Pure.

import type { Habit, HabitCheck, LifeScreenDayData } from '../../lib/db'
import { AUTOMATIC_FROM, isAutomatic, isAutomaticOn } from './habitAutomatic'
import { withMealDiaryChecks } from './habitMealDiary'
import { dayExtensions, isAppLimits } from './habitMeasure'
import { habitEndDay, habitStartDay } from './habitStore'

/** The id of an automatic app-limits mark (stable, so React keys and dedupes stay calm). */
export function appLimitsCheckId(habitId: string, day: string): string {
  return `auto:app-limits:${habitId}:${day}`
}

/** One synthetic check per app-limits habit and complete measured day from AUTOMATIC_FROM. */
export function appLimitsDayChecks(
  habits: readonly Habit[],
  screen: ReadonlyMap<string, LifeScreenDayData>,
  today: string,
): HabitCheck[] {
  const out: HabitCheck[] = []
  for (const h of habits) {
    if (!isAppLimits(h)) continue
    const startDay = habitStartDay(h)
    const start = startDay > AUTOMATIC_FROM ? startDay : AUTOMATIC_FROM
    const end = habitEndDay(h)
    const last = end !== undefined && end < today ? end : today
    for (const [day, data] of screen) {
      if (data.partial || day < start || day > last) continue
      const n = dayExtensions(h.measureLimits ?? [], data)
      const id = appLimitsCheckId(h.id, day)
      out.push(
        n === 0
          ? { id, habitId: h.id, day, createdAt: 0, auto: 'app-limits' }
          : { id, habitId: h.id, day, createdAt: 0, auto: 'app-limits', status: 'fail', count: Math.min(99, n) },
      )
    }
  }
  return out
}

/**
 * Every check the day states are derived from: the stored ones, minus the hand
 * checks of automatic habits from AUTOMATIC_FROM (ignored, never deleted), plus
 * the meal diary's ticks and the app-limits day marks. Before AUTOMATIC_FROM
 * nothing changes: hand checks count and win over the diary, as recorded.
 */
export function withAutomaticChecks(
  habits: readonly Habit[],
  stored: readonly HabitCheck[],
  data: {
    mealCounts?: ReadonlyMap<string, number> | undefined
    screen?: ReadonlyMap<string, LifeScreenDayData> | undefined
  },
  today: string,
): HabitCheck[] {
  const automatic = new Map(habits.filter(isAutomatic).map((h) => [h.id, h]))
  if (automatic.size === 0) return stored as HabitCheck[]
  const kept = stored.filter((c) => {
    const h = automatic.get(c.habitId)
    return !h || !isAutomaticOn(h, c.day)
  })
  const withMeals = data.mealCounts ? withMealDiaryChecks(habits, kept, data.mealCounts, today) : kept
  const marks = data.screen ? appLimitsDayChecks(habits, data.screen, today) : []
  return marks.length ? [...withMeals, ...marks] : withMeals
}
