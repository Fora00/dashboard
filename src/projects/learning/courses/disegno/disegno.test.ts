import { describe, expect, it } from 'vitest'
import { disegno } from './index'

describe('disegno course', () => {
  it('gives every drawing exercise a time box and a checklist', () => {
    for (const m of disegno.modules)
      for (const p of m.practice) {
        expect(p.minutes, `${m.id}/${p.id} minutes`).toBeGreaterThan(0)
        expect(p.checklist?.length, `${m.id}/${p.id} checklist`).toBeGreaterThanOrEqual(2)
      }
  })
})
