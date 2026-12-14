// Automatic-only habits (owner, 14/12/2026): a habit whose days are marked by
// data alone, never by hand. "Automatic" is a property of the measure, not a
// stored field:
// - 'app-limits' (📵): each complete measured day of iPhone screen time
//   (life_screen_days) is kept at 0 extensions and slipped at 1 or more, the
//   count of extensions being its slips (habitAppLimitsDays.ts);
// - 'meal-diary' (🍽️): the meal diary's entries mark the day (habitMealDiary.ts).
// Money stays a measured habit ticked by hand.
//
// Forward only: each automatic measure counts from its own start day
// (automaticFrom: app limits and meal diary from 14/12/2026; a future measure
// gets its own day). Before it, everything
// stays as it was recorded (hand checks win, as they always did); from it,
// stored hand checks of these habits are ignored everywhere (kept in Dexie and
// Supabase, never deleted), and the hand controls are gone. Pure, light: no
// React, no Dexie, so lib/habitSync.ts can import it for its write guard.

// HB-AUTO B: a habit's measure can change over time (habitVersions.ts), so
// isAutomaticOn reads the measure valid on that day.

import type { Habit, HabitMeasure } from '../../lib/db'
import { everHad, habitOn } from './habitVersions'

/** The first day habits of `measure` are marked by data only; null = never automatic (by hand). */
export function automaticFrom(measure: HabitMeasure | undefined): string | null {
  // Both switched on on Monday 14/12/2026 (W51).
  if (measure === 'app-limits' || measure === 'meal-diary') return '2026-12-14'
  return null
}

/** "14/12/2026": a start day as the views print it. */
export function automaticFromText(measure: HabitMeasure | undefined): string {
  return (automaticFrom(measure) ?? '').split('-').reverse().join('/')
}

/** True for a habit marked by data alone (its measure), whatever the day. */
export function isAutomatic(h: Pick<Habit, 'measure'>): boolean {
  return automaticFrom(h.measure) !== null
}

/** True when the habit is automatic now or was in any of its versions (habitVersions.ts). */
export function everAutomatic(h: Pick<Habit, 'measure'>): boolean {
  return everHad(h, isAutomatic)
}

/** True when `day` of this habit is marked by data only (hand checks ignored, no hand controls): the
 *  measure valid that day (habitVersions.ts habitOn) is automatic and `day` is on or after its start. */
export function isAutomaticOn(h: Pick<Habit, 'measure'>, day: string): boolean {
  const from = automaticFrom(habitOn(h, day).measure)
  return from !== null && day >= from
}

/** The line under an automatic habit, in place of the tap controls. */
export function automaticLine(h: Pick<Habit, 'measure'>): string {
  return h.measure === 'meal-diary'
    ? 'Si segna da sola dal diario pasti'
    : "Si segna da sola dai minuti misurati sull'iPhone"
}

/** Why a hand write on an automatic day is refused (lib/habitSync.ts guard). */
export const AUTOMATIC_WRITE_ERROR = 'Si segna da sola: niente spunte a mano'
