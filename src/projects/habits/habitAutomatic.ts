// Automatic-only habits (owner, 14/12/2026): a habit whose days are marked by
// data alone, never by hand. "Automatic" is a property of the measure, not a
// stored field:
// - 'app-limits' (📵): each complete measured day of iPhone screen time
//   (life_screen_days) is kept at 0 extensions and slipped at 1 or more, the
//   count of extensions being its slips (habitAppLimitsDays.ts);
// - 'meal-diary' (🍽️): the meal diary's entries mark the day (habitMealDiary.ts);
// - 'sessions' (🧗🏃, HB-AUTO2): the sessions done in Notion that day, per sport
//   (life_auto_days), mark the day (habitAutoDays.ts);
// - 'chat-reach' (💬, HB-AUTO2): the people reached in 1:1 chats that day
//   (life_auto_days) mark the day (habitAutoDays.ts).
//
// Forward only: each automatic measure counts from its own start day
// (automaticFrom: app limits and meal diary from 14/12/2026; a future measure
// gets its own day). Before it, everything
// stays as it was recorded (hand checks win, as they always did); from it,
// stored hand checks of these habits are ignored everywhere (kept in Dexie and
// Supabase, never deleted), and the hand controls are gone. One exception (RV9):
// a 🧗 🏃 day Notion has not sent yet takes a hand tick, until its data arrives
// (habitAutoDays.ts isProvisionalDay). Pure, light: no
// React, no Dexie, so lib/habitSync.ts can import it for its write guard.

// HB-AUTO B: a habit's measure can change over time (habitVersions.ts), so
// isAutomaticOn reads the measure valid on that day.
//
// HB-AUTO2 start day: 'sessions' and 'chat-reach' are automatic from
// 14/12/2026, the day they exist, but each habit counts only from the day it is
// switched to them: the form records a version (validFrom = that day) whose
// `before` snapshot still has the old measure, so every earlier day is judged
// by hand (habitOn). The constant only matters for a habit with no version at
// all (none can hold these measures: they were added after versions), and
// keeps such a habit from ever turning its older history automatic.

import type { Habit, HabitMeasure } from '../../lib/db'
import { everHad, habitOn } from './habitVersions'
import { addDays } from '../../lib/dates.ts'

/** The first day habits of `measure` are marked by data only; null = never automatic (by hand). */
export function automaticFrom(measure: HabitMeasure | undefined): string | null {
  // Both switched on on Monday 14/12/2026 (W51).
  if (measure === 'app-limits' || measure === 'meal-diary') return '2026-12-14'
  // HB-AUTO2: forward only per habit through its versions (see the top of this file).
  if (measure === 'sessions' || measure === 'chat-reach') return '2026-12-14'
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
  if (h.measure === 'meal-diary') return 'Si segna da sola dal diario pasti'
  if (h.measure === 'sessions') return 'Si segna da sola dalle sessioni in Notion'
  if (h.measure === 'chat-reach') return 'Si segna da sola dalle chat (persone che cerchi tu)'
  return "Si segna da sola dai minuti misurati sull'iPhone"
}

/** What the hand can still do on an automatic habit. */
export function handLine(h: Pick<Habit, 'measure'>): string {
  return h.measure === 'sessions'
    ? 'finché i dati di un giorno non arrivano puoi segnarlo tu, poi vincono i dati'
    : 'niente spunte a mano'
}

/** The first day `h` is marked by data alone (its earliest automatic version day), as 'YYYY-MM-DD'; null when
 *  it never is. Scans from the measure's start: a habit switched later starts on its switch day. */
export function automaticSince(h: Pick<Habit, 'measure'>, today: string): string | null {
  let from: string | null = null
  for (const m of ['app-limits', 'meal-diary', 'sessions', 'chat-reach'] as const) {
    const f = automaticFrom(m)
    if (f !== null && (from === null || f < from)) from = f
  }
  if (from === null) return null
  for (let day = from; day <= today; day = addDays(day, 1)) if (isAutomaticOn(h, day)) return day
  return null
}

/** Why a hand write on an automatic day is refused (lib/habitSync.ts guard). */
export const AUTOMATIC_WRITE_ERROR = 'Si segna da sola: niente spunte a mano'
