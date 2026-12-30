// RV9, daily use: the Over amount, what the form still needs, one word per state. Invented fixtures only.
import { describe, expect, it } from 'vitest'
import { formMissing, newForm } from './habitFormDefaults'
import { overAmountError } from './habitLevels'
import { stateWord } from './habitStates'

describe('Over must be more than Pieno', () => {
  const h = { direction: 'do' as const, target: 7, pieno: { value: 30, unit: 'min' } }
  it('refuses an amount up to Pieno, accepts more or none', () => {
    expect(overAmountError(h, 20)).toMatch(/più del Pieno/)
    expect(overAmountError(h, 30)).toMatch(/più del Pieno/)
    expect(overAmountError(h, 31)).toBeNull()
    expect(overAmountError(h, undefined)).toBeNull()
  })
  it('has nothing to compare without a Pieno amount', () => {
    expect(overAmountError({ direction: 'do', target: 7 }, 1)).toBeNull()
  })
})

describe('formMissing', () => {
  it('names what a new habit still needs', () => {
    const v = { ...newForm('2027-01-04', 'experiment'), name: ' ', engine: undefined }
    expect(formMissing(v)).toEqual(expect.arrayContaining(['il nome', 'l’engine']))
    expect(formMissing({ ...v, name: 'Habit A' })).not.toContain('il nome')
  })
})

describe('stateWord', () => {
  it('one word per state; a habit to avoid has its own three', () => {
    const words = (direction: 'do' | 'avoid') =>
      (['done', 'floor', 'over', 'skip', 'fail', 'missed', 'unverified', undefined] as const).map((s) =>
        stateWord({ direction }, s),
      )
    expect(words('do')).toEqual([
      'Pieno',
      'Minimo',
      'Over',
      'Riposo',
      'Saltato',
      'Saltato, non segnato',
      'Da verificare',
      'Non segnato',
    ])
    expect(words('avoid').slice(0, 5)).toEqual(['Tenuto', 'Nel limite', 'Over', 'Riposo', 'Scivolone'])
  })
})
