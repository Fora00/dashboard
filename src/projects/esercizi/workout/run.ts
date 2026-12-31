import type {
  WorkoutEffort,
  WorkoutEntry,
  WorkoutRun,
  WorkoutRunItem,
  WorkoutSession,
  WorkoutSet,
} from '../../../lib/db'
import { dayKey } from '../../../lib/dates'
import { exerciseById } from '../exercises'
import { CHANGE_SECONDS, type SetItem } from '../sets'
import type { Exercise } from '../types'
import { restSeconds, slotOf } from './catalog'
import { repSeconds, doseOf, exerciseDose, type Dose } from './dose'
import { SWITCH_SECONDS } from './build'
import { startLoad, type Load } from './load'
import type { Gear } from '../gear'
import type { NextDose } from './progress'

// The guided workout (ES16): a list of steps and a few pure moves from one state to the next. The state is one row on
// this device (db.eserciziRun), written at every step, so a closed app goes on from the same point. Times are moments
// ("ends at"), never counters: they stay right when the screen is locked.

/** Unseen for longer than this, the workout pauses itself at the last sign of life; under it, time keeps running. */
export const AWAY_MS = 5 * 60_000
/** How often the running page says it is alive. */
export const SEEN_EVERY_MS = 5_000

export type Step =
  | { kind: 'change'; item: number; set: 0; seconds: number }
  | { kind: 'work'; item: number; set: number; side: number; sides: number; seconds: number | null; about: number }
  | { kind: 'switch'; item: number; set: number; side: number; seconds: number }
  | { kind: 'rest'; item: number; set: number; seconds: number }

/** The steps of a workout. Repetitions and breaths have no countdown (`seconds` null): they end with a tap. */
export function stepsOf(items: readonly WorkoutRunItem[]): Step[] {
  const steps: Step[] = []
  items.forEach((i, item) => {
    steps.push({ kind: 'change', item, set: 0, seconds: CHANGE_SECONDS })
    i.amounts.forEach((amount, set) => {
      if (i.unit === 'seconds') {
        for (let side = 1; side <= i.sides; side++) {
          if (side > 1) steps.push({ kind: 'switch', item, set, side, seconds: SWITCH_SECONDS })
          steps.push({ kind: 'work', item, set, side, sides: i.sides, seconds: amount, about: amount })
        }
      } else {
        steps.push({ kind: 'work', item, set, side: 1, sides: 1, seconds: null, about: amount * i.sides * i.pace })
      }
      if (set < i.amounts.length - 1 && i.rest > 0) steps.push({ kind: 'rest', item, set, seconds: i.rest })
    })
  })
  return steps
}

export const stepsSeconds = (steps: readonly Step[]): number =>
  steps.reduce((sum, s) => sum + (s.kind === 'work' ? s.about : s.seconds), 0)

const itemOf = (
  e: Exercise,
  dose: Dose,
  rest: number,
  warmup: boolean,
  { amounts, load }: Pick<NextDose, 'amounts' | 'load'>,
): WorkoutRunItem => ({
  id: e.id,
  name: e.name,
  unit: dose.unit,
  sides: dose.sides,
  per: dose.per,
  pace: dose.unit === 'breaths' ? 5 : repSeconds(e),
  rest,
  warmup,
  amounts,
  load,
})

export const runItem = (e: Exercise, warmup: boolean, next: Pick<NextDose, 'amounts' | 'load'>): WorkoutRunItem =>
  itemOf(e, exerciseDose(e), warmup ? 0 : restSeconds(e.id), warmup, next)

/** An exercise of a recommended set, with the dose written there. */
export function setRunItem(item: SetItem, gear: Gear | null): WorkoutRunItem | null {
  const e = exerciseById(item.id)
  const dose = doseOf(item.dose)
  if (!e || !dose) return null
  const amounts = Array.from({ length: item.rounds }, () => dose.range[0])
  const warmup = item.rounds === 1 && slotOf(e.id)?.startsWith('muovi') === true
  return itemOf(e, dose, item.rest, warmup, { amounts, load: startLoad(e, gear) ?? '' })
}

export interface RunStart {
  title: string
  /** 'A' / 'B', or null for a recommended set. */
  workout: WorkoutRun['workout']
  setId: string | null
  /** The time chosen; the workout is built to fit it. */
  minutes: number
  items: WorkoutRunItem[]
}

const enter = (run: WorkoutRun, step: number, now: number): WorkoutRun => {
  const next = stepsOf(run.items)[step]
  if (!next) return { ...run, step, stepEndsAt: null, stepLeft: null, finishedAt: now }
  return { ...run, step, stepEndsAt: next.seconds === null ? null : now + next.seconds * 1000, stepLeft: null }
}

export function startRun(start: RunStart, sessionId: string, now: number): WorkoutRun {
  return enter(
    {
      ...start,
      id: 'current',
      sessionId,
      step: 0,
      stepEndsAt: null,
      stepLeft: null,
      startedAt: now,
      pausedMs: 0,
      pausedAt: null,
      finishedAt: null,
      timeUp: 'no',
      seenAt: now,
      done: start.items.map(() => ({ sets: [], effort: null })),
    },
    0,
    now,
  )
}

/** Milliseconds of the chosen time still left, pauses left out. */
export const timeLeft = (run: WorkoutRun, now: number): number =>
  run.minutes * 60_000 - ((run.finishedAt ?? run.pausedAt ?? now) - run.startedAt - run.pausedMs)

export function pause(run: WorkoutRun, now: number): WorkoutRun {
  if (run.pausedAt !== null || run.finishedAt !== null) return run
  const stepLeft = run.stepEndsAt === null ? null : Math.max(0, run.stepEndsAt - now)
  return { ...run, pausedAt: now, stepLeft, stepEndsAt: null, seenAt: now }
}

