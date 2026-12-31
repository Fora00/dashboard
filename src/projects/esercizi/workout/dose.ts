import type { Exercise } from '../types'

// How much of an exercise to do, read from the words on its page ("3 serie da 8-12 per lato, …"): the texts stay the
// only place where doses are written. dose.test.ts checks the reading on every kind of text there is.

export type Unit = 'reps' | 'seconds' | 'breaths'

export interface Dose {
  sets: readonly [min: number, max: number]
  /** Repetitions, seconds or breaths of one set, on one side. */
  range: readonly [min: number, max: number]
  unit: Unit
  /** How many times a set is done: 2 = two sides, 3 = the three letters of Y-T-W… */
  sides: number
  /** "per lato", "per gamba"…; '' with one side. */
  per: string
}

const PER = /per (verso e per mano|lato e \d+ al centro|lato|gamba|mano|braccio|lettera|verso|parte|posizione)/
const SIDES = (per: string) => (per === 'verso e per mano' ? 4 : per === 'lettera' || per.includes('centro') ? 3 : 2)

export function doseOf(text: string): Dose | null {
  // The pause is not part of the dose.
  const dose = text.replace(/,? con [^.]*pausa/, '').replace(/\.? Pausa .*$/, '')
  const pair = (min: string | undefined, max: string | undefined): [number, number] => [Number(min), Number(max ?? min)]
  const unitOf = (word: string | undefined): Unit =>
    word === 'secondi' ? 'seconds' : word === 'respiri' ? 'breaths' : 'reps'
  const word = PER.exec(dose)?.[1]
  const side = { sides: word ? SIDES(word) : 1, per: word ? `per ${word.includes('centro') ? 'posizione' : word}` : '' }

  const sets = /(\d+)(?:-(\d+))? (?:serie|volt[ae]|tenute|camminate) da (\d+)(?:-(\d+))?(?: (secondi|respiri))?/.exec(
    dose,
  )
  if (sets) {
    const range = pair(sets[3], sets[4])
    // "Le prime volte 5 serie da 5, poi fino a 5 serie da 10": the last number is where it leads.
    const later = /poi fino a .*?(\d+)(?: secondi)?(?:[.,]|$)/.exec(dose)
    return {
      sets: pair(sets[1], sets[2]),
      range: [range[0], later ? Number(later[1]) : range[1]],
      unit: unitOf(sets[5]),
      ...side,
    }
  }
  const held = /(\d+)(?:-(\d+))? (secondi|respiri)/.exec(dose)
  if (held) {
    const times = /(\d+)(?:-(\d+))? volt[ae]/.exec(dose)
    return {
      sets: times ? pair(times[1], times[2]) : [1, 1],
      range: pair(held[1], held[2]),
      unit: unitOf(held[3]),
      ...side,
    }
  }
  const plain = /(\d+)(?:-(\d+))?/.exec(dose)
  return plain && { sets: [1, 1], range: pair(plain[1], plain[2]), unit: 'reps', ...side }
}

const FALLBACK: Dose = { sets: [2, 3], range: [8, 12], unit: 'reps', sides: 1, per: '' }

export const exerciseDose = (e: Pick<Exercise, 'dose'>): Dose => doseOf(e.dose) ?? FALLBACK

/** Seconds of one repetition: as in sets.ts, slower for stretches and what the text calls slow. */
export const repSeconds = (e: Pick<Exercise, 'dose' | 'stretch'>): number =>
  e.stretch || /lent[ae]/.test(e.dose) ? 5 : 3

const UNIT_LABELS: Record<Unit, readonly [one: string, many: string]> = {
  reps: ['ripetizione', 'ripetizioni'],
  seconds: ['secondo', 'secondi'],
  breaths: ['respiro', 'respiri'],
}
export const unitLabel = (unit: Unit, n: number): string => UNIT_LABELS[unit][n === 1 ? 0 : 1]

/** "3 × 10 per lato", "2 × 30 s", "3 × 10, 9, 8" when the sets differ. */
export function amountsText(amounts: readonly number[], unit: Unit, per = ''): string {
  const same = amounts.every((a) => a === amounts[0])
  const tail = unit === 'seconds' ? ' s' : unit === 'breaths' ? ' respiri' : ''
  return `${amounts.length} × ${same ? amounts[0] : amounts.join(', ')}${tail}${per ? ` ${per}` : ''}`
}
