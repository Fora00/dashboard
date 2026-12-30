// The one judge of a week (RV8, owner 2026-12-30): the tile, the habit page, the recap, the calendar, Life and the
// exports all read judgeWeek. Pure.
//
// Two sets of rules, split by the week's Monday:
//  - before NEW_RULES_FROM (4/1/2027): judgeDays, the recap's rules as they were, so a past week never changes its
//    verdict (habitPastWeeks.test.ts locks them). Do not touch.
//  - from it on:
//    1. A week asks for its target over the days the habit was running in it (the first and the last week less),
//       never for more than the days left after the rest days. Nothing asked = no verdict ('none').
//    2. A week still running is 'progress', with the whole week's target: never missed before it ends.
//    3. Missing data (a day 'unverified', withAutomaticChecks) is never a miss: a week that could still have been
//       held is 'unverified'. A "don't" week counts the days it knows; with none, or with the last days still to
//       come from the Mac, it is 'unverified'.
//    4. A "don't" habit by the day (graceScope 'day') is missed by one day past its limit; by the week, by more
//       slips than its grace: days for a habit marked by hand, extensions for the app limits.
//    5. A rest day wins over that day's data: it leaves the evidence too.
//    6. The days between an archive and its restore are outside the habit; the streak starts again after them.

import type { Habit, HabitDayState } from '../../lib/db'
import { addDays, weekStart } from '../../lib/dates'
import { habitEndDay, habitStartDay, NEW_RULES_FROM } from './habitStore'
import { habitLevelKind, isDoneState, isWeekDaysKind, minimoDays, weekDayWeight } from './habitLevels'
import {
  appsEvidence,
  isAppLimits,
  measuredAtMinimo,
  measuredHit,
  weeklyAllowance,
  weekSlips,
  type AppsByWeek,
  type WeekEvidence,
} from './habitMeasure'
import { archiveGaps, habitOn } from './habitVersions'

export { NEW_RULES_FROM }

/** True when the week (or the day) is judged by the rules of 4/1/2027. */
export const isNewRules = (day: string): boolean => weekStart(day) >= NEW_RULES_FROM

/** 'none' = nothing was asked (before the start, all rest). 'progress' = still running. 'unverified' = data missing. */
export type WeekVerdict = 'hit' | 'minimo' | 'miss' | 'progress' | 'unverified' | 'none'

/** True for a week with a verdict: the only ones counted in streaks, shares and tips. */
export const isJudged = (v: WeekVerdict): boolean => v === 'hit' || v === 'minimo' || v === 'miss'

/** One week of a measured habit. */
export interface MeasuredWeek {
  week: string
  /** Slips ticked by hand that week (from 14/12/2026: the marks of the measured days). */
  manual: number
  /** null = no data that week (no apps answer, no measured day): unverified. */
  evidence: WeekEvidence | null
  /** max(manual, verified); null when unverified. */
  slips: number | null
  /** The ticks alone, judged by the normal rule (null = nothing expected yet). */
  manualHit: boolean | null
  hit: boolean | null
  /** Hit, but only at the Minimo (HB1c): some extensions within the allowance. */
  atMinimo: boolean
  /** Weeks from 4/1/2027 only. */
  status?: WeekVerdict
}

export interface WeekJudgement {
  week: string
  status: WeekVerdict
  /** true = hit or held at the Minimo, false = missed, null = no verdict. */
  hit: boolean | null
  atMinimo: boolean
  /** Days asked (a weekly target, less rest days and the days outside the habit). */
  expected: number
  /** The part of `expected` due by today: only for shares of a week still running. */
  due: number
  minimo: number | undefined
  /** Slips inside the weekly grace ("don't" habits). */
  graced: number
  measured?: MeasuredWeek
}

export interface JudgeInput {
  habit: Habit
  states: ReadonlyMap<string, HabitDayState> | undefined
  /** Slips per day ("don't" habits): without them a slipped day counts one. */
  slips?: ReadonlyMap<string, number> | undefined
  apps?: AppsByWeek | undefined
  today: string
}

type GraceFields = Pick<Habit, 'direction' | 'grace' | 'graceScope'>

export function habitTarget(habit: Pick<Habit, 'target'>): number {
  return habit.target ?? 7
}

/** The slips a "don't" habit tolerates a week; 0 for a daily grace (judged on the day) and a habit to do. */
export const weekGrace = (h: GraceFields): number =>
  h.direction === 'avoid' && h.graceScope !== 'day' ? (h.grace ?? 0) : 0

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

