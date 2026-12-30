// The verdict given on the Mese page. Invented fixtures only.
import { describe, expect, it } from 'vitest'
import type { Habit, HabitVersion } from '../../../lib/db'
import { withHistory } from '../../habits/habitVersions'
import { monthVerdict, monthVerdictNote, verdictWaits } from './monthVerdict'

const habit: Habit = { id: 'a', name: 'Habit A', emoji: '•', createdAt: 1 }
const row = (month: string, at: number, verdict?: 'up' | 'down'): HabitVersion => ({
  id: `v${at}`,
  habitId: 'a',
  validFrom: '2027-01-01',
  kind: 'edit',
  rules: verdict ? { verdict } : {},
  changes: [],
  note: monthVerdictNote(month),
  source: 'form',
  createdAt: at,
  updatedAt: at,
})

describe('the verdict of a month', () => {
  it('belongs to its month, the last choice wins, undone = none', () => {
    const h = withHistory(habit, [row('2026-12', 1, 'up'), row('2026-12', 2, 'down'), row('2027-01', 3, 'up')])
    expect(monthVerdict(h, '2026-12')).toBe('down')
    expect(monthVerdict(h, '2027-01')).toBe('up')
    expect(monthVerdict(h, '2027-02')).toBeUndefined()
    expect(monthVerdict(withHistory(habit, [row('2026-12', 1, 'up'), row('2026-12', 2)]), '2026-12')).toBeUndefined()
  })
  it('waits for the end of a running experiment', () => {
    expect(verdictWaits({ kind: 'experiment', cycleEnd: '2027-01-15' }, '2027-01-01')).toBe('2027-01-15')
    expect(verdictWaits({ kind: 'experiment', cycleEnd: '2026-12-31' }, '2027-01-01')).toBeNull()
    expect(verdictWaits({ kind: 'forever' }, '2027-01-01')).toBeNull()
  })
})
