import { describe, expect, it } from 'vitest'
import type { LifeChoreValue } from '../../lib/db'
import { dayFocusImportWrites, planDayFocusImport, planDayFocusLines } from './dayFocusPlan'
import { LIFE_CAPS } from './model'

// The "Oggi" save, pure part (IM3): appends, skips titles already on the day,
// routes "!" to Urgenze and "~" to In ritardo. Made-up titles only.

const row = (slot: number, title: string) => ({ slot, title })

describe('planDayFocusLines', () => {
  it('appends into the lowest free slot of each group, marks stripped', () => {
    expect(planDayFocusLines([], ['Esempio A', '! Esempio U', '~ Esempio L', 'Esempio B'])).toEqual([
      { title: 'Esempio A', section: 'focus', status: 'add', slot: 0 },
      { title: 'Esempio U', section: 'urgent', status: 'add', slot: 3 },
      { title: 'Esempio L', section: 'late', status: 'add', slot: 9 },
      { title: 'Esempio B', section: 'focus', status: 'add', slot: 1 },
    ])
  })

  it('never replaces: titles already on the day (or twice in the link) are skipped, the rest fill free slots', () => {
    const rows = [row(0, 'Esempio A'), row(2, 'Esempio C')]
    expect(planDayFocusLines(rows, ['Esempio A', 'Esempio B', 'Esempio B', ' '])).toEqual([
      { title: 'Esempio A', section: 'focus', status: 'present' },
      { title: 'Esempio B', section: 'focus', status: 'add', slot: 1 },
      { title: 'Esempio B', section: 'focus', status: 'present' },
    ])
  })

  it('a full group skips the line, other groups still take theirs', () => {
    const rows = [row(0, 'A'), row(1, 'B'), row(2, 'C')]
    expect(planDayFocusLines(rows, ['D', '!E'])).toEqual([
      { title: 'D', section: 'focus', status: 'full' },
      { title: 'E', section: 'urgent', status: 'add', slot: 3 },
    ])
  })

  it('caps titles', () => {
    const [l] = planDayFocusLines([], ['x'.repeat(LIFE_CAPS.dayFocusTitle + 10)])
    expect(l!.title).toHaveLength(LIFE_CAPS.dayFocusTitle)
  })
})

describe('planDayFocusImport', () => {
  it('counts the lines it adds and keeps the existing count', () => {
    const p = planDayFocusImport(
      { day: '2026-12-02', lines: ['A', 'B'] },
      [row(0, 'A')],
      [],
      '2026-11-30',
      '2026-12-02',
    )
    expect(p.existing).toBe(1)
    expect(p.chores).toBeUndefined()
    expect(dayFocusImportWrites(p)).toBe(1)
    const same = planDayFocusImport({ day: '2026-12-02', lines: ['A'] }, [row(0, 'A')], [], '2026-11-30', '2026-12-02')
    expect(dayFocusImportWrites(same)).toBe(0)
  })

  it('counts the chore rows a new snapshot writes', () => {
    const chore: LifeChoreValue = { name: 'Faccenda test', repeat: false, done: false, count: 0, asOf: '2026-12-02' }
    const p = planDayFocusImport({ day: '2026-12-02', lines: [], chores: [chore] }, [], [], '2026-11-30', '2026-12-02')
    expect(p.chores).toHaveLength(1)
    expect(dayFocusImportWrites(p)).toBe(1)
  })
})
