import { dayKey, daysBetween } from '../../../lib/dates'
import type { WorkoutAdjust, WorkoutEntry, WorkoutSession } from '../../../lib/db'
import { exerciseById } from '../exercises'
import type { Gear } from '../gear'
import type { Exercise } from '../types'
import type { Votes } from '../votes'
import { usable } from './build'
import { HARDER } from './catalog'
import { exerciseDose, unitLabel, type Unit } from './dose'
import { loadChoices, loadText, startLoad, stepLoad, type Load } from './load'

// When to go up and when to come back down (ES16). Only suggestions: nothing changes without a tap.
//
// Up, when every set of the last time was the same and nothing was "troppo duro": more repetitions up to the top of the
// range (twice as many when it was "facile"), then the next weight or band one has (from the bottom of the range again), then a harder exercise.
// Down: after a break (14 days: bottom of the range; 28: a lighter load too), or when the last time was too hard or
// below the range (fewer repetitions, then a lighter load, then the easier version).
// Only one's own workouts count, without the warm-up: a recommended set is deliberately light.

export const BREAK_DAYS = 14
export const LONG_BREAK_DAYS = 28

export interface Last {
  entry: WorkoutEntry
  at: number
}

/** The last time an exercise was done in one's own workouts. */
export function lastTime(sessions: readonly WorkoutSession[], id: string): Last | null {
  let last: Last | null = null
  for (const s of sessions) {
    if (s.workout === null || (last && s.endedAt <= last.at)) continue
    const entry = s.entries.find((e) => e.id === id && !e.warmup && e.sets.length > 0)
    if (entry) last = { entry, at: s.endedAt }
  }
  return last
}

export interface NextDose {
  /** One per set. */
  amounts: number[]
  load: Load
  from: 'start' | 'last' | 'chosen'
}

/** What to do next: the change just accepted, else the same as last time, else the bottom of the range. */
export function nextDose(
  e: Exercise,
  sets: number,
  last: Last | null,
  adjust: WorkoutAdjust | undefined,
  gear: Gear | null,
): NextDose {
  const choices = loadChoices(e, gear)
  const own = (load: Load): Load =>
    choices.includes(load) || (load === '' && e.equipment !== 'corpo')
      ? load
      : (stepLoad(e, gear, load, -1) ?? startLoad(e, gear) ?? '')
  const times = (amount: number) => Array.from({ length: sets }, () => amount)
  if (adjust && adjust.at > (last?.at ?? 0))
    return { amounts: times(adjust.amount), load: own(adjust.load), from: 'chosen' }
  if (last) {
    const done = last.entry.sets
    const end = done[done.length - 1]!
    return { amounts: times(end.amount).map((a, i) => done[i]?.amount ?? a), load: own(end.load), from: 'last' }
  }
  return { amounts: times(exerciseDose(e).range[0]), load: startLoad(e, gear) ?? '', from: 'start' }
}

export interface Suggestion {
  kind: 'up' | 'down'
  /** What to do, in a few words. */
  text: string
  /** Why. */
  reason: string
  /** What a tap changes; none = only advice. */
  change?: { amount: number; load: Load } | { swap: string }
}

const UP: Record<Unit, (width: number) => number> = {
  reps: (width) => (width >= 5 ? 2 : 1),
  seconds: () => 5,
  breaths: () => 1,
}
const DOWN: Record<Unit, number> = { reps: 2, seconds: 10, breaths: 2 }

export interface ProgressContext {
  gear: Gear | null
  votes: Votes
  /** Now, in ms. */
  now: number
  /** Already in the same workout: never offered as the harder one. */
  taken?: readonly string[]
}