/** A day between an archive and its restore: outside the habit (only from NEW_RULES_FROM, the past stays). */
export function inArchiveGap(habit: object, day: string): boolean {
  return day >= NEW_RULES_FROM && archiveGaps(habit).some((g) => g.from <= day && day <= g.to)
}

const weekOf = (monday: string) => Array.from({ length: 7 }, (_, i) => addDays(monday, i))

/** The one verdict of the week starting on `monday`, by the rules valid that Monday. */
export function judgeWeek(input: JudgeInput, monday: string): WeekJudgement {
  return monday >= NEW_RULES_FROM ? judgeNew(input, monday) : judgeOld(input, monday)
}

function judgeNew({ habit, states, slips, apps, today }: JudgeInput, monday: string): WeekJudgement {
  const h = habitOn(habit, monday)
  const start = habitStartDay(habit, states?.keys())
  const end = habitEndDay(habit)
  const running = weekOf(monday).filter((d) => d >= start && (end === undefined || d <= end) && !inArchiveGap(habit, d))
  const past = running.filter((d) => d <= today)
  const count = (st: HabitDayState) => past.filter((d) => states?.get(d) === st).length
  const rest = count('skip')
  const target = habitTarget(h)
  const ask = (days: number, times: number) => (times === 7 ? days : Math.round((days / 7) * times))
  const expected = Math.min(running.length - rest, ask(running.length, target))
  const due = Math.min(past.length - rest, ask(past.length, target))
  const over = running.length > 0 && running.at(-1)! < today
  const avoid = h.direction === 'avoid'
  const apps_ = isAppLimits(h)

  let status: WeekVerdict
  let minimo: number | undefined
  let graced = 0
  let measured: MeasuredWeek | undefined
  if (avoid) {
    const failed = past.filter((d) => states?.get(d) === 'fail')
    const total = past.reduce(
      (n, d) => (states?.get(d) === 'skip' ? n : n + (slips?.get(d) ?? (states?.get(d) === 'fail' ? 1 : 0))),
      0,
    )
    const known = past.filter((d) => isDoneState(states?.get(d)) || states?.get(d) === 'fail').length
    const daily = h.graceScope === 'day'
    const grace = weekGrace(h)
    const isOut = (d: string) => !running.includes(d) || states?.get(d) === 'skip'
    const evidence = apps_ ? appsEvidence(h.measureLimits ?? [], apps, monday, isOut) : null
    // No measured day but a Sunday "App più usate" answer: the week as a whole, against the week's allowance.
    const sunday = known === 0 && evidence !== null && !evidence.days
    const counted = apps_ && evidence ? weekSlips(total, evidence.verified) : total
    const past_ = sunday
      ? counted > (weeklyAllowance(h) / 7) * (running.length - rest)
      : daily
        ? failed.length > 0
        : (apps_ ? total : failed.length) > grace
    // The last days can still arrive from the Mac: a day without data with nothing known after it.
    const lastKnown = Math.max(
      -1,
      ...past.map((d, i) => (isDoneState(states?.get(d)) || states?.get(d) === 'fail' ? i : -1)),
    )
    const pending =
      !sunday &&
      past.some((d, i) => i > lastKnown && states?.get(d) === 'unverified') &&
      !knownAfter(states, past.at(-1))
    graced = daily || past_ ? Math.min(failed.length, grace) : failed.length
    if (expected <= 0) status = 'none'
    else if (!over) status = 'progress'
    else if (past_) status = 'miss'
    else if ((known === 0 && !sunday) || pending) status = 'unverified'
    else status = counted > 0 && (apps_ || !daily) ? 'minimo' : 'hit'
    if (apps_) {
      measured = {
        week: monday,
        manual: total,
        evidence,
        slips: evidence ? counted : null,
        manualHit: expected <= 0 ? null : !past_,
        hit: hitOf(status),
        atMinimo: status === 'minimo',
        status,
      }
    }
  } else {
    // A weekly habit's 🌱 day counts half (UP1).
    const weekly = isWeekDaysKind(habitLevelKind(h))
    const done = past.reduce((n, d) => {
      const st = states?.get(d)
      return isDoneState(st) ? n + (weekly ? weekDayWeight(st) : 1) : n
    }, 0)
    const days = minimoDays(h)
    minimo = days === null ? undefined : Math.min(expected, ask(running.length, days))
    const could = done + count('unverified')
    if (expected <= 0) status = 'none'
    else if (done >= expected) status = 'hit'
    else if (!over) status = 'progress'
    else if (minimo && done >= minimo) status = 'minimo'
    else status = could > done && could >= (minimo || expected) ? 'unverified' : 'miss'
  }
  return {
    week: monday,
    status,
    hit: hitOf(status),
    atMinimo: status === 'minimo',
    expected: Math.max(0, expected),
    due: Math.max(0, due),
    minimo,
    graced,
    ...(measured ? { measured } : {}),
  }
}

