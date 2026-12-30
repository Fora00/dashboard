import { expect, it } from 'vitest'
import { stuckSources } from './stuckSources'

const src = (id: string, ok: boolean, lastSuccess: string | null) => ({ id, name: id, ok, count: 0, lastSuccess })

it('only the sources failing for over a week, or that never worked, at the file’s date', () => {
  const file = {
    generatedAt: '2026-12-30T12:00:00.000Z',
    sources: [
      src('fine', true, '2026-12-30T12:00:00.000Z'),
      src('four-days', false, '2026-12-26T12:00:00.000Z'),
      src('exactly-seven', false, '2026-12-23T12:00:00.000Z'),
      src('ten-days', false, '2026-12-20T10:00:00.000Z'),
      src('never', false, null),
    ],
  }
  expect(stuckSources(file).map((s) => s.id)).toEqual(['ten-days', 'never'])
})
