import { db, type Habit, type HabitCheck } from '../../lib/db'
import { mealDayCounts } from './habitMealDiary'
import { isAutomatic } from './habitAutomatic'
import { withAutomaticChecks } from './habitAppLimitsDays'
import { readScreenDays } from './readScreenDays'

/** The stored habit checks plus the automatic ones (habitAutomatic.ts): the meal diary's ticks and the
 *  app-limits day marks from the measured screen time, with the hand checks of automatic habits ignored
 *  from AUTOMATIC_FROM. From Dexie. The meals table is read through its `day` index only (one key per
 *  entry): never the text. Every reader of habit checks that derives day states goes through here. */
export async function readHabitChecks(habits: readonly Habit[], today: string): Promise<HabitCheck[]> {
  const checks = await db.habitChecks.toArray()
  if (!habits.some(isAutomatic)) return checks
  const meals = habits.some((h) => h.measure === 'meal-diary')
  const phone = habits.some((h) => h.measure === 'app-limits')
  const [days, screen] = await Promise.all([
    meals ? (db.meals.orderBy('day').keys() as Promise<string[]>) : Promise.resolve(undefined),
    phone ? readScreenDays() : Promise.resolve(undefined),
  ])
  return withAutomaticChecks(
    habits,
    checks,
    { mealCounts: days && mealDayCounts(days.map((day) => ({ day }))), screen },
    today,
  )
}

/** Habits and their checks (automatic ones included), from Dexie. */
export async function readHabitsWithChecks(today: string): Promise<{ habits: Habit[]; checks: HabitCheck[] }> {
  const habits = await db.habits.toArray()
  return { habits, checks: await readHabitChecks(habits, today) }
}
