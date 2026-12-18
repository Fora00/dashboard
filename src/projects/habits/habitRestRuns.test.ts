import { describe, expect, it } from 'vitest'
import { currentOrNextRun, restRuns } from './habitRestRuns'

const skip = (day: string, note = 'vacation') => ({ day, status: 'skip', note })

describe('restRuns', () => {
  it('groups rest days in a row with the same reason, drops single days and other states', () => {
    const runs = restRuns([
      skip('2026-12-03'),
      skip('2026-12-01'),
      skip('2026-12-02'),
      skip('2026-12-04', 'sick'),
      skip('2026-12-05', 'sick'),
      skip('2026-12-10', 'tired'),
      { day: '2026-12-11', status: 'fail' },
      skip('2026-12-31'),
      skip('2027-01-01'),
    ])
    expect(runs).toEqual([
      { from: '2026-12-01', to: '2026-12-03', reason: 'vacation', days: 3 },
      { from: '2026-12-04', to: '2026-12-05', reason: 'sick', days: 2 },
      { from: '2026-12-31', to: '2027-01-01', reason: 'vacation', days: 2 },
    ])
  })

  it('finds the pause going on today, else the next one', () => {
    const runs = restRuns([skip('2026-12-01'), skip('2026-12-02'), skip('2026-12-20'), skip('2026-12-21')])
    expect(currentOrNextRun(runs, '2026-12-02')).toEqual({ run: runs[0], now: true })
    expect(currentOrNextRun(runs, '2026-12-10')).toEqual({ run: runs[1], now: false })
    expect(currentOrNextRun(runs, '2026-12-22')).toBeNull()
  })
})
