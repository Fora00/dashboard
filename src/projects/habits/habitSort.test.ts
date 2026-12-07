import { describe, expect, it } from 'vitest'
import { sanitizeHabitSort } from './habitSort'

describe('sanitizeHabitSort', () => {
  it('keeps a known sort and falls back to alphabetical', () => {
    expect(sanitizeHabitSort('urgency')).toBe('urgency')
    expect(sanitizeHabitSort('alpha')).toBe('alpha')
    expect(sanitizeHabitSort('created')).toBe('alpha')
    expect(sanitizeHabitSort(undefined)).toBe('alpha')
  })
})
