// OF8 "Insieme": what goes together in his own data. Per day: habits done, Oggi done of planned,
// meals logged, body days, the week's mood; then simple pairings with both counts, e.g.
// "Giorni con 🧗 Arrampicata: Oggi completo 7/10 vs 4/12 negli altri". Never causes: a pairing is
// shown only with ≥ 8 days on each side and a gap of at least 15 points, sorted by the size of the difference, at most 5. Pure.
import type { Habit, HabitCheck, LifeDayFocus, LifeQuestion } from '../../../lib/db'
import { addDays } from '../../../lib/dates'
import { isFocusLine } from '../model/dayFocus.ts'
import { habitBounds, habitDaysMaps } from '../../habits/habitDayStates'
import { inArchiveGap, NEW_RULES_FROM } from '../../habits/habitJudge'
import { isDoneState } from '../../habits/habitLevels'
import { habitOn } from '../../habits/habitVersions'
import { habitTarget } from '../../habits/habitStats'

export const MIN_SIDE = 8
export const MAX_PAIRINGS = 5
/** Smaller gaps than this (15 points) are noise at these sample sizes: not shown. */
export const MIN_DIFF = 0.15

export interface InsiemeDay {
  day: string
  /** Oggi lines (slots 0-2, not cancelled): done of planned; null = nothing planned. */
  oggi: { done: number; planned: number } | null
  meals: number
  /** "Do" habits done that day (ids). */
  habitsDone: Set<string>
  /** What the running "do" habits asked that day (target / 7 each). */
  asked: number
  /** A Physical Health habit was done. */
  body: boolean
  /** The week's Sunday mood (1-5), null when not answered. */
  mood: number | null
}

export interface WeekMood {
  /** Monday. */
  week: string
  mood: number
}

const DONE = new Set([undefined, 'done', 'floor', 'over'])

/** The mood question of a plan's Sunday check ("Umore della settimana"), if any. */
export function moodQuestion(questions: readonly LifeQuestion[]): LifeQuestion | undefined {
  return questions.find((q) => /umore|mood/i.test(q.label))
}

function mondayOf(day: string): string {
  const d = new Date(`${day}T12:00:00`)
  return addDays(day, -((d.getDay() + 6) % 7))
}

/** Days from `from` to `to` that have anything logged (a habit check, an Oggi line or a meal). */
export function insiemeDays(
  from: string,
  to: string,
  habits: readonly Habit[],
  checks: readonly HabitCheck[],
  focus: readonly LifeDayFocus[],
  mealDays: readonly string[],
  moods: readonly WeekMood[],
): InsiemeDay[] {
  const doHabits = habits.filter((h) => h.direction !== 'avoid')
  const body = new Set(doHabits.filter((h) => h.engine === 'physical-health').map((h) => h.id))
  const doIds = new Set(doHabits.map((h) => h.id))
  const bounds = new Map(doHabits.map((h) => [h.id, habitBounds(h)]))
  const { states } = habitDaysMaps(doHabits, checks, to)
  const done = new Map<string, Set<string>>()
  const logged = new Set<string>()
  for (const c of checks) {
    if (c.day < from || c.day > to || c.status === 'unverified') continue
    logged.add(c.day)
    // From 4/1/2027 the Habits page's own reading of the day (taps short of the goal are not done).
    const isDone = c.day < NEW_RULES_FROM ? DONE.has(c.status) : isDoneState(states.get(c.habitId)?.get(c.day))
    if (doIds.has(c.habitId) && isDone) {
      const s = done.get(c.day) ?? new Set<string>()
      s.add(c.habitId)
      done.set(c.day, s)
    }
  }
  const oggi = new Map<string, { done: number; planned: number }>()
  for (const f of focus) {
    if (f.day < from || f.day > to || !isFocusLine(f)) continue
    const o = oggi.get(f.day) ?? { done: 0, planned: 0 }
    o.planned++
    if (f.done) o.done++
    oggi.set(f.day, o)
    logged.add(f.day)
  }
  const meals = new Map<string, number>()
  for (const d of mealDays) {
    if (d < from || d > to) continue
    meals.set(d, (meals.get(d) ?? 0) + 1)
    logged.add(d)
  }
  const moodBy = new Map(moods.map((m) => [m.week, m.mood]))
  return [...logged].sort().map((day) => {
    const hd = done.get(day) ?? new Set<string>()
    let asked = 0
    for (const h of doHabits) {
      const b = bounds.get(h.id)!
      if (b.start > day || (b.end && day > b.end) || inArchiveGap(h, day)) continue
      // A rest day, or one without data, asks nothing (from 4/1/2027).
      const st = day < NEW_RULES_FROM ? undefined : states.get(h.id)?.get(day)
      if (st !== 'skip' && st !== 'unverified') asked += habitTarget(day < NEW_RULES_FROM ? h : habitOn(h, day)) / 7
    }
    return {
      day,
      oggi: oggi.get(day) ?? null,
      meals: meals.get(day) ?? 0,
      habitsDone: hd,
      asked,
      body: [...hd].some((id) => body.has(id)),
      mood: moodBy.get(mondayOf(day)) ?? null,
    }
  })
}

