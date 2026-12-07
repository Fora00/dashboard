import { describe, expect, it } from 'vitest'
import '../../test/fakeDb'
import { dayLevelOfState, extraTapLabel, levelOptions, parseAmount } from './habitLevelOptions'

describe('levelOptions', () => {
  it('shows each level with its exact value', () => {
    const o = levelOptions(
      { minimo: { value: 10, unit: 'pagine' }, pieno: { value: 30, unit: 'pagine' }, floor: 'una pagina' },
      [],
    )
    expect(o.map((x) => x.icon)).toEqual(['🌱', '✅', '⚡'])
    expect(o[0]).toMatchObject({ label: 'Minimo', detail: '10 pagine', needsValue: false, error: null })
    expect(o[1]).toMatchObject({ detail: '30 pagine', needsValue: false })
    expect(o[2]).toMatchObject({ detail: '> 30 pagine', error: null })
  })

  it('falls back to the words and asks for the value', () => {
    const o = levelOptions({ floor: 'una pagina' }, [])
    expect(o[0]).toMatchObject({ detail: 'una pagina', needsValue: true })
    expect(o[1]).toMatchObject({ detail: '', needsValue: true })
  })

  it('refuses Over on a "don\'t" habit and before a multi-tap day is complete', () => {
    const avoid = levelOptions({ direction: 'avoid' }, [])
    expect(avoid[0]!.label).toBe('Nel limite')
    expect(avoid[1]!.label).toBe('Tenuto')
    expect(avoid[2]!.error).toMatch(/don't/)
    expect(levelOptions({ perDay: 3 }, [{ count: 1 }])[2]!.error).toMatch(/3 taps/)
    expect(levelOptions({ perDay: 3 }, [{ count: 3 }])[2]!.error).toBeNull()
  })
})

describe('parseAmount', () => {
  it('accepts a comma, blank is none, nonsense is invalid', () => {
    expect(parseAmount('1,5')).toBe(1.5)
    expect(parseAmount(' 45 ')).toBe(45)
    expect(parseAmount('')).toBeUndefined()
    expect(parseAmount('0')).toBe('invalid')
    expect(parseAmount('abc')).toBe('invalid')
    expect(parseAmount('-2')).toBe('invalid')
  })
})

describe('dayLevelOfState', () => {
  it('maps picker states to levels', () => {
    expect(dayLevelOfState('floor')).toBe('minimo')
    expect(dayLevelOfState('done')).toBe('pieno')
    expect(dayLevelOfState('over')).toBe('over')
    expect(dayLevelOfState('skip')).toBe('skip')
    expect(dayLevelOfState(null)).toBeNull()
  })
})

describe('extraTapLabel', () => {
  it('offers one more tap once the day is done, on every habit to do', () => {
    expect(extraTapLabel({ perDay: 3 }, 2)).toBeNull()
    expect(extraTapLabel({ perDay: 3 }, 3)).toBe('⚡ +1')
    expect(extraTapLabel({ perDay: 3 }, 6)).toBe('⚡ +1 · 6/3')
    expect(extraTapLabel({}, 0)).toBeNull()
    expect(extraTapLabel({}, 1)).toBe('⚡ +1')
    expect(extraTapLabel({ perDay: 1 }, 2)).toBe('⚡ +1 · 2/1')
  })

  it('never on a "don\'t" habit or a measured one', () => {
    expect(extraTapLabel({ direction: 'avoid' }, 1)).toBeNull()
    expect(extraTapLabel({ measure: 'meal-diary' }, 1)).toBeNull()
  })
})
