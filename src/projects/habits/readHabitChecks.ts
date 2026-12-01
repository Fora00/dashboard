import { db, type Habit, type HabitCheck } from '../../lib/db'
import { isMealDiary, mealDayCounts, withMealDiaryChecks } from './habitMealDiary'

/** The stored habit checks plus the meal diary's automatic ticks (habitMealDiary.ts), from Dexie.
 *  The meals table is read through its `day` index only (one key per entry): never the text.
 *  Every reader of habit checks that derives day states goes through here. */
export async function readHabitChecks(habits: readonly Habit[], today: string): Promise<HabitCheck[]> {
  const checks = await db.habitChecks.toArray()
  if (!habits.some(isMealDiary)) return checks
  const days = (await db.meals.orderBy('day').keys()) as string[]
  return withMealDiaryChecks(habits, checks, mealDayCounts(days.map((day) => ({ day }))), today)
}

/** Habits and their checks (meal-diary ticks included), from Dexie. */
export async function readHabitsWithChecks(today: string): Promise<{ habits: Habit[]; checks: HabitCheck[] }> {
  const habits = await db.habits.toArray()
  return { habits, checks: await readHabitChecks(habits, today) }
}
