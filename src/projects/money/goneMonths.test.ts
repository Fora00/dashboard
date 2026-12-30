import { describe, expect, it } from 'vitest'
import { goneMonths, isWholeCsv } from './goneMonths'
import { planMoneyImport } from './moneyDiff'
import { chunkPayloads, decodeMoneyParam } from './moneyLink'

// RV12: when the months after the file's last one may be emptied. `row('2026-11', 3)` = three rows that month.

const row = (month: string, count: number) => Array.from({ length: count }, () => month)
const before = [...row('2026-11', 5), ...row('2026-12', 3), ...row('2027-01', 1), ...row('2027-02', 1)]

describe('goneMonths', () => {
  it.each([
    // Clearly gone.
    ['the last scheduled month', [...row('2026-11', 5), ...row('2026-12', 4), ...row('2027-01', 1)], '2027-02'],
    ['every scheduled month', [...row('2026-11', 5), ...row('2026-12', 3)], '2027-02'],
    // Nothing gone.
    ['same months', before, null],
    ['a new last month', [...before, '2027-03'], null],
    ['a month gone in the middle is already inside the range', [...row('2026-11', 5), '2027-02'], null],
  ])('%s', (_name, after, until) => {
    expect(goneMonths(before, after, '2026-12')).toEqual({ ok: true, until })
  })

  it.each([
    ['empty', [], 'short'],
    ['stops before the month in progress', row('2026-11', 5), 'short'],
    ['cut inside the month in progress', [...row('2026-11', 5), ...row('2026-12', 2)], 'fewer-rows'],
    ['an account missing: older months lost rows too', [...row('2026-11', 4), ...row('2026-12', 3)], 'fewer-rows'],
  ])('does not trust a file that is %s', (_name, after, reason) => {
    expect(goneMonths(before, after, '2026-12')).toMatchObject({ ok: false, reason, until: '2027-02' })
  })

  it('without a last link there is nothing to empty', () => {
    expect(goneMonths([], row('2026-10', 2), '2026-12')).toEqual({ ok: true, until: null })
  })
})

it.each([
  ['a,b\r\n1,2\r\n', true],
  ['a,b\n1,2\n', true],
  ['a,b\r\n1,2', false],
  ['', false],
])('isWholeCsv %j', (text, want) => {
  expect(isWholeCsv(text)).toBe(want)
})

it('from the file to the device: only the months gone are deleted', async () => {
  const line = (month: string) => ({ month, category: 'Prova', kind: 'spend' as const, amount: -100, budget: null })
  const stored = ['2026-11', '2026-12', '2027-01', '2027-02'].map((m) => ({
    id: `${m}:Prova`,
    ...line(m),
    updatedAt: 1,
  }))
  const file = ['2026-11', '2026-12'].map(line)
  const g = goneMonths(
    stored.map((r) => r.month),
    file.map((l) => l.month),
    '2026-12',
  )
  const [link] = await chunkPayloads(file, { since: '2027-01', until: g.until })
  const r = await decodeMoneyParam(link!.param)
  const plan = r.ok && planMoneyImport(r.payload, stored, 2)
  expect(plan && [plan.upserts, plan.deletes]).toEqual([[], ['2027-01:Prova', '2027-02:Prova']])
})
