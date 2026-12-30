import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../../lib/db'
import { useToday } from '../../../lib/useToday'
import { habitWeekRows, type HabitWeekRow } from './liveHabitRatios'
import { appsByWeek, withScreen } from '../../habits/habitMeasure'
import { readScreenDays } from '../../habits/useHabitDays'
import { readHabitsWithChecks } from '../../habits/readHabitChecks'
import { isSlipMeasure } from '../../habits/habitMealDiary'
import { everHad } from '../../habits/habitVersions'

/** Habits-page rows per week (Monday key), live; undefined while loading. */
export function useHabitWeekRows(weeks: readonly string[]): Map<string, HabitWeekRow[]> | undefined {
  const today = useToday()
  const key = weeks.join(',')
  return useLiveQuery(async () => {
    const { habits, checks } = await readHabitsWithChecks(today)
    const apps = habits.some((h) => everHad(h, isSlipMeasure))
      ? withScreen(
          appsByWeek(
            await db.lifeWeeks.toArray(),
            await db.lifeEntries.filter((e) => e.kind === 'sunday' && e.ref === 'screen-apps').toArray(),
          ),
          habits.some((h) => everHad(h, (r) => r.measure === 'app-limits')) ? await readScreenDays() : undefined,
        )
      : undefined
    return habitWeekRows(habits, checks, key ? key.split(',') : [], today, apps)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, today])
}
