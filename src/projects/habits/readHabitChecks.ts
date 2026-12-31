import { db, type Habit, type HabitCheck } from '../../lib/db'
import { mealDayCounts } from './habitMealDiary'
import { everAutomatic } from './habitAutomatic'
import { attachHistory, everHad, shownOn } from './habitVersions'
import { withAutomaticChecks } from './habitAppLimitsDays'
import { readAutoDays, readScreenDays } from './readScreenDays'
import { isAutoDaysMeasure } from './habitAutoDays'

/** The stored habit checks plus the automatic ones (habitAutomatic.ts): the meal diary's ticks, the
 *  app-limits day marks from the measured screen time and the HB-AUTO2 marks (life_auto_days), with the hand checks of automatic habits ignored
 *  from their automatic start (habitAutomatic.ts automaticFrom). Pass habits from readHabits, so each day
 *  reads the rules valid then. From Dexie. The meals table is read through its `day` index only (one key per
 *  entry): never the text. Every reader of habit checks that derives day states goes through here. */
export async function readHabitChecks(habits: readonly Habit[], today: string): Promise<HabitCheck[]> {
  const checks = await db.habitChecks.toArray()
  if (!habits.some(everAutomatic)) return checks
  const meals = habits.some((h) => everHad(h, (r) => r.measure === 'meal-diary'))
  const phone = habits.some((h) => everHad(h, (r) => r.measure === 'app-limits'))
  const auto = habits.some((h) => everHad(h, isAutoDaysMeasure))
  const [days, screen, autoDays] = await Promise.all([
    meals ? (db.meals.orderBy('day').keys() as Promise<string[]>) : Promise.resolve(undefined),
    phone ? readScreenDays() : Promise.resolve(undefined),
    auto ? readAutoDays() : Promise.resolve(undefined),
  ])
  return withAutomaticChecks(
    habits,
    checks,
    { mealCounts: days && mealDayCounts(days.map((day) => ({ day }))), screen, autoDays },
    today,
  )
}

/** Every habit (oldest first) with its versions attached (habitVersions.ts withHistory), from Dexie: what
 *  every view judging days and weeks must read, so the past keeps the rules valid then. No version stored
 *  = the plain rows, exactly as before. A change saved for a later day stays out of sight until then (shownOn). Reads habitVersions too, so a live query also follows new versions. */
export async function readHabits(today: string): Promise<Habit[]> {
  const [habits, versions] = await Promise.all([db.habits.orderBy('createdAt').toArray(), db.habitVersions.toArray()])
  return attachHistory(habits, versions).map((h) => shownOn(h, today))
}

/** Habits (with their versions) and their checks (automatic ones included), from Dexie. */
export async function readHabitsWithChecks(today: string): Promise<{ habits: Habit[]; checks: HabitCheck[] }> {
  const habits = await readHabits(today)
  return { habits, checks: await readHabitChecks(habits, today) }
}