interface Condition {
  key: string
  label: string
  /** null = unknown for that day (left out of both sides). */
  test: (d: InsiemeDay) => boolean | null
}
interface Outcome {
  key: string
  label: string
  test: (d: InsiemeDay) => boolean | null
}

export interface Pairing {
  text: string
  withYes: number
  withN: number
  othersYes: number
  othersN: number
  /** Share with minus share in the others, -1..1. */
  diff: number
}

export function pairings(days: readonly InsiemeDay[], habits: readonly Habit[]): Pairing[] {
  const conds: Condition[] = [
    { key: 'body', label: 'Giorni con abitudini del corpo', test: (d) => d.body },
    { key: 'meals', label: 'Giorni con i pasti registrati', test: (d) => d.meals > 0 },
    { key: 'lowmood', label: 'Settimane con umore ≤ 2', test: (d) => (d.mood === null ? null : d.mood <= 2) },
    ...habits
      .filter((h) => h.direction !== 'avoid')
      .map((h) => ({
        key: `h:${h.id}`,
        label: `Giorni con ${h.emoji} ${h.name}`,
        test: (d: InsiemeDay) => d.habitsDone.has(h.id),
      })),
  ]
  const outs: Outcome[] = [
    { key: 'oggi', label: 'Oggi completo', test: (d) => (d.oggi ? d.oggi.done === d.oggi.planned : null) },
    { key: 'meals', label: 'pasti registrati', test: (d) => d.meals > 0 },
    {
      key: 'half',
      label: 'metà delle abitudini fatte',
      test: (d) => (d.asked > 0 ? d.habitsDone.size / d.asked >= 0.5 : null),
    },
  ]
  const out: Pairing[] = []
  for (const c of conds) {
    for (const o of outs) {
      if (c.key === o.key || (c.key.startsWith('h:') && o.key === 'half') || (c.key === 'body' && o.key === 'half'))
        continue
      let wy = 0
      let wn = 0
      let oy = 0
      let on = 0
      for (const d of days) {
        const cv = c.test(d)
        const ov = o.test(d)
        if (cv === null || ov === null) continue
        if (cv) {
          wn++
          if (ov) wy++
        } else {
          on++
          if (ov) oy++
        }
      }
      if (wn < MIN_SIDE || on < MIN_SIDE) continue
      const diff = wy / wn - oy / on
      if (Math.abs(diff) < MIN_DIFF) continue
      out.push({
        text: `${c.label}: ${o.label} ${wy}/${wn} vs ${oy}/${on} negli altri`,
        withYes: wy,
        withN: wn,
        othersYes: oy,
        othersN: on,
        diff,
      })
    }
  }
  return out.sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff)).slice(0, MAX_PAIRINGS)
}

/** `## Insieme` for the month export (empty string when nothing passes the rules). */
export function insiemeMarkdown(ps: readonly Pairing[], window: string): string {
  if (!ps.length) return ''
  return [
    `## Insieme (${window}; ≥ ${MIN_SIDE} days each side, not causes)`,
    '',
    ...ps.map((p) => `- ${p.text}`),
    '',
  ].join('\n')
}
