import { describe, expect, it } from 'vitest'
import { levelsProblem } from './habitFormDefaults'

const base = {
  direction: 'do' as const,
  measure: undefined,
  minimoValue: '10',
  minimoUnit: 'min',
  pienoValue: '30',
  pienoUnit: 'min',
}

describe('levelsProblem (precise levels are required)', () => {
  it('accepts a habit to do with Minimo below Pieno', () => {
    expect(levelsProblem(base)).toBeNull()
    expect(levelsProblem({ ...base, minimoValue: '1,5' })).toBeNull()
  })
  it('accepts different units without comparing them', () => {
    expect(levelsProblem({ ...base, minimoValue: '50', minimoUnit: 'pagine' })).toBeNull()
  })
  it('refuses a missing value or unit', () => {
    expect(levelsProblem({ ...base, pienoValue: '' })).toMatch(/Pieno/)
    expect(levelsProblem({ ...base, pienoUnit: ' ' })).toMatch(/unità del Pieno/)
    expect(levelsProblem({ ...base, minimoValue: '' })).toMatch(/Minimo/)
    expect(levelsProblem({ ...base, minimoUnit: '' })).toMatch(/unità del Minimo/)
    expect(levelsProblem({ ...base, minimoValue: 'abc' })).toMatch(/Minimo/)
  })
  it('refuses a Minimo not below Pieno in the same unit', () => {
    expect(levelsProblem({ ...base, minimoValue: '30' })).toMatch(/più piccolo/)
    expect(levelsProblem({ ...base, minimoUnit: 'MIN', minimoValue: '40' })).toMatch(/più piccolo/)
  })
  it('a habit to avoid needs only its limit', () => {
    const avoid = { ...base, direction: 'avoid' as const, pienoValue: '', pienoUnit: '' }
    expect(levelsProblem(avoid)).toBeNull()
    expect(levelsProblem({ ...avoid, minimoValue: '' })).toMatch(/limite/)
  })
  it('habits checked automatically are exempt', () => {
    expect(levelsProblem({ ...base, measure: 'meal-diary', minimoValue: '', pienoValue: '' })).toBeNull()
  })
})
