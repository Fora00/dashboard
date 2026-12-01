import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../lib/db'
import { deriveHabitDays, type HabitDaysData } from './habitDaysData'
import { appsByWeek, withMoney, type AppsByWeek } from './habitMeasure'
import { moneySnapshot, type MoneySnapshot } from './habitMoney'

/** The Soldi snapshot money habits are checked against (Dexie only; empty signed out or for a guest). */
export async function readMoneySnapshot(): Promise<MoneySnapshot> {
  const [totals, rules, choices] = await Promise.all([
    db.moneyTotals.toArray(),
    db.moneyBudgets.toArray(),
    db.moneyBudgetChoices.toArray(),
  ])
  return moneySnapshot(totals, rules, choices)
}

/** Sunday apps answers by week, plus the Soldi snapshot (`.money`), live (only read when some habit
 *  is measured; Dexie only). */
export function useAppsByWeek(needed: boolean): AppsByWeek | undefined {
  return useLiveQuery(async () => {
    if (!needed) return new Map()
    const [weeks, entries, money] = await Promise.all([
      db.lifeWeeks.toArray(),
      db.lifeEntries.filter((e) => e.kind === 'sunday' && e.ref === 'screen-apps').toArray(),
      readMoneySnapshot(),
    ])
    return withMoney(appsByWeek(weeks, entries), money)
  }, [needed])
}

/** The Habits data, live from Dexie, derived for `today` (see deriveHabitDays).
 *  undefined while loading. One hook for the Habits page and Life. */
export function useHabitDays(today: string): HabitDaysData | undefined {
  const habits = useLiveQuery(() => db.habits.orderBy('createdAt').toArray(), [])
  const checks = useLiveQuery(() => db.habitChecks.toArray(), [])
  const apps = useAppsByWeek(!!habits?.some((h) => h.measure !== undefined))
  return useMemo(
    () => (habits && checks && apps ? deriveHabitDays(habits, checks, today, apps) : undefined),
    [habits, checks, apps, today],
  )
}
