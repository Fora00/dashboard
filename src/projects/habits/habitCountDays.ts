// Count-based automatic day marks (HB-AUTO2): one rule for every habit whose
// day is a count from the data (meal entries, people reached in the chats,
// sessions in Notion). Given the day's count, Pieno and the Minimo (both a
// count a day, habitLevels.ts mealPieno / minimoMeal):
// - n > Pieno -> 'over' with amount n (Over ⚡);
// - n = Pieno -> a plain done check (Pieno);
// - Minimo <= n < Pieno -> 'floor' (Minimo 🌱);
// - below the Minimo (or below Pieno without one) -> nothing: the day stays
//   unmarked (never missed by the data).
// The checks are synthetic (`auto` set), in memory only, never stored. Pure.

import type { HabitCheck } from '../../lib/db'

/** The id of an automatic mark (stable, so React keys and dedupes stay calm). */
export function countCheckId(auto: NonNullable<HabitCheck['auto']>, habitId: string, day: string): string {
  return `auto:${auto}:${habitId}:${day}`
}

/** The day mark of a count `n` against Pieno and an optional Minimo, or null when the day stays unmarked. */
export function countDayCheck(
  auto: NonNullable<HabitCheck['auto']>,
  habitId: string,
  day: string,
  n: number,
  pieno: number,
  minimo: number | null,
): HabitCheck | null {
  const floor = minimo ?? pieno
  if (n < floor || n <= 0) return null
  const level: Partial<HabitCheck> = n > pieno ? { status: 'over', amount: n } : n < pieno ? { status: 'floor' } : {}
  return { id: countCheckId(auto, habitId, day), habitId, day, createdAt: 0, auto, ...level }
}