export function resume(run: WorkoutRun, now: number): WorkoutRun {
  if (run.pausedAt === null) return run
  return {
    ...run,
    pausedMs: run.pausedMs + (now - run.pausedAt),
    pausedAt: null,
    stepEndsAt: run.stepLeft === null ? null : now + run.stepLeft,
    stepLeft: null,
    seenAt: now,
  }
}

/** The page is on screen: note it, or pause where it was last seen when that is long ago. */
export function wake(run: WorkoutRun, now: number): WorkoutRun {
  if (run.pausedAt !== null || run.finishedAt !== null) return run
  return now - run.seenAt > AWAY_MS ? pause(run, run.seenAt) : { ...run, seenAt: now }
}

const logSet = (run: WorkoutRun, step: Step): WorkoutRun['done'] =>
  run.done.map((d, i) =>
    i === step.item
      ? { ...d, sets: [...d.sets, { amount: run.items[i]!.amounts[step.set]!, load: run.items[i]!.load }] }
      : d,
  )

/** The step at `from` is over: its countdown ended, or "Fatto" was tapped. Writes the set down after its last side.
 *  `from` guards against the same end arriving twice. */
export function advance(before: WorkoutRun, from: number, now: number): WorkoutRun {
  const run = wake(before, now)
  const step = stepsOf(run.items)[run.step]
  if (run.step !== from || run.pausedAt !== null || run.finishedAt !== null || !step) return run
  const done = step.kind === 'work' && step.side === step.sides ? logSet(run, step) : run.done
  return enter({ ...run, done }, run.step + 1, now)
}

/** Leaves out this set (all its sides), pause or change of position; `whole` = the rest of the exercise. */
export function skip(run: WorkoutRun, now: number, whole = false): WorkoutRun {
  if (run.finishedAt !== null) return run
  const going = resume(run, now)
  const steps = stepsOf(going.items)
  const here = steps[going.step]
  if (!here) return going
  const working = here.kind === 'work' || here.kind === 'switch'
  const next = steps.findIndex(
    (s, i) =>
      i > going.step &&
      (whole ? s.item > here.item : !working || s.item !== here.item || s.set !== here.set || s.kind === 'rest'),
  )
  return enter(going, next < 0 ? steps.length : next, now)
}

/** Stop here: what was done stays, to be checked and saved. */
export function finish(run: WorkoutRun, now: number): WorkoutRun {
  if (run.finishedAt !== null) return run
  return { ...run, finishedAt: run.pausedAt ?? now, stepEndsAt: null, stepLeft: null }
}

/** Stopped by mistake: back to the step it was on, in pause. */
export function reopen(run: WorkoutRun): WorkoutRun {
  const step = stepsOf(run.items)[run.step]
  if (run.finishedAt === null || !step) return run
  const stepLeft = step.seconds === null ? null : step.seconds * 1000
  return { ...run, pausedAt: run.finishedAt, finishedAt: null, stepLeft }
}

/** A longer pause between sets. */
export const extend = (run: WorkoutRun, ms: number): WorkoutRun => ({
  ...run,
  stepEndsAt: run.stepEndsAt === null ? null : run.stepEndsAt + ms,
  stepLeft: run.stepLeft === null ? null : run.stepLeft + ms,
})

export const MAX_AMOUNT = 999

/** Another amount for a set still to do, or another load from here on. A countdown already running keeps its length. */
export function editItem(run: WorkoutRun, item: number, change: { set: number; amount: number } | { load: Load }) {
  const items = run.items.map((i, n): WorkoutRunItem => {
    if (n !== item) return i
    if ('load' in change) return { ...i, load: change.load }
    const amount = Math.min(MAX_AMOUNT, Math.max(1, change.amount))
    return { ...i, amounts: i.amounts.map((a, s) => (s >= change.set ? amount : a)) }
  })
  return { ...run, items }
}

/** Correct a set already written down; amount 0 = it was not done. */
export function editDone(run: WorkoutRun, item: number, set: number, change: Partial<WorkoutSet>): WorkoutRun {
  return {
    ...run,
    done: run.done.map((d, n) =>
      n !== item
        ? d
        : {
            ...d,
            sets: d.sets
              .map((s, k) =>
                k === set ? { ...s, ...change, amount: Math.min(MAX_AMOUNT, change.amount ?? s.amount) } : s,
              )
              .filter((s) => s.amount > 0),
          },
    ),
  }
}

export const rate = (run: WorkoutRun, item: number, effort: WorkoutEffort | null): WorkoutRun => ({
  ...run,
  done: run.done.map((d, n) => (n === item ? { ...d, effort } : d)),
})

/** What goes into the history. null = nothing was done. */
export function sessionOf(run: WorkoutRun, now: number): WorkoutSession | null {
  const entries = run.items.flatMap((i, n): WorkoutEntry[] => {
    const { sets, effort } = run.done[n]!
    return sets.length === 0
      ? []
      : [{ id: i.id, name: i.name, unit: i.unit, per: i.per, warmup: i.warmup, sets, effort }]
  })
  if (entries.length === 0) return null
  const endedAt = run.finishedAt ?? run.pausedAt ?? now
  return {
    id: run.sessionId,
    day: dayKey(new Date(run.startedAt)),
    title: run.title,
    workout: run.workout,
    setId: run.setId,
    minutes: Math.max(1, Math.round((endedAt - run.startedAt - run.pausedMs) / 60_000)),
    startedAt: run.startedAt,
    endedAt,
    entries,
    updatedAt: now,
  }
}
