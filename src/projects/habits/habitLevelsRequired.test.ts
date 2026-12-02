import { describe, expect, it } from 'vitest'
import type { Habit } from '../../lib/db'
import { levelsProblem, newForm, toForm, withLevels } from './habitFormDefaults'

const base = {
  direction: 'do' as const,
  measure: undefined,
  perDay: 1,
  target: 7,
  minimoTaps: 0,
  minimoDays: 0,
  avoidLimit: 'week' as const,
  minimoMeal: 0,
  minimoPct: 0,
  grace: 0,
  measureMealMin: 1,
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
  it('a habit to avoid with an amount limit needs only its limit', () => {
    const avoid = { ...base, direction: 'avoid' as const, avoidLimit: 'amount' as const, pienoValue: '', pienoUnit: '' }
    expect(levelsProblem(avoid)).toBeNull()
    expect(levelsProblem({ ...avoid, minimoValue: '' })).toMatch(/limite/)
  })
  it('a habit to avoid counted in slips: the grace chips are its limit, 0 included', () => {
    const blank = { ...base, direction: 'avoid' as const, minimoValue: '', pienoValue: '' }
    expect(levelsProblem({ ...blank, avoidLimit: 'day', grace: 0 })).toBeNull()
    expect(levelsProblem({ ...blank, avoidLimit: 'week', grace: 2 })).toBeNull()
  })
  it('a meal-diary habit with Pieno 1 entry has no Minimo to set', () => {
    expect(levelsProblem({ ...base, measure: 'meal-diary', minimoValue: '', pienoValue: '' })).toBeNull()
  })
})

describe('levelsProblem per kind of habit (HB1c)', () => {
  const blank = { ...base, minimoValue: '', minimoUnit: '', pienoValue: '', pienoUnit: '' }

  it('a multi-tap habit needs its Minimo in taps, below perDay; no quantity', () => {
    const water = { ...blank, perDay: 3 }
    expect(levelsProblem(water)).toMatch(/tocchi al giorno.*da 1 a 2/)
    expect(levelsProblem({ ...water, minimoTaps: 1 })).toBeNull()
    expect(levelsProblem({ ...water, minimoTaps: 2 })).toBeNull()
    expect(levelsProblem({ ...water, minimoTaps: 3 })).toMatch(/sotto i 3 tocchi/)
  })

  it('a weekly habit needs its Minimo in days, below the target; none with target 1', () => {
    const climb = { ...blank, target: 3 }
    expect(levelsProblem(climb)).toMatch(/giorni a settimana.*da 1 a 2/)
    expect(levelsProblem({ ...climb, minimoDays: 1 })).toBeNull()
    expect(levelsProblem({ ...climb, minimoDays: 3 })).toMatch(/sotto i 3 giorni/)
    expect(levelsProblem({ ...blank, target: 1 })).toBeNull()
  })

  it('a multi-tap weekly habit needs both Minimi (HB1d): taps a day and days a week', () => {
    const gym = { ...blank, perDay: 3, target: 4 }
    expect(levelsProblem(gym)).toMatch(/tocchi al giorno.*da 1 a 2/)
    expect(levelsProblem({ ...gym, minimoDays: 2 })).toMatch(/tocchi/)
    expect(levelsProblem({ ...gym, minimoTaps: 1 })).toMatch(/giorni a settimana.*da 1 a 3/)
    expect(levelsProblem({ ...gym, minimoTaps: 1, minimoDays: 2 })).toBeNull()
    // Target 1: no days Minimo below it, the taps one is enough.
    expect(levelsProblem({ ...gym, target: 1, minimoTaps: 1 })).toBeNull()
  })

  it('a multi-tap weekly habit re-checks when perDay or target change', () => {
    const gym = { ...blank, perDay: 3, target: 4, minimoTaps: 2, minimoDays: 3 }
    expect(levelsProblem(gym)).toBeNull()
    expect(levelsProblem({ ...gym, perDay: 2 })).toMatch(/sotto i 2 tocchi/)
    expect(levelsProblem({ ...gym, target: 3 })).toMatch(/sotto i 3 giorni/)
    // Every day now: the week is not judged, only the taps Minimo counts.
    expect(levelsProblem({ ...gym, target: 7 })).toBeNull()
    // One tap a day: a weekly habit, the days Minimo alone.
    expect(levelsProblem({ ...gym, perDay: 1 })).toBeNull()
  })

  it('a multi-tap weekly habit stores both in one minimo and reads them back', () => {
    const f = {
      ...newForm('2026-12-02', 'forever'),
      name: 'Palestra',
      perDay: 3,
      target: 4,
      minimoTaps: 1,
      minimoDays: 2,
    }
    const saved = withLevels(f)
    expect(saved.minimo).toEqual({ value: 1, unit: 'tocchi', scope: 'taps', weekDays: 2 })
    expect(saved.pieno).toBeUndefined()
    expect(withLevels({ ...f, target: 1 }).minimo).toEqual({ value: 1, unit: 'tocchi', scope: 'taps' })
    const habit: Habit = {
      id: 'h',
      name: 'Palestra',
      emoji: '🏋️',
      createdAt: 0,
      perDay: 3,
      target: 4,
      minimo: saved.minimo,
    }
    const back = toForm(habit)
    expect(back).toMatchObject({ minimoTaps: 1, minimoDays: 2 })
    expect(levelsProblem(back)).toBeNull()
    // An old HB1c row (taps only) is listed as missing its days Minimo.
    expect(levelsProblem(toForm({ ...habit, minimo: { value: 1, unit: 'tocchi', scope: 'taps' } }))).toMatch(
      /giorni a settimana/,
    )
  })

  it('re-validates when the kind changes in the form', () => {
    const water = { ...blank, perDay: 4, minimoTaps: 3 }
    expect(levelsProblem(water)).toBeNull()
    // perDay lowered to 3: 3 taps is no longer below Pieno.
    expect(levelsProblem({ ...water, perDay: 3 })).toMatch(/sotto i 3 tocchi/)
    // Back to one tap a day, every day: the quantity fields are needed again.
    expect(levelsProblem({ ...water, perDay: 1 })).toMatch(/Pieno/)
    // Weekly 2×, with a Minimo in days already chosen once: fine; target down to 1 day: nothing to set.
    const climb = { ...blank, target: 3, minimoDays: 2 }
    expect(levelsProblem({ ...climb, target: 2 })).toMatch(/sotto i 2 giorni/)
    expect(levelsProblem({ ...climb, target: 1 })).toBeNull()
  })

  it('withLevels stores only the Minimo that fits, Pieno implicit; toForm reads it back', () => {
    const f = { ...newForm('2026-12-02', 'forever'), name: 'Acqua', perDay: 3, minimoTaps: 1, pienoValue: '30' }
    const saved = withLevels(f)
    expect(saved.minimo).toEqual({ value: 1, unit: 'tocchi', scope: 'taps' })
    expect(saved.pieno).toBeUndefined()
    const weekly = withLevels({ ...f, perDay: 1, target: 3, minimoDays: 2 })
    expect(weekly.minimo).toEqual({ value: 2, unit: 'giorni', scope: 'week' })
    expect(weekly.pieno).toBeUndefined()
    const daily = withLevels({ ...f, perDay: 1, minimoValue: '10', minimoUnit: 'min', pienoUnit: 'min' })
    expect(daily.minimo).toEqual({ value: 10, unit: 'min' })
    expect(daily.pieno).toEqual({ value: 30, unit: 'min' })

    const habit: Habit = { id: 'h', name: 'Acqua', emoji: '💧', createdAt: 0, perDay: 3, minimo: saved.minimo }
    const back = toForm(habit)
    expect(back).toMatchObject({ minimoTaps: 1, minimoDays: 0, minimoValue: '', minimoUnit: '' })
    expect(levelsProblem(back)).toBeNull()
    // An old multi-tap habit with a quantity Minimo is listed as missing its levels.
    expect(levelsProblem(toForm({ ...habit, minimo: { value: 10, unit: 'min' } }))).toMatch(/tocchi/)
  })
})

