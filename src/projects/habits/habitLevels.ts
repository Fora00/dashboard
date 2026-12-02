// Habit levels (HB1, owner 2026-12-02): a day of a habit to do is Minimo (◐),
// Pieno (●) or Over (★, past Pieno), next to rest and missed. Pure: no React,
// no Dexie, loadable by plain node (the export and import-link scripts).
//
// Storage and back-compat (derive, never rewrite rows):
// - A habit's Minimo/Pieno measure lives in Habit.minimo / Habit.pieno
//   ({ value, unit }); their words stay in the old `floor` / `normal` text
//   fields. habitLevels() joins them, so an old habit with only a floor text
//   reads as Minimo { text } with no value until the owner sets one.
// - Day states: stored 'floor' = Minimo, no status (plain done) = Pieno, 'over'
//   = Over with an optional amount in the Pieno unit. Old 'floor' checks stay ◐.
// - "Don't" habits keep their meaning: 'floor' = within the limit, done = kept;
//   they have no Over (a stored 'over' reads as kept, see habitDayStates.ts).

import type { Habit, HabitDayState } from '../../lib/db'

export type HabitLevelKey = 'minimo' | 'pieno' | 'over'

/** A level as shown and exported: any of its parts may be missing (an old habit has only the text). */
export interface HabitLevel {
  value?: number
  unit?: string
  text?: string
}

export interface HabitLevels {
  minimo: HabitLevel | null
  pieno: HabitLevel | null
}

type LevelFields = Pick<Habit, 'minimo' | 'pieno' | 'floor' | 'normal'>

function levelOf(target: Habit['minimo'], text: string | undefined): HabitLevel | null {
  const t = text?.trim()
  if (!target && !t) return null
  return { ...(target ? { value: target.value, unit: target.unit } : {}), ...(t ? { text: t } : {}) }
}

/** The habit's Minimo and Pieno: the measure from minimo/pieno, the words from floor/normal. */
export function habitLevels(h: LevelFields): HabitLevels {
  return { minimo: levelOf(h.minimo, h.floor), pieno: levelOf(h.pieno, h.normal) }
}

/** A day that counts as done: Minimo, Pieno or Over. */
export function isDoneState(st: string | undefined | null): st is 'done' | 'floor' | 'over' {
  return st === 'done' || st === 'floor' || st === 'over'
}

/** The level of a day state; null for rest, missed and empty days. */
export function levelOfState(st: string | undefined | null): HabitLevelKey | null {
  return st === 'floor' ? 'minimo' : st === 'done' ? 'pieno' : st === 'over' ? 'over' : null
}

/** The day state stored for a level. */
export function stateOfLevel(level: HabitLevelKey): HabitDayState {
  return level === 'minimo' ? 'floor' : level === 'pieno' ? 'done' : 'over'
}

export const LEVEL_ICON: Record<HabitLevelKey, string> = { minimo: '◐', pieno: '●', over: '★' }
export const LEVEL_LABEL: Record<HabitLevelKey, string> = { minimo: 'Minimo', pieno: 'Pieno', over: 'Over' }

/** "45 min", "1.5 km", "3" (no unit). */
export function formatQty(value: number, unit: string | undefined): string {
  const v = Number.isInteger(value) ? String(value) : String(Math.round(value * 100) / 100)
  return unit ? `${v} ${unit}` : v
}

/** "10 pagine" from the measure, else the level's words, else ''. */
export function levelDetail(level: HabitLevel | null): string {
  if (!level) return ''
  if (level.value !== undefined) return formatQty(level.value, level.unit)
  return level.text ?? ''
}

/**
 * How a day reads in the exports and on the boards: "Minimo (10 pagine)",
 * "Pieno (30 min)", "Over (45 min)" (the amount, in the Pieno unit), "Over
 * (> 30 min)" (no amount), or the bare label when the habit has no measure or
 * words for it. "Don't" habits: "Nel limite (…)" and "Tenuto". Null for rest,
 * missed and empty days.
 */
export function levelText(
  habit: LevelFields & Pick<Habit, 'direction'>,
  state: string | undefined | null,
  amount?: number,
): string | null {
  const level = levelOfState(state)
  if (!level) return null
  const { minimo, pieno } = habitLevels(habit)
  const wrap = (label: string, detail: string) => (detail ? `${label} (${detail})` : label)
  if (habit.direction === 'avoid') return level === 'minimo' ? wrap('Nel limite', levelDetail(minimo)) : 'Tenuto'
  if (level === 'minimo') return wrap(LEVEL_LABEL.minimo, levelDetail(minimo))
  if (level === 'pieno') return wrap(LEVEL_LABEL.pieno, levelDetail(pieno))
  if (amount !== undefined && amount > 0) return wrap(LEVEL_LABEL.over, formatQty(amount, pieno?.unit))
  return wrap(LEVEL_LABEL.over, pieno?.value !== undefined ? `> ${formatQty(pieno.value, pieno.unit)}` : '')
}

/** "Corsa = Over (45 min)": one habit on one day; null when the day has no level. */
export function dayLevelLine(
  habit: LevelFields & Pick<Habit, 'direction' | 'name'>,
  state: string | undefined | null,
  amount?: number,
): string | null {
  const t = levelText(habit, state, amount)
  return t === null ? null : `${habit.name} = ${t}`
}

/**
 * The done days of a period by level, for the exports: "Minimo (10 pagine) x1,
 * Pieno (30 pagine) x3, Over (45 pagine) x1". Days are grouped by their exact
 * text (two Over days with different amounts are two groups), in level order.
 * '' when nothing was done.
 */
export function levelsBreakdown(
  habit: LevelFields & Pick<Habit, 'direction'>,
  days: readonly { state: string | undefined | null; amount?: number | undefined }[],
): string {
  const order: Record<HabitLevelKey, number> = { minimo: 0, pieno: 1, over: 2 }
  const groups = new Map<string, { n: number; rank: number }>()
  for (const d of days) {
    const level = levelOfState(d.state)
    const t = levelText(habit, d.state, d.amount)
    if (!level || t === null) continue
    const g = groups.get(t)
    if (g) g.n++
    else groups.set(t, { n: 1, rank: order[level] })
  }
  return [...groups.entries()]
    .sort((a, b) => a[1].rank - b[1].rank)
    .map(([t, g]) => `${t} x${g.n}`)
    .join(', ')
}
