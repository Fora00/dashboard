import { describe, expect, it } from 'vitest'
import { STALE_DAYS, ageReport, isUsable } from './filecheck.ts'

describe('isUsable', () => {
  it('needs schemaVersion 1, both arrays and at least one event', () => {
    expect(isUsable({ schemaVersion: 1, events: [{}], sources: [] })).toBe(true)
    expect(isUsable({ schemaVersion: 1, events: [], sources: [] })).toBe(false)
    expect(isUsable({ schemaVersion: 2, events: [{}], sources: [] })).toBe(false)
    expect(isUsable({ schemaVersion: 1, events: [{}] })).toBe(false)
    expect(isUsable(null)).toBe(false)
    expect(isUsable('x')).toBe(false)
  })
})

describe('ageReport', () => {
  const now = Date.parse('2026-11-30T12:00:00Z')
  it('a fresh file: the age line, no warning', () => {
    expect(ageReport('2026-11-29T12:00:00Z', now)).toEqual({
      line: 'events.json generatedAt 2026-11-29T12:00:00Z (1.0 days old)',
      warning: null,
    })
  })
  it(`over ${STALE_DAYS} days: a stale warning`, () => {
    const { line, warning } = ageReport('2026-11-26T00:00:00Z', now)
    expect(line).toBe('events.json generatedAt 2026-11-26T00:00:00Z (4.5 days old)')
    expect(warning).toBe(
      `::warning title=Reused events.json is stale::${line}; the daily crawl (crawl.yml) has not published for over 3 days`,
    )
  })
  it('no or bad generatedAt: only a warning', () => {
    for (const g of [undefined, 'nope', 42]) {
      expect(ageReport(g, now)).toEqual({
        line: null,
        warning: '::warning title=Reused events.json has no generatedAt::cannot tell how old it is',
      })
    }
  })
})