describe('"don\'t" and measured habits (HB1c extension)', () => {
  const blank = { ...base, minimoValue: '', minimoUnit: '', pienoValue: '', pienoUnit: '' }

  it('app limits need the extensions still held; money the %; meal diary its entries', () => {
    const apps = { ...blank, direction: 'avoid' as const, measure: 'app-limits' as const }
    expect(levelsProblem(apps)).toMatch(/estensioni/)
    expect(levelsProblem({ ...apps, grace: 2 })).toBeNull()
    const money = { ...blank, direction: 'avoid' as const, measure: 'money' as const }
    expect(levelsProblem(money)).toMatch(/budget/)
    expect(levelsProblem({ ...money, minimoPct: 10 })).toBeNull()
    const meal = { ...blank, measure: 'meal-diary' as const, measureMealMin: 3 }
    expect(levelsProblem(meal)).toMatch(/voci al giorno.*da 1 a 2/)
    expect(levelsProblem({ ...meal, minimoMeal: 2 })).toBeNull()
    // Entries lowered to 2: a Minimo of 2 is no longer below Pieno.
    expect(levelsProblem({ ...meal, minimoMeal: 2, measureMealMin: 2 })).toMatch(/sotto le 2 voci/)
  })

  it('withLevels keeps one source per kind and toForm reads it back', () => {
    const f = { ...newForm('2026-12-02', 'forever'), name: 'X', direction: 'avoid' as const, grace: 2 }
    const day = withLevels({ ...f, avoidLimit: 'day', minimoValue: '1', minimoUnit: 'caffè' })
    expect(day).toMatchObject({ graceScope: 'day', grace: 2, minimo: undefined, pieno: undefined })
    const week = withLevels({ ...f, avoidLimit: 'week' })
    expect(week).toMatchObject({ graceScope: 'week', grace: 2, minimo: undefined })
    const amount = withLevels({ ...f, avoidLimit: 'amount', minimoValue: '1', minimoUnit: 'caffè' })
    expect(amount).toMatchObject({ graceScope: 'week', grace: 0, minimo: { value: 1, unit: 'caffè' } })
    const back = (v: typeof amount) => toForm({ ...v, id: 'h', createdAt: 0 } as unknown as Habit).avoidLimit
    expect(back(day)).toBe('day')
    expect(back(week)).toBe('week')
    expect(back(amount)).toBe('amount')

    const money = withLevels({ ...f, measure: 'money', minimoPct: 10 })
    expect(money.minimo).toEqual({ value: 10, unit: '%', scope: 'pct' })
    const meal = withLevels({ ...f, direction: 'do', measure: 'meal-diary', measureMealMin: 3, minimoMeal: 2 })
    expect(meal.minimo).toEqual({ value: 2, unit: 'voci', scope: 'taps' })
    const apps = withLevels({ ...f, measure: 'app-limits', graceScope: 'day' })
    expect(apps).toMatchObject({ graceScope: 'week', grace: 2, minimo: undefined })
  })
})
