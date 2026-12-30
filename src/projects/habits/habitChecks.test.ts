import { describe, expect, it } from 'vitest'
import { withDirection, withMeasure } from './habitChecks'
import { newForm } from './habitFormDefaults'

const form = { ...newForm('2026-12-19', 'forever'), target: 3, perDay: 2, grace: 1 }

describe('habit form: check and direction', () => {
  it.each([
    ['meal-diary', { direction: 'do', grace: 0, target: 3, perDay: 2 }],
    ['chat-reach', { direction: 'do', grace: 0, measureMealMin: 4, minimoMeal: 2 }],
    ['app-limits', { direction: 'avoid', grace: 1, target: 7, perDay: 1 }],
    [undefined, { direction: form.direction, grace: 1, target: 3, perDay: 2 }],
  ] as const)('picking the check %s sets what it forces', (measure, expected) => {
    expect(withMeasure(form, measure)).toMatchObject({ measure, ...expected })
  })

  it('leaving chats for the meal diary resets the counts; picking chats again keeps edited ones', () => {
    const chats = { ...withMeasure(form, 'chat-reach'), measureMealMin: 6 }
    expect(withMeasure(chats, 'chat-reach').measureMealMin).toBe(6)
    expect(withMeasure(chats, 'meal-diary')).toMatchObject({ measureMealMin: 1, minimoMeal: 0 })
  })

  it.each([
    ['sessions', 'do', 'sessions'],
    ['sessions', 'avoid', undefined],
    ['app-limits', 'avoid', 'app-limits'],
    ['app-limits', 'do', undefined],
  ] as const)('a %s habit switched to %s is checked by %s', (measure, direction, expected) => {
    expect(withDirection(withMeasure(form, measure), direction).measure).toBe(expected)
  })
})
