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
//
// What the Minimo counts depends on the kind of habit (HB1c, owner 2026-12-02;
// habitLevelKind below):
// - multi-tap (perDay > 1, a habit to do): Minimo = taps a day, stored as
//   minimo { value: taps, unit: 'tocchi', scope: 'taps' }, 1..perDay-1; Pieno =
//   perDay taps (implicit, derived here, never stored). A day whose taps reach
//   the Minimo but not perDay is Minimo by itself (habitDayStates.ts).
// - weekly (target < 7, perDay 1): Minimo = done days a week, stored as
//   minimo { value: days, unit: 'giorni', scope: 'week' }, 1..target-1; Pieno =
//   target days (implicit). A day is just "Fatto"; the WEEK is judged: done >=
//   expected = hit, done >= the Minimo = held at the minimum (habitStats.ts
//   weekStat, habitRecapData.ts), below = missed. With target 1 there is no
//   Minimo below it: nothing to set.
// - multi-tap AND weekly (perDay > 1, target < 7; HB1d, owner 2026-12-02):
//   kind 'taps-week', both Minimi. The DAY as multi-tap (taps >= the taps
//   Minimo 🌱, = perDay ✅, past it ⚡); the WEEK as weekly, on days that
//   reached at least 🌱 (Minimo, Pieno or Over all count as done): >= target
//   ✅, >= the days Minimo 🌱 "tenuta al minimo", fewer missed. Stored in one
//   jsonb: minimo { value: taps, unit: 'tocchi', scope: 'taps', weekDays: days }
//   (weekDays 1..target-1, none with target 1). A minimo { scope: 'week' } left
//   from before perDay grew still reads as the days Minimo (the taps one is
//   then missing and the Habits page asks for it).
// - weekly AND a quantity a day (target < 7, perDay 1, a Pieno quantity; UP1,
//   owner 2026-12-22: "Camminare x volte a settimana a 10000 passi"): kind
//   'qty-week'. The DAY as a daily single habit (Minimo / Pieno / Over as
//   quantities, e.g. 5000 / 10000 passi); the WEEK as weekly, on done days.
//   Stored as minimo { value, unit, weekDays: days } (no scope) + pieno
//   { value, unit }. Without a Pieno quantity a weekly habit stays 'week'.
// - In every weekly kind ('week', 'taps-week', 'qty-week'; owner 2026-12-22)
//   a 🌱 Minimo day counts HALF a day in the week (weekDayWeight): 2 ✅ + 2 🌱
//   = 3 days. Daily habits judge the day, so a 🌱 there still holds the day.
// - daily single (target 7, perDay 1): Minimo and Pieno as quantity + unit
//   (no scope), as in HB1.
// - "don't" habits (extension, owner 2026-12-02): Pieno = clean (0 slips) ✅,
//   Minimo = within the limit 🌱, past it ❌; no Over. The limit follows how
//   slips are counted, and lives where it always did (one source):
//   'slips-day' (graceScope 'day'): grace = slips a day, the DAY is judged
//   (habitDayStates: 0 kept, <= grace 🌱, more ❌); 'slips-week' (graceScope
//   week with grace > 0, or no limit at all): grace = slips a week, the WEEK is
//   judged (0 ✅, <= grace 🌱 "al minimo", more ❌); 'amount' (week scope,
//   grace 0, a quantity minimo { value, unit } like "1 caffè"): the day is
//   marked by hand ("Nel limite"), as before.
// - measured habits, levels from the data, never picked by hand:
//   'apps' (app-limits): grace = extensions a week still held (1..), the week:
//   0 proven ✅, <= grace 🌱, more ❌; 'money': minimo { value: X, unit: '%',
//   scope: 'pct' }: every category within its pro-rated share ✅, within +X%
//   🌱, more ❌; 'count' (meal-diary, chat-reach, sessions): Pieno = a count a
//   day (meal entries: measureMealMin, default 1; people reached: measureMealMin,
//   default 4; sessions: always 1), minimo { value: n, unit: 'voci' | 'persone',
//   scope: 'taps' } (1..Pieno-1) = 🌱, more than Pieno = ⚡ (habitMealDiary.ts
//   and habitAutoDays.ts write the automatic ticks).
// A minimo whose scope does not fit the habit's kind any more (perDay / target
// edited by the import) is ignored until the form saves a fitting one; the
// Habits page lists such habits as missing levels (levelsProblem).

