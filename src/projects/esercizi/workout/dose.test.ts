import { describe, expect, it } from 'vitest'
import { exerciseById, EXERCISES } from '../exercises'
import { SETS } from '../sets'
import { doseOf } from './dose'
import { setRunItem, stepsOf, stepsSeconds } from './run'

describe('doseOf', () => {
  it.each([
    ['3 serie da 8-12 per lato, chiudendo quando ne faresti ancora 2.', [3, 3], [8, 12], 'reps', 2],
    [
      '3 serie da 6-12, chiudendo quando ne faresti ancora 1 o 2. Con 3 serie da 12, passa a una versione più dura.',
      [3, 3],
      [6, 12],
      'reps',
      1,
    ],
    ['2-3 serie da 6-8 per lettera.', [2, 3], [6, 8], 'reps', 3],
    ['2-3 serie da 12-15 per verso e per mano.', [2, 3], [12, 15], 'reps', 4],
    ['3-5 tenute da 5-15 secondi, con 1 minuto di pausa.', [3, 5], [5, 15], 'seconds', 1],
    ['30-45 secondi per lato, 2 volte.', [2, 2], [30, 45], 'seconds', 2],
    ['30 secondi per lato e 30 al centro.', [1, 1], [30, 30], 'seconds', 3],
    ['5-8 respiri, 2-3 volte.', [2, 3], [5, 8], 'breaths', 1],
    ['8-10 per lato, lente.', [1, 1], [8, 10], 'reps', 2],
    [
      'Le prime volte 5 serie da 5, poi fino a 5 serie da 10, con almeno 1 minuto di pausa. Fermati quando rallenta.',
      [5, 5],
      [5, 10],
      'reps',
      1,
    ],
    ['2 serie da 8. Pausa 45 secondi.', [2, 2], [8, 8], 'reps', 1],
    ['A sensazione.', null, null, null, null],
  ])('%s', (text, sets, range, unit, sides) => {
    const dose = doseOf(text)
    if (sets === null) return expect(dose).toBeNull()
    expect(dose).toMatchObject({ sets, range, unit, sides })
  })

  it.each(EXERCISES.map((e) => [e.id, e.dose]))('reads the dose of %s', (_, text) => {
    const dose = doseOf(text)
    expect(dose?.range[0]).toBeGreaterThan(0)
    expect(dose!.range[1]).toBeGreaterThanOrEqual(dose!.range[0])
    expect(dose!.sets[1]).toBeGreaterThanOrEqual(dose!.sets[0])
  })

  // The guided timer runs these sets too: same exercises, same sets, about the stated time.
  it.each(SETS)('recommended set $id', (set) => {
    const items = set.items.map((i) => setRunItem(i, null)!)
    set.items.forEach((i, n) => {
      expect(exerciseById(i.id)?.id).toBe(items[n]?.id)
      expect(doseOf(i.dose)?.sets[0], i.id).toBe(i.rounds)
    })
    expect(Math.abs(stepsSeconds(stepsOf(items)) / 60 - set.minutes)).toBeLessThanOrEqual(2)
  })
})
