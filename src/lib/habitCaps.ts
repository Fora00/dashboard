// Habit caps and the emoji clip, free of Dexie/Supabase imports so the
// habits import link (src/projects/habits/habitsPlan.ts) and the script that
// prints it (scripts/life-habits-link.ts, run by plain node) share them with
// habitSync.ts, which re-exports them.

// Caps — MUST match the CHECK constraints in
// supabase/migrations/20260930160100_text_caps.sql and the inputs' maxLength.
export const MAX_NAME_LENGTH = 300
export const MAX_EMOJI_LENGTH = 8
export const MAX_TEXT_LENGTH = 300 // anchor, normal, floor, why
export const MAX_NOTE_LENGTH = 100
export const MAX_PER_DAY = 20
export const MAX_GRACE = 7
export const MAX_TARGET = 7 // times per week

/** Cap an emoji without leaving half a surrogate pair at the cut. */
export function clipEmoji(raw: string): string {
  return Array.from(raw.trim().slice(0, MAX_EMOJI_LENGTH))
    .filter((c) => c.length === 2 || !/[\ud800-\udfff]/.test(c))
    .join('')
}

// App limits of a measured habit (Habit.measureLimits, M1). MUST match
// habits_measure_limits_check in supabase/migrations/20261122120000_habit_measure.sql.
export const MAX_MEASURE_LIMITS = 12
export const MAX_LIMIT_APP_LENGTH = 60 // same as an app name in the Sunday apps answer
export const MAX_LIMIT_MINUTES = 1440 // a day

/** Daily limit per app, in minutes. Mirrors HabitAppLimit in db.ts (kept free of imports here). */
export interface AppLimitLike {
  app: string
  minutes: number
}

/**
 * Clean a stored or typed app-limits list: names trimmed and clipped, minutes
 * rounded and capped at MAX_LIMIT_MINUTES, blank, under-1-minute or malformed rows dropped, the same
 * app (case-insensitive) kept once, at most MAX_MEASURE_LIMITS rows. Anything
 * that isn't an array gives []. Pure.
 */
export function cleanLimits(raw: unknown): AppLimitLike[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  const out: AppLimitLike[] = []
  for (const r of raw) {
    if (!r || typeof r !== 'object') continue
    const { app, minutes } = r as { app?: unknown; minutes?: unknown }
    if (typeof app !== 'string' || typeof minutes !== 'number' || !Number.isFinite(minutes)) continue
    const name = app.trim().slice(0, MAX_LIMIT_APP_LENGTH)
    const key = name.toLowerCase()
    const mins = Math.min(MAX_LIMIT_MINUTES, Math.round(minutes))
    if (!name || mins < 1 || seen.has(key)) continue
    seen.add(key)
    out.push({ app: name, minutes: mins })
    if (out.length === MAX_MEASURE_LIMITS) break
  }
  return out
}

// Spending categories of a money habit (Habit.measureMoney, M3). MUST match
// habits_measure_money_check in supabase/migrations/20261201120000_habit_measure_money.sql.
export const MAX_MONEY_LIMITS = 3
export const MAX_MONEY_CATEGORY_LENGTH = 100 // same as a Soldi category (moneyCsv MAX_CATEGORY_LENGTH)
export const MAX_MONEY_MONTHLY_CENTS = 100_000_000_000 // same as moneyCsv MAX_ABS_CENTS

/** One category and its monthly limit in cents (null = the Soldi budget). Mirrors HabitMoneyLimit in db.ts. */
export interface MoneyLimitLike {
  category: string
  monthly: number | null
}

/**
 * Clean a stored or typed money-limits list: names trimmed and clipped,
 * monthly rounded to whole cents and capped (null kept = use the Soldi
 * budget; 0, negative or malformed amounts become null too), blank or
 * malformed rows dropped, the same category (case-insensitive) kept once, at
 * most MAX_MONEY_LIMITS rows. Anything that isn't an array gives []. Pure.
 */
export function cleanMoneyLimits(raw: unknown): MoneyLimitLike[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  const out: MoneyLimitLike[] = []
  for (const r of raw) {
    if (!r || typeof r !== 'object') continue
    const { category, monthly } = r as { category?: unknown; monthly?: unknown }
    if (typeof category !== 'string') continue
    const name = category.trim().slice(0, MAX_MONEY_CATEGORY_LENGTH).trim()
    const key = name.toLowerCase()
    if (!name || seen.has(key)) continue
    const cents =
      typeof monthly === 'number' && Number.isFinite(monthly) && Math.round(monthly) >= 1
        ? Math.min(MAX_MONEY_MONTHLY_CENTS, Math.round(monthly))
        : null
    seen.add(key)
    out.push({ category: name, monthly: cents })
    if (out.length === MAX_MONEY_LIMITS) break
  }
  return out
}