import type { Habit, HabitDayState } from '../../lib/db'
import { CHAT_REACH_MINIMO, CHAT_REACH_PIENO, cleanMealMin } from '../../lib/habitCaps.ts'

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

/** The fields that decide what a habit's Minimo counts (optional: older callers pass only the levels). */
type KindFields = Partial<
  Pick<
    Habit,
    'direction' | 'measure' | 'perDay' | 'target' | 'grace' | 'graceScope' | 'minimo' | 'pieno' | 'measureMealMin'
  >
>
type LevelFields = Pick<Habit, 'minimo' | 'pieno' | 'floor' | 'normal'> & KindFields

/** What a habit's Minimo is measured in (see the top of this file). */
export type HabitLevelKind =
  | 'slips-day'
  | 'slips-week'
  | 'amount'
  | 'apps'
  | 'money'
  | 'count'
  | 'taps'
  | 'taps-week'
  | 'qty-week'
  | 'week'
  | 'qty'

/** Kinds whose DAY has a Minimo in taps (multi-tap habits). */
export const isTapsKind = (k: HabitLevelKind): k is 'taps' | 'taps-week' => k === 'taps' || k === 'taps-week'
/** Kinds whose WEEK is judged on a Minimo in done days (weekly habits). */
export const isWeekDaysKind = (k: HabitLevelKind): k is 'week' | 'taps-week' | 'qty-week' =>
  k === 'week' || k === 'taps-week' || k === 'qty-week'

/** What one day weighs in a weekly habit's week count (UP1, owner 2026-12-22): a 🌱 Minimo day half, any other
 *  done day (Pieno, Over) one, anything else zero. Only for the weekly kinds (isWeekDaysKind); daily ones use 1. */
export function weekDayWeight(state: string | undefined | null): number {
  return state === 'floor' ? 0.5 : isDoneState(state) ? 1 : 0
}

/** "2", "2,5": a week's done days, halves included (weekDayWeight). */
export const daysCountText = (n: number) => (Number.isInteger(n) ? String(n) : String(n).replace('.', ','))

/** The kinds of a "don't" habit marked by hand (measured ones are 'apps' / 'money'). */
export const AVOID_KINDS: readonly HabitLevelKind[] = ['slips-day', 'slips-week', 'amount']

export function habitLevelKind(h: KindFields): HabitLevelKind {
  if (h.measure === 'meal-diary' || h.measure === 'chat-reach' || h.measure === 'sessions') return 'count'
  if (h.measure === 'app-limits') return 'apps'
  if (h.measure === 'money') return 'money'
  if (h.direction === 'avoid') {
    if (h.graceScope === 'day') return 'slips-day'
    if ((h.grace ?? 0) > 0) return 'slips-week'
    return h.minimo && !h.minimo.scope ? 'amount' : 'slips-week'
  }
  if ((h.perDay ?? 1) > 1) return (h.target ?? 7) < 7 ? 'taps-week' : 'taps'
  if ((h.target ?? 7) < 7) return h.pieno && !h.pieno.scope ? 'qty-week' : 'week'
  return 'qty'
}

/** A multi-tap habit's Minimo in taps (1..perDay-1), or null (another kind, or not set / out of range). */
export function minimoTaps(h: KindFields): number | null {
  const m = h.minimo
  if (!isTapsKind(habitLevelKind(h)) || m?.scope !== 'taps') return null
  return m.value >= 1 && m.value < (h.perDay ?? 1) ? m.value : null
}

/** A weekly habit's Minimo in done days a week (1..target-1), or null (another kind, or not set / out of range).
 *  A multi-tap weekly habit (HB1d, 'taps-week') keeps it in minimo.weekDays next to its taps. */
export function minimoDays(h: KindFields): number | null {
  const m = h.minimo
  const kind = habitLevelKind(h)
  if (!m || !isWeekDaysKind(kind)) return null
  const days =
    m.scope === 'week'
      ? m.value
      : (kind === 'taps-week' && m.scope === 'taps') || (kind === 'qty-week' && !m.scope)
        ? (m.weekDays ?? null)
        : null
  return days !== null && days >= 1 && days < (h.target ?? 7) ? days : null
}

/** The Pieno of a count-based habit (kind 'count'), a count a day: meal entries (measureMealMin, 1 when unset),
 *  people reached (measureMealMin, 4 when unset), sessions (always 1). Caps in habitCaps. */
