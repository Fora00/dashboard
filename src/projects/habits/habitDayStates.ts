// Turns a habit's stored check rows into the per-day states the stats and the
// views read. Two derived behaviours live here, nowhere else:
//  - multi-tap habits (perDay > 1): a day is done only when its taps reach
//    perDay; fewer taps is progress, not a state; taps past perDay are the
//    Over (any habit: a day with count 2 on a once-a-day habit = Over); taps
//    that reach the habit's Minimo in taps (HB1c, habitLevels.ts minimoTaps)
//    but not perDay make the day Minimo ('floor') by themselves;
//  - "don't" habits (direction 'avoid'): a day is kept unless a slip ('fail')
//    is marked, but only on days the app was used at all (any habit logged
//    that day). Otherwise a stopped log would look like a perfect streak.
//    An automatic "don't" habit (habitAutomatic.ts, app limits) is never
//    filled in from its automatic start: only its measured days are marked.
//  - every day reads the rules valid that day (HB-AUTO B, habitVersions.ts):
//    a rule changed today counts from today, earlier days keep the old one.
//  - levels (HB1, habitLevels.ts): 'floor' = Minimo, done = Pieno, 'over' =
//    Over (with its amount in `amounts`). A "don't" habit has no Over: a
//    stored 'over' reads as kept ('done').
//  - the Over amount of a once-a-day habit with a Pieno amount (HB6, owner
//    2026-12-08): each ⚡ +1 adds one Pieno, a typed amount is kept and the
//    presses add to it, and a bare Over counts as one press. "Corsa" with
//    Pieno 20 min: +1 once = 40 min, a bare Over = 40 min, 45 typed + one = 65.

import type { Habit, HabitCheck, HabitDayState } from '../../lib/db'
import { habitEndDay, habitStartDay, NEW_RULES_FROM } from './habitStore'
import { shiftDayKey, weekStart } from './habitStats'
import { habitLevelKind, habitLevels, minimoTaps } from './habitLevels'
import { isAutomaticOn } from './habitAutomatic'
import { inArchiveGap } from './habitJudge'
import { everHad, habitOn } from './habitVersions'

export { habitEndDay, habitStartDay }

export interface HabitDays {
  states: Map<string, HabitDayState>
  notes: Map<string, string>
  /** Taps so far per day: partial days of multi-tap habits, and done days (past perDay = overshoot). */
  counts: Map<string, number>
  /** Slips per day for a "don't" habit (a plain miss counts 1; with a daily grace, each tap is one). */
  slips: Map<string, number>
  /** Over days with an amount (in the habit's Pieno unit). */
  amounts: Map<string, number>
}

export function habitDayStates(
  habit: Habit,
  checks: readonly HabitCheck[],
  activeDays: ReadonlySet<string>,
  today: string,
): HabitDays {
  const states = new Map<string, HabitDayState>()
  const notes = new Map<string, string>()
  const counts = new Map<string, number>()
  const slips = new Map<string, number>()
  const amounts = new Map<string, number>()
  // HB-AUTO B: each day is judged by the rules valid that day (habitVersions.ts habitOn): a grace, a perDay
  // or a level changed today counts from today, the days before keep the old one. No versions = `habit`.
  const derived = new Map<Habit, { perDay: number; tapsFloor: number | null; pienoStep: number | undefined }>()
  const rulesOf = (h: Habit) => {
    let d = derived.get(h)
    if (!d) {
      const perDay = h.perDay ?? 1
      d = {
        perDay,
        tapsFloor: minimoTaps(h),
        // HB6: one Pieno per press, only where a day has one amount to add up (a quantity, daily or weekly: UP1).
        pienoStep:
          perDay === 1 && (habitLevelKind(h) === 'qty' || habitLevelKind(h) === 'qty-week')
            ? (habitLevels(h).pieno?.value ?? undefined)
            : undefined,
      }
      derived.set(h, d)
    }
    return d
  }
  for (const c of checks) {
    if (c.habitId !== habit.id) continue
    const h = habitOn(habit, c.day)
    const { perDay, tapsFloor, pienoStep } = rulesOf(h)
    if (c.note) notes.set(c.day, c.note)
    if (h.direction === 'avoid' && h.graceScope === 'day' && c.status === 'fail') {
      // Each tap is a slip: within the daily grace the day is kept (like a floor day), past it it is a slip.
      // A tap on the tile writes a count; a miss marked by hand (calendar) has none and is a full slip.
      const n = c.count ?? (h.grace ?? 0) + 1
      slips.set(c.day, n)
      states.set(c.day, n <= (h.grace ?? 0) ? 'floor' : 'fail')
    } else if (h.direction === 'avoid' && c.status === 'fail') {
      // Weekly/no grace: a slip is a slip; extra slips the same day are logged as a count (overshoot).
      slips.set(c.day, c.count ?? 1)
      states.set(c.day, 'fail')
    } else if (c.status === undefined && h.direction !== 'avoid') {
      // No count = marked done by hand (the goal exactly). Taps past perDay are Over (owner
      // 2026-12-02: the old ⚡ extra taps and Over are one thing); on a multi-tap habit the taps are its amount.
      const n = c.count ?? perDay
      counts.set(c.day, n)
      if (n > perDay) {
        states.set(c.day, 'over')
        if (perDay > 1) amounts.set(c.day, n)
        else if (pienoStep !== undefined) amounts.set(c.day, overAmount(pienoStep * n))
      } else if (n >= perDay) states.set(c.day, 'done')
      else if (tapsFloor !== null && n >= tapsFloor) states.set(c.day, 'floor')
    } else if (c.status === 'over' && h.direction !== 'avoid') {
      // Past Pieno: done, whatever the taps (a multi-tap day keeps its count for the overshoot).
      const typed = c.amount !== undefined && c.amount > 0 ? c.amount : undefined
      // A bare Over (no amount) is one press past the day (HB6), so the next ⚡ +1 makes it two.
      const n = Math.max(c.count ?? perDay, typed === undefined && perDay === 1 ? perDay + 1 : perDay)
      counts.set(c.day, n)
      states.set(c.day, 'over')
      if (pienoStep !== undefined)
        amounts.set(c.day, overAmount(typed !== undefined ? typed + (n - 1) * pienoStep : n * pienoStep))
      else if (typed !== undefined) amounts.set(c.day, typed)
    } else if (c.status === 'over') {
      states.set(c.day, 'done') // a "don't" habit has no Over: the day is kept
    } else {
      states.set(c.day, c.status ?? 'done')
    }
  }
  if (everHad(habit, (h) => h.direction === 'avoid')) {
    // Kept days run from the start to today, never past the day the habit ended (archived); only on days
    // the habit was a "don't" one (its rules that day).
    const from = habitStartDay(habit, states.keys())
    const end = habitEndDay(habit)
    const last = end !== undefined && end < today ? end : today
    for (let day = from; day <= last; day = shiftDayKey(day, 1)) {
      if (states.has(day) || isAutomaticOn(habit, day) || habitOn(habit, day).direction !== 'avoid') continue
      if (inArchiveGap(habit, day)) continue
      if (activeDays.has(day) || day === today) states.set(day, 'done')
    }
  }
  return { states, notes, counts, slips, amounts }
}

