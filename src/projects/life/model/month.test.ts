import { describe, expect, it } from 'vitest'
import { addMonths, buildMonthMarkdown, buildMonthReport, monthRange } from './month'

describe('month helpers', () => {
  it('knows the range and shifts months', () => {
    expect(monthRange('2026-02')).toEqual({ first: '2026-02-01', last: '2026-02-28' })
    expect(addMonths('2026-12', 1)).toBe('2027-01')
    expect(addMonths('2026-01', -1)).toBe('2025-12')
  })
})

describe('buildMonthReport', () => {
  it('covers the month up to today', () => {
    expect(buildMonthReport('2026-10', '2026-10-29')).toEqual({ month: '2026-10', upTo: '2026-10-29', partial: true })
    expect(buildMonthReport('2026-09', '2026-10-29')).toEqual({ month: '2026-09', upTo: '2026-09-30', partial: false })
  })
})

describe('buildMonthMarkdown', () => {
  it('writes the lines and the habits, no Trackers section (retired 2026-12-01)', () => {
    const report = buildMonthReport('2026-10', '2026-10-29')
    const md = buildMonthMarkdown(report, [{ label: 'Focus', now: 60, before: null }])
    expect(md).toContain('# Life month 2026-10')
    expect(md).toContain('- Focus: 60% (before: n/a)')
    expect(md).not.toMatch(/tracker/i)
  })

  it('writes the live Habits section', () => {
    const report = buildMonthReport('2026-10', '2026-10-29')
    const md = buildMonthMarkdown(
      report,
      [],
      [
        {
          emoji: '📖',
          name: 'Read',
          avoid: false,
          done: 20,
          floor: 3,
          skip: 2,
          fail: 1,
          empty: 4,
          expected: 24,
          hit: false,
          graceUsed: 0,
          extra: 2,
          reasons: { Tired: 2 },
        },
      ],
    )
    expect(md).toContain('## Habits (live, from the Habits page)')
    expect(md).toContain(
      '- 📖 Read [no engine]: 20 done (3 floor) of 24 expected, 2 rest, 1 missed, 4 unmarked, 2 extra beyond the goal; target missed; reasons: Tired x2',
    )
  })
})
