// The automatic day marks of app-limits habits (📵, owner 14/12/2026; see
// habitAutomatic.ts): from automaticFrom('app-limits'), every complete measured day of
// iPhone screen time (life_screen_days, partial: false) gets one synthetic
// HabitCheck (`auto: 'app-limits'`), in memory only, never stored or synced:
// - 0 extensions -> kept (a plain done check);
// - n >= 1 -> slipped: a 'fail' check with count n (the day's slips, so the
//   daily grace and the calendar read it like a slip count typed by hand).
// A day's extensions = sum over the limits of ceil((minutes - limit) / 15)
// (habitMeasure.ts dayExtensions), the same per-day rule as the week evidence,
// so the sum of the marks of a week is that week's `verified`.
// Today (partial) and days with no measured data get no mark. Only days inside
// the habit's life (start to end, never after today). Each day reads the
// habit's rules valid that day (habitVersions.ts habitOn): its measure and its
// limits, so a limit changed today marks days from today on. Pure.

import type { Habit, HabitCheck, LifeAutoDayData, LifeScreenDayData } from '../../lib/db'
import { addDays } from '../../lib/dates'
import { autoDaysChecks, dataDay, isAutoDaysMeasure, isProvisionalDay } from './habitAutoDays'
import { automaticFrom, everAutomatic, isAutomaticOn } from './habitAutomatic'
import { everHad, habitOn } from './habitVersions'
import { withMealDiaryChecks } from './habitMealDiary'
import { dayExtensions, isAppLimits } from './habitMeasure'
import { habitEndDay, habitStartDay, NEW_RULES_FROM } from './habitStore'

/** The id of an automatic app-limits mark (stable, so React keys and dedupes stay calm). */
export function appLimitsCheckId(habitId: string, day: string): string {
  return `auto:app-limits:${habitId}:${day}`
}

/** One synthetic check per app-limits habit and complete measured day from its automatic start. */
export function appLimitsDayChecks(
  habits: readonly Habit[],
  screen: ReadonlyMap<string, LifeScreenDayData>,
  today: string,
): HabitCheck[] {
  const out: HabitCheck[] = []
  for (const h of habits) {
    if (!everHad(h, isAppLimits)) continue
    const startDay = habitStartDay(h)
    const from = automaticFrom('app-limits')!
    const start = startDay > from ? startDay : from
    const end = habitEndDay(h)
    const last = end !== undefined && end < today ? end : today
    for (const [day, data] of screen) {
      if (data.partial || day < start || day > last) continue
      const rules = habitOn(h, day)
      if (!isAppLimits(rules) || !isAutomaticOn(h, day)) continue
      const n = dayExtensions(rules.measureLimits ?? [], data)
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
 * The past days of an automatic habit the Mac has not sent data for (RV8): 'unverified' marks, so no view reads
 * them as missed. App limits: a day with no whole measured day. Sessions and chats: the days from the last one
 * the file carries (that one was still growing when the file was made). Never today, never before 4/1/2027. The
 * meal diary needs none: its data is made here.
 */
export function unverifiedChecks(
  habits: readonly Habit[],
  data: {
    screen?: ReadonlyMap<string, LifeScreenDayData> | undefined
    autoDays?: ReadonlyMap<string, LifeAutoDayData> | undefined
  },
  today: string,
): HabitCheck[] {
  const out: HabitCheck[] = []
  if (today <= NEW_RULES_FROM) return out
  for (const h of habits) {
    if (!everHad(h, (r) => isAppLimits(r) || isAutoDaysMeasure(r))) continue
    const startDay = habitStartDay(h)
    const end = habitEndDay(h)
    for (let day = startDay > NEW_RULES_FROM ? startDay : NEW_RULES_FROM; day < today; day = addDays(day, 1)) {
      if (end !== undefined && day > end) break
      if (!isAutomaticOn(h, day)) continue
      const rules = habitOn(h, day)
      let missing: boolean
      if (isAppLimits(rules)) {
        const d = data.screen?.get(day)
        missing = !d || !!d.partial
      } else if (isAutoDaysMeasure(rules)) missing = day >= dataDay(rules, data.autoDays, today)
      else continue
      const auto = rules.measure as NonNullable<HabitCheck['auto']>
      if (missing)
        out.push({ id: `auto:none:${h.id}:${day}`, habitId: h.id, day, createdAt: 0, auto, status: 'unverified' })
    }
  }
  return out
}

/**
 * Every check the day states are derived from: the stored ones, minus the hand
 * checks of automatic habits from their automatic start (ignored, never deleted; rest days kept), plus
 * the meal diary's ticks, the app-limits day marks and the HB-AUTO2 marks (Notion sessions, chats reached:
 * habitAutoDays.ts). Before it
 * nothing changes: hand checks count and win over the diary, as recorded.
 */
export function withAutomaticChecks(
  habits: readonly Habit[],
  stored: readonly HabitCheck[],
  data: {
    mealCounts?: ReadonlyMap<string, number> | undefined
    screen?: ReadonlyMap<string, LifeScreenDayData> | undefined
    autoDays?: ReadonlyMap<string, LifeAutoDayData> | undefined
  },
  today: string,
): HabitCheck[] {
  const automatic = new Map(habits.filter(everAutomatic).map((h) => [h.id, h]))
  if (automatic.size === 0) return stored as HabitCheck[]
  // A pause (owner, 18/12/2026): a stored rest day ('skip', set from 🏖 Pausa) is the one hand mark an
  // automatic day keeps, and it wins over the data of that day (a slip or a session do not count).
  const rest = new Set<string>()
  const provisional = new Set<string>()
  const kept = stored.filter((c) => {
    const h = automatic.get(c.habitId)
    if (!h || !isAutomaticOn(h, c.day)) return true
    // A session ticked by hand counts until Notion's data covers that day.
    if (c.status === undefined && isProvisionalDay(h, c.day, data.autoDays, today)) {
      provisional.add(`${c.habitId}|${c.day}`)
      return true
    }
    if (c.status !== 'skip') return false
    rest.add(`${c.habitId}|${c.day}`)
    return true
  })
  const withMeals = data.mealCounts ? withMealDiaryChecks(habits, kept, data.mealCounts, today) : kept
  const marks = [
    ...(data.screen ? appLimitsDayChecks(habits, data.screen, today) : []),
    ...(data.autoDays ? autoDaysChecks(habits, data.autoDays, today) : []),
  ]
  const marked = new Set([...provisional, ...marks.map((c) => `${c.habitId}|${c.day}`)])
  marks.push(...unverifiedChecks(habits, data, today).filter((c) => !marked.has(`${c.habitId}|${c.day}`)))
  const shown = marks.filter((c) => !rest.has(`${c.habitId}|${c.day}`))
  return shown.length ? [...withMeals, ...shown] : withMeals
}