/** An Over amount as stored and shown: at most two decimals (20 × 0.1 km must not read 2.0000000004). */
function overAmount(x: number): number {
  return Math.round(x * 100) / 100
}

/** Days on which any habit has a check: proof the app was used that day. */
export function activeDaysOf(checks: readonly HabitCheck[]): Set<string> {
  // The app-limits marks come from the iPhone's screen time, not from using the app: they prove nothing.
  // So do the HB-AUTO2 marks (Notion sessions, chats): data made on the Mac. Nor does a rest day, written in
  // advance: one habit's vacation says nothing about another (S1-6; from 4/1/2027, when a blank day is neutral).
  return new Set(
    checks
      .filter((c) => c.auto !== 'app-limits' && c.auto !== 'sessions' && c.auto !== 'chat-reach')
      .filter((c) => c.status !== 'skip' || c.day < NEW_RULES_FROM)
      .map((c) => c.day),
  )
}

/** Per habit id: day -> state / reason / taps / slips, for a list of habits. Pure. */
export interface HabitDaysMaps {
  states: Map<string, Map<string, HabitDayState>>
  notes: Map<string, Map<string, string>>
  counts: Map<string, Map<string, number>>
  slips: Map<string, Map<string, number>>
  amounts: Map<string, Map<string, number>>
}

export function habitDaysMaps(habits: readonly Habit[], checks: readonly HabitCheck[], today: string): HabitDaysMaps {
  const activeDays = activeDaysOf(checks)
  const out: HabitDaysMaps = {
    states: new Map(),
    notes: new Map(),
    counts: new Map(),
    slips: new Map(),
    amounts: new Map(),
  }
  for (const h of habits) {
    const d = habitDayStates(h, checks, activeDays, today)
    out.states.set(h.id, d.states)
    out.notes.set(h.id, d.notes)
    out.counts.set(h.id, d.counts)
    out.slips.set(h.id, d.slips)
    out.amounts.set(h.id, d.amounts)
  }
  return out
}

/** What one day cell shows. 'missed' = a past day of a daily habit left empty
 *  (stats already count it as a miss; this only draws it). 'empty' = blank. */
export type DisplayCell = HabitDayState | 'missed' | 'empty' | 'future' | 'before' | 'after'

export interface HabitBounds {
  start: string
  end: string | undefined
}

export function habitBounds(habit: Habit, states?: ReadonlyMap<string, HabitDayState>): HabitBounds {
  return { start: habitStartDay(habit, states?.keys()), end: habitEndDay(habit) }
}

/**
 * The cell for one day. A stored state always wins (a planned rest day in the
 * future too). Otherwise: after today 'future'; before the habit started
 * 'before'; after it ended 'after'; today blank; a past empty day of a daily
 * (target 7) habit to do is 'missed' (by the rules of the day's week, HB-AUTO B);
 * anything else blank. Pure.
 */
export function displayCell(
  habit: Pick<Habit, 'target' | 'direction'>,
  day: string,
  stored: HabitDayState | undefined,
  today: string,
  bounds: HabitBounds,
): DisplayCell {
  if (stored) return stored
  if (day > today) return 'future'
  if (day < bounds.start) return 'before'
  if (bounds.end !== undefined && day > bounds.end) return 'after'
  if (inArchiveGap(habit, day)) return 'after'
  if (day === today) return 'empty'
  const h = habitOn(habit, weekStart(day))
  if ((h.target ?? 7) === 7 && h.direction !== 'avoid') return 'missed'
  return 'empty'
}
