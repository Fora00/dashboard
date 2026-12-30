import { normalize } from '../../lib/fuzzy'
import { ARRAMPICATA } from './exercises/arrampicata'
import { FORZA } from './exercises/forza'
import { KETTLEBELL } from './exercises/kettlebell'
import { MOBILITA } from './exercises/mobilita'
import { EQUIPMENT_LABELS, MUSCLE_LABELS, type Equipment, type Exercise, type Group, type Muscle } from './types'

export const EXERCISES: readonly Exercise[] = [...FORZA, ...KETTLEBELL, ...MOBILITA, ...ARRAMPICATA]

export const exerciseById = (id: string): Exercise | undefined => EXERCISES.find((e) => e.id === id)

export interface ExerciseFilter {
  group?: Group | undefined
  muscle?: Muscle | undefined
  equipment?: Equipment | undefined
}

/** Every word of the query must be in the name, the summary, the equipment or a muscle; main muscles come first when filtering. */
export function searchExercises(query: string, { group, muscle, equipment }: ExerciseFilter = {}): Exercise[] {
  const words = normalize(query).split(/\s+/).filter(Boolean)
  const found = EXERCISES.filter((e) => {
    if (group && !e.groups.includes(group)) return false
    if (equipment && e.equipment !== equipment) return false
    if (muscle && !e.primary.includes(muscle) && !e.secondary.includes(muscle)) return false
    const text = normalize(
      [
        e.name,
        e.summary,
        EQUIPMENT_LABELS[e.equipment],
        ...[...e.primary, ...e.secondary].map((m) => MUSCLE_LABELS[m]),
      ].join(' '),
    )
    return words.every((w) => text.includes(w))
  })
  if (!muscle) return found
  return found.sort((a, b) => Number(b.primary.includes(muscle)) - Number(a.primary.includes(muscle)))
}
