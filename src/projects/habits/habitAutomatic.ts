// Automatic-only habits (owner, 14/12/2026): a habit whose days are marked by
// data alone, never by hand. "Automatic" is a property of the measure, not a
// stored field:
// - 'app-limits' (📵): each complete measured day of iPhone screen time
//   (life_screen_days) is kept at 0 extensions and slipped at 1 or more, the
//   count of extensions being its slips (habitAppLimitsDays.ts);
// - 'meal-diary' (🍽️): the meal diary's entries mark the day (habitMealDiary.ts).
// Money stays a measured habit ticked by hand.
//
// Forward only: the switch counts from AUTOMATIC_FROM. Before it, everything
// stays as it was recorded (hand checks win, as they always did); from it,
// stored hand checks of these habits are ignored everywhere (kept in Dexie and
// Supabase, never deleted), and the hand controls are gone. Pure, light: no
// React, no Dexie, so lib/habitSync.ts can import it for its write guard.

import type { Habit } from '../../lib/db'

/** The first day the automatic habits are marked by data only (Monday of W51). */
export const AUTOMATIC_FROM = '2026-12-14'

/** True for a habit marked by data alone (its measure), whatever the day. */
export function isAutomatic(h: Pick<Habit, 'measure'>): boolean {
  return h.measure === 'app-limits' || h.measure === 'meal-diary'
}

/** True when `day` of this habit is marked by data only (hand checks ignored, no hand controls). */
export function isAutomaticOn(h: Pick<Habit, 'measure'>, day: string): boolean {
  return isAutomatic(h) && day >= AUTOMATIC_FROM
}

/** The line under an automatic habit, in place of the tap controls. */
export function automaticLine(h: Pick<Habit, 'measure'>): string {
  return h.measure === 'meal-diary'
    ? 'Si segna da sola dal diario pasti'
    : "Si segna da sola dai minuti misurati sull'iPhone"
}

/** Why a hand write on an automatic day is refused (lib/habitSync.ts guard). */
export const AUTOMATIC_WRITE_ERROR = 'Si segna da sola: niente spunte a mano'
