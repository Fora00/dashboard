// OF8: reads Dexie for "Insieme" (works offline and signed out). The last 90 days up to `to`.
import { db, type LifeSundayEntry } from '../../../lib/db'
import { addDays } from '../../../lib/dates'
import { readHabitsWithChecks } from '../../habits/readHabitChecks'
import { insiemeDays, moodQuestion, pairings, type Pairing, type WeekMood } from './insiemeData'

export const INSIEME_DAYS = 90

/** The Sunday mood (1-5) of every week that has one. */
export async function readMoods(): Promise<WeekMood[]> {
  const weeks = await db.lifeWeeks.toArray()
  const sunday = (await db.lifeEntries.filter((e) => e.kind === 'sunday').toArray()) as LifeSundayEntry[]
  const moods: WeekMood[] = []
  for (const w of weeks) {
    const q = moodQuestion(w.plan.sundayCheck ?? [])
    const a = q && sunday.find((e) => e.week === w.week && e.ref === q.id)?.value.answer
    if (typeof a === 'number' && a >= 1 && a <= 5) moods.push({ week: w.week, mood: a })
  }
  return moods
}

export async function loadInsieme(
  today: string,
  to = today,
): Promise<{ pairings: Pairing[]; days: number; from: string }> {
  const from = addDays(to, -(INSIEME_DAYS - 1))
  const { habits, checks } = await readHabitsWithChecks(today)
  const focus = await db.lifeDayFocus.where('day').between(from, to, true, true).toArray()
  const meals = (await db.meals.toArray()).filter((m) => m.day >= from && m.day <= to).map((m) => m.day)
  const moods = await readMoods()
  const days = insiemeDays(from, to, habits, checks, focus, meals, moods)
  return { pairings: pairings(days, habits), days: days.length, from }
}
