// Pure stats for a habit cycle. Days are 'YYYY-MM-DD'; weeks start on Monday.
// `target` = times per week (7 = daily). A conscious skip is neither done nor
// a miss: it lowers what a week expects. 'floor' (Minimo) and 'over' (Over,
// past Pieno: a bonus, counted apart in over30) count as done; 'fail' and an empty past day are misses. Streaks: consecutive done days
// (daily habits) or hit weeks (weekly ones); skips are neutral.

import type { Habit, HabitDayState } from '../../lib/db'
import { addDays, daysBetween, parseDayKey, weekStart } from '../../lib/dates'
import { dayKey, habitStartDay } from './habitStore'
import { habitLevelKind, isDoneState, isWeekDaysKind, minimoDays } from './habitLevels'
import { habitOn } from './habitVersions'

export interface WeekStat {
  start: string // Monday
  done: number
  skipped: number
  expected: number // target, minus skips, never below 0
  /** Done days reached the expected days, or the week was held at the Minimo (see atMinimo). */
  hit: boolean
  /** A weekly habit with a Minimo in days (HB1c): below the expected days but at least its Minimo
   *  ("tenuta al minimo"). Counts as hit; false otherwise. */
  atMinimo: boolean
}

export interface HabitStats {
  target: number
  week: WeekStat // the current (partial) week
  lastWeeks: WeekStat[] // complete weeks before this one, oldest first (up to 8)
  /** Days done in the last 30 days (or since the habit started, if newer). */
  done30: number
  skipped30: number
  /** Share of the window's expected days that were done, 0..1 (null if too young). */
  rate30: number | null
  /** Times a habit came back after a miss: a done day after 2+ empty days
   *  (daily) or a hit week after a missed week (weekly). */
  returns: number
  /** Current and longest streak, in `streakUnit`. */
  streak: number
  bestStreak: number
  streakUnit: 'days' | 'weeks'
  /** Of the 30-day window's done days, how many were only the floor. */
  floor30: number
  /** Of the 30-day window's done days, how many went past Pieno (Over): the bonus. */
  over30: number
  /** Longest run of empty days (daily habits) in the window. */
  longestGap: number
  /** Done days per weekday over the whole history, Mon..Sun. */
  byWeekday: number[]
  doneTotal: number
  /** Slips tolerated per week (avoid habits), the slips that used it, and this week's use. */
  grace: number
  gracedDays: ReadonlySet<string>
  graceUsedWeek: number
  /** Rest days this week so far, and rest days in a row up to today. */
  restWeek: number
  restRun: number
  /** Empty or missed days in a row up to yesterday (daily habits only; a skip or a done day resets it). */
  gap: number
  cycle: { day: number; length: number } | null
}

// Re-exported under the names the Habits files already use.
export { addDays as shiftDayKey, daysBetween, weekStart }

export function habitTarget(habit: Pick<Habit, 'target'>): number {
  return habit.target ?? 7
}

export function weekStat(
  start: string,
  done: ReadonlySet<string>,
  skip: ReadonlySet<string>,
  target: number,
  today: string,
  /** A weekly habit's Minimo in done days (habitLevels.ts minimoDays); null/absent = none. */
  minimo?: number | null,
  /** UP1: done days that count half (a weekly habit's 🌱 Minimo days, habitLevels.ts weekDayWeight). */
  half?: ReadonlySet<string>,
): WeekStat {
  let d = 0
  let s = 0
  for (let i = 0; i < 7; i++) {
    const day = addDays(start, i)
    if (day > today) break
    if (done.has(day)) d += half?.has(day) ? 0.5 : 1
    else if (skip.has(day)) s++
  }
  const expected = Math.max(0, Math.min(target, 7 - s))
  const full = d >= expected
  const atMinimo = !full && minimo != null && d >= Math.min(minimo, expected)
  return { start, done: d, skipped: s, expected, hit: full || atMinimo, atMinimo }
}