// Meal-diary habits (Habit.measureMealMin): entries a day needs to count as
// done. MUST match habits_measure_meal_min_check in
// supabase/migrations/20261201140000_habit_measure_meal_diary.sql.
export const MAX_MEAL_MIN = 10

/** Default levels of a 'chat-reach' habit (HB-AUTO2, owner 2026-12-14): Minimo 2 people, Pieno 4 (stored in
 *  measureMealMin, same 1..MAX_MEAL_MIN caps), more = Over. */
export const CHAT_REACH_PIENO = 4
export const CHAT_REACH_MINIMO = 2

/** A stored or typed minimum of meal entries per day: an integer 1..MAX_MEAL_MIN; anything else gives 1. Pure. */
export function cleanMealMin(raw: unknown): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return 1
  return Math.min(MAX_MEAL_MIN, Math.max(1, Math.round(raw)))
}

// Habit levels (HB1, 2026-12-02): a habit's precise Minimo and Pieno
// (Habit.minimo / Habit.pieno = { value, unit }) and the optional amount of an
// Over day (HabitCheck.amount, in the Pieno unit). MUST match
// habits_minimo_check / habits_pieno_check / habit_checks_amount_check in
// supabase/migrations/20261202120000_habit_levels.sql.
export const MAX_LEVEL_VALUE = 100_000
export const MAX_LEVEL_UNIT_LENGTH = 20

/** A level's measure. Mirrors HabitLevelTarget in db.ts (kept free of imports here). `scope` (HB1c): the
 *  Minimo counts taps a day ('taps') or done days a week ('week') instead of a quantity; absent = quantity. */
export interface LevelTargetLike {
  value: number
  unit: string
  scope?: 'taps' | 'week' | 'pct'
  /** HB1d: with scope 'taps', the days-a-week Minimo of a multi-tap habit with a weekly target. */
  weekDays?: number
}

/** A positive quantity rounded to 2 decimals and capped at MAX_LEVEL_VALUE; anything else (0, negative,
 *  not a finite number) gives undefined. Pure. */
export function cleanLevelValue(raw: unknown): number | undefined {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return undefined
  const v = Math.round(raw * 100) / 100
  return v > 0 ? Math.min(MAX_LEVEL_VALUE, v) : undefined
}

/** A stored or typed level { value, unit, scope? }: value cleaned as cleanLevelValue (none = no level), unit
 *  trimmed and clipped to MAX_LEVEL_UNIT_LENGTH (may be empty: a bare count). A count scope ('taps' / 'week')
 *  (or 'pct') is kept with its value rounded to a whole number (at least 1); any other scope is dropped (a quantity).
 *  With scope 'taps', `weekDays` (HB1d: the days-a-week Minimo of a multi-tap weekly habit) is kept when it is
 *  a whole number 1..6 (rounded), dropped otherwise. Anything else gives undefined. Pure. */
export function cleanLevelTarget(raw: unknown): LevelTargetLike | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const { value, unit, scope, weekDays } = raw as {
    value?: unknown
    unit?: unknown
    scope?: unknown
    weekDays?: unknown
  }
  const v = cleanLevelValue(value)
  if (v === undefined) return undefined
  const u = typeof unit === 'string' ? unit.trim().slice(0, MAX_LEVEL_UNIT_LENGTH).trim() : ''
  if (scope === 'taps') {
    const d = cleanWeekDays(weekDays)
    return { value: Math.max(1, Math.round(v)), unit: u, scope, ...(d !== undefined ? { weekDays: d } : {}) }
  }
  if (scope === 'week' || scope === 'pct') return { value: Math.max(1, Math.round(v)), unit: u, scope }
  // UP1: a quantity Minimo of a weekly habit carries its days Minimo too ('qty-week').
  const d = cleanWeekDays(weekDays)
  return { value: v, unit: u, ...(d !== undefined ? { weekDays: d } : {}) }
}

/** A days-a-week Minimo (HB1d `weekDays`): a whole number 1..6 (a target below 7 leaves at most 6 below it),
 *  rounded; anything else undefined. Pure. */
export function cleanWeekDays(raw: unknown): number | undefined {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return undefined
  const d = Math.round(raw)
  return d >= 1 && d <= 6 ? d : undefined
}

/** Whether a habit can have a cycle end date (owner, 2026-12-22): a forever one has only a start, unless it was
 *  closed (then the end is the day it stopped: habitStore.ts habitEndDay). Pure. */
export function hasCycleEnd(h: { kind?: string | undefined; verdict?: string | undefined }): boolean {
  return h.kind !== 'forever' || h.verdict === 'closed'
}
