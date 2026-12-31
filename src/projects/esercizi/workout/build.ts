import type { WorkoutGoal, WorkoutKey, WorkoutPlanItem } from '../../../lib/db'
import { exerciseById } from '../exercises'
import { canDo, NO_GEAR, type Gear } from '../gear'
import { CHANGE_SECONDS } from '../sets'
import type { Exercise } from '../types'
import type { Votes } from '../votes'
import { ADVANCED, restSeconds, SLOTS, slotOf, type Slot } from './catalog'
import { exerciseDose, repSeconds, type Dose } from './dose'
import { startLoad } from './load'

// The proposal (ES16), by fixed rules, no AI:
// 1. warm-up first: 1 movement under 15 minutes, 2 under 30, 3 from there on;
// 2. one exercise per part of the body, in the goal's order: among those that can be done with what one has, the 👍
//    first, then those the other workout does not use. Never a 👎, never an ADVANCED one;
// 3. the first four with 2 sets, then a third set for them, then more exercises, as long as the minutes last;
// 4. from 20 minutes on, a stretch at the end; time still left goes to more stretches.
// The minutes count work, pauses and changes of position, as in sets.ts.

export const GOALS: readonly { id: WorkoutGoal; label: string; text: string }[] = [
  { id: 'forza', label: 'Forza generale', text: 'Gambe, spinte, tirate e addome.' },
  { id: 'arrampicata', label: 'Arrampicata', text: 'Tirate, scapole, addome, dita, e le spinte che bilanciano.' },
  { id: 'mobilita', label: 'Mobilità', text: 'Prima movimento, poi allungamenti tenuti.' },
]
export const QUICK_MINUTES = [10, 15, 20, 30, 45] as const
export const MIN_MINUTES = 5
export const MAX_MINUTES = 60
export const MAX_DAYS = 6
export const MAX_SETS = 6
const ESSENTIAL = 4
/** Minutes from which there is a stretch at the end. */
const STRETCH_FROM = 20
/** Between the first and the second side of a held exercise. */
export const SWITCH_SECONDS = 5

export interface BuildContext {
  /** null = not said: only exercises without equipment. */
  gear: Gear | null
  votes: Votes
  /** How much of a set one is at now; the bottom of the range by default. */
  amountOf?: ((e: Exercise) => number) | undefined
}

/** May it be in a workout at all: no 👎, nothing one does not have. */
export function usable(e: Exercise, { gear, votes }: BuildContext): boolean {
  return votes[e.id] !== 'down' && canDo(gear ?? NO_GEAR, e)
}
const proposable = (e: Exercise, ctx: BuildContext) =>
  usable(e, ctx) && !ADVANCED.has(e.id) && startLoad(e, ctx.gear) !== null

/** Seconds of work of one set, all sides. */
export function setWork(e: Pick<Exercise, 'dose' | 'stretch'>, dose: Dose, amount: number): number {
  if (dose.unit === 'seconds') return amount * dose.sides + (dose.sides - 1) * SWITCH_SECONDS
  return amount * dose.sides * (dose.unit === 'breaths' ? 5 : repSeconds(e))
}

export function itemTime(item: WorkoutPlanItem, ctx: BuildContext): number {
  const e = exerciseById(item.id)
  if (!e) return 0
  const dose = exerciseDose(e)
  const work = setWork(e, dose, item.warmup ? dose.range[0] : (ctx.amountOf?.(e) ?? dose.range[0]))
  return CHANGE_SECONDS + item.sets * work + (item.sets - 1) * restSeconds(item.id)
}
export const totalTime = (items: readonly WorkoutPlanItem[], ctx: BuildContext): number =>
  items.reduce((sum, i) => sum + itemTime(i, ctx), 0)

const setsRange = (e: Exercise): readonly [number, number] => {
  const max = Math.min(3, exerciseDose(e).sets[1])
  return [Math.min(2, max), max]
}

export const planItem = (e: Exercise, warmup = false): WorkoutPlanItem => ({
  id: e.id,
  name: e.name,
  sets: warmup ? 1 : setsRange(e)[0],
  warmup,
})

/** Same part of the body, for "Cambia" in the editor; what fits best first. */
export function alternatives(id: string, taken: readonly string[], ctx: BuildContext): Exercise[] {
  const slot = slotOf(id)
  const e = exerciseById(id)
  const near = slot ? SLOTS[slot] : []
  const same = [
    ...near,
    ...[...ADVANCED].filter((a) => e && exerciseById(a)?.primary.some((m) => e.primary.includes(m))),
  ]
  return same
    .filter((x) => x !== id && !taken.includes(x))
    .map(exerciseById)
    .filter((x): x is Exercise => x !== undefined && usable(x, ctx))
}

const WARMUP: Record<WorkoutGoal, readonly Slot[]> = {
  forza: ['muovi-schiena', 'muovi-anche', 'muovi-spalle'],
  arrampicata: ['muovi-polsi', 'muovi-spalle', 'muovi-anche'],
  mobilita: ['muovi-schiena', 'muovi-anche', 'muovi-spalle'],
}
const warmupCount = (minutes: number) => (minutes < 15 ? 1 : minutes < 30 ? 2 : 3)

