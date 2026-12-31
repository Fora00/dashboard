import { describe, expect, it } from 'vitest'
import { exerciseById } from './exercises'
import { SETS, setSeconds } from './sets'

describe('recommended sets', () => {
  it.each(SETS)('$id', (set) => {
    for (const i of set.items) expect(exerciseById(i.id)?.equipment, i.id).toBe('corpo')
    // Optional additions are band exercises, never something to buy a kettlebell for.
    for (const i of set.extras ?? []) expect(exerciseById(i.id)?.equipment, i.id).toBe('elastico')
    expect(Math.abs(setSeconds(set) / 60 - set.minutes), 'stated minutes').toBeLessThanOrEqual(1)
  })
})
