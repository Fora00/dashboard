import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../lib/db'
import { deriveHabitDays, type HabitDaysData } from './habitDaysData'
import { appsByWeek, withScreen, type AppsByWeek } from './habitMeasure'
import { readHabitChecks, readHabits } from './readHabitChecks'
import { readAutoDays, readScreenDays } from './readScreenDays'
import { isAutoDaysMeasure } from './habitAutoDays'
import { isSlipMeasure } from './habitMealDiary'
import { everHad } from './habitVersions'

export { readScreenDays }

/** Sunday apps answers by week, plus the measured days (`.screen`), live
 *  (only read when some habit is measured; Dexie only). */
export function useAppsByWeek(needed: boolean): AppsByWeek | undefined {
  return useLiveQuery(async () => {
    if (!needed) return new Map()
    const [weeks, entries, screen] = await Promise.all([
      db.lifeWeeks.toArray(),
      db.lifeEntries.filter((e) => e.kind === 'sunday' && e.ref === 'screen-apps').toArray(),
      readScreenDays(),
    ])
    return withScreen(appsByWeek(weeks, entries), screen)
  }, [needed])
}

/** The Habits data, live from Dexie, derived for `today` (see deriveHabitDays).
 *  undefined while loading. One hook for the Habits page and Life. */
export function useHabitDays(today: string): HabitDaysData | undefined {
  // Each habit with its versions attached (habitVersions.ts): the past keeps the rules valid then.
  const habits = useLiveQuery(() => readHabits(today), [today])
  // Stored checks plus the automatic ones (readHabitChecks.ts).
  const checks = useLiveQuery(async () => readHabitChecks(await readHabits(today), today), [today])
  const apps = useAppsByWeek(!!habits?.some((h) => everHad(h, isSlipMeasure)))
  // HB-AUTO2: the per-day counts, for today's count on the tile and the chat totals of the exports.
  const needAuto = !!habits?.some((h) => everHad(h, isAutoDaysMeasure))
  const autoDays = useLiveQuery(async () => (needAuto ? readAutoDays() : new Map()), [needAuto])
  return useMemo(
    () => (habits && checks && apps && autoDays ? deriveHabitDays(habits, checks, today, apps, autoDays) : undefined),
    [habits, checks, apps, autoDays, today],
  )
}