type Halves = Record<WorkoutKey, readonly Slot[]>
/** Up to 3 days a week every workout trains the whole body; from 4 on, A and B take one half each, so the same muscles
 *  do not work two days in a row. */
const WORK: Record<WorkoutGoal, { whole: Halves; split: Halves }> = {
  forza: {
    whole: {
      A: [
        'gambe',
        'spinta',
        'tirata',
        'addome',
        'dietro-gambe',
        'scapole',
        'obliqui',
        'una-gamba',
        'braccia',
        'caviglie',
      ],
      B: [
        'dietro-gambe',
        'tirata',
        'spinta',
        'obliqui',
        'una-gamba',
        'sopra',
        'fianchi',
        'addome',
        'scapole',
        'braccia',
      ],
    },
    split: {
      A: ['spinta', 'tirata', 'addome', 'scapole', 'sopra', 'tirata', 'braccia', 'scapole', 'obliqui', 'braccia'],
      B: [
        'gambe',
        'dietro-gambe',
        'obliqui',
        'una-gamba',
        'fianchi',
        'caviglie',
        'dietro-gambe',
        'addome',
        'una-gamba',
      ],
    },
  },
  arrampicata: {
    whole: {
      A: ['tirata', 'addome', 'spinta', 'scapole', 'dita', 'una-gamba', 'obliqui', 'dita', 'addome', 'gambe'],
      B: ['addome', 'tirata', 'scapole', 'obliqui', 'dita', 'spinta', 'gambe', 'scapole', 'dita', 'dietro-gambe'],
    },
    split: {
      A: ['tirata', 'scapole', 'spinta', 'dita', 'scapole', 'tirata', 'dita', 'sopra', 'braccia', 'scapole'],
      B: [
        'addome',
        'una-gamba',
        'obliqui',
        'gambe',
        'addome',
        'dietro-gambe',
        'fianchi',
        'obliqui',
        'caviglie',
        'addome',
      ],
    },
  },
  mobilita: {
    whole: {
      A: ['allunga-anche', 'allunga-gambe', 'allunga-petto', 'allunga-schiena', 'allunga-anche', 'allunga-gambe'],
      B: ['allunga-gambe', 'allunga-schiena', 'allunga-anche', 'allunga-petto', 'allunga-gambe', 'allunga-anche'],
    },
    // Gentle enough for every day: the same as above.
    split: { A: [], B: [] },
  },
}
/** Mobility, once the list above is over. */
const MOBILITY_MORE: readonly Slot[] = [
  'allunga-schiena',
  'muovi-anche',
  'allunga-petto',
  'allunga-anche',
  'muovi-spalle',
  'allunga-gambe',
  'allunga-avambracci',
  'allunga-schiena',
  'allunga-anche',
  'allunga-gambe',
]
const CLOSING: Partial<Record<WorkoutGoal, Record<WorkoutKey, Slot>>> = {
  forza: { A: 'allunga-petto', B: 'allunga-anche' },
  arrampicata: { A: 'allunga-avambracci', B: 'allunga-avambracci' },
}

/** One exercise for a slot; `avoid` = used by the other workout, taken only when nothing else is left. */
function pick(slot: Slot, taken: ReadonlySet<string>, avoid: ReadonlySet<string>, ctx: BuildContext) {
  const rank = (e: Exercise) => (ctx.votes[e.id] === 'up' ? 0 : 2) + (avoid.has(e.id) ? 1 : 0)
  return SLOTS[slot]
    .filter((id) => !taken.has(id))
    .map(exerciseById)
    .filter((e): e is Exercise => e !== undefined && proposable(e, ctx))
    .sort((a, b) => rank(a) - rank(b))[0]
}

function pickAll(
  slots: readonly Slot[],
  taken: Set<string>,
  avoid: ReadonlySet<string>,
  ctx: BuildContext,
): Exercise[] {
  const out: Exercise[] = []
  for (const slot of slots) {
    const e = pick(slot, taken, avoid, ctx)
    if (!e) continue
    taken.add(e.id)
    out.push(e)
  }
  return out
}

/** The parts in order; then round again, for a second exercise each. */
const workSlots = (goal: WorkoutGoal, days: number, key: WorkoutKey): readonly Slot[] => {
  const slots =
    goal === 'mobilita'
      ? [...WORK.mobilita.whole[key], ...MOBILITY_MORE]
      : WORK[goal][days > 3 ? 'split' : 'whole'][key]
  return [...slots, ...slots, ...slots]
}

/** Enough time left for more than work: it goes to stretching. */
const fillWith = (
  { goal, days, minutes }: PlanChoice,
  key: WorkoutKey,
  start: readonly WorkoutPlanItem[],
  taken: Set<string>,
  avoid: ReadonlySet<string>,
  ctx: BuildContext,
): WorkoutPlanItem[] => {
  const items = fill(goal, start, pickAll(workSlots(goal, days, key), taken, avoid, ctx), minutes, ctx)
  if (goal === 'mobilita' || minutes < STRETCH_FROM) return items
  return fill(goal, items, pickAll([...WORK.mobilita.whole[key], ...MOBILITY_MORE], taken, avoid, ctx), minutes, ctx)
}