export function suggest(e: Exercise, last: Last | null, ctx: ProgressContext): Suggestion | null {
  if (!last) return null
  const { range, unit, sets: advised } = exerciseDose(e)
  const [min, max] = range
  const done = last.entry.sets
  const load = done[done.length - 1]!.load
  const amounts = done.map((s) => s.amount)
  const low = Math.min(...amounts)
  const say = (n: number) => `${n} ${unitLabel(unit, n)}`
  const withLoad = (l: Load) => (l ? ` con ${loadText(l)}` : '')
  const lighter = stepLoad(e, ctx.gear, load, -1)

  const away = daysBetween(dayKey(new Date(last.at)), dayKey(new Date(ctx.now)))
  if (away >= BREAK_DAYS) {
    const to = away >= LONG_BREAK_DAYS && lighter !== null ? lighter : load
    if (to === load && low <= min) return null
    return {
      kind: 'down',
      text: `Riparti da ${say(min)}${withLoad(to)}`,
      reason: `Non lo fai da ${away} giorni: meglio riprendere da un po’ più in basso.`,
      change: { amount: min, load: to },
    }
  }

  const hard = last.entry.effort === 'hard'
  if (hard || low < min) {
    const reason = hard ? 'L’ultima volta era troppo duro.' : `L’ultima volta sei rimasto sotto ${say(min)}.`
    if (low > min) {
      const to = Math.max(min, low - DOWN[unit])
      return { kind: 'down', text: `Scendi a ${say(to)}${withLoad(load)}`, reason, change: { amount: to, load } }
    }
    if (lighter !== null)
      return {
        kind: 'down',
        text: `Scendi a ${loadText(lighter)}, ${say(min)}`,
        reason,
        change: { amount: min, load: lighter },
      }
    return { kind: 'down', text: `Prova la versione più facile: ${e.easier}`, reason }
  }

  if (amounts.length < Math.min(2, advised[1])) return null
  const every = amounts.length === 1 ? 'Hai fatto' : `In tutte e ${amounts.length} le serie hai fatto`
  if (low < max) {
    if (amounts.some((a) => a !== low)) return null
    const to = Math.min(max, low + UP[unit](max - min) * (last.entry.effort === 'easy' ? 2 : 1))
    return {
      kind: 'up',
      text: `Sali a ${say(to)}${withLoad(load)}`,
      reason: `${every} ${say(low)}: il margine c’è, si arriva fino a ${max}.`,
      change: { amount: to, load },
    }
  }
  // At the top of the range. Stretches stop here.
  if (e.stretch) return null
  const reason = `${every} ${say(low)}, il massimo consigliato.`
  const heavier = stepLoad(e, ctx.gear, load, 1)
  if (heavier !== null)
    return {
      kind: 'up',
      text: `Passa a ${loadText(heavier)}, ripartendo da ${say(min)}`,
      reason,
      change: { amount: min, load: heavier },
    }
  const next = (HARDER[e.id] ?? [])
    .map(exerciseById)
    .find((x) => x !== undefined && !ctx.taken?.includes(x.id) && usable(x, ctx) && startLoad(x, ctx.gear) !== null)
  if (next) return { kind: 'up', text: `Passa a: ${next.name}`, reason, change: { swap: next.id } }
  return { kind: 'up', text: `Rendilo più duro così: ${e.harder}`, reason }
}

export interface Growth {
  id: string
  name: string
  /** Newest first. */
  times: { at: number; entry: WorkoutEntry }[]
}

/** Every exercise ever done, the most recent first. The name is the library's, or the stored one when it is gone. */
export function growth(sessions: readonly WorkoutSession[]): Growth[] {
  const byId = new Map<string, Growth>()
  for (const s of [...sessions].sort((a, b) => b.endedAt - a.endedAt)) {
    for (const entry of s.entries) {
      if (entry.warmup || entry.sets.length === 0) continue
      const g = byId.get(entry.id) ?? { id: entry.id, name: exerciseById(entry.id)?.name ?? entry.name, times: [] }
      g.times.push({ at: s.endedAt, entry })
      byId.set(entry.id, g)
    }
  }
  return [...byId.values()]
}