export function habitStats(
  habit: Pick<Habit, 'target' | 'createdAt' | 'cycleStart' | 'cycleEnd' | 'direction' | 'grace' | 'graceScope'> &
    Partial<Pick<Habit, 'minimo' | 'perDay' | 'measure'>>,
  states: ReadonlyMap<string, HabitDayState>,
  today: string,
): HabitStats {
  const doneDays = new Set<string>()
  const skipDays = new Set<string>()
  const floorDays = new Set<string>()
  for (const [day, st] of states) {
    if (st === 'floor') floorDays.add(day)
    if (isDoneState(st)) doneDays.add(day)
    else if (st === 'skip') skipDays.add(day)
  }
  // HB-AUTO B: a week is judged by the rules valid on its Monday (habitVersions.ts habitOn): a target, grace
  // or Minimo changed mid-week counts from the next week. No versions = `habit` for every week.
  const rulesOn = (monday: string) => habitOn(habit, monday)
  // Grace: a "don't" habit tolerates this many slips a week; those count as kept.
  const graceOf = (h: Pick<Habit, 'direction' | 'grace' | 'graceScope'>) =>
    h.direction === 'avoid' && h.graceScope !== 'day' ? (h.grace ?? 0) : 0
  const thisWeek = weekStart(today)
  const now = rulesOn(thisWeek)
  const grace = graceOf(now)
  const gracedDays = gracedSlips(states, (monday) => graceOf(rulesOn(monday)))
  for (const day of gracedDays) doneDays.add(day)
  const target = habitTarget(now)
  const statOf = (start: string) => {
    const r = rulesOn(start)
    // A weekly habit's 🌱 day counts half in its week (UP1, owner 2026-12-22); a daily habit judges the day.
    const half = isWeekDaysKind(habitLevelKind(r)) ? floorDays : undefined
    return weekStat(start, doneDays, skipDays, habitTarget(r), today, minimoDays(r), half)
  }
  // Same start as the day states and the recap (a slip marked before the first done day counts too).
  const started = habitStartDay(habit, states.keys())
  const week_ = statOf(thisWeek)

  const lastWeeks: WeekStat[] = []
  for (let i = 8; i >= 1; i--) {
    const start = addDays(thisWeek, -7 * i)
    if (addDays(start, 6) < started) continue // the habit didn't exist yet
    lastWeeks.push(statOf(start))
  }
  // A "don't" habit counted per week (HB1c): a kept week that used some of its grace is held at the Minimo.
  if (gracedDays.size > 0)
    for (const w of [...lastWeeks, week_]) w.atMinimo = w.hit && [...gracedDays].some((d) => weekStart(d) === w.start)

  const windowStart = addDays(today, -29) < started ? started : addDays(today, -29)
  let done30 = 0
  let floor30 = 0
  let over30 = 0
  let skipped30 = 0
  let longestGap = 0
  let run = 0
  let returns = 0
  const windowDays = daysBetween(windowStart, today) + 1
  for (let i = 0; i < windowDays; i++) {
    const day = addDays(windowStart, i)
    if (doneDays.has(day)) {
      done30++
      if (states.get(day) === 'floor') floor30++
      else if (states.get(day) === 'over') over30++
      if (target === 7 && run >= 2) returns++
      run = 0
    } else if (skipDays.has(day)) {
      skipped30++
      run = 0
    } else if (day < today) {
      run++
      longestGap = Math.max(longestGap, run)
    }
  }
  if (target < 7) {
    for (let i = 1; i < lastWeeks.length; i++) if (lastWeeks[i]!.hit && !lastWeeks[i - 1]!.hit) returns++
    longestGap = 0
  }
  const expected30 = target === 7 ? windowDays - skipped30 : Math.round((windowDays / 7) * target)
  const rate30 = windowDays >= 7 && expected30 > 0 ? Math.min(1, done30 / expected30) : null

  const daily = target === 7
  let cur = 0
  let best = 0
  if (daily) {
    for (let day = started; day <= today; day = addDays(day, 1)) {
      if (doneDays.has(day)) best = Math.max(best, ++cur)
      else if (skipDays.has(day) || day === today) continue
      else cur = 0
    }
  } else {
    for (let start = weekStart(started); start <= thisWeek; start = addDays(start, 7)) {
      const w = statOf(start)
      if (w.hit && (w.done > 0 || w.expected === 0)) best = Math.max(best, ++cur)
      else if (start !== thisWeek) cur = 0
    }
  }

  const restWeek = week_.skipped
  let restRun = 0
  for (let day = skipDays.has(today) ? today : addDays(today, -1); skipDays.has(day); day = addDays(day, -1)) restRun++
  let gap = 0
  if (daily) {
    for (let day = addDays(today, -1); day >= started; day = addDays(day, -1)) {
      if (doneDays.has(day) || skipDays.has(day)) break
      gap++
    }
  }

  const byWeekday = [0, 0, 0, 0, 0, 0, 0]
  for (const day of doneDays) byWeekday[(parseDayKey(day).getDay() + 6) % 7]!++

  const cycle =
    habit.cycleStart && habit.cycleEnd
      ? {
          day: Math.min(
            daysBetween(habit.cycleStart, habit.cycleEnd) + 1,
            Math.max(0, daysBetween(habit.cycleStart, today) + 1),
          ),
          length: daysBetween(habit.cycleStart, habit.cycleEnd) + 1,
        }
      : null

  return {
    target,
    week: week_,
    lastWeeks,
    done30,
    skipped30,
    rate30,
    returns,
    streak: cur,
    bestStreak: best,
    streakUnit: daily ? 'days' : 'weeks',
    floor30,
    over30,
    longestGap,
    byWeekday,
    doneTotal: doneDays.size - gracedDays.size,
    grace,
    gracedDays,
    graceUsedWeek: [...gracedDays].filter((d) => weekStart(d) === thisWeek).length,
    restWeek,
    restRun,
    gap,
    cycle,
  }
}

