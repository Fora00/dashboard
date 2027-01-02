// The check-in choices of a habit's day (HB2, owner 2026-12-02): what the hold
// sheet shows for Minimo / Pieno / Over, with each level's exact value and why
// one is not allowed. Pure: no React, no Dexie.

import type { Habit, HabitCheck, HabitDayState } from '../../lib/db'
import { cleanLevelValue } from '../../lib/habitCaps'
import { dayLevelError, type DayLevel } from '../../lib/habitSync'
import {
  DONE_LABEL,
  LEVEL_ICON,
  daysCountText,
  daysText,
  habitLevelKind,
  habitLevels,
  isWeekDaysKind,
  levelDetail,
  formatQty,
  minimoDays,
  minimoTaps,
  tapsText,
  type HabitLevelKey,
} from './habitLevels'
import { OVERSHOOT_ICON } from './habitStates'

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

/** Minimo, Pieno and Over for a habit, in that order, with value and refusal reason. A multi-tap habit's
 *  levels read in taps ("1 tocco", "3 tocchi", "> 3 tocchi"). A weekly habit (HB1c) has no Minimo for a day:
 *  only "Fatto" and Over (its Minimo is days a week, see weekProgress). */
export function levelOptions(
  habit: Pick<Habit, 'direction' | 'perDay' | 'minimo' | 'pieno' | 'floor' | 'normal'> &
    Partial<Pick<Habit, 'target' | 'measure' | 'grace' | 'graceScope' | 'measureMealMin'>>,
  dayChecks: readonly Pick<HabitCheck, 'status' | 'count'>[],
): LevelOption[] {
  const avoid = habit.direction === 'avoid'
  const { minimo, pieno } = habitLevels(habit)
  const overError = dayLevelError(habit, 'over', dayChecks)
  const kind = habitLevelKind(habit)
  // Measured habits take their level from the data, never by hand (owner 2026-12-02): no cards.
  if (kind === 'apps' || kind === 'count') return []
  if (kind === 'week')
    return [
      { level: 'pieno', icon: LEVEL_ICON.pieno, label: DONE_LABEL, detail: '', needsValue: false, error: null },
      { level: 'over', icon: LEVEL_ICON.over, label: 'Over', detail: '', needsValue: false, error: overError },
    ]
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
      error: overError,
    },
  ]
}

/** "Questa settimana 1/3 (minimo 1)": a weekly habit's week so far (multi-tap too, HB1d: days at least 🌱),
 *  for the hold sheet; null for other kinds. */
export function weekProgress(
  habit: Pick<Habit, 'direction' | 'perDay' | 'minimo' | 'target' | 'measure'>,
  doneThisWeek: number,
): string | null {
  if (!isWeekDaysKind(habitLevelKind(habit))) return null
  const min = minimoDays(habit)
  return `Questa settimana ${daysCountText(doneThisWeek)}/${habit.target ?? 7}${min !== null ? ` (minimo ${min})` : ''}`
}

/** The Minimo of a habit to do in one line ("10 min al giorno, 2 giorni a settimana · una pagina"); `missing` when a
 *  number it needs is not set. Null for a "don't" habit and for a measured one: they say it their own way. Pure. */
export function minimoLine(habit: Parameters<typeof levelOptions>[0]): { text: string; missing: boolean } | null {
  if (habit.direction === 'avoid' || habit.measure) return null
  const kind = habitLevelKind(habit)
  const parts: string[] = []
  let missing = false
  const add = (t: string | null) => (t === null ? (missing = true) : parts.push(t))
  if (kind === 'taps' || kind === 'taps-week') {
    const n = minimoTaps(habit)
    add(n === null ? null : `${tapsText(n)} al giorno`)
  } else if (kind !== 'week') {
    const m = habitLevels(habit).minimo
    add(m?.value === undefined ? null : `${formatQty(m.value, m.unit)} al giorno`)
  }
  if (isWeekDaysKind(kind) && (habit.target ?? 7) > 1) {
    const d = minimoDays(habit)
    add(d === null ? null : `${daysText(d)} a settimana`)
  }
  const words = habit.floor?.trim()
  return {
    text: [parts.join(', '), words].filter(Boolean).join(' · '),
    missing: missing || (parts.length === 0 && !words),
  }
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
  return state === 'floor' ? 'minimo' : state === 'done' ? 'pieno' : state === 'unverified' ? null : state
}

/** What the hold sheet says instead of the level cards for a measured habit (levels from the data). */
export function dataLevelNote(habit: Pick<Habit, 'measure'>): string | null {
  if (habit.measure === 'meal-diary') return 'Il livello viene dal diario pasti (pasti del giorno).'
  if (habit.measure === 'app-limits') return 'Il livello viene dai minuti misurati sull’iPhone, giorno per giorno.'
  if (habit.measure === 'sessions') return 'Il livello viene dalle sessioni fatte in Notion.'
  if (habit.measure === 'chat-reach') return 'Il livello viene dalle persone che cerchi nelle chat.'
  return null
}

/**
 * The hold sheet's "⚡ +1" (owner 2026-12-07: every habit's Over works like a
 * multi-tap one's): once the day is done (its taps reached perDay; a once-a-day
 * habit done is 1/1), one more tap makes it Over and each further tap adds one.
 * Returns the button text, or null when it does not apply: a "don't" habit, a
 * measured one (its ticks come from the data), or a day not done yet.
 */
export function extraTapLabel(habit: Pick<Habit, 'direction' | 'measure' | 'perDay'>, count: number): string | null {
  if (habit.direction === 'avoid' || habit.measure) return null
  const per = habit.perDay ?? 1
  if (count < per) return null
  return `${OVERSHOOT_ICON} +1${count > per ? ` · ${count}/${per}` : ''}`
}
