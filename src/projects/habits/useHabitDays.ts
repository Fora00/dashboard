import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type LifeScreenDayData } from '../../lib/db'
import { deriveHabitDays, type HabitDaysData } from './habitDaysData'
import { appsByWeek, withMoney, type AppsByWeek } from './habitMeasure'
import { moneySnapshot, type MoneySnapshot } from './habitMoney'
import { readHabitChecks } from './readHabitChecks'
import { isSlipMeasure } from './habitMealDiary'

/** The Soldi snapshot money habits are checked against (Dexie only; empty signed out or for a guest). */
export async function readMoneySnapshot(): Promise<MoneySnapshot> {
  const [totals, rules, choices] = await Promise.all([
    db.moneyTotals.toArray(),
    db.moneyBudgets.toArray(),
    db.moneyBudgetChoices.toArray(),
  ])
  return moneySnapshot(totals, rules, choices)
}

/** Measured screen time by day (life_screen_days), for app-limits habits. */
export async function readScreenDays(): Promise<Map<string, LifeScreenDayData>> {
  return new Map((await db.lifeScreenDays.toArray()).map((r) => [r.id, r.data]))
}

/** Sunday apps answers by week, plus the Soldi snapshot (`.money`) and the measured days (`.screen`), live
 *  (only read when some habit is measured; Dexie only). */
export function useAppsByWeek(needed: boolean): AppsByWeek | undefined {
  return useLiveQuery(async () => {
    if (!needed) return new Map()
    const [weeks, entries, money, screen] = await Promise.all([
      db.lifeWeeks.toArray(),
      db.lifeEntries.filter((e) => e.kind === 'sunday' && e.ref === 'screen-apps').toArray(),
      readMoneySnapshot(),
      readScreenDays(),
    ])
    return withMoney(appsByWeek(weeks, entries), money, screen)
  }, [needed])
}

/** The Habits data, live from Dexie, derived for `today` (see deriveHabitDays).
 *  undefined while loading. One hook for the Habits page and Life. */
export function useHabitDays(today: string): HabitDaysData | undefined {
  const habits = useLiveQuery(() => db.habits.orderBy('createdAt').toArray(), [])
  // Stored checks plus the meal diary's automatic ticks (readHabitChecks.ts).
  const checks = useLiveQuery(async () => readHabitChecks(await db.habits.toArray(), today), [today])
  const apps = useAppsByWeek(!!habits?.some(isSlipMeasure))
  return useMemo(
    () => (habits && checks && apps ? deriveHabitDays(habits, checks, today, apps) : undefined),
    [habits, checks, apps, today],
  )
}