export function mealPieno(h: KindFields): number {
  if (h.measure === 'sessions') return 1
  return cleanMealMin(h.measureMealMin ?? (h.measure === 'chat-reach' ? CHAT_REACH_PIENO : 1))
}

export { CHAT_REACH_MINIMO, CHAT_REACH_PIENO }

/** "1 voce" / "3 persone" / "2 sessioni": a count of a count-based habit in its unit. */
export function countUnit(measure: Habit['measure'], n: number): string {
  if (measure === 'chat-reach') return n === 1 ? 'persona' : 'persone'
  if (measure === 'sessions') return n === 1 ? 'sessione' : 'sessioni'
  return n === 1 ? 'voce' : 'voci'
}

/** A count-based habit's Minimo a day (1..Pieno-1), or null. */
export function minimoMeal(h: KindFields): number | null {
  const m = h.minimo
  if (habitLevelKind(h) !== 'count' || m?.scope !== 'taps') return null
  return m.value >= 1 && m.value < mealPieno(h) ? m.value : null
}

/** A money habit's Minimo: the % over the pro-rated share still held, or null. */
export function minimoPct(h: KindFields): number | null {
  const m = h.minimo
  if (habitLevelKind(h) !== 'money' || m?.scope !== 'pct') return null
  return m.value >= 1 ? m.value : null
}

/** The slips a "don't" habit (or the extensions an app-limits one) still holds at: its grace; null without
 *  one (any slip is past the limit) and for every other kind. */
export function minimoSlips(h: KindFields): number | null {
  const kind = habitLevelKind(h)
  if (kind !== 'slips-day' && kind !== 'slips-week' && kind !== 'apps') return null
  const g = h.grace ?? 0
  return g > 0 ? g : null
}

/** A WEEK judged against a Minimo (HB1c): a weekly habit, multi-tap or not (≥ days), a "don't" habit counted per week or an
 *  app-limits one (≤ slips / extensions), a money one (≤ %). The text the exports print: "≥1", "≤2", "≤10%";
 *  `days` = the period's Minimo in days (weekly habits; pro-rated over a month). Null for other kinds. */
export function weekMinimoText(h: KindFields, days?: number): string | null {
  const kind = habitLevelKind(h)
  if (isWeekDaysKind(kind)) return days !== undefined ? `≥${days}` : null
  if (kind === 'slips-week' || kind === 'apps') {
    const n = minimoSlips(h)
    return n === null ? null : `≤${n}`
  }
  if (kind === 'money') {
    const p = minimoPct(h)
    return p === null ? null : `≤${p}%`
  }
  return null
}

/** "1 tocco", "3 tocchi". */
export const tapsText = (n: number) => `${n} ${n === 1 ? 'tocco' : 'tocchi'}`
/** "1 giorno", "3 giorni". */
export const daysText = (n: number) => `${n} ${n === 1 ? 'giorno' : 'giorni'}`

function levelOf(target: Habit['minimo'], text: string | undefined): HabitLevel | null {
  const t = text?.trim()
  // A count (scope taps / week / pct) is not a quantity: it only reads through the kind that fits it.
  const q = target && !target.scope ? target : undefined
  if (!q && !t) return null
  return { ...(q ? { value: q.value, unit: q.unit } : {}), ...(t ? { text: t } : {}) }
}

function countLevel(value: number, unit: string, text: string | undefined): HabitLevel {
  const t = text?.trim()
  return { value, unit, ...(t ? { text: t } : {}) }
}

/** The habit's Minimo and Pieno: the measure from minimo/pieno, the words from floor/normal. A multi-tap
 *  habit's levels are taps ("1 tocco" / perDay "tocchi"), a weekly habit's are days a week; their Pieno is
 *  derived from perDay / target, never stored. */
