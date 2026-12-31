import { describe, expect, it } from 'vitest'
import { holdOf } from './hold'

describe('holdOf', () => {
  it.each([
    ['3 volte da 20-40 secondi.', { seconds: 20, perSide: false }],
    ['30-45 secondi per lato, 2 volte.', { seconds: 30, perSide: true }],
    ['3 camminate da 20-40 secondi per mano.', { seconds: 20, perSide: true }],
    ['30 secondi per lato e 30 al centro.', { seconds: 30, perSide: false }],
    ['3-5 tenute da 5-15 secondi, con 1 minuto di pausa.', { seconds: 5, perSide: false }],
    ['2 tenute da 5 secondi per lato, poi fino a 2-3 da 10-20 secondi.', null],
    ['3 serie da 10, con 60 secondi di pausa.', null],
    ['5-10 respiri lenti.', null],
  ])('%s', (dose, expected) => {
    expect(holdOf(dose)).toEqual(expected)
  })
})