/** Month grid for the calendar: rows of 7 (Mon..Sun), null = outside the month. */
export function monthGrid(month: string, today: string): ({ day: string; future: boolean } | null)[][] {
  const first = `${month}-01`
  const lead = (parseDayKey(first).getDay() + 6) % 7
  const cells: ({ day: string; future: boolean } | null)[] = Array(lead).fill(null)
  for (let d = parseDayKey(first); dayKey(d).startsWith(month); d.setDate(d.getDate() + 1)) {
    const day = dayKey(d)
    cells.push({ day, future: day > today })
  }
  while (cells.length % 7) cells.push(null)
  const rows: (typeof cells)[] = []
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7))
  return rows
}

/** Warnings to show before marking a rest day: rest is neutral, but a lot of
 *  it can be avoidance. Pure on the stats read before the tap. */
export function restWarnings(stats: Pick<HabitStats, 'restWeek' | 'restRun' | 'gap'>, todayIsRest: boolean): string[] {
  if (todayIsRest) return []
  const out: string[] = []
  if (stats.restWeek + 1 >= 3) out.push(`That would be rest day number ${stats.restWeek + 1} this week.`)
  if (stats.restRun + 1 >= 2) out.push(`That would be ${stats.restRun + 1} rest days in a row.`)
  if (stats.gap >= 1 && stats.restRun === 0) out.push('Yesterday had nothing marked: today is the one that counts.')
  if (out.length > 0)
    out.push('A break, or avoiding something? If it is a break, take it. If it is avoidance, the floor is enough.')
  return out
}

/** The slips that fall inside the weekly grace: in each Monday-based week the
 *  first `grace` marked slips are tolerated, later ones are real. `grace` may be
 *  a function of the week's Monday (HB-AUTO B: the grace valid that Monday). */
export function gracedSlips(
  states: ReadonlyMap<string, HabitDayState>,
  grace: number | ((monday: string) => number),
): Set<string> {
  const graced = new Set<string>()
  const graceOn = typeof grace === 'number' ? () => grace : grace
  if (typeof grace === 'number' && grace <= 0) return graced
  const byWeek = new Map<string, string[]>()
  for (const [day, st] of states) {
    if (st !== 'fail') continue
    const w = weekStart(day)
    const list = byWeek.get(w)
    if (list) list.push(day)
    else byWeek.set(w, [day])
  }
  for (const [monday, days] of byWeek) {
    const g = graceOn(monday)
    if (g > 0) for (const d of days.sort().slice(0, g)) graced.add(d)
  }
  return graced
}
