// The check-in choices of a habit's day (HB2, owner 2026-12-02): what the hold
// sheet shows for Minimo / Pieno / Over, with each level's exact value and why
// one is not allowed. Pure: no React, no Dexie.

import type { Habit, HabitCheck, HabitDayState } from '../../lib/db'
import { cleanLevelValue } from '../../lib/habitCaps'
import { dayLevelError, type DayLevel } from '../../lib/habitSync'
import { LEVEL_ICON, habitLevels, levelDetail, formatQty, type HabitLevelKey } from './habitLevels'

export interface LevelOption {
  level: HabitLevelKey
  icon: string
  /** "Minimo", or "Nel limite" / "Tenuto" on a "don't" habit. */
  label: string
  /** The exact value ("10 pagine") or the words, '' when the habit has neither. */
  detail: string
  /** True when the detail is only words or missing: the sheet offers "imposta il valore". */
  needsValue: boolean
  /** Why this level cannot be set now, or null. */
  error: string | null
}

/** Minimo, Pieno and Over for a habit, in that order, with value and refusal reason. */
export function levelOptions(
  habit: Pick<Habit, 'direction' | 'perDay' | 'minimo' | 'pieno' | 'floor' | 'normal'>,
  dayChecks: readonly Pick<HabitCheck, 'status' | 'count'>[],
): LevelOption[] {
  const avoid = habit.direction === 'avoid'
  const { minimo, pieno } = habitLevels(habit)
  const overDetail = pieno?.value !== undefined ? `> ${formatQty(pieno.value, pieno.unit)}` : ''
  return [
    {
      level: 'minimo',
      icon: LEVEL_ICON.minimo,
      label: avoid ? 'Nel limite' : 'Minimo',
      detail: levelDetail(minimo),
      needsValue: minimo?.value === undefined,
      error: null,
    },
    {
      level: 'pieno',
      icon: LEVEL_ICON.pieno,
      label: avoid ? 'Tenuto' : 'Pieno',
      detail: levelDetail(pieno),
      needsValue: pieno?.value === undefined,
      error: null,
    },
    {
      level: 'over',
      icon: LEVEL_ICON.over,
      label: 'Over',
      detail: overDetail,
      needsValue: false,
      error: dayLevelError(habit, 'over', dayChecks),
    },
  ]
}

/** The amount typed for an Over day: "1,5" or "1.5". Blank = no amount (undefined);
 *  zero, negative or unreadable = 'invalid'. Pure. */
export function parseAmount(text: string): number | undefined | 'invalid' {
  const t = text.trim().replace(',', '.')
  if (!t) return undefined
  const v = cleanLevelValue(Number(t))
  return v === undefined ? 'invalid' : v
}

/** The level a stored day state is picked as: what setDayLevel takes for a state a picker holds. */
export function dayLevelOfState(state: HabitDayState | null): DayLevel {
  return state === 'floor' ? 'minimo' : state === 'done' ? 'pieno' : state
}
