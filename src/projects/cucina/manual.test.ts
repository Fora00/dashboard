import { describe, expect, it } from 'vitest'
import type { CucinaManualCard } from '../../lib/db'
import { filterCards, manualCategory } from './manual'

const card = (title: string, o: Partial<CucinaManualCard> = {}): CucinaManualCard => ({
  id: title,
  title,
  category: 'pulizia',
  body: '',
  foodId: null,
  createdAt: 0,
  updatedAt: 0,
  ...o,
})

describe('manual search', () => {
  const cards = [
    card('Sedano', { body: 'Se è moscio: acqua fredda' }),
    card('Pulire bene', { foodId: 'finocchi' }),
    card('Barattoli', { category: 'organizzazione' }),
  ]
  const titles = (q: string, cat: CucinaManualCard['category'] | null = null) =>
    filterCards(cards, q, cat).map((c) => c.title)

  it('looks in title, text and food name, every word, title order', () => {
    expect(titles('')).toEqual(['Barattoli', 'Pulire bene', 'Sedano'])
    expect(titles('ACQUA moscio')).toEqual(['Sedano'])
    expect(titles('finocchi')).toEqual(['Pulire bene'])
    expect(titles('acqua finocchi')).toEqual([])
  })
  it('filters by category; an unknown one is Altro', () => {
    expect(titles('', 'organizzazione')).toEqual(['Barattoli'])
    expect(manualCategory('boh').id).toBe('altro')
  })
})
