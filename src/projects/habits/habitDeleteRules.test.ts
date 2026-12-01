import { describe, expect, it } from 'vitest'
import type { Habit } from '../../lib/db'
import { closedArchiveSunday, closedArchiveWhen, nameMatches, shortDate } from './habitDeleteRules'

const h = (extra: Partial<Habit> = {}): Habit => ({
  id: 'h1',
  name: 'Habit A',
  emoji: '•',
  createdAt: 0,
  ...extra,
})

describe('nameMatches (delete arms only on the typed name)', () => {
  it('matches trimmed and case-insensitive, never on empty', () => {
    expect(nameMatches('Habit A', 'Habit A')).toBe(true)
    expect(nameMatches('  habit a ', 'Habit A')).toBe(true)
    expect(nameMatches('Habit', 'Habit A')).toBe(false)
    expect(nameMatches('', '')).toBe(false)
    expect(nameMatches('   ', 'Habit A')).toBe(false)
  })
  it('accents typed composed or decomposed are the same', () => {
    expect(nameMatches('Abitudine é', 'Abitudine é')).toBe(true)
  })
})

describe('closedArchiveSunday (archived at the /settimana of the week its cycle ends)', () => {
  it('is the Sunday of the cycle end week', () => {
    // 2026-11-18 is a Wednesday: its week ends on Sunday 2026-11-22.
    expect(closedArchiveSunday(h({ verdict: 'closed', cycleEnd: '2026-11-18' }))).toBe('2026-11-22')
    // A cycle ending on a Sunday is archived that same Sunday.
    expect(closedArchiveSunday(h({ verdict: 'closed', cycleEnd: '2026-11-22' }))).toBe('2026-11-22')
    // A Monday end goes to the following Sunday.
    expect(closedArchiveSunday(h({ verdict: 'closed', cycleEnd: '2026-11-23' }))).toBe('2026-11-29')
  })
  it('is null unless closed, not archived and with a cycle end', () => {
    expect(closedArchiveSunday(h({ verdict: 'stay', cycleEnd: '2026-11-18' }))).toBeNull()
    expect(closedArchiveSunday(h({ verdict: 'closed', cycleEnd: '2026-11-18', archivedAt: 1 }))).toBeNull()
    expect(closedArchiveSunday(h({ verdict: 'closed' }))).toBeNull()
    expect(closedArchiveSunday(h())).toBeNull()
  })
})

describe('closedArchiveWhen', () => {
  it('says when, today, or that it is overdue', () => {
    expect(shortDate('2026-11-22')).toBe('22/11')
    expect(closedArchiveWhen('2026-11-22', '2026-11-19')).toBe('Alla /settimana di domenica 22/11.')
    expect(closedArchiveWhen('2026-11-22', '2026-11-22')).toBe('Oggi, alla /settimana.')
    expect(closedArchiveWhen('2026-11-22', '2026-11-25')).toBe('Era da archiviare alla /settimana di domenica 22/11.')
  })
})