const hitOf = (v: WeekVerdict): boolean | null => (isJudged(v) ? v !== 'miss' : null)

/** Some later day has data: what is missing before it will not come any more. */
function knownAfter(states: ReadonlyMap<string, HabitDayState> | undefined, day: string | undefined): boolean {
  if (!states || day === undefined) return false
  for (const [d, st] of states) if (d > day && st !== 'unverified' && st !== 'skip') return true
  return false
}

// --- Weeks before 4/1/2027 -------------------------------------------------------------------------------

function judgeOld({ habit, states, slips, apps, today }: JudgeInput, monday: string): WeekJudgement {
  const h = habitOn(habit, monday)
  const start = habitStartDay(habit, states?.keys())
  const end = habitEndDay(habit)
  const days = weekOf(monday)
  const graced = states ? gracedSlips(states, (m) => weekGrace(habitOn(habit, m))) : new Set<string>()
  const j = judgeDays(h, days, states, start, end, today, graced)
  let { hit, atMinimo } = j
  let measured: MeasuredWeek | undefined
  if (isAppLimits(h)) {
    let manual = 0
    for (const day of days) {
      if (day > today || day < start || (end !== undefined && day > end)) continue
      manual += slips?.get(day) ?? (states?.get(day) === 'fail' ? 1 : 0)
    }
    const evidence = appsEvidence(h.measureLimits ?? [], apps, monday)
    const total = evidence ? weekSlips(manual, evidence.verified) : null
    hit = measuredHit(j.hit, manual, evidence, weeklyAllowance(h))
    atMinimo = measuredAtMinimo(hit, total, evidence)
    measured = { week: monday, manual, evidence, slips: total, manualHit: j.hit, hit, atMinimo }
  }
  const status: WeekVerdict =
    hit === null ? (j.hit === null ? 'none' : 'unverified') : atMinimo ? 'minimo' : hit ? 'hit' : 'miss'
  return {
    week: monday,
    status,
    hit,
    atMinimo,
    expected: j.expected,
    due: j.expected,
    minimo: j.minimo,
    graced: j.graced,
    ...(measured ? { measured } : {}),
  }
}

/** The old rules over a stretch of days judged by the same version (a week, or a month's days of before 2027). */
export function judgeDays(
  h: Habit,
  days: readonly string[],
  st: ReadonlyMap<string, HabitDayState> | undefined,
  started: string,
  end: string | undefined,
  today: string,
  gracedAll: ReadonlySet<string>,
): { expected: number; minimo: number | undefined; graced: number; hit: boolean | null; atMinimo: boolean } {
  let done = 0
  let skip = 0
  let fail = 0
  // A weekly habit's 🌱 day counts half (UP1, owner 2026-12-22).
  const weekly = isWeekDaysKind(habitLevelKind(h))
  for (const day of days) {
    const state = st?.get(day)
    if (isDoneState(state)) done += weekly ? weekDayWeight(state) : 1
    else if (state === 'skip' && day <= today) skip++
    else if (state === 'fail') fail++
  }
  // Days after the habit ended (archived) expect nothing, like days before it started.
  const elapsed = days.filter((d) => d >= started && d <= today && (end === undefined || d <= end)).length
  const target = habitTarget(h)
  const available = Math.max(0, elapsed - skip)
  const expected = target === 7 ? available : Math.min(available, Math.round((elapsed / 7) * target))
  // A "don't" habit with grace: slips inside the weekly grace do not fail the period.
  const avoid = h.direction === 'avoid'
  const graced = avoid && h.graceScope !== 'day' ? days.filter((d) => gracedAll.has(d)).length : 0
  // A weekly habit's Minimo in days (HB1c): a period below `expected` but at its Minimo is held, not missed.
  const minDays = avoid ? null : minimoDays(h)
  const minimo = minDays === null ? undefined : Math.min(expected, Math.round((elapsed / 7) * minDays))
  const atMinimo = avoid
    ? // A "don't" habit counted per week: kept, but some slips were inside the grace (HB1c).
      expected > 0 && fail - graced <= 0 && graced > 0
    : minimo !== undefined && expected > 0 && done < expected && done >= minimo && minimo > 0
  const hit = avoid ? (expected > 0 ? fail - graced <= 0 : null) : expected > 0 ? done >= expected || atMinimo : null
  return { expected, minimo, graced, hit, atMinimo }
}