export function habitLevels(h: LevelFields): HabitLevels {
  const kind = habitLevelKind(h)
  // A multi-tap weekly habit (HB1d) reads its day levels in taps too; its days Minimo is the week's (minimoDays).
  if (isTapsKind(kind)) {
    const n = minimoTaps(h)
    const perDay = h.perDay ?? 1
    return {
      minimo: n !== null ? countLevel(n, n === 1 ? 'tocco' : 'tocchi', h.floor) : levelOf(undefined, h.floor),
      pieno: countLevel(perDay, 'tocchi', h.normal),
    }
  }
  if (kind === 'week') {
    const n = minimoDays(h)
    const target = h.target ?? 7
    const unit = (x: number) => (x === 1 ? 'giorno a settimana' : 'giorni a settimana')
    return {
      minimo: n !== null ? countLevel(n, unit(n), h.floor) : levelOf(undefined, h.floor),
      pieno: countLevel(target, unit(target), h.normal),
    }
  }
  if (kind === 'count') {
    const n = minimoMeal(h)
    const p = mealPieno(h)
    const unit = (x: number) => countUnit(h.measure, x)
    return {
      minimo: n !== null ? countLevel(n, unit(n), h.floor) : levelOf(undefined, h.floor),
      pieno: countLevel(p, unit(p), h.normal),
    }
  }
  if (kind === 'money') {
    const p = minimoPct(h)
    return {
      minimo: p !== null ? countLevel(p, '% sul budget', h.floor) : levelOf(undefined, h.floor),
      pieno: levelOf(undefined, h.normal),
    }
  }
  if (kind === 'slips-day' || kind === 'slips-week' || kind === 'apps') {
    // Pieno is clean (no slip): only its words. Minimo is the limit, in slips (grace).
    const n = minimoSlips(h)
    const unit =
      kind === 'apps'
        ? n === 1
          ? 'estensione a settimana'
          : 'estensioni a settimana'
        : `${n === 1 ? 'scivolone' : 'scivoloni'} ${kind === 'slips-day' ? 'al giorno' : 'a settimana'}`
    return {
      minimo: n !== null ? countLevel(n, unit, h.floor) : levelOf(undefined, h.floor),
      pieno: levelOf(undefined, h.normal),
    }
  }
  if (kind === 'amount') return { minimo: levelOf(h.minimo, h.floor), pieno: levelOf(undefined, h.normal) }
  return { minimo: levelOf(h.minimo, h.floor), pieno: levelOf(h.pieno, h.normal) }
}

/** The unit of an Over amount: Pieno's ("min", "tocchi"); none for a weekly habit, whose Pieno is days a week. */
export function overUnit(h: LevelFields): string | undefined {
  return habitLevelKind(h) === 'week' ? undefined : habitLevels(h).pieno?.unit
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

export const LEVEL_ICON: Record<HabitLevelKey, string> = { minimo: '🌱', pieno: '✅', over: '⚡' }
export const LEVEL_LABEL: Record<HabitLevelKey, string> = { minimo: 'Minimo', pieno: 'Pieno', over: 'Over' }
/** A done day of a weekly habit (HB1c): the day is just done, the week carries the level. */
export const DONE_LABEL = 'Fatto'

/** "45 min", "1.5 km", "3" (no unit). */
export function formatQty(value: number, unit: string | undefined): string {
  const v = Number.isInteger(value) ? String(value) : String(Math.round(value * 100) / 100)
  if (unit?.startsWith('%')) return `${v}${unit}`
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
export function levelText(habit: LevelFields, state: string | undefined | null, amount?: number): string | null {
  const level = levelOfState(state)
  if (!level) return null
  const { minimo, pieno } = habitLevels(habit)
  const wrap = (label: string, detail: string) => (detail ? `${label} (${detail})` : label)
  if (habit.direction === 'avoid') return level === 'minimo' ? wrap('Nel limite', levelDetail(minimo)) : 'Tenuto'
  if (habitLevelKind(habit) === 'week') {
    // A weekly habit's day is just done: its Minimo and Pieno are days a week (the week is judged, not the day).
    if (level === 'pieno') return DONE_LABEL
    if (level === 'minimo') return wrap(LEVEL_LABEL.minimo, habit.floor?.trim() ?? '')
    return amount !== undefined && amount > 0 ? wrap(LEVEL_LABEL.over, formatQty(amount, undefined)) : LEVEL_LABEL.over
  }
  if (level === 'minimo') return wrap(LEVEL_LABEL.minimo, levelDetail(minimo))
  if (level === 'pieno') return wrap(LEVEL_LABEL.pieno, levelDetail(pieno))
  if (amount !== undefined && amount > 0) return wrap(LEVEL_LABEL.over, formatQty(amount, overUnit(habit)))
  return wrap(LEVEL_LABEL.over, pieno?.value !== undefined ? `> ${formatQty(pieno.value, pieno.unit)}` : '')
}

/** "Corsa = Over (45 min)": one habit on one day; null when the day has no level. */
export function dayLevelLine(
  habit: LevelFields & Pick<Habit, 'name'>,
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
  habit: LevelFields,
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