const isClosing = (goal: WorkoutGoal, i: WorkoutPlanItem) =>
  goal !== 'mobilita' && !i.warmup && slotOf(i.id)?.startsWith('allunga') === true

/** Adds sets and then exercises of `more`, in order, while they fit in the minutes. */
function fill(
  goal: WorkoutGoal,
  start: readonly WorkoutPlanItem[],
  more: readonly Exercise[],
  minutes: number,
  ctx: BuildContext,
): WorkoutPlanItem[] {
  const items = start.map((i) => ({ ...i }))
  const queue = more.map((e) => planItem(e))
  const left = () => minutes * 60 - totalTime(items, ctx)
  const count = () => items.filter((i) => !i.warmup && !isClosing(goal, i)).length
  const add = (limit: number) => {
    for (const next of [...queue]) {
      if (count() >= limit) return
      if (itemTime(next, ctx) > left()) continue
      queue.splice(queue.indexOf(next), 1)
      const end = items.findIndex((i) => isClosing(goal, i))
      items.splice(end < 0 ? items.length : end, 0, next)
    }
  }
  const thirdSets = () => {
    for (const i of items) {
      const e = exerciseById(i.id)
      if (!e || i.warmup || isClosing(goal, i) || i.sets >= setsRange(e)[1]) continue
      if (itemTime({ ...i, sets: i.sets + 1 }, ctx) - itemTime(i, ctx) <= left()) i.sets += 1
    }
  }
  add(ESSENTIAL)
  thirdSets()
  add(Infinity)
  thirdSets()
  return items
}

export interface PlanChoice {
  goal: WorkoutGoal
  /** Workouts a week. */
  days: number
  minutes: number
}

function buildOne(
  choice: PlanChoice,
  key: WorkoutKey,
  other: readonly WorkoutPlanItem[],
  ctx: BuildContext,
): WorkoutPlanItem[] {
  const { goal, minutes } = choice
  const taken = new Set<string>()
  const avoid = new Set(other.map((i) => i.id))
  const warmup = pickAll(WARMUP[goal].slice(0, warmupCount(minutes)), taken, new Set(), ctx)
  const closing = minutes >= STRETCH_FROM ? CLOSING[goal]?.[key] : undefined
  const end = closing ? pickAll([closing], taken, avoid, ctx) : []
  const start = [...warmup.map((e) => planItem(e, true)), ...end.map((e) => planItem(e))]
  return fillWith(choice, key, start, taken, avoid, ctx)
}

/** One workout with one day a week; otherwise two, A and B, done in turn. */
export function proposePlan(choice: PlanChoice, ctx: BuildContext): { key: WorkoutKey; items: WorkoutPlanItem[] }[] {
  const a = buildOne(choice, 'A', [], ctx)
  if (choice.days === 1) return [{ key: 'A', items: a }]
  return [
    { key: 'A', items: a },
    { key: 'B', items: buildOne(choice, 'B', a, ctx) },
  ]
}

/** Shorter than planned: third sets go first, then the extra warm-up, then exercises from the bottom. */
export function shorten(items: readonly WorkoutPlanItem[], minutes: number, ctx: BuildContext): WorkoutPlanItem[] {
  let out = items.map((i) => ({ ...i }))
  const over = () => totalTime(out, ctx) > minutes * 60
  const last = (test: (i: WorkoutPlanItem) => boolean) => out.findLastIndex(test)
  while (over()) {
    const third = last((i) => !i.warmup && i.sets > 2)
    if (third >= 0) {
      out[third]!.sets -= 1
      continue
    }
    const warm = out.filter((i) => i.warmup).length > warmupCount(minutes) ? last((i) => i.warmup) : -1
    const drop = warm >= 0 ? warm : last((i) => !i.warmup)
    if (drop < 0 || out.filter((i) => !i.warmup).length === 1) break
    out = out.filter((_, i) => i !== drop)
  }
  // What was cut may now leave room for a set again, never more than planned.
  for (const i of out) {
    const planned = items.find((p) => p.id === i.id)?.sets ?? i.sets
    while (
      i.sets < planned &&
      totalTime(out, ctx) + itemTime({ ...i, sets: i.sets + 1 }, ctx) - itemTime(i, ctx) <= minutes * 60
    )
      i.sets += 1
  }
  return out
}

/** The planned workout in the minutes one has today. The plan itself does not change. */
export function fitToday(
  choice: PlanChoice,
  key: WorkoutKey,
  planned: readonly WorkoutPlanItem[],
  minutes: number,
  ctx: BuildContext,
): WorkoutPlanItem[] {
  if (minutes === choice.minutes) return [...planned]
  if (minutes < choice.minutes) return shorten(planned, minutes, ctx)
  const taken = new Set(planned.map((i) => i.id))
  return fillWith({ ...choice, minutes }, key, planned, taken, new Set(), ctx)
}
